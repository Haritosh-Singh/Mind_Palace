import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'
import { KeyTile, PageTitle, PalacePicker } from '../components/Common'
import { RoomDetails } from '../components/KeyRoom/KeyRoom'
import { Keyboard } from '../components/Keyboard/Keyboard'
import { keys } from '../data/keyLayout'
import { openRoom, usePrefs, useUI } from '../store/palaceStore'
import type { Workspace } from '../types'

export function Walkthrough({ workspace }: { workspace: Workspace }) {
  const { palace } = workspace
  const position = usePrefs((s) => s.positions[palace.id] ?? 0)
  const paused = useUI((s) => Boolean(s.room || s.help || s.search))
  const [auto, setAuto] = useState(false)
  const item = keys[position]
  const room = palace.rooms[item.code]
  const last = position === keys.length - 1
  const move = useCallback(
    (i: number) => {
      usePrefs.setState((s) => ({ positions: { ...s.positions, [palace.id]: i } }))
    },
    [palace.id],
  )
  const jump = useCallback(
    (code: string) => {
      setAuto(false)
      move(keys.findIndex((k) => k.code === code))
    },
    [move],
  )
  useEffect(() => {
    if (!auto || paused || last) return
    const timer = window.setTimeout(() => {
      move(position + 1)
      if (position + 1 === keys.length - 1) setAuto(false)
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [auto, paused, last, position, move])

  return (
    <>
      <PageTitle
        title="Walkthrough"
        sub="Follow the keyboard in order. Your place is saved automatically."
      >
        <PalacePicker workspace={workspace} />
      </PageTitle>
      <section className="card stack">
        <div className="row wrap">
          <h2>
            {item.section} · {position + 1} / {keys.length}
          </h2>
          <button className="link" onClick={() => (last ? move(0) : setAuto(!auto))}>
            {last ? (
              <>
                <RotateCcw /> Restart
              </>
            ) : auto ? (
              <>
                <Pause /> Pause walkthrough
              </>
            ) : (
              <>
                <Play /> {position ? 'Resume' : 'Auto-play'} · 5s
              </>
            )}
          </button>
        </div>
        <div className="track">
          <span style={{ width: ((position + 1) / keys.length) * 100 + '%' }} />
        </div>
        <Keyboard palace={palace} selected={item.code} onSelect={jump} sync />
        <div className="row walkthrough-controls">
          <button
            className="button"
            aria-label="Previous"
            disabled={position === 0}
            onClick={() => {
              setAuto(false)
              move(position - 1)
            }}
          >
            <ChevronLeft /> <span>Previous</span>
          </button>
          <KeyTile code={item.code} />
          <button
            className="button"
            aria-label="Next"
            disabled={last}
            onClick={() => {
              setAuto(false)
              move(position + 1)
            }}
          >
            <span>Next</span> <ChevronRight />
          </button>
        </div>
      </section>
      <section className="card stack">
        {room ? <RoomDetails room={room} /> : <p className="muted">This key has no memory yet.</p>}
        <button
          className="button self-start"
          onClick={() => {
            setAuto(false)
            openRoom(item.code)
          }}
        >
          {room ? 'Open room' : 'Add room'}
        </button>
      </section>
    </>
  )
}
