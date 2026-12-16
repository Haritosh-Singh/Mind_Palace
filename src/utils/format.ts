import type { Room } from '../types'
export function tone(room?: Room) {
  return room?.mastery === 'Mastered'
    ? 'green'
    : room?.mastery === 'Learning'
      ? 'yellow'
      : room
        ? 'red'
        : 'gray'
}
export function dateTime(value?: number) {
  return value
    ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    : 'Never'
}
