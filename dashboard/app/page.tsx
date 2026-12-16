'use client'
import { useEffect, useState, useRef } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTheme } from 'next-themes'
import { X } from 'lucide-react'
import { loadPalaces } from '../../src/utils/db'
import { dueAt, streak } from '../../src/utils/review'
import { keyByCode, keyName } from '../../src/data/keyLayout'
import { useClock } from '../../src/hooks/useSpacedRepetition'
import { usePrefs, selectPalace } from '../../src/store/palaceStore'
import { Sidebar, Topbar, ThemeChoice, study } from '../components/navigation'
import { PalaceHeader, PracticeModes } from '../components/palace'
import { KeyboardOverview, type Preview } from '../components/keyboard'
export default function Dashboard() {
  const palaces = useLiveQuery(() => loadPalaces().catch(() => null))
  const { active, physical } = usePrefs()
  const palace =
    palaces?.find((p) => p.id === active) ??
    palaces?.find((p) => p.name === 'Mathematics') ??
    palaces?.[0]
  const now = useClock(palace)
  const { resolvedTheme } = useTheme()
  const [collapsed, collapse] = useState(false),
    [full, expand] = useState(false),
    [preview, setPreview] = useState<Preview>(null),
    [modal, show] = useState(''),
    [query, search] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  function toggleFullscreen() {
    setPreview(null)
    expand(!full)
    requestAnimationFrame(() => document.getElementById('fullscreen')?.focus())
  }
  useEffect(() => {
    if (palace && palace.id !== active) selectPalace(palace.id)
  }, [palace, active])
  useEffect(() => {
    if (resolvedTheme) usePrefs.setState({ dark: resolvedTheme === 'dark' })
  }, [resolvedTheme])
  useEffect(() => {
    const hash = location.hash.slice(2)
    if (
      [
        'trainer',
        'palaces',
        'recall',
        'reviews',
        'walkthrough',
        'quiz',
        'settings',
        'progress',
      ].includes(hash)
    )
      location.replace(study(hash))
  }, [])
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal()
      dialog.current?.querySelector('input')?.focus()
    } else dialog.current?.close()
  }, [modal])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal || e.isComposing || e.repeat) return
      if (e.key === 'Escape') {
        if (preview) {
          if (document.activeElement?.id === 'trainer-link')
            document
              .getElementById('cap-' + preview.code)
              ?.focus({ preventScroll: true })
          setPreview(null)
        } else if (full) toggleFullscreen()
        return
      }
      const target = e.target as HTMLElement
      if (target.closest('input,textarea,select,[contenteditable]')) return
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyK') {
        e.preventDefault()
        setPreview(null)
        show('Search rooms')
        return
      }
      if (
        !physical ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        ['Tab', 'Shift', 'Control', 'Meta', 'Alt'].includes(e.key) ||
        !keyByCode.has(e.code)
      )
        return
      if (target.closest('button,a') && ['Enter', ' '].includes(e.key)) return
      e.preventDefault()
      setPreview({ code: e.code, source: 'physical' })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => {
    if (!preview || preview.source === 'hover') return
    const key = document.getElementById('cap-' + preview.code)
    const card = document.getElementById('concept-preview')
    if (!key || !card) return
    if (preview.source === 'physical') {
      key.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    if (matchMedia('(max-width: 767px)').matches) {
      const board = key.closest('.scroll')!
      const overlap =
        board.getBoundingClientRect().bottom +
        card.offsetHeight +
        20 -
        innerHeight
      if (overlap > 0 && !full) window.scrollBy(0, overlap)
    } else {
      card.scrollIntoView({ block: 'nearest' })
    }
  }, [preview, full])
  if (!palaces || !palace)
    return (
      <p className="p-8 text-muted-foreground">
        {palaces === undefined
          ? 'Opening your palaces…'
          : 'Allow browser storage and reload to open your palaces.'}
      </p>
    )
  const due = Object.values(palace.rooms).filter((r) => dueAt(r) <= now).length
  const days = streak(
    palaces.flatMap((p) => Object.values(p.rooms).flatMap((r) => r.history)),
    now,
  )
  const results = palaces.flatMap((p) =>
    Object.values(p.rooms)
      .filter((r) =>
        [
          keyName(r.code),
          r.title,
          r.formula,
          r.shortNote,
          r.mnemonic,
          ...r.tags,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
      .map((room) => ({ p, room })),
  )
  const side = { due, help: () => show('Help & shortcuts') }
  return (
    <div className="flex">
      <aside inert={full} className={collapsed ? 'rail compact' : 'rail'}>
        <Sidebar {...side} />
      </aside>
      <div className="min-w-0 flex-1" inert={full}>
        <Topbar
          days={days}
          toggle={() =>
            matchMedia('(max-width:1023px)').matches
              ? show('Navigation')
              : collapse(!collapsed)
          }
          search={() => show('Search rooms')}
        />
        {!full && (
          <main>
            <PalaceHeader palace={palace} palaces={palaces} due={due} />
            <KeyboardOverview
              palace={palace}
              preview={preview}
              setPreview={setPreview}
              full={full}
              expand={toggleFullscreen}
            />
            <PracticeModes due={due} />
          </main>
        )}
      </div>
      {full && (
        <KeyboardOverview
          palace={palace}
          preview={preview}
          setPreview={setPreview}
          full
          expand={toggleFullscreen}
        />
      )}
      <dialog
        ref={dialog}
        className={modal === 'Navigation' ? 'drawer' : ''}
        aria-label={modal || 'Dashboard tools'}
        onClose={() => {
          show('')
          search('')
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
      >
        {modal === 'Navigation' ? (
          <Sidebar {...side} close={() => dialog.current?.close()} />
        ) : (
          <div className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{modal}</h2>
              <button
                className="tool"
                aria-label="Close"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </button>
            </div>
            {modal === 'Search rooms' ? (
              <>
                <input
                  aria-label="Search all rooms"
                  placeholder="Search rooms..."
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {!results.length && <p>No matching rooms</p>}
                {results.map(({ p, room }) => (
                  <button
                    className="flex w-full items-center gap-3 rounded-md p-3 text-left hover:bg-secondary"
                    key={room.id}
                    onClick={() => {
                      dialog.current?.close()
                      selectPalace(p.id)
                      setPreview({ code: room.code, source: 'physical' })
                    }}
                  >
                    <b className="font-mono">{keyName(room.code)}</b>
                    {room.title}
                    <small className="ml-auto text-muted-foreground">
                      {p.name}
                    </small>
                  </button>
                ))}
              </>
            ) : (
              <div className="flex flex-col gap-4 text-sm">
                <p>
                  Hover or press a key to preview its concept. Use Tab or the
                  arrows to move between keys and Esc to hide the preview.
                </p>
                <p>
                  Click a key or press Enter to reveal its Keyboard Trainer
                  link. Add and edit concepts there. Ctrl K or ⌘ K searches all
                  palaces.
                </p>
                <h3 className="eyebrow">Theme</h3>
                <ThemeChoice />
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}
