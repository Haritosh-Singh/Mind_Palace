import { useState, type FormEvent } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { difficulties, levels, type Content, type Palace } from '../../types'
import { blankRoom } from '../../data/starter'
import { saveRoom } from '../../utils/db'
import { errorText, notify } from '../../store/palaceStore'

async function readImage(file: File) {
  if (
    !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) ||
    file.size > 2_000_000
  )
    throw new Error('Choose a PNG, JPEG, WebP or GIF under 2 MB.')
  const image = await createImageBitmap(file).catch(() => {
    throw new Error('This image could not be read.')
  })
  image.close()
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not load the image.'))
    reader.readAsDataURL(file)
  })
}

export function RoomForm({
  palace,
  code,
  done,
  dirty,
}: {
  palace: Palace
  code: string
  done: () => void
  dirty: () => void
}) {
  const old = palace.rooms[code]
  const initial = old ?? blankRoom(palace.subject)
  const [image, setImage] = useState(initial.image)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) ?? '').trim()
    const content: Content = {
      title: field('title'),
      subject: field('subject'),
      formula: field('formula'),
      explanation: field('explanation'),
      shortNote: field('shortNote'),
      mnemonic: field('mnemonic'),
      image,
      tags: [
        ...new Set(
          field('tags')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        ),
      ],
      difficulty: field('difficulty') as Content['difficulty'],
      mastery: field('mastery') as Content['mastery'],
    }
    if (!content.title || !content.formula || !content.subject)
      return setError('Enter a title, subject and formula or concept.')
    setBusy(true)
    try {
      await saveRoom(palace.id, code, content)
      notify('Room saved')
      done()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} onChange={dirty}>
      <div className="form-grid">
        <label>
          Title
          <input
            required
            maxLength={120}
            name="title"
            defaultValue={initial.title}
            placeholder="Quadratic formula"
          />
        </label>
        <label>
          Subject
          <input required maxLength={60} name="subject" defaultValue={initial.subject} />
        </label>
        <label className="full">
          Formula or concept
          <textarea
            required
            name="formula"
            maxLength={5000}
            placeholder="Enter the answer you want to recall"
            defaultValue={initial.formula}
          />
        </label>
        <label className="full">
          Explanation
          <textarea name="explanation" maxLength={10000} defaultValue={initial.explanation} />
        </label>
        <label>
          Short revision note
          <textarea name="shortNote" maxLength={2000} defaultValue={initial.shortNote} />
        </label>
        <label>
          Memory hook
          <textarea name="mnemonic" maxLength={2000} defaultValue={initial.mnemonic} />
        </label>
        <label>
          Difficulty
          <select name="difficulty" defaultValue={initial.difficulty}>
            {difficulties.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Mastery
          <select name="mastery" defaultValue={initial.mastery}>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label>
          Tags
          <input
            name="tags"
            maxLength={500}
            defaultValue={initial.tags.join(', ')}
            placeholder="Separate with commas"
          />
        </label>
        {image ? (
          <div className="flex gap-3 items-center">
            <img className="thumb" src={image} alt="Memory hook" />
            <button
              type="button"
              className="icon"
              aria-label="Remove image"
              onClick={() => {
                setImage('')
                dirty()
              }}
            >
              <X />
            </button>
          </div>
        ) : (
          <label>
            Image (optional)
            <span className="button relative">
              <ImagePlus /> Add image
              <input
                className="file"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  setBusy(true)
                  setError('')
                  try {
                    setImage(await readImage(file))
                  } catch (err) {
                    setError(errorText(err))
                  }
                  setBusy(false)
                }}
              />
            </span>
          </label>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={busy}>
          Save changes
        </button>
      </div>
    </form>
  )
}
