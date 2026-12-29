import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Zap } from 'lucide-react'
import { KeyboardArt } from '../../dashboard/components/palace'
import { PageTitle, PalacePicker } from '../components/Common'
import { useStudySession } from '../hooks/useStudySession'
import { Quiz } from '../components/Quiz/Quiz'
import { difficulties, type Room, type Workspace } from '../types'

function sample(rooms: Room[], count: number) {
  const queue = [...rooms]
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = queue[j]
    queue[j] = queue[i]
    queue[i] = temp
  }
  return queue.slice(0, count)
}

export function QuizPage({ workspace }: { workspace: Workspace }) {
  const {queue,setQueue,resume,save}=useStudySession(workspace.palace,'quiz')
  const [difficulty, setDifficulty] = useState('All levels')
  const [length, setLength] = useState(5)
  const rooms = Object.values(workspace.palace.rooms)
  const pool = rooms.filter((r) => difficulty === 'All levels' || r.difficulty === difficulty)
  const count = Math.min(length, pool.length)
  if (queue.length)
    return <Quiz save={save} resume={resume} palace={workspace.palace} title="Quiz mode" queue={queue} finish={() => setQueue([])} />
  return (
    <>
      <PageTitle title="Quiz mode" sub="Test yourself on a random selection of keys." />
      <section className="card practice-setup">
        <KeyboardArt />
        <div className="stack">
          <div className="row">
            <div className="mode-icon"><Zap size={22} /></div>
            <h2>Set up your quiz</h2>
          </div>
          <label className="w-full">
            Palace
            <PalacePicker workspace={workspace} />
          </label>
          <div className="form-grid w-full">
            <label>
              Difficulty
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                <option>All levels</option>
                {difficulties.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label>
              Quiz length
              <select value={count} disabled={!count} onChange={(e) => setLength(Number(e.target.value))}>
                {Array.from({ length: pool.length }, (_, i) => (
                  <option value={i + 1} key={i}>
                    {i + 1} {i === 0 ? 'key' : 'keys'}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {count ? (
            <>
              <p className="muted">{pool.length} available. Each “Remembered” answer earns one point.</p>
              <button className="primary" onClick={() => setQueue(sample(pool, count))}>
                <Play /> Start quiz
              </button>
            </>
          ) : (
            <p>
              No matching rooms.{' '}
              {rooms.length ? (
                'Try another difficulty.'
              ) : (
                <Link className="link" to="/trainer">
                  Add a room
                </Link>
              )}
            </p>
          )}
        </div>
      </section>
    </>
  )
}
