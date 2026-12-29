import { createServerAuth, type SessionCookie } from '@aws-amplifygen3/auth-js/server'

export async function identity(request: Request, setCookies?: (cookies: SessionCookie[]) => void) {
  const url = process.env.AMPLIFY_BACKEND_URL
  const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  if (!url || !publishableKey) return null
  const auth = createServerAuth({
    baseUrl: url.replace(/\/$/, '') + '/auth',
    publishableKey,
    cookies: request.headers,
    setCookies,
  })
  const { data, error } = await auth.getUser()
  if (error || !data.user?.emailVerified || !data.user.email) return null
  const { id, name, email, image } = data.user
  return { id, name: name || email.split('@')[0], email, image }
}

export type Identity = NonNullable<Awaited<ReturnType<typeof identity>>>
