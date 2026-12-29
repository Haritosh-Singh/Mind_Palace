import { createClient } from '@aws-amplifygen3/backend-client-js'

declare const process: { env: { AMPLIFY_BACKEND_URL?: string; AMPLIFY_BACKEND_PUBLISHABLE_KEY?: string } }

let client: ReturnType<typeof createClient> | undefined

export function authClient() {
  if (client) return client.auth
  const url = process.env.AMPLIFY_BACKEND_URL
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  if (!url || !key) throw new Error('Sign-in requires the Amplify backend URL and publishable key.')
  client = createClient(url, key, { auth: { sessionStore: 'cookie' } })
  return client.auth
}
