import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Brain,
  ChartNoAxesColumn,
  CircleHelp,
  CloudCheck,
  Keyboard,
  Layers,
  Sparkles,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Sun,
  TimerReset,
  X,
  Zap,
  Flame,
  Route,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { usePrefs, useUI } from '../store/palaceStore'
import { dueAt, streak } from '../utils/review'
import type { Workspace } from '../types'
import { Modal } from './Common'
import { SearchRooms } from './SearchRooms'

const links = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/palaces', label: 'My Palaces', icon: Layers },
  { path: '/generate', label: 'AI Palace Generator', icon: Sparkles },
  { path: '/trainer', label: 'Keyboard Trainer', icon: Keyboard, group: 'Study' },
  { path: '/recall', label: 'Recall Practice', icon: Brain },
  { path: '/quiz', label: 'Quiz Mode', icon: Zap },
  { path: '/reviews', label: 'Spaced Repetition', icon: TimerReset },
  { path: '/walkthrough', label: 'Walkthrough', icon: Route },
  { path: '/progress', label: 'Progress & Analytics', icon: ChartNoAxesColumn, group: 'Insights' },
]

function MobileMenu({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const media = matchMedia('(min-width:1001px)')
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
      className="mobile-nav"
      aria-label="Navigation"
      onClose={(e) => {
        if (!e.currentTarget.open) close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <aside className="sidebar">{children}</aside>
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
  const { collapsed, dark, physical } = usePrefs()
  const [menu, showMenu] = useState(false)
  const { search, help } = useUI()
  const { pathname } = useLocation()
  const due = Object.values(workspace.palace.rooms).filter((room) => dueAt(room) <= now).length
  const days = streak(
    workspace.palaces.flatMap((p) => Object.values(p.rooms).flatMap((room) => room.history)),
    now,
  )
  const name = links.find((l) => l.path === pathname)?.label ?? 'Settings'
  useEffect(() => {
    document.title = name + ' · KeyPalace'
    window.scrollTo(0, 0)
  }, [name])
  const nav = (
    <>
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} width="35" height="35" alt="" />
        <span>KeyPalace</span>
        {menu && (
          <button className="icon ml-auto" aria-label="Close menu" onClick={() => showMenu(false)}>
            <X />
          </button>
        )}
      </div>
      <nav onClick={() => showMenu(false)} aria-label="Main">
        {links.map(({ label, icon: Icon, path, group }) => (
          <div key={path}>
            {group && <div className="nav-label">{group}</div>}
            {path === '/' && import.meta.env.BASE_URL === '/study/' && navigator.onLine ? (
              <a href="/dashboard" title={label} aria-label={label}><Icon /><span>{label}</span></a>
            ) : <NavLink aria-label={label} to={path} title={label}>
              <Icon />
              <span>{label}</span>
              {path === '/reviews' && due > 0 && <small>{due}</small>}
            </NavLink>}
          </div>
        ))}
        <div className="nav-bottom">
          <NavLink to="/settings" title="Settings">
            <Settings />
            <span>Settings</span>
          </NavLink>
          <button onClick={() => useUI.setState({ help: true })} title="Help & shortcuts">
            <CircleHelp />
            <span>Help & shortcuts</span>
          </button>
        </div>
      </nav>
      <div className="local">
        <CloudCheck size={17} />
        <span>Saved on device</span>
      </div>
    </>
  )
  return (
    <div className={'shell' + (collapsed ? ' collapsed' : '')}>
      <aside className="sidebar">{nav}</aside>
      {menu && <MobileMenu close={() => showMenu(false)}>{nav}</MobileMenu>}
      <div className="content">
        <header className="topbar">
          <button
            className="icon desktop-toggle"
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
            onClick={() => usePrefs.setState({ collapsed: !collapsed })}
          >
            <PanelLeft />
          </button>
          <button className="icon mobile-toggle" aria-label="Open menu" onClick={() => showMenu(true)}>
            <Menu />
          </button>
          <i className="divider" />
          <span className="page-name">{name}</span>
          <button
            className="search"
            aria-label="Search rooms"
            onClick={() => useUI.setState({ search: true })}
          >
            <Search size={17} />
            <span>Search rooms...</span>
            {physical && <kbd>Ctrl K</kbd>}
          </button>
          <Link className="streak" to="/progress" title={days + ' day streak'}>
            <Flame size={19} fill="#ffb450" />
            <span>{days} day streak</span>
          </Link>
          <i className="divider" />
          <button
            className="icon"
            title={dark ? 'Light mode' : 'Dark mode'}
            aria-label="Toggle theme"
            onClick={() => usePrefs.setState({ dark: !dark })}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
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
          </div>
        </Modal>
      )}
    </div>
  )
}
