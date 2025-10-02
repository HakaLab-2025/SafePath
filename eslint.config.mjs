import js from "@eslint/js";
import compat from "eslint-plugin-compat";
import globals from "globals";

const compatibilityTargets = [
  "Chrome >= 109",
  "Edge >= 109",
];

export default [
  {
    ignores: ["node_modules/**", "test-results/**", "dist/JS/**"],
  },
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        Swal: "readonly",
        $: "readonly",
        activarPOM: "readonly",
        add_to_pm: "readonly",
        buscarCoincidenciasXPath: "readonly",
        buildCssBase: "readonly",
        escId: "readonly",
        tagSel: "readonly",
        escCls: "readonly",
      },
    },
    plugins: {
      compat,
    },
    rules: {
      ...js.configs.recommended.rules,
      "compat/compat": "warn",
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
      "no-prototype-builtins": "warn",
      "no-control-regex": "warn",
    },
    settings: {
      browsers: compatibilityTargets,
    },
  },
];
