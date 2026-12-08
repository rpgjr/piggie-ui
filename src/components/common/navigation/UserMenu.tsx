import * as Menu from '@radix-ui/react-dropdown-menu'
import { FiChevronDown, FiKey, FiLogOut, FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from '@/hooks/useTheme'

interface UserMenuProps {
  name: string
  onChangePassword: () => void
  onLogout: () => void
}

const itemClass =
  'flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none data-[highlighted]:bg-muted'

/** The person's name, opening a menu with the account actions. Radix handles focus, arrow keys and Escape. */
export function UserMenu({ name, onChangePassword, onLogout }: UserMenuProps) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Account menu for ${name}`}
        className="flex h-11 max-w-44 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-muted"
      >
        <span className="truncate">{name}</span>
        <FiChevronDown aria-hidden size={16} className="shrink-0 text-muted-foreground" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-[60] w-56 rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xl"
        >
          <Menu.Item className={itemClass} onSelect={onChangePassword}>
            <FiKey aria-hidden size={18} className="shrink-0 text-muted-foreground" />
            Change password
          </Menu.Item>
          <Menu.Item className={itemClass} onSelect={toggle}>
            {dark ? (
              <FiSun aria-hidden size={18} className="shrink-0 text-muted-foreground" />
            ) : (
              <FiMoon aria-hidden size={18} className="shrink-0 text-muted-foreground" />
            )}
            {dark ? 'Light theme' : 'Dark theme'}
          </Menu.Item>
          <Menu.Separator className="my-1.5 h-px bg-border" />
          <Menu.Item className={`${itemClass} text-destructive`} onSelect={onLogout}>
            <FiLogOut aria-hidden size={18} className="shrink-0" />
            Log out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
