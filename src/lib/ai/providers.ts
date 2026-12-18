import { compatibleURL, configError, type AIConfig, type Provider } from './config.ts'
import type { Prompt } from './prompt.ts'

export class GeneratorError extends Error {}

type Adapter = (config: AIConfig, prompt: Prompt, signal: AbortSignal) => Promise<string>

async function post(url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal) {
  // Provider errors can echo user input and credentials. Expose only fixed messages.
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal,
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'Check your model settings or shorten your notes.',
      401: 'Check your API key in provider settings.',
      403: 'Check your API key and model access.',
      404: 'Check the endpoint and model ID.',
      413: 'Shorten your notes and try again.',
      429: 'Check your quota or wait before trying again.',
    }
    throw new GeneratorError('Provider error (' + response.status + '). ' +
      (messages[response.status] ?? 'Try again later.'))
  }
  return response.json()
}

const chat: Adapter = async ({ provider, model, apiKey, endpoint }, { system, user }, signal) => {
  const openai = provider === 'openai'
  const data = await post(
    openai ? 'https://api.openai.com/v1/chat/completions' : compatibleURL(endpoint)!,
    apiKey ? { Authorization: 'Bearer ' + apiKey } : {},
    {
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      ...(openai ? { store: false } : {}),
    },
    signal,
  )
  return data?.choices?.[0]?.message?.content
}

const anthropic: Adapter = async ({ apiKey, model }, { system, user }, signal) => {
  const data = await post(
    'https://api.anthropic.com/v1/messages',
    {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    { model, max_tokens: 8192, system, messages: [{ role: 'user', content: user }] },
    signal,
  )
  return data?.content?.filter((part: { type: string }) => part.type === 'text')
    .map((part: { text: string }) => part.text).join('')
}

const gemini: Adapter = async ({ apiKey, model }, { system, user }, signal) => {
  const id = encodeURIComponent(model.replace(/^models\//, ''))
  const data = await post(
    'https://generativelanguage.googleapis.com/v1beta/models/' + id + ':generateContent',
    { 'x-goog-api-key': apiKey },
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json' },
    },
    signal,
  )
  return data?.candidates?.[0]?.content?.parts?.filter((part: { thought?: boolean }) => !part.thought)
    .map((part: { text: string }) => part.text).join('')
}

const adapters: Record<Provider, Adapter> = { openai: chat, compatible: chat, anthropic, gemini }

export async function request(config: AIConfig, prompt: Prompt, signal: AbortSignal) {
  const invalid = configError(config)
  if (invalid) throw new GeneratorError(invalid)
  signal.throwIfAborted()
  const timeout = AbortSignal.timeout(180_000)
  try {
    const result = await adapters[config.provider](config, prompt, AbortSignal.any([signal, timeout]))
    signal.throwIfAborted()
    if (typeof result !== 'string') {
      throw new GeneratorError('The model returned no text. Check the model and your input.')
    }
    return result
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof GeneratorError) throw error
    if (timeout.aborted) throw new GeneratorError('The request timed out. Try a faster model or shorter notes.')
    throw new GeneratorError('Could not reach the model. Check your connection, endpoint and browser access (CORS).')
  }
}
