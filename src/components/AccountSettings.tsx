import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { authClient } from '../../dashboard/components/auth-client'
import { api, syncWorkspace, useAccount } from '../services/account'
import { notify } from '../store/palaceStore'
import { Modal } from './Common'
import { Usage } from './Usage'
import { existingPalaces } from '../utils/localDb'
import { exportPalaces } from '../utils/exportImport'
import { addCopies } from '../utils/db'
import { saveConfig } from '../store/aiStore'
import type { Palace } from '../types'

export function AccountSettings() {
  const profile = useAccount((s) => s.account?.profile)
  const [modal, setModal] = useState<'delete' | 'import' | null>(null)
  const [local, setLocal] = useState<Palace[]>([])
  const [selected, select] = useState<string[]>([])
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  if (!profile) return null
  async function run(task: () => Promise<void>) {
    if (busy) return
    wait(true)
    fail('')
    try {
      await task()
    } catch {
      fail('Unable to complete the request. Check your details and try again.')
    } finally {
      wait(false)
    }
  }
  function form(e: FormEvent<HTMLFormElement>, callback: (data: FormData) => Promise<void>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    void run(() => callback(data))
  }
  function leave() {
    saveConfig(null)
    useAccount.setState({ account: undefined, upgrade: undefined })
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel('keypalace-session')
      channel.postMessage('signed-out')
      channel.close()
    }
    sessionStorage.removeItem('verification-email')
    location.replace('/login')
  }
  return (
    <>
      <section className="card stack">
        <h2>Profile</h2>
        <p className="muted">{profile.email}</p>
        <form
          className="stack"
          onSubmit={(e) =>
            form(e, async (data) => {
              await api('me', 'PATCH', { name: data.get('name'), avatar: data.get('avatar') || null })
              await syncWorkspace()
              notify('Profile saved')
            })
          }
        >
          <div className="form-grid">
            <label>
              Full name
              <input name="name" required maxLength={100} defaultValue={profile.name} />
            </label>
            <label>
              Profile picture URL
              <input type="url" name="avatar" placeholder="https://" defaultValue={profile.avatar || ''} />
            </label>
          </div>
          {profile.avatar && (
            <img className="thumb" alt="Profile" referrerPolicy="no-referrer" src={profile.avatar} />
          )}
          <button className="primary self-start" disabled={busy}>
            Save profile
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
      <section className="card stack">
        <h2>Security</h2>
        <form
          className="stack"
          onSubmit={(e) =>
            form(e, async (data) => {
              const result = await authClient().changePassword({
                currentPassword: String(data.get('current')),
                newPassword: String(data.get('new')),
                revokeOtherSessions: true,
              })
              if (result.error) throw result.error
              notify('Password updated')
            })
          }
        >
          <div className="form-grid">
            <label>
              Current password
              <input autoComplete="current-password" type="password" required name="current" />
            </label>
            <label>
              New password
              <input autoComplete="new-password" type="password" minLength={12} required name="new" />
            </label>
          </div>
          <div className="row wrap">
            <button className="button" disabled={busy}>
              Change password
            </button>
            <button
              type="button"
              className="link"
              onClick={() =>
                run(async () => {
                  const result = await authClient().linkAccount({
                    provider: 'google',
                    callbackURL: location.href,
                  })
                  if (!result.data.url) throw result.error
                  location.assign(result.data.url)
                })
              }
            >
              Link Google
            </button>
            <button
              type="button"
              className="link"
              onClick={() =>
                run(async () => {
                  if ((await authClient().revokeOtherSessions()).error) throw new Error()
                  notify('Other sessions ended')
                })
              }
            >
              End other sessions
            </button>
            <button
              type="button"
              className="link"
              onClick={() =>
                run(async () => {
                  if ((await authClient().signOut()).error) throw new Error()
                  leave()
                })
              }
            >
              Sign out
            </button>
          </div>
        </form>
      </section>
      <section className="card stack">
        <h2>Plan and billing</h2>
        <Usage />
        <Link to="/billing" className="button self-start">
          Manage plan and receipts
        </Link>
      </section>
      <section className="card stack">
        <h2>Data and privacy</h2>
        <label className="preference">
          Share anonymous browser error counts
          <input
            type="checkbox"
            defaultChecked={profile.preferences.analytics}
            onChange={(e) => {
              const analytics = e.target.checked
              void run(async () => {
                await api('me', 'PATCH', { preferences: { analytics } })
                await syncWorkspace()
              })
            }}
          />
        </label>
        <div className="row wrap">
          <a href="/api/export" className="button">
            Export account data
          </a>
          <button
            className="button"
            onClick={() =>
              run(async () => {
                const sources = await existingPalaces()
                setLocal(sources)
                select([])
                setModal('import')
              })
            }
          >
            Review local palaces
          </button>
          <button className="link danger" onClick={() => setModal('delete')}>
            Delete account
          </button>
        </div>
      </section>
      {modal === 'import' && (
        <Modal title="Import from this browser" close={() => setModal(null)}>
          <div className="stack">
            <p>Copy selected palaces into {profile.email}. The local originals stay on this device.</p>
            {!local.length && (
              <p>
                No saved palaces were found for this browser and site. You can import a JSON backup instead.
              </p>
            )}
            {local.map((p) => (
              <label className="row" key={p.id}>
                {p.name} · {Object.keys(p.rooms).length} rooms
                <input
                  type="checkbox"
                  checked={selected.includes(p.id)}
                  onChange={(e) =>
                    select(e.target.checked ? [...selected, p.id] : selected.filter((id) => id !== p.id))
                  }
                />
              </label>
            ))}
            <button className="button" disabled={!local.length} onClick={() => exportPalaces(local)}>
              Download local backup
            </button>
            <button
              className="primary"
              disabled={!selected.length || busy}
              onClick={() =>
                run(async () => {
                  await addCopies(local.filter((p) => selected.includes(p.id)))
                  setModal(null)
                  notify('Palaces imported')
                })
              }
            >
              Copy selected palaces
            </button>
            {error && <p role="alert">{error}</p>}
          </div>
        </Modal>
      )}
      {modal === 'delete' && (
        <Modal title="Delete your account?" close={() => setModal(null)}>
          <form
            className="stack"
            onSubmit={(e) =>
              form(e, async (data) => {
                await api('me', 'DELETE', { confirm: data.get('confirm') })
                await authClient().signOut()
                leave()
              })
            }
          >
            <p>
              This permanently removes your account, cloud study data and access to Premium. Download your
              data first.
            </p>
            <label>
              Enter {profile.email} to confirm
              <input type="email" required name="confirm" />
            </label>
            <button className="primary" disabled={busy}>
              Permanently delete account
            </button>
            {error && <p role="alert">{error}</p>}
          </form>
        </Modal>
      )}
    </>
  )
}
