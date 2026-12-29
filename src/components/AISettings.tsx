import { useAccount, api } from '../services/account'
import { useState, type FormEvent } from 'react'
import { LockKeyhole } from 'lucide-react'
import { configError, defaults, providers, type Provider } from '../lib/ai/config'
import { saveConfig, useAI } from '../store/aiStore'
import { notify } from '../store/palaceStore'
import '../styles/generator.css'

export function AISettings({ close }: { close?: () => void }) {
  const {local,account} = useAccount()
  const [visible,show] = useState(false)
  const saved = useAI((s) => s.config)
  const preferred = account?.profile.preferredProvider
  const [config, setConfig] = useState(saved ?? defaults(preferred === 'anthropic' || preferred === 'gemini' ? preferred : 'openai'))
  const [error, setError] = useState('')
  const compatible = config.provider === 'compatible'

  function save(event: FormEvent) {
    event.preventDefault()
    const next = { ...config, model: config.model.trim(), endpoint: config.endpoint.trim(), apiKey: config.apiKey.trim() }
    const invalid = configError(next)
    if (invalid) return setError(invalid)
    if (!saveConfig(next)) return setError('Cannot save settings. Allow storage in this browser.')
    setConfig(next)
    setError('')
    if (!local) void api('me','PATCH',{preferredProvider:next.provider}).catch(()=>notify('Could not save preferred provider.'))
    notify('Key ready for this session')
    close?.()
  }

  function clear() {
    if (!saveConfig(null)) return setError('Cannot clear settings. Check browser storage permissions.')
    setConfig(defaults('openai'))
    setError('')
    notify('AI settings cleared')
  }

  return (
    <form className="ai-settings stack" onSubmit={save} autoComplete="off">
      <div className="form-grid">
        <label>Provider
          <select value={config.provider} onChange={(e) => setConfig(defaults(e.target.value as Provider))}>
            {Object.entries(providers).filter(([id])=>local || id!=='compatible').map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label>Model
          <input required maxLength={160} value={config.model}
            onChange={(e) => setConfig({ ...config, model: e.target.value })} spellCheck={false} />
        </label>
        {compatible && <>
          <label className="full">Base URL
            <input required type="url" value={config.endpoint} spellCheck={false}
              onChange={(e) => setConfig({ ...config, endpoint: e.target.value, apiKey: '' })} />
          </label>
          <p className="small muted full">Use http://localhost:11434/v1 for Ollama or https://openrouter.ai/api/v1 for OpenRouter. Only use endpoints you trust. Changing the URL clears the key field.</p>
        </>}
        <label className="full">API key{compatible && ' (optional for local models)'}
          <input type={visible ? "text" : "password"} required={!compatible} value={config.apiKey} autoComplete="off"
            spellCheck={false} placeholder="Paste your API key"
            onChange={(e) => setConfig({ ...config, apiKey: e.target.value })} />
        </label>
      </div>
      <button type="button" className="link self-start" onClick={()=>show(!visible)}>
        {visible ? 'Hide API key' : 'Show API key'}
      </button>
      <div className="ai-note">
        <LockKeyhole size={17} />
        <p>Your key stays in memory and is cleared after a generation. Your provider receives your study details and may charge for usage.</p>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="row wrap">
        <button className="primary">Save AI settings</button>
        {saved && <button type="button" className="link" onClick={clear}>Clear AI settings</button>}
      </div>
    </form>
  )
}
