'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { z } from 'zod'
import { authClient } from './auth-client'
import { Button } from './ui/button'

export const authTitles = {
  login: 'Welcome back',
  signup: 'Create your account',
  'forgot-password': 'Recover your password',
  'reset-password': 'Reset your password',
  'verify-email': 'Verify your email',
}
export type AuthView = keyof typeof authTitles

export function AuthForm({ view }: { view: AuthView }) {
  const signup = view === 'signup'
  const login = view === 'login'
  const reset = view === 'reset-password'
  const verify = view === 'verify-email'
  const [show, toggle] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, inform] = useState('')
  const [error, fail] = useState('')
  const [email, setEmail] = useState('')
  useEffect(() => {
    if (!verify) return
    const timer = window.setTimeout(() => setEmail(sessionStorage.getItem('verification-email') || ''), 0)
    return () => window.clearTimeout(timer)
  }, [verify])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    fail('')
    inform('')
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    const name = String(form.get('name') || '').trim()
    const google = (event.nativeEvent as SubmitEvent).submitter?.id === 'google'
    if (signup && !form.get('accept')) return fail('Accept the terms and privacy policy to continue.')
    if (!google && !reset && !z.email().safeParse(email.trim()).success) return fail('Enter a valid email.')
    if (!google && (signup || reset)) {
      if (signup && !name) return fail('Enter your full name.')
      if (password.length < 12 || !/[a-z]/i.test(password) || !/\d/.test(password)) {
        return fail('Use at least 12 characters with letters and numbers.')
      }
      if (password !== form.get('confirm')) return fail('Passwords must match.')
    }
    setBusy(true)
    try {
      const auth = authClient()
      const callbackURL = location.origin + '/dashboard'
      const address = email.trim()
      if (google) {
        const { data, error } = await auth.signIn.social({ provider: 'google', callbackURL })
        if (error || !data.url) return fail('Could not start Google sign-in.')
        location.assign(data.url)
      } else if (login) {
        const { error } = await auth.signIn.email({ email: address, password })
        if (error) return fail('Check your email, password and email verification.')
        location.assign('/dashboard')
      } else if (signup) {
        const { error } = await auth.signUp.email({ name, email: address, password, callbackURL })
        if (error) return fail('Could not sign up. Check your details or try signing in.')
        sessionStorage.setItem('verification-email', address)
        location.assign('/verify-email')
      } else if (reset) {
        const token = new URLSearchParams(location.search).get('token')
        if (!token || (await auth.resetPassword({ token, newPassword: password })).error) {
          return fail('Request a new reset link and try again.')
        }
        location.replace('/login')
      } else {
        const result = verify
          ? await auth.resendVerificationEmail({ email: address, callbackURL })
          : await auth.requestPasswordReset({
              email: address,
              redirectTo: location.origin + '/reset-password',
            })
        if (result.error) return fail('Could not send a link. Try again later.')
        inform('Check your inbox for the link. It may take a few minutes.')
      }
    } catch {
      fail('Sign-in is unavailable. Check the Amplify configuration and connection.')
    } finally {
      setBusy(false)
    }
  }

  const label = signup
    ? 'Create account'
    : login
      ? 'Sign in'
      : reset
        ? 'Update password'
        : verify
          ? 'Resend verification link'
          : 'Send reset link'
  return (
    <form className="account card" onSubmit={submit}>
      <h1>{authTitles[view]}</h1>
      {verify && <p>Follow the verification link in your inbox, then sign in.</p>}
      {signup && (
        <label>
          Full name
          <input name="name" autoComplete="name" maxLength={100} required />
        </label>
      )}
      {!reset && (
        <label>
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
      )}
      {(signup || login || reset) && (
        <>
          <label>
            Password
            <span className="password-field">
              <input
                required
                type={show ? 'text' : 'password'}
                name="password"
                maxLength={128}
                autoComplete={login ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {!login && (
            <>
              <p>Use 12 or more characters with letters and numbers.</p>
              <label>
                Confirm password
                <input
                  required
                  type={show ? 'text' : 'password'}
                  name="confirm"
                  autoComplete="new-password"
                />
              </label>
            </>
          )}
        </>
      )}
      {signup && (
        <label className="accept">
          <input name="accept" type="checkbox" required />
          <span>
            I accept the <a href="/terms">terms</a> and <a href="/privacy-policy">privacy policy</a>.
          </span>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <Button disabled={busy}>
        {busy && <LoaderCircle className="animate-spin" />}
        {label}
      </Button>
      {(login || signup) && (
        <Button id="google" formNoValidate disabled={busy} variant="outline">
          Continue with Google
        </Button>
      )}
      {login && (
        <div className="flex flex-wrap justify-between gap-2">
          <a href="/forgot-password">Forgot password?</a>
          <a href="/verify-email">Verify email</a>
        </div>
      )}
      <a href={login ? '/signup' : '/login'}>{login ? 'Create an account' : 'Back to sign in'}</a>
    </form>
  )
}
