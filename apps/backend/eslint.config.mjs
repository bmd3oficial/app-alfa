import sharedNodeConfig from '../../config/eslint/node.mjs'

export default [
  ...sharedNodeConfig,
  {
    ignores: [
      '.cursor/**',
      'docs/**',
      'drizzle/**',
      '*.config.js',
      '*.config.cjs'
    ],
  },
]
