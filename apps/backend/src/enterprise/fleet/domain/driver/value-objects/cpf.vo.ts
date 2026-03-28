import { z } from 'zod'

/**
 * Valida CPF brasileiro com dígitos verificadores.
 *
 * Algoritmo:
 * 1. Remove caracteres não numéricos
 * 2. Verifica se tem 11 dígitos
 * 3. Rejeita CPFs com dígitos repetidos (000.000.000-00, etc.)
 * 4. Calcula e valida dígito verificador 1
 * 5. Calcula e valida dígito verificador 2
 *
 * @param cpf - CPF com ou sem formatação (123.456.789-09 ou 12345678909)
 * @returns true se CPF válido
 *
 * @example
 * isValidCPF('123.456.789-09') // true/false dependendo dos dígitos
 * isValidCPF('12345678909')     // true/false dependendo dos dígitos
 * isValidCPF('111.111.111-11')  // false (dígitos repetidos)
 */
function isValidCPF(cpf: string): boolean {
  // Remove caracteres não numéricos
  const cleaned = cpf.replace(/\D/g, '')

  // Verifica comprimento
  if (cleaned.length !== 11) return false

  // Rejeita CPFs com todos dígitos iguais
  if (/^(\d)\1+$/.test(cleaned)) return false

  // Valida primeiro dígito verificador
  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned.charAt(i)) * (10 - i)
  }
  let digit1 = 11 - (sum % 11)
  if (digit1 > 9) digit1 = 0
  if (parseInt(cleaned.charAt(9)) !== digit1) return false

  // Valida segundo dígito verificador
  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned.charAt(i)) * (11 - i)
  }
  let digit2 = 11 - (sum % 11)
  if (digit2 > 9) digit2 = 0
  if (parseInt(cleaned.charAt(10)) !== digit2) return false

  return true
}

/**
 * CPF Value Object
 *
 * Validates Brazilian CPF (Cadastro de Pessoas Físicas) with check digits.
 * Accepts formatted (123.456.789-09) or unformatted (12345678909) input.
 * Stores internally without formatting for consistency.
 *
 * @example
 * const cpf: CPF = CPFSchema.parse('123.456.789-09')
 * // Stored as: '12345678909'
 */
export const CPFSchema = z
  .string()
  .transform((val) => val.replace(/\D/g, '')) // Remove formatação
  .refine(isValidCPF, { message: 'CPF inválido' })
  .brand<'CPF'>()

export type CPF = z.infer<typeof CPFSchema>
