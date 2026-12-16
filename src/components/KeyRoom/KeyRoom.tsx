import { dateTime } from '../../utils/format'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react'
import { type Palace, type Room, ratings, type Rating } from '../../types'
import { keys, keyName } from '../../data/keyLayout'
import { errorText, openRoom, notify } from '../../store/palaceStore'
import { rateRoom, removeRoom } from '../../utils/db'
import { dueAt } from '../../utils/review'
import { Badge, KeyTile, Modal } from '../Common'
import { RoomForm } from './RoomForm'

export function RoomDetails({ room }: { room: Room }) {
  return (
    <div className="stack details">
      <div className="row wrap">
        <h2>{room.title}</h2>
        <Badge room={room} />
      </div>
      <p className="muted">
        {room.subject} · {room.difficulty}
      </p>
      <div className="formula">{room.formula}</div>
      {room.image && <img src={room.image} alt={room.title + ' visual aid'} />}
      {room.explanation && (
        <div>
          <h3>Explanation</h3>
          <p>{room.explanation}</p>
        </div>
      )}
      {room.shortNote && (
        <div>
          <h3>Revision note</h3>
          <p>{room.shortNote}</p>
        </div>
      )}
      {room.mnemonic && (
        <div>
          <h3>Memory hook</h3>
          <p>{room.mnemonic}</p>
        </div>
      )}
      {!!room.tags.length && (
        <div className="flex flex-wrap gap-2">
          {room.tags.map((t) => (
            <span className="badge gray" key={t}>
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function Ratings({ rate, disabled }: { rate: (rating: Rating) => void; disabled: boolean }) {
  return (
    <div className="ratings">
      {ratings.map((r, i) => (
        <button
          key={r}
          disabled={disabled}
          className={['red', 'yellow', 'green'][i]}
          onClick={() => rate(r)}
        >
          {r}
        </button>
      ))}
    </div>
  )
}

export function KeyRoom({ code, palace }: { code: string; palace: Palace }) {
  const room = palace.rooms[code]
  const [editing, setEditing] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const index = keys.findIndex((k) => k.code === code)
  function change(next = '') {
    if (!dirty || confirm('Discard unsaved room changes?')) openRoom(next)
  }

  async function update(result?: Rating) {
    if (!result && !confirm('Delete this room and all its reviews?')) return
    setBusy(true)
    try {
      if (result) await rateRoom(palace.id, code, result)
      else await removeRoom(palace.id, code)
      notify(result ? 'Review recorded' : 'Room deleted')
      openRoom('')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      close={() => change()}
      title={
        <>
          <KeyTile code={code} /> {room ? (editing ? 'Edit room' : 'Key room') : 'Add room'}{' '}
        </>
      }
    >
      <div className="row room-nav">
        <button className="link" disabled={index === 0} onClick={() => change(keys[index - 1].code)}>
          <ChevronLeft /> Previous
        </button>
        <span>
          {palace.name} · {keyName(code)}
        </span>
        <button
          className="link"
          disabled={index === keys.length - 1}
          onClick={() => change(keys[index + 1].code)}
        >
          Next <ChevronRight />
        </button>
      </div>
      {!room || editing ? (
        <RoomForm palace={palace} code={code} dirty={() => setDirty(true)} done={() => openRoom('')} />
      ) : (
        <div className="stack">
          <RoomDetails room={room} />
          <div className="muted small">
            <p>
              {room.history.length} reviews ·{' '}
              {room.history.filter((r) => r.result === 'Remembered').length} remembered ·{' '}
              {room.history.filter((r) => r.result === 'Forgot').length} forgotten
            </p>
            <p>
              Last reviewed {dateTime(room.history.at(-1)?.reviewedAt)} · Next review{' '}
              {dateTime(dueAt(room))}
            </p>
          </div>
          <h3>How well did you recall this?</h3>
          <Ratings disabled={busy} rate={update} />
          {error && <p role="alert">{error}</p>}
          <div className="row actions">
            <button className="link danger" disabled={busy} onClick={() => update()}>
              <Trash2 /> Delete
            </button>
            <button className="button" disabled={busy} onClick={() => setEditing(true)}>
              <Pencil /> Edit room
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
