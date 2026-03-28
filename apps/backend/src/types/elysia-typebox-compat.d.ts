declare module '@sinclair/typebox' {
  interface StringOptions {
    minLength?: number
    maxLength?: number
    pattern?: string
    format?: string
  }
}

export {}
