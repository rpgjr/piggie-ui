import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormField } from '@/components/common/form'
import { PasswordInput } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { useResetPassword } from '@/hooks/useAdminUsers'
import type { User } from '@/types/user'
import { applyApiError } from '@/utils/formErrors'

const schema = z.object({
  password: z.string().min(8, 'Use at least 8 characters').max(72, 'Use at most 72 characters'),
})
type Values = z.infer<typeof schema>

export function ResetPasswordModal({ user, onClose }: { user: User; onClose: () => void }) {
  const reset = useResetPassword()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) })

  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      await reset.mutateAsync({ id: user.id, password: values.password })
      onClose()
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Reset password for ${user.displayName}`}
      description="They are logged out everywhere and must choose their own password at the next login."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormField label="New starting password" hint="At least 8 characters." error={errors.password?.message}>
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={reset.isPending}>
            {reset.isPending ? 'Saving…' : 'Reset password'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
