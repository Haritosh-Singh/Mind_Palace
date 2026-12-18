import { create } from 'zustand'
import { configError, type AIConfig } from '../lib/ai/config'

const storageKey = 'keypalace-ai'

function loadConfig(): AIConfig | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return configError(saved) ? null : saved
  } catch {
    return null
  }
}

// Keep credentials separate from palace records, backups and general preferences.
export const useAI = create<{ config: AIConfig | null }>(() => ({ config: loadConfig() }))

export function saveConfig(config: AIConfig | null) {
  try {
    if (config) localStorage.setItem(storageKey, JSON.stringify(config))
    else localStorage.removeItem(storageKey)
    useAI.setState({ config })
    return true
  } catch {
    return false
  }
}
