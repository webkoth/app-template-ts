// Ограничение попыток входа. Счётчики живут в памяти процесса: pm2 держит по
// одному процессу на контур (fork_mode, 1 инстанс), поэтому счётчик процесса
// и есть счётчик контура. Деплой их сбрасывает — принято сознательно, таблица
// ради переживания рестарта не окупается.

export interface Limit {
  /** Сколько неудач в окне допускается. */
  max: number
  /** Окно счёта, мс. */
  windowMs: number
  /** Блокировка после превышения, мс. */
  lockMs: number
}

const MINUTE = 60_000

/**
 * По логину строго: не дать подобрать пароль конкретному человеку. Блокировка
 * короткая — иначе злоумышленник блокировал бы нужного пользователя нарочно.
 */
export const BY_LOGIN: Limit = {
  max: 5,
  windowMs: 15 * MINUTE,
  lockMs: 15 * MINUTE,
}

/**
 * По адресу мягко: за одним адресом может стоять NAT с несколькими людьми
 * (офис, VPN), и жёсткий порог означал бы «один человек трижды опечатался —
 * все за этим адресом остались без входа».
 */
export const BY_ADDRESS: Limit = {
  max: 30,
  windowMs: 15 * MINUTE,
  lockMs: 15 * MINUTE,
}

/** Сколько ключей терпим до полной прочистки карты. */
const SWEEP_AT = 10_000

export interface Limiter {
  /** Сколько миллисекунд ещё блокировать. 0 — пускаем. */
  retryAfter(key: string, now?: number): number
  /** Записать неудачу. true — блокировка началась именно сейчас. */
  fail(key: string, now?: number): boolean
  /** Забыть ключ (успешный вход). */
  reset(key: string): void
  /** Сколько ключей под наблюдением. Для тестов. */
  size(): number
}

export function createLimiter(limit: Limit): Limiter {
  const hits = new Map<string, number[]>()

  // Метки старше окна выбрасываются здесь же: отдельной чистки по расписанию
  // нет, память освобождает само обращение к ключу.
  function fresh(key: string, now: number): number[] {
    const kept = (hits.get(key) ?? []).filter((t) => now - t < limit.windowMs)
    if (kept.length === 0) hits.delete(key)
    else hits.set(key, kept)
    return kept
  }

  // Блокировка снимается, когда меток в окне станет меньше max — то есть
  // когда истечёт (n - max + 1)-я по старшинству. Брать последнюю метку
  // нельзя: для растянутой во времени серии это завысило бы остаток, и
  // форма обещала бы человеку ждать дольше, чем нужно на самом деле.
  function lockedUntil(marks: number[]): number {
    if (marks.length < limit.max) return 0
    return marks[marks.length - limit.max] + limit.lockMs
  }

  function sweep(now: number): void {
    if (hits.size <= SWEEP_AT) return
    for (const key of [...hits.keys()]) fresh(key, now)
  }

  return {
    retryAfter(key, now = Date.now()) {
      const until = lockedUntil(fresh(key, now))
      return until > now ? until - now : 0
    },
    fail(key, now = Date.now()) {
      const marks = fresh(key, now)
      // Попытка во время блокировки не записывается: иначе бот продлевает её
      // бесконечно и защита превращается в отказ в обслуживании.
      if (lockedUntil(marks) > now) return false
      marks.push(now)
      hits.set(key, marks)
      sweep(now)
      return lockedUntil(marks) > now
    },
    reset(key) {
      hits.delete(key)
    },
    size() {
      return hits.size
    },
  }
}
