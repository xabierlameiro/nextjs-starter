/// <reference types="node" />
import type { Linter } from "eslint";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintConfigPrettier from "eslint-config-prettier";
import perfectionist from "eslint-plugin-perfectionist";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

/**
 * eslint-config-next and some third-party plugins export ESLint v8 legacy format configs
 * (where `plugins` is `string[]`). ESLint 9 flat config types expect
 * `plugins: Record<string, Plugin>`. The formats are runtime-compatible —
 * ESLint 9 handles both. This helper bridges the type gap without using `any`.
 */
function legacyConfigs(configs: unknown[]): Linter.Config[] {
  return configs as Linter.Config[];
}

const restrictedSyntax = {
  tsEnumDeclaration: {
    selector: "TSEnumDeclaration",
    message:
      "Never use TypeScript enums. Use string union types instead: type Status = 'active' | 'inactive'",
  },
  classDeclaration: {
    selector: "ClassDeclaration",
    message:
      "Never use classes for business logic. Use functions and types. Only lib/errors.ts may define Error subclasses.",
  },
  classExpression: {
    selector: "ClassExpression",
    message: "Never use class expressions. Use functions and types instead.",
  },
  processEnv: {
    selector:
      "MemberExpression[object.object.name='process'][object.property.name='env']",
    message:
      "Import env vars from '@/lib/env' instead of accessing process.env directly.",
  },
  exportDefault: {
    selector: "ExportDefaultDeclaration",
    message:
      "Use named exports. Default exports are only allowed in Next.js file conventions (page.tsx, layout.tsx, route.ts, etc.).",
  },
  redirectInLayout: {
    selector:
      "CallExpression[callee.name='redirect'], CallExpression[callee.name='auth'], CallExpression[callee.name='requireAuth']",
    message:
      "Never call redirect(), auth(), or requireAuth() in layout.tsx — layouts can be bypassed. Move authorization checks to page.tsx or proxy.ts.",
  },
  redirectInTryBlock: {
    selector:
      "TryStatement > BlockStatement CallExpression[callee.name='redirect']",
    message:
      "Do not call redirect() inside a try block — redirect() throws a Next.js-internal error that try/catch silently swallows. Call redirect() after the try/catch block instead.",
  },
} as const;

/**
 * The last config that sets a rule replaces the earlier ones, so every override of
 * no-restricted-syntax must go through this function to keep the shared selectors.
 */
function restrictSyntax(
  ...extra: (keyof typeof restrictedSyntax)[]
): Linter.RuleEntry {
  return [
    "error",
    restrictedSyntax.tsEnumDeclaration,
    restrictedSyntax.classExpression,
    restrictedSyntax.redirectInTryBlock,
    ...extra.map((name) => restrictedSyntax[name]),
  ];
}

