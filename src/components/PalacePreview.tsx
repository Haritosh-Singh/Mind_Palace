import { useState, type FormEvent } from 'react'
import { ArrowLeftRight, Check, Pencil, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { keyName } from '../data/keyLayout'
import { blankRoom } from '../data/starter'
import { roomSchema, type GeneratedRoom, type StudyInput } from '../lib/ai/schema'
import { errorText, notify, selectPalace } from '../store/palaceStore'
import { difficulties, type Palace } from '../types'
import { addCopies } from '../utils/db'
import { Modal } from './Common'
import { Keyboard } from './Keyboard/Keyboard'

function draftPalace(input: StudyInput, rooms: GeneratedRoom[]): Palace {
  const subject = input.subject.trim()
  const exam = input.exam.trim()
  // addCopies assigns permanent IDs and timestamps in a single transaction on acceptance.
  return {
    name: (subject + ' · ' + exam).slice(0, 60).trim(),
    description: 'Generated study palace for ' + exam,
    subject, id: 'preview', createdAt: 0, updatedAt: 0,
    rooms: Object.fromEntries(rooms.map(({ code, title, concept, mnemonic, topic, difficulty }) => [
      code,
      {
        ...blankRoom(subject), id: code, code, title, formula: concept,
        mnemonic, shortNote: topic, tags: [topic], difficulty, history: [], createdAt: 0, updatedAt: 0,
      },
    ])),
  }
}

function EditRoom({ room, save, close }: {
  room: GeneratedRoom
  save: (value: GeneratedRoom) => void
  close: () => void
}) {
  const [value, setValue] = useState(room)
  const [error, setError] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    const result = roomSchema.safeParse(value)
    if (!result.success) return setError('Fill in every field before saving.')
    save(result.data)
    close()
  }

  return (
    <Modal title={'Edit key ' + keyName(room.code)} close={close}>
      <form className="form-grid" onSubmit={submit}>
        <label className="full">Title
          <input required data-initial-focus maxLength={120} value={value.title}
            onChange={(e) => setValue({ ...value, title: e.target.value })} />
        </label>
        <label className="full">Concept
          <textarea required maxLength={5000} rows={4} value={value.concept}
            onChange={(e) => setValue({ ...value, concept: e.target.value })} />
        </label>
        <label className="full">Mnemonic
          <textarea required maxLength={2000} value={value.mnemonic}
            onChange={(e) => setValue({ ...value, mnemonic: e.target.value })} />
        </label>
        <label>Topic
          <input required maxLength={500} value={value.topic}
            onChange={(e) => setValue({ ...value, topic: e.target.value })} />
        </label>
        <label>Difficulty
          <select value={value.difficulty}
            onChange={(e) => setValue({ ...value, difficulty: e.target.value as GeneratedRoom['difficulty'] })}>
            {difficulties.map((level) => <option key={level}>{level}</option>)}
          </select>
        </label>
        {error && <p role="alert" className="full">{error}</p>}
        <div className="actions full">
          <button type="button" className="button" onClick={close}>Cancel</button>
          <button className="primary">Save changes</button>
        </div>
      </form>
    </Modal>
  )
}

interface PreviewProps {
  input: StudyInput
  rooms: GeneratedRoom[]
  setRooms: (rooms: GeneratedRoom[]) => void
  destination: string | null
  regenerate: (code: string) => void
  back: () => void
  error: string
}

export function PalacePreview({ input, rooms, setRooms, destination, regenerate, back, error }: PreviewProps) {
  const [selected, setSelected] = useState(rooms[0].code)
  const [swapping, setSwapping] = useState(false)
  const [editing, setEditing] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const navigate = useNavigate()
  const palace = draftPalace(input, rooms)
  const room = rooms.find((item) => item.code === selected)

  function pick(code: string) {
    if (swapping) {
      setRooms(rooms.map((item) => {
        if (item.code === selected) return { ...item, code }
        if (item.code === code) return { ...item, code: selected }
        return item
      }))
      setSwapping(false)
    }
    setSelected(code)
  }

  async function accept() {
    if (saving) return
    setSaving(true)
    setSaveError('')
    try {
      const [added] = await addCopies([palace], true)
      selectPalace(added.id)
      notify('Palace saved · ' + rooms.length + (rooms.length === 1 ? ' key' : ' keys'))
      navigate('/trainer')
    } catch (err) {
      setSaveError(errorText(err))
      setSaving(false)
    }
  }

  return (
    <section className="card stack ai-preview">
      <div className="row wrap">
        <div>
          <h2>{palace.name}</h2>
          <p className="muted">{rooms.length} of 104 keys filled · Unsaved preview</p>
        </div>
        <button className="primary" onClick={accept} disabled={saving || swapping}>
          <Check /> {saving ? 'Saving…' : 'Accept all'}
        </button>
      </div>
      {saveError && <p role="alert">{saveError}</p>}
      <div className="row wrap">
        <p role="status" className={swapping ? 'accent' : 'muted'}>
          {swapping ? 'Select another key to swap with ' + keyName(selected) + ', or an empty key to move it.'
            : 'Select a key to check its concept and mnemonic.'}
        </p>
        {swapping && <button className="link" onClick={() => setSwapping(false)}>Cancel swap</button>}
      </div>
      <Keyboard palace={palace} selected={selected} onSelect={saving ? undefined : pick} />
      <div className="ai-room stack">
        <div className="row wrap">
          <select aria-label="Preview key" value={selected} onChange={(e) => pick(e.target.value)} disabled={saving}>
            {!room && <option value={selected}>{keyName(selected)} · Empty</option>}
            {rooms.map(({ code, title }) => <option key={code} value={code}>{keyName(code)} · {title}</option>)}
          </select>
          {room && !swapping && <div className="flex flex-wrap gap-2">
            <button className="button" disabled={saving} onClick={() => setEditing(true)}><Pencil /> Edit</button>
            <button className="button" disabled={saving} onClick={() => setSwapping(true)}><ArrowLeftRight /> Swap keys</button>
            <button className="button" disabled={saving} onClick={() => regenerate(selected)}><RefreshCw /> Regenerate</button>
          </div>}
        </div>
        {error && <p role="alert">{error}</p>}
        {room ? <div>
          <h3>{room.title}</h3>
          <p className="muted small">{room.topic} · {room.difficulty}</p>
          <div className="form-grid">
            <div><h4>Concept</h4><p>{room.concept}</p></div>
            <div><h4>Mnemonic</h4><p>{room.mnemonic}</p></div>
          </div>
        </div> : <p>Empty key. Choose a filled key and use Swap keys to move a concept here.</p>}
        {room && !swapping && destination && (
          <p className="small muted">Regenerating sends your notes, study details and card context to {destination}.</p>
        )}
      </div>
      <button className="link self-start" disabled={saving} onClick={() => setDiscard(true)}>Back to preferences</button>
      {editing && room && <EditRoom room={room} close={() => setEditing(false)}
        save={(updated) => setRooms(rooms.map((item) => item.code === selected ? updated : item))} />}
      {discard && <Modal title="Discard this preview?" close={() => setDiscard(false)}>
        <p>Your form and notes will stay available. You’ll lose this draft and any edits.</p>
        <div className="actions wrap">
          <button className="button" onClick={() => setDiscard(false)}>Keep preview</button>
          <button className="primary" onClick={back}>Discard preview</button>
        </div>
      </Modal>}
    </section>
  )
}
