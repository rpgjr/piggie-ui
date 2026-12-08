import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { Input, PasswordInput } from '@/components/common/input'
import { FormSelect } from '@/components/common/select'
import { useCreateUser } from '@/hooks/useAdminUsers'
import { applyApiError } from '@/utils/formErrors'

const schema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9._-]{3,30}$/, '3 to 30 letters, digits, dot, underscore or dash'),
  displayName: z.string().trim().min(1, 'Enter a name').max(80, 'Use at most 80 characters'),
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters'),
  role: z.enum(['CREATOR', 'VIEWER']),
})
type Values = z.infer<typeof schema>

export function CreateUserForm() {
  const create = useCreateUser()
  const [formError, setFormError] = useState<string | null>(null)
  const [created, setCreated] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { role: 'CREATOR' } })

  async function onSubmit(values: Values) {
    setFormError(null)
    setCreated(null)
    try {
      const user = await create.mutateAsync(values)
      setCreated(user.username)
      reset({ username: '', displayName: '', password: '', role: values.role })
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {formError && <Alert tone="error">{formError}</Alert>}
      {created && (
        <Alert>
          <strong>{created}</strong> was created. Share the starting password with them; they must change it at first
          login.
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Username" error={errors.username?.message}>
          <Input autoComplete="off" autoCapitalize="none" spellCheck={false} {...register('username')} />
        </FormField>
        <FormField label="Display name" hint="Shown as Paid by and in history." error={errors.displayName?.message}>
          <Input autoComplete="off" {...register('displayName')} />
        </FormField>
        <FormField label="Starting password" hint="At least 8 characters." error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </FormField>
        <FormField label="Role" error={errors.role?.message}>
          <FormSelect
            control={control}
            name="role"
            options={[
              { value: 'CREATOR', label: 'Creator', hint: 'Can create trackers' },
              { value: 'VIEWER', label: 'Viewer', hint: 'Read only' },
            ]}
          />
        </FormField>
      </div>
      <div>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending ? 'Creating…' : 'Create user'}
        </Button>
      </div>
    </form>
  )
}
