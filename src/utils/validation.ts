import { z } from 'zod'

/** An amount typed by hand, like 150 or 150.50, above zero. Kept as text until submit. */
export const amountText = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, 'Enter an amount like 150 or 150.50')
  .refine((v) => Number(v) > 0, 'Enter an amount above zero')

/** The same, but empty is allowed. */
export const optionalAmountText = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{1,12}(\.\d{1,2})?$/.test(v), 'Enter an amount like 150 or 150.50')

export const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date')

export const optionalDateText = z.string().refine((v) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Choose a date')
