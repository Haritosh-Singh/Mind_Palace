import { useState } from 'react'
import { CheckCircle, Pencil, Brain, X } from 'lucide-react'
import { keyName } from '../../src/data/keyLayout'
import { blankRoom } from '../../src/data/starter'
import { levels, ratings, type Palace, type Content } from '../../src/types'
import { rateRoom, saveRoom } from '../../src/utils/db'
import { errorText } from '../../src/store/palaceStore'
import { Button } from './ui/button'
const fields = {
  title: 'Title',
  formula: 'Formula / concept',
  shortNote: 'Short note',
  mnemonic: 'Mnemonic hook',
}
export function KeyDetailPanel({
  palace,
  code,
  close,
}: {
  palace: Palace
  code: string
  close: () => void
}) {
  const room = palace.rooms[code]
  const [mode, setMode] = useState(room ? 'read' : 'edit')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function write(request: Promise<unknown>) {
    setBusy(true)
    try {
      await request
      setError('')
      setMode('read')
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <aside aria-label="Key details" className="detail">
      <div className="flex items-center justify-between">
        <b className="rounded-md border bg-secondary px-4 py-2 font-mono text-lg">
          {keyName(code)}
        </b>
        <button
          autoFocus
          className="tool"
          onClick={close}
          aria-label="Close details"
        >
          <X />
        </button>
      </div>
      {mode === 'edit' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const content = {
              ...(room || blankRoom(palace.subject)),
              ...Object.fromEntries(new FormData(e.currentTarget)),
            } as Content
            void write(saveRoom(palace.id, code, content))
          }}
        >
          {Object.entries(fields).map(([key, name]) => (
            <label key={key}>
              {name}
              <textarea
                rows={key === 'title' ? 1 : 3}
                required={key === 'title'}
                name={key}
                defaultValue={room?.[key as keyof typeof fields]}
              />
            </label>
          ))}
          <label>
            Mastery status
            <select name="mastery" defaultValue={room?.mastery || 'Learning'}>
              {levels.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <Button disabled={busy}>Save</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => (room ? setMode('read') : close())}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        room && (
          <>
            <h2 className="text-2xl font-semibold">{room.title}</h2>
            {mode === 'practice' ? (
              <>
                <p>Recall the formula or concept for this key.</p>
                <Button onClick={() => setMode('answer')}>Reveal answer</Button>
              </>
            ) : (
              <>
                <div
                  data-status={room.mastery}
                  className="flex items-center gap-2 text-sm"
                >
                  <i className="dot" />
                  {room.mastery}
                </div>
                {Object.entries(fields)
                  .slice(1)
                  .map(([key, label]) => (
                    <div key={key}>
                      <div className="eyebrow mb-2">{label}</div>
                      <p
                        className={
                          key === 'formula'
                            ? 'rounded-md bg-secondary p-3 font-mono'
                            : ''
                        }
                      >
                        {room[key as keyof typeof fields] || '—'}
                      </p>
                    </div>
                  ))}
                {room.explanation && <p>{room.explanation}</p>}
                {room.image && <img src={room.image} alt="Memory cue" />}
                {mode === 'answer' ? (
                  <div className="flex flex-wrap gap-2">
                    {ratings.map((r) => (
                      <Button
                        disabled={busy}
                        key={r}
                        variant="outline"
                        size="sm"
                        onClick={() => write(rateRoom(palace.id, code, r))}
                      >
                        {r}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="flex gap-3">
                      <Button variant="outline" onClick={() => setMode('edit')}>
                        <Pencil />
                        Edit
                      </Button>
                      <Button onClick={() => setMode('practice')}>
                        <Brain />
                        Practice
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      disabled={busy || room.mastery === 'Mastered'}
                      onClick={() =>
                        write(
                          saveRoom(palace.id, code, {
                            ...room,
                            mastery: 'Mastered',
                          }),
                        )
                      }
                    >
                      <CheckCircle />
                      {room.mastery === 'Mastered'
                        ? 'Mastered'
                        : 'Mark as mastered'}
                    </Button>
                  </>
                )}
              </>
            )}
          </>
        )
      )}
      {error && <p role="alert">{error}</p>}
    </aside>
  )
}
