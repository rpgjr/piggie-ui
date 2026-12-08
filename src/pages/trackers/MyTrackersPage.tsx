import { Button } from '@/components/common/button'

export function MyTrackersPage() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">My trackers</h1>
      <p className="text-muted-foreground">Your Personal and Shared trackers will show up here.</p>
      <div>
        <Button>New tracker</Button>
      </div>
    </section>
  )
}
