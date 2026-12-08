import { useState, type ComponentProps } from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'
import { Input } from '@/components/common/input/Input'

/** A password field with a show/hide button. */
export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {visible ? <FiEyeOff aria-hidden size={18} /> : <FiEye aria-hidden size={18} />}
      </button>
    </div>
  )
}
