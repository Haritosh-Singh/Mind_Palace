import { z } from 'zod'
import { keyByCode } from '../../data/keyLayout.ts'
import { difficulties } from '../../types.ts'

const field = (max: number) => z.string().trim().min(1).max(max)
export const roomSchema = z.strictObject({
  code: z.string().refine((code) => keyByCode.has(code)),
  title: field(120),
  concept: field(5000),
  mnemonic: field(2000),
  topic: field(500),
  difficulty: z.enum(difficulties),
})
export type GeneratedRoom = z.infer<typeof roomSchema>

export const contentTypes = ['Mixed', 'Formulas', 'Definitions', 'Facts'] as const
export const inputSchema = z.strictObject({
  exam: field(60),
  subject: field(60),
  notes: z.string().trim().max(30000),
  weakTopics: z.string().trim().max(1000),
  timeLeft: field(60),
  difficulty: z.enum(difficulties),
  contentType: z.enum(contentTypes),
  language: field(60),
  count: z.number().int().min(1).max(keyByCode.size),
})
export type StudyInput = z.infer<typeof inputSchema>

export function parseRooms(text: string, count: number, allowed: string[]) {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return { issue: 'Invalid JSON. Return only the complete JSON array without fences.' }
  }
  const schema = z.array(roomSchema).length(count).superRefine((rooms, ctx) => {
    const remaining = new Set(allowed)
    rooms.forEach(({ code }, index) => {
      if (!remaining.delete(code)) {
        ctx.addIssue({ code: 'custom', path: [index, 'code'], message: 'Duplicate or unavailable key' })
      }
    })
  })
  const result = schema.safeParse(value)
  if (result.success) return { rooms: result.data }
  // Never place untrusted values or free-form error messages into a system instruction.
  const issues = result.error.issues.slice(0, 12)
    .map(({ path, code }) => (path.join('.') || 'array') + ' (' + code + ')')
  return { issue: 'Check length, unique allowed codes and required fields. Errors at ' + issues.join(', ') }
}
