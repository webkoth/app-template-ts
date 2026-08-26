import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Vendor hook from shadcn registry (installed via `npx shadcn add sidebar`,
    // file is not hand-edited — see CLAUDE.md). Upstream's SSR-safe pattern
    // (compute initial value inside the effect body) trips the newer
    // react-hooks/set-state-in-effect rule; disabled only for this exact file.
    files: ["hooks/use-mobile.ts"],
    rules: {
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    // Цвета в приложении — только семантические токены темы (CLAUDE.md).
    // Правило держит запрет проверяемым: без него он живёт на дисциплине,
    // и сырая палитра уже дважды просачивалась в код.
    // components/ui/** исключён: это стоковые компоненты shadcn, они
    // обновляются целиком через `npx shadcn@latest add` и правятся не нами.
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    ignores: ["components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Literal[value=/-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-[0-9]{2,3}/]",
          message:
            "Сырая палитра Tailwind запрещена. Используй токены темы: success, warning, info, destructive, category-1…6, muted — карты классов в components/tones.ts.",
        },
        {
          selector:
            "TemplateElement[value.cooked=/-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-[0-9]{2,3}/]",
          message:
            "Сырая палитра Tailwind запрещена. Используй токены темы: success, warning, info, destructive, category-1…6, muted — карты классов в components/tones.ts.",
        },
        {
          selector: "Literal[value=/(?:oklch|rgba?|hsla?)\\(/]",
          message:
            "Литеральные цветовые функции запрещены — цвета живут в app/globals.css как токены темы.",
        },
        {
          selector: "TemplateElement[value.cooked=/(?:oklch|rgba?|hsla?)\\(/]",
          message:
            "Литеральные цветовые функции запрещены — цвета живут в app/globals.css как токены темы.",
        },
        {
          // Только шестизначный hex: трёхзначный дал бы ложные срабатывания
          // на якорях и идентификаторах вида "#abc".
          selector: "Literal[value=/#[0-9a-fA-F]{6}/]",
          message:
            "#hex-цвета запрещены — цвета живут в app/globals.css как токены темы.",
        },
        {
          selector: "TemplateElement[value.cooked=/#[0-9a-fA-F]{6}/]",
          message:
            "#hex-цвета запрещены — цвета живут в app/globals.css как токены темы.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored Claude Code skill/command assets — reference material, not app source.
    ".claude/**",
    // Локальные git worktree'ы — это копии самого репозитория (см. .gitignore).
    // Линтовать их значит дважды проверять один и тот же код.
    ".worktrees/**",
  ]),
]);

export default eslintConfig;
