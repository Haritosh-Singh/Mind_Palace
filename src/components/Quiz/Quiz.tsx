import { useState } from 'react'
import { Eye, RotateCcw, Trophy } from 'lucide-react'
import { Keyboard } from '../Keyboard/Keyboard'
import { Ratings, RoomDetails } from '../KeyRoom/KeyRoom'
import { KeyTile } from '../Common'
import { keyName } from '../../data/keyLayout'
import { rateRoom } from '../../utils/db'
import { errorText } from '../../store/palaceStore'
import { accuracy } from '../../utils/review'
import { ratings, type Palace, type Rating, type Room } from '../../types'

export function Quiz({
  palace,
  queue,
  finish,
  title,
  resume = [],
  save,
}: {
  resume?: Rating[]
  save?: (ratings:Rating[])=>void
  palace: Palace
  queue: Room[]
  finish: () => void
  title: string
}) {
  const [results, setResults] = useState<{ result: Rating }[]>(()=>resume.map(result=>({result})))
  const [revealed, reveal] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const index = results.length
  const room = queue[index]
  const correct = results.filter((r) => r.result === 'Remembered').length

  async function rate(result: Rating) {
    if (busy) return
    setBusy(true)
    try {
      await rateRoom(palace.id, room.code, result)
      setResults([...results, { result }])
      save?.([...results.map(item=>item.result),result])
      reveal(false)
      setError('')
      window.scrollTo(0, 0)
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }
  if (!room)
    return (
      <section className="card stack summary items-center">
        <Trophy size={44} className="accent" />
        <h1>Session complete</h1>
        <p>
          {palace.name} · {title}
        </p>
        <strong>{accuracy(results)}</strong>
        <p>
          {correct} of {queue.length} remembered
        </p>
        <div className="flex gap-3 flex-wrap justify-center">
          {ratings.map((r, i) => (
            <span key={r} className={'badge ' + ['red', 'yellow', 'green'][i]}>
              {r} · {results.filter((item) => item.result === r).length}
            </span>
          ))}
        </div>
        <button className="primary" onClick={finish}>
          <RotateCcw /> Back to {title.toLowerCase()}
        </button>
        <div className="w-full text-left">
          {queue.map((r, i) => (
            <div key={r.id} className="list-item">
              <KeyTile code={r.code} />
              <div className="grow">
                <h3>{r.title}</h3>
                <p>{r.formula}</p>
              </div>
              <span className="small">{results[i].result}</span>
            </div>
          ))}
        </div>
      </section>
    )

  return (
    <div className="session stack">
      <div className="row wrap">
        <h2>
          {palace.name} · {index + 1} / {queue.length}
        </h2>
        <div className="flex gap-4 items-center">
          <span className="muted small">
            Score {correct}/{index} · {accuracy(results)} accuracy
          </span>
          <button className="link" disabled={busy} onClick={finish}>
            End session
          </button>
        </div>
      </div>
      <div className="track">
        <span style={{ width: (index / queue.length) * 100 + '%' }} />
      </div>
      <section className="card">
        <div className="prompt">
          <KeyTile code={room.code} />
          <h2>What did you store on {keyName(room.code)}?</h2>
        </div>
        <Keyboard palace={palace} selected={room.code} hidden sync />
      </section>
      {revealed ? (
        <section className="card stack">
          <RoomDetails room={room} />
          <h3>How well did you remember?</h3>
          <Ratings rate={rate} disabled={busy} />
          {error && <p role="alert">{error}</p>}
        </section>
      ) : (
        <button className="primary self-center" onClick={() => reveal(true)}>
          <Eye /> Reveal answer
        </button>
      )}
    </div>
  )
}
