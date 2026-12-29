'use client'
import { useEffect } from 'react'
import { authClient } from './auth-client'

export function SessionReturn() {
  useEffect(() => {
    // Gen 3 finishes cross-host OAuth on the origin root before opening the callback.
    if (process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY) {
      authClient()
    }
    try {
      localStorage.removeItem('keypalace-ai')
    } catch {
      /* Storage may be blocked. */
    }
  }, [])
  return null
}
