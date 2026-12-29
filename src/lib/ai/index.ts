import { keyLayout } from '../../data/keyLayout.ts'
import type { AIConfig } from './config.ts'
import { buildPrompt, type Batch } from './prompt.ts'
import { GeneratorError, request } from './providers.ts'
import { inputSchema, parseRooms, type GeneratedRoom, type StudyInput } from './schema.ts'

export { GeneratorError }
export type { GeneratedRoom, StudyInput }

interface Options {
  signal?: AbortSignal
  onProgress?: (message: string) => void
  regenerate?: { code: string; rooms: GeneratedRoom[] }
}

// Cover the alphabet first, then work across the remaining rows in physical order.
export const placementOrder = [...keyLayout].sort((a, b) =>
  Number(b.code.startsWith('Key')) - Number(a.code.startsWith('Key')) || a.y - b.y || a.x - b.x,
)
const codes = placementOrder.map((key) => key.code)
const batchSize = 26

export function createGenerator(config: AIConfig) {
  return {
    async generatePalace(input: StudyInput, options: Options = {}) {
      const parsed = inputSchema.safeParse(input)
      if (!parsed.success) throw new GeneratorError('Check your exam details and number of keys.')
      const { signal = new AbortController().signal, regenerate, onProgress } = options
      const replace = regenerate?.rooms.find((room) => room.code === regenerate.code)
      if (regenerate && !replace) throw new GeneratorError('Choose a filled key to regenerate.')
      const total = replace ? 1 : input.count
      const rooms: GeneratedRoom[] = []

      while (rooms.length < total) {
        const start = rooms.length
        const count = Math.min(batchSize, total - start)
        const batch: Batch = {
          count,
          allowed: replace ? [replace.code] : codes.slice(start, start + batchSize),
          previous: regenerate ? regenerate.rooms.filter((room) => room !== replace) : rooms,
          replace,
        }
        onProgress?.(replace
          ? 'Regenerating key'
          : `Generating keys ${start + 1}–${start + count} of ${total}`)
        const prompt = buildPrompt(parsed.data, batch)
        const answer = await request(config, prompt, signal)
        let result = parseRooms(answer, count, batch.allowed)
        if (!result.rooms) {
          onProgress?.('Repairing the response…')
          const repair = buildPrompt(parsed.data, batch, { issue: result.issue, answer: answer.slice(0, 48000) })
          result = parseRooms(await request(config, repair, signal), count, batch.allowed)
        }
        if (!result.rooms) {
          throw new GeneratorError('The model returned invalid rooms twice. Try another model or fewer keys.')
        }
        rooms.push(...result.rooms)
      }
      return rooms
    },
  }
}
