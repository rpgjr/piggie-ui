import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm'
import { Alert } from '@/components/common/feedback'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/card'
import { useAuth } from '@/hooks/useAuth'

export function ChangePasswordPage() {
  const { user } = useAuth()
  return (
    <Card>
      <CardHeader>
        <CardTitle>Change your password</CardTitle>
        <CardDescription>You can also do this later from the menu.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {user?.mustChangePassword && (
          <Alert>Choose your own password before you continue. The admin set the first one.</Alert>
        )}
        <ChangePasswordForm />
      </CardContent>
    </Card>
  )
}
