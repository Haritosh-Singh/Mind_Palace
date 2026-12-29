import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { Keyboard } from './Keyboard/Keyboard'
import { Legend } from './Keyboard/KeyFace'
import { keys } from '../data/keyLayout'
import type { Palace } from '../types'
import '../styles/print.css'

export function PrintSheet({ palace }: { palace: Palace }) {
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    function start() {
      flushSync(() => setPrinting(true))
    }
    function end() {
      setPrinting(false)
    }
    window.addEventListener('beforeprint', start)
    window.addEventListener('afterprint', end)
    return () => {
      window.removeEventListener('beforeprint', start)
      window.removeEventListener('afterprint', end)
    }
  }, [])
  if (!printing) return null
  return (
    <section className="sheet">
      <h1>{palace.name} · Revision sheet</h1>
      <Legend />
      <Keyboard palace={palace} />
      {keys
        .filter((key) => palace.rooms[key.code])
        .map((key) => {
          const room = palace.rooms[key.code]
          return (
            <article key={room.code}>
              <b>{key.name}</b>
              <div>
                <h3>{room.title}</h3>
                <p>{room.formula}</p>
                {room.shortNote && <p>{room.shortNote}</p>}
                {room.mnemonic && <p>Memory hook · {room.mnemonic}</p>}
              </div>
            </article>
          )
        })}
    </section>
  )
}
