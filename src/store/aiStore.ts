import { create } from 'zustand'
import type { AIConfig } from '../lib/ai/config'

// Provider secrets live only in this document. Purge credentials saved by older builds.
try {
  localStorage.removeItem('keypalace-ai')
} catch {
  // Storage can be unavailable in a private browsing session.
}
export const useAI = create<{ config: AIConfig | null }>(() => ({ config:null }))

export function saveConfig(config: AIConfig | null) {
  useAI.setState({config})
  return true
}
