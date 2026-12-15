import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Alert } from '@/components/common/feedback'
import { FormActions, FormField, FormSection } from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Modal } from '@/components/common/modal'
import { FormSelect } from '@/components/common/select'
import { useUpdateUser } from '@/hooks/useAdminUsers'
import type { User } from '@/types/user'
import { applyApiError } from '@/utils/formErrors'

const schema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9._-]{3,30}$/, '3 to 30 letters, digits, dot, underscore or dash'),
  displayName: z.string().trim().min(1, 'Enter a name').max(80, 'Use at most 80 characters'),
  role: z.enum(['CREATOR', 'VIEWER', 'ADMIN']),
})
type Values = z.infer<typeof schema>

export function EditUserModal({ user, onClose }: { user: User; onClose: () => void }) {
  const update = useUpdateUser()
  const [formError, setFormError] = useState<string | null>(null)
  const isAdmin = user.role === 'ADMIN'
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { username: user.username, displayName: user.displayName, role: user.role },
  })

  async function onSubmit(values: Values) {
    setFormError(null)
    try {
      await update.mutateAsync({
        id: user.id,
        input: {
          username: values.username,
          displayName: values.displayName,
          ...(isAdmin ? {} : { role: values.role === 'VIEWER' ? 'VIEWER' : 'CREATOR' }),
        },
      })
      onClose()
    } catch (error) {
      setFormError(applyApiError(error, setError))
    }
  }

  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={`Edit ${user.displayName}`}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {formError && <Alert tone="error">{formError}</Alert>}
        <FormSection title="Account">
          <FormField label="Username" error={errors.username?.message}>
            <Input autoCapitalize="none" spellCheck={false} {...register('username')} />
          </FormField>
          <FormField label="Display name" error={errors.displayName?.message}>
            <Input {...register('displayName')} />
          </FormField>
        </FormSection>
        <FormSection title="Access">
          <FormField label="Role" hint={isAdmin ? 'The admin role cannot be changed.' : undefined}>
            <FormSelect
              control={control}
              name="role"
              disabled={isAdmin}
              options={[
                ...(isAdmin ? [{ value: 'ADMIN', label: 'Admin' }] : []),
                { value: 'CREATOR', label: 'Creator', hint: 'Can create trackers' },
                { value: 'VIEWER', label: 'Viewer', hint: 'Read only' },
              ]}
            />
          </FormField>
        </FormSection>
        <FormActions>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Save'}
          </Button>
        </FormActions>
      </form>
    </Modal>
  )
}
