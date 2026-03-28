import globals from 'globals'
import baseConfig from './base.mjs'

const nodeConfig = [
  ...baseConfig,
  {
    files: ['**/*.{js,mjs,cjs,ts}'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
    },
  },
]

export default nodeConfig
