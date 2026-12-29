import {
  ArrowRight,
  Brain,
  CalendarClock,
  ChevronDown,
  Landmark,
  Play,
  Route,
  TimerReset,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { levels, type Workspace } from '../../src/types'
import { keys, placement } from '../../src/data/keyLayout'
import { selectPalace } from '../../src/store/palaceStore'
import { Button } from './ui/button'
import type { ComponentType } from 'react'
import { WorkspaceLink, type WorkspaceLinkProps } from './navigation'

type ModeLinks = { due: number; Link?: ComponentType<WorkspaceLinkProps> }
export function KeyboardArt() {
  return (
    <div aria-hidden className="wire">
      <div className="board">
        {keys.map((k) => (
          <i key={k.code} style={placement(k)} />
        ))}
      </div>
    </div>
  )
}

export function PalaceHeader({
  palace,
  palaces,
  due,
  Link = WorkspaceLink,
}: Workspace & ModeLinks) {
  const rooms = Object.values(palace.rooms)
  return (
    <section className="card palace-summary overflow-hidden">
      <div className="hero">
        <KeyboardArt />
        <div className="eyebrow flex items-center gap-2">
          <Landmark size={16} className="text-primary" />
          Active palace
        </div>
        <h2 className="relative mt-2 flex w-fit max-w-full items-center gap-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <span className="truncate">{palace.name}</span>
          <ChevronDown size={21} />
          <select
            className="absolute inset-0 size-full cursor-pointer opacity-0"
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
        </h2>
        <div className="progress">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(rooms.length / 104) * 100}%` }}
            />
          </div>
          <span>
            <b className="font-mono text-foreground">{rooms.length}</b> /{' '}
            <span className="font-mono">104</span> keys filled
          </span>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link path="trainer">
              <Play fill="currentColor" />
              Start training
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link path="walkthrough">
              <Route />
              Walkthrough
            </Link>
          </Button>
        </div>
      </div>
      <div className="stats grid grid-cols-2 border-t sm:grid-cols-4">
        {['Due today', ...levels].map((label, i) => (
          <div key={label} data-status={label}>
            <div className="eyebrow flex items-center gap-2">
              {i ? (
                <i className="dot" />
              ) : (
                <CalendarClock size={15} className="text-primary" />
              )}
              {label}
            </div>
            <strong className="font-mono">
              {i ? rooms.filter((r) => r.mastery === label).length : due}
            </strong>
          </div>
        ))}
      </div>
    </section>
  )
}
export function PracticeModeCard({
  name,
  text,
  icon: Icon,
  path,
  Link = WorkspaceLink,
}: {
  Link?: ComponentType<WorkspaceLinkProps>
  name: string
  text: string
  icon: LucideIcon
  path: string
}) {
  return (
    <Link className="card mode" path={path}>
      <div>
        <Icon size={22} />
      </div>
      <div>
        <h3 className="font-semibold">{name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
      <ArrowRight
        size={18}
        className="ml-auto shrink-0 text-muted-foreground"
      />
    </Link>
  )
}
export function PracticeModes({ due, Link }: ModeLinks) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold tracking-tight">
        Practice modes
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        <PracticeModeCard
          Link={Link}
          name="Recall practice"
          text="Test your memory"
          icon={Brain}
          path="recall"
        />
        <PracticeModeCard
          Link={Link}
          name="Quiz mode"
          text="Take a quick quiz"
          icon={Zap}
          path="quiz"
        />
        <PracticeModeCard
          Link={Link}
          name="Spaced repetition"
          text={`${due} ${due === 1 ? 'key' : 'keys'} due for review`}
          icon={TimerReset}
          path="reviews"
        />
      </div>
    </section>
  )
}
