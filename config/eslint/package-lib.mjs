import baseConfig from './base.mjs'

const packageLibConfig = [
  ...baseConfig,
  {
    files: ['src/**/*.{ts,tsx,js,mjs,cjs}'],
    rules: {
      'no-console': 'off',
    },
  },
]

export default packageLibConfig
