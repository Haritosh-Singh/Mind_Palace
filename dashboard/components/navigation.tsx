'use client'

import {
  Brain,
  Castle,
  ChartNoAxesColumn,
  CircleHelp,
  CloudCheck,
  Flame,
  Keyboard,
  Layers,
  LockKeyhole,
  CreditCard,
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
import type { ComponentPropsWithoutRef, ComponentType } from 'react'
import { Button } from './ui/button'
import { usePrefs } from '../../src/store/palaceStore'
import { useAccount, upgrade } from '../../src/services/account'
import { hasFeatureAccess } from '../../src/services/entitlements'
import { study } from '../../src/utils/studyUrl'

export type WorkspaceLinkProps = ComponentPropsWithoutRef<'a'> & { path: string }

export function WorkspaceLink({ path, ...props }: WorkspaceLinkProps) {
  return <a href={path ? study(path) : '/dashboard'} {...props} />
}

export const links: [string, string, LucideIcon, string?][] = [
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
  Link = WorkspaceLink,
}: {
  due: number
  help: () => void
  close?: () => void
  Link?: ComponentType<WorkspaceLinkProps>
}) {
  const { account, local } = useAccount()
  return (
    <div className="side">
      <div className="brand">
        <b>
          <Castle size={21} />
        </b>
        <span>KeyPalace</span>
        {close && (
          <button aria-label="Close navigation" className="ml-auto" onClick={close}>
            <X />
          </button>
        )}
      </div>
      <nav aria-label="Main">
        {links.map(([path, label, Icon, group]) => {
          const locked = account && !hasFeatureAccess(account.access, path)
          return (
            <div key={label}>
              {group && <div className="eyebrow">{group}</div>}
              <Link
                path={path}
                onClick={(event) => {
                  close?.()
                  if (locked) {
                    event.preventDefault()
                    upgrade(label + ' is included with Premium.')
                  }
                }}
                aria-label={label}
                title={label}
                aria-current={!path ? 'page' : undefined}
              >
                <Icon />
                <span>{label}</span>
                {locked && (
                  <small title="Premium" aria-label="Premium">
                    <LockKeyhole /> Premium
                  </small>
                )}
                {!locked && path === 'reviews' && !!due && <small className="font-mono">{due}</small>}
              </Link>
            </div>
          )
        })}
        <div className="mt-auto pt-8">
          {!local && (
            <Link path="billing" title="Billing" onClick={close}>
              <CreditCard />
              <span>Billing</span>
              {account && <small>{account.access.plan === 'premium' ? 'Lifetime' : 'Free'}</small>}
            </Link>
          )}
          <Link path="settings" onClick={close} title="Settings" aria-label="Settings">
            <Settings />
            <span>Settings</span>
          </Link>
          <button title="Help & shortcuts" onClick={help}>
            <CircleHelp />
            <span>Help & shortcuts</span>
          </button>
        </div>
      </nav>
      <footer>
        <CloudCheck />
        <span>{local ? 'Saved on device' : 'Saved to account'}</span>
      </footer>
    </div>
  )
}
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (
    <button
      aria-label="Toggle theme"
      className="tool"
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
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
  title = 'Dashboard',
  Link = WorkspaceLink,
}: {
  toggle: () => void
  search: () => void
  days: number
  title?: string
  Link?: ComponentType<WorkspaceLinkProps>
}) {
  const Title = title === 'Dashboard' ? 'h1' : 'span'
  const physical = usePrefs((state) => state.physical)
  return (
    <header className="flex h-16 items-center border-b px-4 lg:px-8">
      <button aria-label="Toggle sidebar" className="tool -ml-2 desktop-toggle" onClick={toggle}>
        <PanelLeft />
      </button>
      <button aria-label="Open menu" className="tool -ml-2 mobile-toggle" onClick={toggle}>
        <PanelLeft />
      </button>
      <Title className="ml-3 truncate border-l pl-4 pr-2 text-base font-semibold tracking-tight sm:text-lg">
        {title}
      </Title>
      <button className="search ml-auto" onClick={search} aria-label="Search rooms">
        <Search size={17} />
        <span>Search rooms...</span>
        {physical && <kbd className="font-mono">Ctrl K</kbd>}
      </button>
      <Link path="progress" className="mx-5 hidden shrink-0 items-center gap-2 text-sm sm:flex">
        <Flame size={19} className="text-primary" />
        <span>{days} day streak</span>
      </Link>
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
        <Button key={t} size="sm" variant={t === theme ? 'default' : 'outline'} onClick={() => setTheme(t)}>
          {t[0].toUpperCase() + t.slice(1)}
        </Button>
      ))}
    </div>
  )
}
