import { CreateUserForm } from '@/components/admin/CreateUserForm'
import { UsersList } from '@/components/admin/UsersList'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/card'
import { Alert, Spinner } from '@/components/common/feedback'
import { useAdminUsers } from '@/hooks/useAdminUsers'

export function AdminUsersPage() {
  const { data: users, isPending, isError } = useAdminUsers()
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-muted-foreground">Only you can create accounts. There is no sign-up page.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create a user</CardTitle>
          <CardDescription>They log in with the username and the starting password you set.</CardDescription>
        </CardHeader>
        <CardContent>
          <CreateUserForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Accounts{users ? ` (${users.length})` : ''}</CardTitle>
        </CardHeader>
        <CardContent className="pt-2 sm:pt-2">
          {isPending && <Spinner label="Loading users" />}
          {isError && <Alert tone="error">Could not load the users. Refresh the page to try again.</Alert>}
          {users && <UsersList users={users} />}
        </CardContent>
      </Card>
    </div>
  )
}
