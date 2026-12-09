import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { DatePicker } from '@/components/common/input/DatePicker'

type FormDatePickerProps<T extends FieldValues> = Omit<React.ComponentProps<typeof DatePicker>, 'value' | 'onChange'> & {
  control: Control<T>
  name: Path<T>
}

/** DatePicker wired to react-hook-form. Use it where a form field would use `register`. */
export function FormDatePicker<T extends FieldValues>({ control, name, ...props }: FormDatePickerProps<T>) {
  return <Controller control={control} name={name} render={({ field }) => <DatePicker {...props} value={field.value} onChange={field.onChange} />} />
}
