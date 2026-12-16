import { useState } from 'react'
import { keyName } from '../data/keyLayout'
import { openRoom, selectPalace, useUI } from '../store/palaceStore'
import type { Workspace } from '../types'
import { Empty, KeyTile, Modal } from './Common'

export function SearchRooms({ workspace }: { workspace: Workspace }) {
  const [query, setQuery] = useState('')
  const close = () => useUI.setState({ search: false })
  const matches = workspace.palaces
    .flatMap((p) => Object.values(p.rooms).map((room) => ({ p, room })))
    .filter(({ room, p }) =>
      [
        keyName(room.code),
        p.name,
        room.subject,
        room.title,
        room.formula,
        room.explanation,
        room.shortNote,
        room.mnemonic,
        ...room.tags,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
    )
  return (
    <Modal title="Search rooms" close={close}>
      <input
        data-initial-focus
        aria-label="Search"
        placeholder="Search keys, concepts or tags"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {matches.length === 0 && <Empty>No matching rooms</Empty>}
      {matches.map(({ p, room }) => (
        <button
          key={room.id}
          className="list-item"
          onClick={() => {
            close()
            selectPalace(p.id)
            openRoom(room.code)
          }}
        >
          <KeyTile code={room.code} />
          <div>
            <h3>{room.title}</h3>
            <p>{p.name}</p>
          </div>
        </button>
      ))}
    </Modal>
  )
}
