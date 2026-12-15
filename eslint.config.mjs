import js from "@eslint/js"
import { defineConfig } from "eslint/config"
import ts from "typescript-eslint"

export default defineConfig({
  files: ["**/*.ts"],
  extends: [js.configs.recommended, ts.configs.strictTypeChecked],
  languageOptions: { parserOptions: { projectService: true } },
  rules: { "no-duplicate-imports": "error", complexity: ["error", 10], "max-lines": ["error", 499] },
})
