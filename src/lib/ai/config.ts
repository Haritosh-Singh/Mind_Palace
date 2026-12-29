export const providers = {
  openai: { label: 'OpenAI', model: 'gpt-4.1-mini' },
  anthropic: { label: 'Anthropic', model: 'claude-haiku-4-5' },
  gemini: { label: 'Gemini', model: 'gemini-2.5-flash' },
  compatible: { label: 'OpenAI-compatible', model: 'llama3.2' },
}

export type Provider = keyof typeof providers
export interface AIConfig {
  provider: Provider
  model: string
  endpoint: string
  apiKey: string
}

export function defaults(provider: Provider): AIConfig {
  return {
    provider,
    model: providers[provider].model,
    endpoint: provider === 'compatible' ? 'http://localhost:11434/v1' : '',
    apiKey: '',
  }
}

export function compatibleURL(endpoint: string) {
  try {
    const url = new URL(endpoint)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return
    if (url.username || url.password || url.search || url.hash) return
    url.pathname = url.pathname.replace(/\/+$/, '')
    if (!url.pathname.endsWith('/chat/completions')) {
      url.pathname = url.pathname.replace(/\/$/, '') + '/chat/completions'
    }
    return url.href
  } catch {
    return
  }
}

export function configError(config: AIConfig) {
  if (typeof config?.provider !== 'string' || !Object.hasOwn(providers, config.provider)) {
    return 'Choose a provider.'
  }
  if (typeof config.endpoint !== 'string') return 'Check your provider settings.'
  if (typeof config.model !== 'string' || !config.model.trim()) return 'Enter a model ID.'
  if (config.provider === 'compatible' && !compatibleURL(config.endpoint)) {
    return 'Use an HTTPS base URL or HTTP on localhost, without credentials, query or fragment.'
  }
  if (config.provider === 'compatible' && config.apiKey && !compatibleURL(config.endpoint)?.startsWith('https:')) {
    return 'API keys require an HTTPS endpoint.'
  }
  if (typeof config.apiKey !== 'string' || (config.provider !== 'compatible' && !config.apiKey.trim())) {
    return 'Enter an API key for this provider.'
  }
}
