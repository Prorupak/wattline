import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

const frameworkImports = {
  group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*"],
  message: "Domain code must not depend on React or Next.js.",
};

const chartImports = {
  group: ["recharts", "recharts/*", "d3", "d3-*", "chart.js", "@visx/*"],
  message: "Domain code must not depend on a chart library.",
};

const outerLayerImports = {
  group: [
    "@/app/*",
    "@/server/*",
    "@/mocks/*",
    "@/lib/api/*",
    "@/features/*/data/*",
    "@/features/*/services/*",
  ],
  message: "Domain code must not depend on an outer layer.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx,mts}"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": true,
          "ts-ignore": true,
          "ts-nocheck": true,
          "ts-check": true,
        },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    files: [
      "src/features/*/domain/**/*.ts",
      "src/lib/{dates,currency}/**/*.ts",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [frameworkImports, chartImports, outerLayerImports] },
      ],
    },
  },
  prettier,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
