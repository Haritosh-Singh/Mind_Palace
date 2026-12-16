import { Brain, ChevronRight, Landmark, Play, Route, TimerReset, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PalacePicker } from '../components/Common'
import { KeyboardCard } from '../components/Keyboard/KeyboardCard'
import type { Workspace } from '../types'
import { dueAt } from '../utils/review'

export function Home({ workspace, now }: { workspace: Workspace; now: number }) {
  const { palace } = workspace
  const rooms = Object.values(palace.rooms)
  const count = rooms.length
  const due = rooms.filter((r) => dueAt(r) <= now).length
  const modes = [
    { name: 'Recall practice', icon: Brain, path: '/recall', text: 'Test your memory', color: 'purple' },
    { name: 'Quiz mode', icon: Zap, path: '/quiz', text: 'Take a quick quiz', color: 'orange' },
    {
      name: 'Spaced repetition',
      icon: TimerReset,
      path: '/reviews',
      text: due ? due + (due === 1 ? ' key' : ' keys') + ' due for review' : 'View review schedule',
      color: 'blue',
    },
  ]
  return (
    <>
      <section className="hero">
        <div className="kicker">
          <Landmark size={15} />
          Active palace
        </div>
        <h1>
          <PalacePicker workspace={workspace} large />
        </h1>
        <div className="flex items-center gap-3 filled">
          <div className="track">
            <span style={{ width: (count / 104) * 100 + '%' }} />
          </div>
          <span>
            <b>{count}</b> / 104 keys filled
          </span>
        </div>
        <div className="flex gap-3">
          <Link className="primary" to="/trainer">
            <Play fill="currentColor" /> Start training
          </Link>
          <Link className="button" to="/walkthrough">
            <Route /> Walkthrough
          </Link>
        </div>
      </section>
      <KeyboardCard palace={palace} />
      <section>
        <h2 className="mb-4">Practice modes</h2>
        <div className="modes">
          {modes.map(({ name, icon: Icon, path, text, color }) => (
            <Link key={path} className="card mode" to={path}>
              <div className={'mode-icon ' + color}>
                <Icon />
              </div>
              <div>
                <h3>{name}</h3>
                <p>{text}</p>
              </div>
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
