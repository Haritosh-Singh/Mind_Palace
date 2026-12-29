import { z } from 'zod'
import { ApiError, transaction } from './db.ts'
import { reserveAI, finishAI } from './access.ts'
import type { Identity } from './auth.ts'
import { inputSchema, roomSchema } from '../../src/lib/ai/schema.ts'
import { createGenerator, GeneratorError } from '../../src/lib/ai/index.ts'

const schema = z.strictObject({
  requestId: z.uuid(),
  input: inputSchema,
  config: z.strictObject({
    provider: z.enum(['openai', 'anthropic', 'gemini']),
    apiKey: z.string().trim().min(1).max(4096),
    model: z.string().trim().min(1).max(160),
    endpoint: z.literal(''),
  }),
  regenerate: z.strictObject({ code: z.string(), rooms: z.array(roomSchema).max(104) }).optional(),
})

export async function generate(user: Identity, body: unknown, signal: AbortSignal) {
  const { config, input, regenerate, requestId } = schema.parse(body)
  await transaction(user.id, async (sql) => {
    await reserveAI(sql, user.id, requestId, config.provider)
  })
  let success = false
  try {
    const rooms = await createGenerator(config).generatePalace(input, {
      regenerate,
      signal: AbortSignal.any([signal, AbortSignal.timeout(160000)]),
    })
    success = true
    return { rooms }
  } catch (error) {
    throw new ApiError(
      502,
      error instanceof GeneratorError ? error.message : 'Generation stopped. Try again.',
    )
  } finally {
    config.apiKey = ''
    await transaction(user.id, (sql) => finishAI(sql, user.id, requestId, success))
  }
}
