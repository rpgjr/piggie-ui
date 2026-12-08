import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/services/api'

/**
 * Puts server field errors next to their inputs and returns the text for the top alert.
 * Errors that belong to a field are not repeated in the alert.
 */
export function applyApiError<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): string | null {
  if (!(error instanceof ApiError)) return 'Could not reach the server. Check your connection and try again.'
  const entries = Object.entries(error.fields)
  entries.forEach(([field, message]) => setError(field as Path<T>, { type: 'server', message }))
  return entries.length > 0 ? null : error.message
}
