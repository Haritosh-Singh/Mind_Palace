import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { links, Sidebar, Topbar, ThemeChoice, type WorkspaceLinkProps } from '../../dashboard/components/navigation'
import { usePrefs, useUI } from '../store/palaceStore'
import { dueAt, streak } from '../utils/review'
import type { Workspace } from '../types'
import { Modal } from './Common'
import { SearchRooms } from './SearchRooms'

export function StudyLink({ path, ...props }: WorkspaceLinkProps) {
  if (!path && import.meta.env.BASE_URL === '/study/' && navigator.onLine) {
    return <a {...props} href="/dashboard" aria-current={undefined} />
  }
  return <NavLink to={'/' + path} {...props} />
}

function MobileMenu({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const media = matchMedia('(min-width:1024px)')
    const dismiss = () => dialog.close()
    media.addEventListener('change', dismiss)
    return () => {
      media.removeEventListener('change', dismiss)
      dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label="Navigation"
      onClose={(e) => {
        if (!e.currentTarget.open) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {children}
    </dialog>
  )
}

export function Layout({
  children,
  workspace,
  now,
}: {
  children: ReactNode
  workspace: Workspace
  now: number
}) {
  const collapsed = usePrefs((state) => state.collapsed)
  const [menu, showMenu] = useState(false)
  const { search, help } = useUI()
  const { pathname } = useLocation()
  const due = Object.values(workspace.palace.rooms).filter((room) => dueAt(room) <= now).length
  const days = streak(
    workspace.palaces.flatMap((p) => Object.values(p.rooms).flatMap((room) => room.history)),
    now,
  )
  const name = links.find(([path]) => '/' + path === pathname)?.[1] ?? (pathname === '/billing' ? 'Billing' : 'Settings')
  useEffect(() => {
    document.title = name + ' · KeyPalace'
    window.scrollTo(0, 0)
  }, [name])
  const side = {
    Link: StudyLink,
    due,
    help() {
      showMenu(false)
      useUI.setState({ help: true })
    },
  }
  return (
    <div className="shell flex">
      <aside className={collapsed ? 'rail compact' : 'rail'}>
        <Sidebar {...side} />
      </aside>
      {menu && (
        <MobileMenu close={() => showMenu(false)}>
          <Sidebar {...side} close={() => showMenu(false)} />
        </MobileMenu>
      )}
      <div className="min-w-0 flex-1">
        <Topbar
          title={name}
          Link={StudyLink}
          days={days}
          toggle={() => {
            if (matchMedia('(max-width:1023px)').matches) showMenu(true)
            else usePrefs.setState({ collapsed: !collapsed })
          }}
          search={() => useUI.setState({ search: true })}
        />
        <main>{children}</main>
      </div>
      {search && <SearchRooms workspace={workspace} />}
      {help && (
        <Modal title="Help & shortcuts" close={() => useUI.setState({ help: false })}>
          <div className="stack details">
            <div>
              <h3>Build a palace</h3>
              <p>
                Switch subjects using the palace name. Open a key to add a concept and a cue that links
                it to the key’s location. Mathematics and Physics include editable starter rooms.
              </p>
            </div>
            <div>
              <h3>Use your keyboard</h3>
              <p>
                Press a letter, number or arrow on the dashboard or trainer to open a room. Tab into the
                keyboard to move focus with arrows and press Enter to select. Click reserved keys such as
                Ctrl or F5.
              </p>
            </div>
            <div>
              <h3>Practice recall</h3>
              <p>
                Try to remember the highlighted key’s concept before revealing it. Three consecutive
                “Remembered” ratings mark it mastered. “Forgot” brings it back in ten minutes.
              </p>
            </div>
            <div>
              <h3>Find and protect your notes</h3>
              <p>
                Use the search button to find rooms across palaces. Export backups in Settings before
                clearing site data or moving devices.
              </p>
            </div>
            <div className="stack">
              <h3>Theme</h3>
              <ThemeChoice />
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
