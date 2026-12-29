import { useState, type FormEvent } from 'react'
import {
  ArrowRight, Atom, BookOpen, Brain, Calculator, Check, Copy, Dna,
  FlaskConical, Landmark, Layers, Pencil, Plus, Trash2, type LucideIcon,
} from 'lucide-react'
import subjects from '../data/sampleSubjects.json'
import { Usage } from '../components/Usage'
import { Modal, PageTitle } from '../components/Common'
import { errorText, notify, selectPalace } from '../store/palaceStore'
import { addCopies, createPalace, removePalace, renamePalace } from '../utils/db'
import type { Palace, Workspace } from '../types'

const subjectIcons: Record<string, LucideIcon> = {
  Biology: Dna,
  Chemistry: FlaskConical,
  English: BookOpen,
  'General Knowledge': Landmark,
  Mathematics: Calculator,
  Physics: Atom,
  Reasoning: Brain,
}

function PalaceForm({
  workspace,
  old,
  close,
}: {
  workspace: Workspace
  old?: Palace
  close: () => void
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [subject, setSubject] = useState(
    old && subjects.includes(old.subject) ? old.subject : 'Custom Subject',
  )

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const name = String(data.get('name')).trim()
    const description = String(data.get('description')).trim()
    if (!name) return setError('Please enter a palace name.')
    if (workspace.palaces.some((p) => p.id !== old?.id && p.name.toLowerCase() === name.toLowerCase()))
      return setError('That name is already in use.')
    const info = {
      name,
      description,
      subject: subject === 'Custom Subject' ? String(data.get('custom')).trim() || name : subject,
    }
    setBusy(true)
    try {
      if (old) await renamePalace(old.id, info)
      else selectPalace(await createPalace(info))
      close()
      notify(old ? 'Palace updated' : 'Palace created')
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  return (
    <Modal title={old ? 'Edit palace' : 'New palace'} close={close}>
      <form className="stack" onSubmit={submit}>
        <label>
          Palace name
          <input
            name="name"
            required
            maxLength={60}
            placeholder="e.g. JEE revision"
            defaultValue={old?.name}
          />
        </label>
        <label>
          Subject
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {subject === 'Custom Subject' && (
          <label>
            Custom subject
            <input
              name="custom"
              maxLength={60}
              defaultValue={old?.subject}
              placeholder="Defaults to palace name"
            />
          </label>
        )}
        <label>
          Description
          <textarea name="description" maxLength={500} defaultValue={old?.description} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {old ? 'Save changes' : 'Create palace'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function Palaces({ workspace }: { workspace: Workspace }) {
  const [edit, setEdit] = useState<Palace | 'new'>()
  async function duplicate(p: Palace) {
    try {
      const [copy] = await addCopies([p], true)
      selectPalace(copy.id)
      notify('Copied rooms with fresh review progress')
    } catch (err) {
      notify(errorText(err))
    }
  }
  async function remove(p: Palace) {
    if (!confirm('Delete “' + p.name + '” and all its rooms and reviews?')) return
    try {
      await removePalace(p.id)
      if (workspace.palace.id === p.id)
        selectPalace(workspace.palaces.find((other) => other.id !== p.id)!.id)
      notify('Palace deleted')
    } catch (err) {
      notify(errorText(err))
    }
  }
  return (
    <>
      <PageTitle title="My palaces" sub="Each palace has its own keyboard and review history.">
        <button className="primary" onClick={() => setEdit('new')}>
          <Plus />
          New palace
        </button>
      </PageTitle>
      <Usage />
      <div className="palace-grid">
        {workspace.palaces.map((p) => {
          const active = p.id === workspace.palace.id
          const Icon = Object.hasOwn(subjectIcons, p.subject) ? subjectIcons[p.subject] : Layers
          const filled = Object.keys(p.rooms).length
          const subtitle = p.description || (p.subject !== p.name ? p.subject : '')
          return (
            <article className={'card stack palace' + (active ? ' current' : '')} key={p.id}>
              <div className="palace-heading grow">
                <div className="mode-icon"><Icon size={21} /></div>
                <div>
                  <h2>{p.name}</h2>
                  {subtitle && <p className="small muted">{subtitle}</p>}
                </div>
              </div>
              <div className="palace-progress">
                <span className="small muted">
                  <b className="font-mono">{filled}</b> / <span className="font-mono">104</span> keys filled
                </span>
                <div className="track">
                  <span style={{ width: (filled / 104) * 100 + '%' }} />
                </div>
              </div>
              <div className="row palace-actions">
                <button className="link" disabled={active} onClick={() => selectPalace(p.id)}>
                  {active ? (
                    <>
                      <Check />
                      Active
                    </>
                  ) : (
                    <>
                      Switch palace <ArrowRight />
                    </>
                  )}
                </button>
                <div className="flex">
                  <button
                    className="icon"
                    aria-label="Edit palace"
                    title="Edit palace"
                    onClick={() => setEdit(p)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon"
                    aria-label="Duplicate palace"
                    title="Duplicate without reviews"
                    onClick={() => duplicate(p)}
                  >
                    <Copy />
                  </button>
                  <button
                    className="icon danger"
                    aria-label="Delete palace"
                    title="Delete palace"
                    onClick={() => remove(p)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {edit && (
        <PalaceForm
          workspace={workspace}
          old={edit === 'new' ? undefined : edit}
          close={() => setEdit(undefined)}
        />
      )}
    </>
  )
}
