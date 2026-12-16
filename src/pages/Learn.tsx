import { Link } from 'react-router-dom'
import { Route } from 'lucide-react'
import type { Workspace } from '../types'
import { Badge, Empty, KeyTile, PageTitle, PalacePicker } from '../components/Common'
import { KeyboardCard } from '../components/Keyboard/KeyboardCard'
import { openRoom, usePrefs } from '../store/palaceStore'
import { keyByCode, keys } from '../data/keyLayout'
import { useEffect } from 'react'

export function Learn({ workspace }: { workspace: Workspace }) {
  const { palace } = workspace
  const physical = usePrefs((s) => s.physical)
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('key')
    if (code && keyByCode.has(code)) {
      if (window.location.pathname === '/study/index.html') {
        history.replaceState(history.state, '', `/keyboard-trainer?key=${code}`)
      }
      openRoom(code)
    }
  }, [])
  return (
    <>
      <PageTitle
        title="Keyboard trainer"
        sub={(physical ? 'Press or select' : 'Select') + ' a key to open its room.'}
      >
        <div className="flex flex-wrap gap-3">
          <PalacePicker workspace={workspace} />
          <Link className="button" to="/walkthrough">
            <Route /> Walkthrough
          </Link>
        </div>
      </PageTitle>
      <KeyboardCard
        palace={palace}
        title={Object.keys(palace.rooms).length + ' of 104 keys filled'}
      />
      <section className="card">
        <h2>Saved rooms</h2>
        {!Object.keys(palace.rooms).length && (
          <Empty>Add your first memory by selecting any key above.</Empty>
        )}
        {keys
          .map((k) => palace.rooms[k.code])
          .filter(Boolean)
          .map((room) => (
            <button className="list-item" key={room.code} onClick={() => openRoom(room.code)}>
              <KeyTile code={room.code} />
              <div className="grow">
                <h3>{room.title}</h3>
                <p>{room.formula}</p>
              </div>
              <Badge room={room} />
            </button>
          ))}
      </section>
    </>
  )
}
