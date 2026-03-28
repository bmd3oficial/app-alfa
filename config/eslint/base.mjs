import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import eslintConfigPrettier from 'eslint-config-prettier'

export const sharedIgnores = [
  '**/node_modules/**',
  '**/.turbo/**',
  '**/.next/**',
  '**/.next-web/**',
  '**/dist/**',
  '**/build/**',
  '**/coverage/**'
]

const baseConfig = [
  {
    ignores: sharedIgnores,
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
  },
  eslintConfigPrettier,
]

export default baseConfig
