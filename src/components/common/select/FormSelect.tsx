import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { Select, type SelectProps } from '@/components/common/select/Select'

type FormSelectProps<T extends FieldValues> = Omit<SelectProps, 'value' | 'onValueChange'> & {
  control: Control<T>
  name: Path<T>
}

/** Select wired to react-hook-form. Use it where a form field would use `register`. */
export function FormSelect<T extends FieldValues>({ control, name, ...props }: FormSelectProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => <Select {...props} value={field.value} onValueChange={field.onChange} />}
    />
  )
}
