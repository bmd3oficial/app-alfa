import { z } from 'zod'

export const MoneySchema = z.object({
  amount: z.number().nonnegative(),
  currency: z.enum(['BRL', 'USD', 'EUR']).default('BRL'),
})

export type Money = z.infer<typeof MoneySchema>

export function createMoney(amount: number, currency: Money['currency'] = 'BRL'): Money {
  return MoneySchema.parse({ amount, currency })
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Cannot add money with different currencies: ${a.currency} and ${b.currency}`)
  }
  return createMoney(a.amount + b.amount, a.currency)
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(
      `Cannot subtract money with different currencies: ${a.currency} and ${b.currency}`
    )
  }
  return createMoney(a.amount - b.amount, a.currency)
}

export function multiplyMoney(money: Money, factor: number): Money {
  return createMoney(money.amount * factor, money.currency)
}
