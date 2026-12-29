import { useState } from 'react'
import { TimerReset } from 'lucide-react'
import { useStudySession } from '../hooks/useStudySession'
import { Quiz } from '../components/Quiz/Quiz'
import { Badge, Empty, KeyTile, PageTitle, PalacePicker } from '../components/Common'
import { reviewQueues } from '../hooks/useSpacedRepetition'
import { openRoom } from '../store/palaceStore'
import { dateTime } from '../utils/format'
import { dueAt } from '../utils/review'
import type { Workspace } from '../types'

export function Reviews({ workspace, now }: { workspace: Workspace; now: number }) {
  const {queue,setQueue,resume,save}=useStudySession(workspace.palace,'reviews')
  const { palace } = workspace
  const { ready, groups } = reviewQueues(palace, now)
  const [tab, setTab] = useState<keyof typeof groups>(groups.Overdue.length ? 'Overdue' : 'Due today')
  if (queue.length)
    return <Quiz save={save} resume={resume} title="Spaced repetition" palace={palace} queue={queue} finish={() => setQueue([])} />
  return (
    <>
      <PageTitle
        title="Spaced repetition"
        sub="Review due keys first. Your ratings set the next interval."
      >
        <PalacePicker workspace={workspace} />
      </PageTitle>
      <div className="metrics">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((name) => (
          <button
            className="card stat"
            key={name}
            aria-pressed={name === tab}
            onClick={() => setTab(name)}
          >
            {name}
            <strong>{groups[name].length}</strong>
          </button>
        ))}
      </div>
      <section className="card">
        <div className="row wrap">
          <h2>{tab}</h2>
          <button disabled={!ready.length} className="primary" onClick={() => setQueue(ready)}>
            <TimerReset />
            {ready.length ? 'Review now · ' + ready.length : 'All caught up'}
          </button>
        </div>
        {!groups[tab].length && <Empty>No keys in this group.</Empty>}
        {groups[tab].map((room) => (
          <button className="list-item" key={room.id} onClick={() => openRoom(room.code)}>
            <KeyTile code={room.code} />
            <div className="grow">
              <h3>{room.title}</h3>
              <p>{room.history.length ? 'Due ' + dateTime(dueAt(room)) : 'New · Ready to review'}</p>
            </div>
            <Badge room={room} />
          </button>
        ))}
      </section>
    </>
  )
}
