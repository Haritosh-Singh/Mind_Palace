import {
  Brain,
  Castle,
  ChartNoAxesColumn,
  CircleHelp,
  CloudCheck,
  Flame,
  Keyboard,
  Layers,
  Sparkles,
  LayoutDashboard,
  Moon,
  PanelLeft,
  Route,
  Search,
  Settings,
  Sun,
  TimerReset,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from './ui/button'
import { usePrefs } from '../../src/store/palaceStore'
import { study } from '../../src/utils/studyUrl'

export { study }
const links: [string, string, LucideIcon, string?][] = [
  ['', 'Dashboard', LayoutDashboard],
  ['palaces', 'My Palaces', Layers],
  ['generate', 'AI Palace Generator', Sparkles],
  ['trainer', 'Keyboard Trainer', Keyboard, 'Study'],
  ['recall', 'Recall Practice', Brain],
  ['quiz', 'Quiz Mode', Zap],
  ['reviews', 'Spaced Repetition', TimerReset],
  ['walkthrough', 'Walkthrough', Route],
  ['progress', 'Progress & Analytics', ChartNoAxesColumn, 'Insights'],
]
export function Sidebar({
  due,
  help,
  close,
}: {
  due: number
  help: () => void
  close?: () => void
}) {
  return (
    <div className="side">
      <div className="brand">
        <b>
          <Castle size={21} />
        </b>
        <span>KeyPalace</span>
        {close && (
          <button
            aria-label="Close navigation"
            className="ml-auto"
            onClick={close}
          >
            <X />
          </button>
        )}
      </div>
      <nav>
        {links.map(([path, label, Icon, group]) => (
          <div key={label}>
            {group && <div className="eyebrow">{group}</div>}
            <a
              href={path ? study(path) : '/dashboard'}
              aria-label={label}
              title={label}
              aria-current={!path ? 'page' : undefined}
            >
              <Icon />
              <span>{label}</span>
              {path === 'reviews' && !!due && (
                <small className="font-mono">{due}</small>
              )}
            </a>
          </div>
        ))}
      </nav>
      <div className="mt-auto pt-8">
        <a href={study('settings')} title="Settings">
          <Settings />
          <span>Settings</span>
        </a>
        <button title="Help & shortcuts" onClick={help}>
          <CircleHelp />
          <span>Help & shortcuts</span>
        </button>
        <footer>
          <CloudCheck />
          <span>Saved on device</span>
        </footer>
      </div>
    </div>
  )
}
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <button
      aria-label="Toggle theme"
      className="tool"
      onClick={() => {
        const dark = resolvedTheme !== 'dark'
        setTheme(dark ? 'dark' : 'light')
        usePrefs.setState({ dark })
      }}
    >
      <Sun className="sun" />
      <Moon className="moon" />
    </button>
  )
}
export function Topbar({
  toggle,
  search,
  days,
}: {
  toggle: () => void
  search: () => void
  days: number
}) {
  return (
    <header className="flex h-16 items-center border-b px-4 lg:px-8">
      <button
        aria-label="Toggle sidebar"
        className="tool -ml-2"
        onClick={toggle}
      >
        <PanelLeft />
      </button>
      <h1 className="ml-3 border-l pl-4 text-lg font-semibold tracking-tight">
        Dashboard
      </h1>
      <button
        className="search ml-auto"
        onClick={search}
        aria-label="Search rooms"
      >
        <Search size={17} />
        <span>Search rooms...</span>
        <kbd className="font-mono">Ctrl K</kbd>
      </button>
      <a
        href={study('progress')}
        className="mx-5 hidden items-center gap-2 text-sm sm:flex"
      >
        <Flame size={19} className="text-primary" />
        <span>{days} day streak</span>
      </a>
      <div className="sm:border-l sm:pl-4">
        <ThemeToggle />
      </div>
    </header>
  )
}
export function ThemeChoice() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="flex flex-wrap gap-2">
      {['dark', 'light', 'system'].map((t) => (
        <Button
          key={t}
          size="sm"
          variant={t === theme ? 'default' : 'outline'}
          onClick={() => setTheme(t)}
        >
          {t[0].toUpperCase() + t.slice(1)}
        </Button>
      ))}
    </div>
  )
}
