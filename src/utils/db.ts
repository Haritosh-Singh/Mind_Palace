import type { Content, Palace, PalaceInfo, Rating } from '../types'
import { api, syncWorkspace, useAccount, upgrade } from '../services/account'
import { canCreateRoom } from '../services/entitlements'
import * as local from './localDb'

export const loadPalaces = local.loadPalaces
const offline = () => useAccount.getState().local

function checkCapacity(count: number) {
  const account = useAccount.getState().account
  if (account && !canCreateRoom(account.access, count)) {
    const message = 'You need more available rooms to save this selection.'
    upgrade(message)
    throw new Error(message)
  }
}
async function change(path: string, method: string, data?: unknown) {
  const response = await api<{ ids?: string[] }>(path, method, data)
  await syncWorkspace()
  return response
}
export async function createPalace(info: PalaceInfo) {
  if (offline()) return local.createPalace(info)
  const { ids } = await change('palaces', 'POST', info)
  return ids![0]
}
export async function renamePalace(id: string, info: PalaceInfo) {
  if (offline()) return local.renamePalace(id, info)
  await change('palaces/' + id, 'PATCH', info)
}
export async function removePalace(id: string) {
  if (offline()) return local.removePalace(id)
  await change('palaces/' + id, 'DELETE')
}
export async function addCopies(sources: Palace[], duplicate = false) {
  if (offline()) return local.addCopies(sources, duplicate)
  checkCapacity(sources.reduce((sum, p) => sum + Object.keys(p.rooms).length, 0))
  const { ids } = await change('palaces', 'POST', { sources, duplicate })
  return ids!.map((id) => ({ id }))
}
function currentRoom(palaceId: string, code: string) {
  return useAccount.getState().account?.palaces.find((p) => p.id === palaceId)?.rooms[code]
}
export async function saveRoom(palaceId: string, code: string, content: Content) {
  if (offline()) return local.saveRoom(palaceId, code, content)
  const room = currentRoom(palaceId, code)
  if (room) await change('rooms/' + room.id, 'PATCH', content)
  else {
    checkCapacity(1)
    await change('rooms', 'POST', { palaceId, code, content })
  }
}
export async function removeRoom(palaceId: string, code: string) {
  if (offline()) return local.removeRoom(palaceId, code)
  const room = currentRoom(palaceId, code)
  if (room) await change('rooms/' + room.id, 'DELETE')
}
export async function rateRoom(palaceId: string, code: string, rating: Rating) {
  if (offline()) return local.rateRoom(palaceId, code, rating)
  const room = currentRoom(palaceId, code)
  if (!room) throw new Error('This room no longer exists.')
  await change('rooms/' + room.id, 'PATCH', { rating })
}