const eslintConfig = defineConfig([
  // Report unused eslint-disable directives as errors — prevents accumulation
  // of stale suppressions that hide real issues.
  {
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
  },
  ...legacyConfigs(nextVitals),
  ...legacyConfigs(nextTs),
  // SonarJS recommended rules
  ...(sonarjs.configs ? legacyConfigs([sonarjs.configs.recommended]) : []),
  // Global rules for unused variables and code quality
  {
    plugins: {
      unicorn: unicorn,
    },
    rules: {
      // Unused variables
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "react/no-unused-prop-types": "error",
      "react/jsx-no-useless-fragment": "warn",

      // Prevent implicit any (SonarQube S4323, S4328)
      "@typescript-eslint/no-explicit-any": "error",

      // Forbid non-null assertion operator (!) — use type narrowing or guards instead
      "@typescript-eslint/no-non-null-assertion": "error",

      // Forbid @ts-ignore, @ts-expect-error, @ts-nocheck — fix the root cause instead
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-ignore": true,
          "ts-expect-error": "allow-with-description",
          "ts-nocheck": true,
          "ts-check": false,
        },
      ],

      // Consistent type imports (better tree-shaking)
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],

      // Enforce `type` over `interface` — intersection types eliminate all valid reasons for interface
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],

      // React hooks dependency array (prevent stale closures)
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/rules-of-hooks": "error",

      // Cognitive complexity (like SonarQube)
      "sonarjs/cognitive-complexity": ["error", 15],

      // Complexity limits
      complexity: ["error", 15],
      "max-depth": ["error", 4],
      "max-params": ["error", 3],

      "max-lines": [
        "error",
        { max: 300, skipBlankLines: true, skipComments: true },
      ],

      // Prevent unnecessary code
      "prefer-const": "error",
      "no-var": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],

      // Forbid inline eslint-disable suppressions — fix the code instead.
      "no-warning-comments": [
        "error",
        { terms: ["eslint-disable"], location: "anywhere" },
      ],

      // Enforce Boolean(value) over !!value
      "no-implicit-coercion": ["error", { boolean: true }],

      "no-eval": "error",
      "no-implied-eval": "error",

      // TypeScript readonly rules (require type checking setup - see TypeScript files config below)
      "@typescript-eslint/prefer-readonly": "error",
      "@typescript-eslint/prefer-readonly-parameter-types": "off",

      // Additional SonarJS quality rules
      "sonarjs/no-duplicate-string": ["error", { threshold: 3 }],
      "sonarjs/no-identical-functions": "warn",
      "sonarjs/no-small-switch": "warn",
      "sonarjs/no-nested-conditional": "warn",
      "sonarjs/prefer-immediate-return": "warn",

      "react/no-deprecated": "error",

      // Prefer modern array methods
      "prefer-destructuring": [
        "warn",
        {
          array: false, // Allow array[0] - common pattern
          object: true,
        },
      ],

      "no-restricted-syntax": restrictSyntax("classDeclaration", "processEnv"),

      // React Context performance - require useMemo for Context.Provider value
      "react/jsx-no-constructed-context-values": "error",

      // Prevent negated conditions in ternaries (S7735)
      "sonarjs/prefer-single-boolean-return": "warn",
      "sonarjs/no-inverted-boolean-check": "error",

      // Prefer Number.parseFloat over global parseFloat (S7773) & globalThis over window (S7764)
      "no-restricted-globals": [
        "error",
        {
          name: "parseFloat",
          message: "Use Number.parseFloat() instead of global parseFloat()",
        },
        {
          name: "parseInt",
          message: "Use Number.parseInt() instead of global parseInt()",
        },
        {
          name: "window",
          message:
            "Use globalThis instead of window for cross-platform compatibility",
        },
      ],

      // Require node: prefix for Node.js built-in modules (S7772)
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "fs",
                "path",
                "http",
                "https",
                "crypto",
                "stream",
                "util",
                "os",
                "events",
                "buffer",
                "child_process",
              ],
              message:
                "Import Node.js built-in modules with 'node:' prefix (e.g., 'node:fs' instead of 'fs')",
            },
            {
              // ban ALL relative imports — even single-level ../ — use '@/' alias instead
              group: ["../*", "../../**", "../../../**", "../../../../**"],
              message:
                "Use the '@/' path alias instead of relative imports (e.g., '@/lib/utils' not '../lib/utils')",
            },
          ],
          paths: [
            {
              name: "react",
              importNames: ["FC", "FunctionComponent"],
              message:
                "Never use React.FC or React.FunctionComponent. Write function MyComponent({ prop }: { prop: string }) directly.",
            },
            // barrel import ban — import directly from the source file
            {
              name: "@/components/ui",
              message:
                "Import directly from the source file, e.g. '@/components/ui/button' not '@/components/ui'.",
            },
            {
              name: "@/lib",
              message:
                "Import directly from the source file, e.g. '@/lib/utils' not '@/lib'.",
            },
            {
              name: "@/hooks",
              message:
                "Import directly from the source file, e.g. '@/hooks/use-auth' not '@/hooks'.",
            },
            {
              name: "@/store",
              message:
                "Import directly from the source file, e.g. '@/store/use-app-store' not '@/store'.",
            },
          ],
        },
      ],

      // Prevent unnecessary type assertions (S4325)
      "@typescript-eslint/no-unnecessary-type-assertion": "off", // Base config: off (overridden to "error" in the type-checked override below, for files using projectService)

      // Prevent array index keys in React (S6479)
      "react/no-array-index-key": "warn",

      // Unknown properties (S6747)
      "react/no-unknown-property": [
        "error",
        {
          ignore: ["data-*", "aria-*"],
        },
      ],

      // Empty object patterns (S3799)
      "@typescript-eslint/no-empty-object-type": "off", // Too strict for component props

      // Prefer .at() over [array.length - index] (S7755)
      "unicorn/prefer-at": "error",

      // Prefer for...of over for(let i=0; ...) indexed loops
      "unicorn/no-for-loop": "error",

      // Prefer .includes() over .indexOf() !== -1
      "unicorn/prefer-includes": "error",

      // Prefer .slice() over .substring() / .substr()
      "unicorn/prefer-string-slice": "error",

      // enforce kebab-case filenames
      "unicorn/filename-case": [
        "error",
        {
          case: "kebabCase",
          ignore: [
            String.raw`^README\.md$`,
            String.raw`^AGENTS\.md$`,
            String.raw`^CLAUDE\.md$`,
            String.raw`^CONTRIBUTING\.md$`,
            String.raw`^SECURITY\.md$`,
            String.raw`^LICENSE$`,
            String.raw`^CHANGELOG\.md$`,
          ],
        },
      ],

      // Mark the props of the component as read-only (TypeScript S6759)
      "sonarjs/prefer-read-only-props": "error",

      // Require explicit return types on exported functions (library code + AI readability)
      // .tsx files are excluded via override below — React components are exempt (JSX inference).
      "@typescript-eslint/explicit-module-boundary-types": [
        "error",
        {
          allowArgumentsExplicitlyTypedAsAny: false,
          allowDirectConstAssertionInArrowFunctions: true,
          allowHigherOrderFunctions: false,
          allowTypedFunctionExpressions: true,
        },
      ],
    },
  },
  // ============================================
  // Perfectionist — sorted imports and TypeScript types
  // ============================================
  // All rules are auto-fixable with `pnpm lint --fix`.
  // Curated subset: import ordering + TS type sorting + JSX props (warn).
  // sort-objects and sort-classes are excluded — too invasive / banned in this project.
  {
    plugins: {
      perfectionist,
    },
    rules: {
      // Import ordering: builtins → externals → @/ internals → relative → side-effects
      "perfectionist/sort-imports": [
        "error",
        {
          type: "natural",
          order: "asc",
          // v5 group naming convention: {type|value}-{origin}
          groups: [
            "type-import", // all `import type { }` statements first
            ["value-builtin", "value-external"], // node: builtins + third-party
            ["type-internal", "value-internal"], // @/ internal (types and values)
            [
              "type-parent",
              "type-sibling",
              "type-index",
              "value-parent",
              "value-sibling",
              "value-index",
            ], // relative imports
            ["side-effect", "side-effect-style"], // CSS and other side-effects last
          ],
          // @/ is already in the default internalPattern; listed explicitly for clarity
          internalPattern: ["^@/.*"],
          // 0 = no blank lines between groups (existing code has no blank lines)
          // Set to 1 to enforce blank lines between import groups
          newlinesBetween: 0,
        },
      ],
      // Sort named imports within curly braces: { APP_LOCALE, APP_NAME } → alphabetical
      "perfectionist/sort-named-imports": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort named exports within curly braces
      "perfectionist/sort-named-exports": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort file-level export statements
      "perfectionist/sort-exports": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort TypeScript object type properties (type Foo = { a: string; z: string })
      "perfectionist/sort-object-types": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort union type members: 'active' | 'inactive' | 'pending' → alphabetical
      "perfectionist/sort-union-types": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort intersection type members: A & B & C → alphabetical
      "perfectionist/sort-intersection-types": [
        "error",
        { type: "natural", order: "asc" },
      ],
      // Sort JSX props alphabetically — warn only (auto-fixable when needed)
      "perfectionist/sort-jsx-props": [
        "warn",
        { type: "natural", order: "asc" },
      ],
    },
  },
  // TypeScript files with type-checking (for @typescript-eslint/no-misused-promises)
  // Spread recommendedTypeChecked configs directly (flat config, no deprecated `extends` inside config objects)
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ["**/*.ts", "**/*.tsx"],
  })),
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Promise-returning function provided to property where a void return was expected
      "@typescript-eslint/no-misused-promises": [
        "error",
        {
          checksVoidReturn: {
            attributes: true,
            properties: true,
          },
        },
      ],

      // Type-safety rules — zero current violations; enforced at "error" to prevent regressions.
      // Test files override no-unsafe-assignment to "off" (response.json() returns any from DOM types).
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-argument": "error",
      // Enabled: type-checking is fully set up (projectService: true). No false positives
      // observed in this codebase. Enforced to catch unnecessary assertion regressions.
      "@typescript-eslint/no-unnecessary-type-assertion": "error",
      // Off: Next.js route segments and server utilities commonly use dynamic template expressions
      // (e.g. `${params.slug}`, `${user.id ?? 'unknown'}`) where the type may include null/undefined.
      // The rule produces high noise against third-party types; tighten per-file when needed.
      "@typescript-eslint/restrict-template-expressions": "off",
      // Off: false positives with router.push() and async Server Action handlers.
      "@typescript-eslint/no-floating-promises": "off",
      // Off: Server Actions and Route Handler exports are declared async for interface consistency
      // even when the current implementation body is synchronous. Requiring await forces
      // unnecessary await expressions or return-wrapping that obscures intent.
      "@typescript-eslint/require-await": "off",
      // Off: triggers on `expect(spy).toHaveBeenCalled()`.
      "@typescript-eslint/unbound-method": "off",

      // Enforce explicit `export type { Foo }` for type-only exports
      "@typescript-eslint/consistent-type-exports": [
        "error",
        { fixMixedExportsWithInlineTypeSpecifier: true },
      ],

      // Boolean variable naming: must start with is|has|can|should prefix.
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "variable",
          types: ["boolean"],
          // After stripping the prefix (is|has|can|should), the remainder is PascalCase:
          // isActive → Active ✓, shouldBeDark → BeDark ✓, hasError → Error ✓
          format: ["PascalCase"],
          prefix: ["is", "has", "can", "should"],
          // Allow _prefixed variables (intentionally unused, satisfies noUnusedLocals)
          filter: { regex: "^_", match: false },
        },
      ],
    },
  },
  // Non-App-Router source dirs — forbid default exports.
  // App Router file conventions (page.tsx, layout.tsx, route.ts, etc.) require default exports;
  // those files live under app/ and are NOT matched by these patterns.
  // This block must come BEFORE the specific file overrides below so that the specific overrides
  // (lib/errors.ts, lib/env.ts) can correctly narrow down the rules for those exact files.
  {
    files: [
      "components/**/*.ts",
      "components/**/*.tsx",
      "hooks/**/*.ts",
      "hooks/**/*.tsx",
      "lib/**/*.ts",
      "lib/**/*.tsx",
      "store/**/*.ts",
      "store/**/*.tsx",
      "types/**/*.ts",
      "types/**/*.tsx",
    ],
    rules: {
      "no-restricted-syntax": restrictSyntax(
        "classDeclaration",
        "processEnv",
        "exportDefault",
      ),
    },
  },
  // lib/errors.ts — the only file permitted to define class declarations (Error subclasses)
  {
    files: ["lib/errors.ts"],
    rules: {
      "no-restricted-syntax": restrictSyntax("processEnv", "exportDefault"),
    },
  },
  // Files permitted to access process.env directly:
  //   lib/env.ts        — the canonical place to read and validate process.env
  //   app/error.tsx     — process.env.NODE_ENV is allowed in Client Components
  //   instrumentation.ts — NEXT_RUNTIME decides what goes into each bundle
  {
    files: ["lib/env.ts"],
    rules: {
      "no-restricted-syntax": restrictSyntax(
        "classDeclaration",
        "exportDefault",
      ),
    },
  },
  {
    files: ["app/error.tsx", "instrumentation.ts"],
    rules: {
      "no-restricted-syntax": restrictSyntax("classDeclaration"),
    },
  },
  // Layouts do not re-run on every navigation, so they must not check authorization.
  {
    files: ["app/**/layout.ts", "app/**/layout.tsx"],
    rules: {
      "no-restricted-syntax": restrictSyntax(
        "classDeclaration",
        "processEnv",
        "redirectInLayout",
      ),
    },
  },
  // lib/schemas/ files are imported by Client Components for validation.
  // They must NOT carry `import 'server-only'` — doing so causes a runtime crash at the
  // client boundary. Move server-only logic to a separate *.server.ts file.
  {
    files: ["lib/schemas/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "server-only",
              message:
                "lib/schemas/ files are imported by Client Components for validation. Adding 'server-only' causes a runtime crash at the client boundary. Move server-only logic to a separate *.server.ts file.",
            },
            {
              name: "@/components/ui",
              message:
                "Import directly from the source file, e.g. '@/components/ui/button' not '@/components/ui'.",
            },
          ],
        },
      ],
    },
  },
  // lib/logger.ts — the canonical logging module is the only file permitted to use all console levels.
  // console.log/info/debug are required for structured logging across severity levels.
  {
    files: ["lib/logger.ts"],
    rules: {
      "no-console": [
        "error",
        { allow: ["log", "info", "debug", "warn", "error"] },
      ],
    },
  },
  // React components — explicit return types not required (JSX inference handles them)
  {
    files: ["**/*.tsx"],
    rules: {
      "@typescript-eslint/explicit-module-boundary-types": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "scripts/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    // ESLint config itself — excluded from the Next.js tsconfig (jiti handles its own TS compilation)
    "eslint.config.ts",
  ]),
  // E2E tests and test files - Relaxed rules for testing
  {
    files: [
      "tests/**/*.ts",
      "**/*.test.ts",
      "**/*.test.tsx",
      "**/*.mock.ts",
      "**/*.mock.tsx",
      "**/mocks/**/*.ts",
    ],
    rules: {
      "react-hooks/rules-of-hooks": "off",
      "max-lines-per-function": "off",
      "max-lines": "off",
      complexity: "off",
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "error",
      // Allow unsafe assignments in tests: response.json() returns `any` from DOM types
      "@typescript-eslint/no-unsafe-assignment": "off",
      "sonarjs/no-duplicate-string": "off", // Allow duplicate strings in tests for clarity
      "sonarjs/parameterized-tests": "off", // Allow explicit repeated tests over it.each for clarity
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name=/^(it|test|describe)$/][callee.property.name='only']",
          message:
            "Never commit .only — it silently disables the rest of the test suite. Remove before committing.",
        },
        // test names must start with 'should '
        {
          selector:
            "CallExpression[callee.name='it'] > Literal:first-child:not([value=/^should /])",
          message:
            "Test names passed to it() must start with 'should ' — e.g. it('should return null when user not found').",
        },
      ],
    },
  },
  // Config and script files
  {
    files: ["*.config.ts", "*.config.js", "*.config.mjs"],
    rules: {
      "no-console": "off",
      // Config files are inherently declarative and long (no logic, only configuration)
      "max-lines": "off",
      // Config and script files cannot import from '@/lib/env' (app-layer module) and
      // legitimately read process.env directly for build / test / lint configuration.
      // They also require `export default defineConfig(...)` by convention.
      "no-restricted-syntax": restrictSyntax("classDeclaration"),
    },
  },
  // eslint-config-prettier must be last — disables all ESLint rules that Prettier handles,
  // preventing conflicts between ESLint formatting rules and Prettier output.
  ...legacyConfigs([eslintConfigPrettier]),
]);

export default eslintConfig;
