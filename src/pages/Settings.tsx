import { AccountSettings } from '../components/AccountSettings'
import { useAccount } from '../services/account'
import type { useInstallation } from '../hooks/useInstallation'
import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Download, Printer, Upload } from 'lucide-react'
import { Modal, PageTitle, PalacePicker } from '../components/Common'
import { AISettings } from '../components/AISettings'
import { errorText, notify, selectPalace, usePrefs } from '../store/palaceStore'
import type { Palace, Workspace } from '../types'
import { addCopies } from '../utils/db'
import { exportPalaces, parseBackup } from '../utils/exportImport'

export function Settings({
  workspace,
  installation,
}: {
  workspace: Workspace
  installation: ReturnType<typeof useInstallation>
}) {
  const local = useAccount(s=>s.local)
  const { palace, palaces } = workspace
  const physical = usePrefs((state) => state.physical)
  const { resolvedTheme, setTheme } = useTheme()
  const [imports, setImports] = useState<Palace[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function choose(file: File) {
    setBusy(true)
    setError('')
    try {
      const json = await file.text()
      setImports(parseBackup(json))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this file.')
    }
    setBusy(false)
  }
  async function restore() {
    setBusy(true)
    try {
      const added = await addCopies(imports)
      selectPalace(added[0].id)
      notify(added.length + (added.length === 1 ? ' palace imported' : ' palaces imported'))
    } catch (err) {
      setError(errorText(err))
    }
    setImports([])
    setBusy(false)
  }
  return (
    <>
      <PageTitle title="Settings" sub={local ? "Preferences and study data are stored in this browser." : "Manage your account, preferences and study data."} />
      {!local && <AccountSettings />}
      <section className="card stack">
        <h2>Preferences</h2>
        <label className="preference">
          <span>Dark mode</span>
          <input
            type="checkbox"
            role="switch"
            checked={resolvedTheme === 'dark'}
            onChange={(event) => setTheme(event.target.checked ? 'dark' : 'light')}
          />
        </label>
        <label className="preference">
          <span>Physical keyboard interaction</span>
          <input
            type="checkbox"
            role="switch"
            checked={physical}
            onChange={() => usePrefs.setState({ physical: !physical })}
          />
        </label>
      </section>
      <section className="card stack ai-settings">
        <h2>AI Palace Generator</h2>
        <AISettings />
      </section>
      <section className="card stack">
        <div className="row wrap">
          <h2>Export & print</h2>
          <PalacePicker workspace={workspace} />
        </div>
        <p className="muted">
          Back up rooms, images and review history before clearing browser data or switching devices.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="primary" onClick={() => exportPalaces([palace])}>
            <Download />
            Export palace
          </button>
          <button className="button" onClick={() => exportPalaces(palaces)}>
            <Download />
            Export all
          </button>
          <button className="button" onClick={() => window.print()}>
            <Printer />
            Print revision sheet
          </button>
        </div>
      </section>
      <section className="card stack">
        <h2>Import from JSON</h2>
        <p className="muted">
          Each imported palace is added as a separate copy. Existing rooms are kept.
        </p>
        <label className="button relative self-start">
          <Upload />
          Import backup
          <input
            type="file"
            className="file"
            aria-label="Import backup"
            disabled={busy}
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) choose(file)
            }}
          />
        </label>
        {error && <p role="alert">{error}</p>}
      </section>
      {local && <section className="card stack">
        <h2>Use KeyPalace offline</h2>
        <p className="muted" role="status">
          {installation.ready
            ? 'The app is cached for offline use on this device.'
            : import.meta.env.DEV
              ? 'Offline caching is enabled in production builds.'
              : 'Stay online until the app is cached. Offline caching requires a supported browser and a secure connection.'}
        </p>
        {installation.installed ? (
          <p>KeyPalace is installed.</p>
        ) : installation.install ? (
          <button
            className="button self-start"
            onClick={() =>
              installation.install?.().catch(() => notify('Use the browser menu to install KeyPalace.'))
            }
          >
            <Download /> Install KeyPalace
          </button>
        ) : (
          <p className="muted">
            To install, choose Install app or Add to Home Screen in your browser menu where available.
          </p>
        )}
      </section>}
      {imports.length > 0 && (
        <Modal
          close={() => {
            if (!busy) setImports([])
          }}
          title="Import palaces"
        >
          <p>
            These palaces will be added with their review histories. Duplicate names get a copy suffix.
          </p>
          {imports.map((p, i) => (
            <div key={i} className="row list-item">
              <h3>{p.name}</h3>
              <span>{Object.keys(p.rooms).length} keys</span>
            </div>
          ))}
          <div className="actions">
            <button className="button" disabled={busy} onClick={() => setImports([])}>
              Cancel
            </button>
            <button className="primary" disabled={busy} onClick={restore}>
              Import {imports.length === 1 ? 'palace' : 'palaces'}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
