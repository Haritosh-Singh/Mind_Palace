import { useEffect, useId, useRef, type ReactNode } from 'react'
import { ChevronDown, X } from 'lucide-react'
import type { Room, Workspace } from '../types'
import { selectPalace } from '../store/palaceStore'
import { keyName } from '../data/keyLayout'
import { tone } from '../utils/format'

export function Modal({
  title,
  children,
  close,
}: {
  title: ReactNode
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('[data-initial-focus]')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <header className="modal-head row">
          <h2 id={id}>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}

export function PalacePicker({
  workspace: { palace, palaces },
  large,
}: {
  workspace: Workspace
  large?: boolean
}) {
  return (
    <div className={'picker' + (large ? ' large' : '')}>
      <span>{palace.name}</span>
      <ChevronDown size={large ? 22 : 16} />
      <select
        aria-label="Active palace"
        value={palace.id}
        onChange={(e) => selectPalace(e.target.value)}
      >
        {palaces.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  )
}

export function PageTitle({
  title,
  sub,
  children,
}: {
  title: string
  sub?: string
  children?: ReactNode
}) {
  return (
    <div className="row wrap page-title">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  )
}

export function Badge({ room }: { room: Room }) {
  return <span className={'badge ' + tone(room)}>{room.mastery}</span>
}

export function KeyTile({ code, room }: { code: string; room?: Room }) {
  return <span className={'tile ' + (room ? tone(room) : 'violet')}>{keyName(code)}</span>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty stack items-center">{children}</div>
}
