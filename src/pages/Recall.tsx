import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Brain, Play } from 'lucide-react'
import { KeyboardArt } from '../../dashboard/components/palace'
import { PageTitle, PalacePicker } from '../components/Common'
import { Quiz } from '../components/Quiz/Quiz'
import { prioritize } from '../utils/review'
import type { Room, Workspace } from '../types'

export function Recall({ workspace, now }: { workspace: Workspace; now: number }) {
  const [queue, setQueue] = useState<Room[]>([])
  const rooms = Object.values(workspace.palace.rooms)
  if (queue.length)
    return (
      <Quiz
        palace={workspace.palace}
        title="Recall practice"
        queue={queue}
        finish={() => setQueue([])}
      />
    )
  return (
    <>
      <PageTitle title="Recall practice">
        <PalacePicker workspace={workspace} />
      </PageTitle>
      <section className="card practice-setup">
        <KeyboardArt />
        <div className="stack">
          <div className="row">
            <div className="mode-icon"><Brain size={22} /></div>
            <h2>{rooms.length ? 'Recall your saved concepts' : 'No rooms to practice yet'}</h2>
          </div>
          {rooms.length ? (
            <>
              <p>
                Picture the highlighted key’s concept, reveal it, then rate your recall.
                <br />
                Forgotten and difficult keys due for review come first.
              </p>
              <button className="primary" onClick={() => setQueue(prioritize(rooms, now))}>
                <Play /> Start practice · {rooms.length} {rooms.length === 1 ? 'key' : 'keys'}
              </button>
            </>
          ) : (
            <Link className="primary" to="/trainer">
              Open trainer
            </Link>
          )}
        </div>
      </section>
    </>
  )
}
