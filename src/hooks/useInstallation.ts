import { useEffect, useState } from 'react'

interface InstallationEvent extends Event {
  prompt: () => Promise<void>
}

export function useInstallation() {
  const [prompt, setPrompt] = useState<InstallationEvent>()
  const [ready, setReady] = useState(false)
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches)
  useEffect(() => {
    function offer(event: Event) {
      event.preventDefault()
      setPrompt(event as InstallationEvent)
    }
    function complete() {
      setPrompt(undefined)
      setInstalled(true)
    }
    const worker = import.meta.env.PROD ? navigator.serviceWorker : undefined
    function checkControl() {
      setReady(Boolean(worker?.controller))
    }
    worker?.addEventListener('controllerchange', checkControl)
    worker?.ready.then(checkControl).catch(() => setReady(false))
    window.addEventListener('beforeinstallprompt', offer)
    window.addEventListener('appinstalled', complete)
    return () => {
      worker?.removeEventListener('controllerchange', checkControl)
      window.removeEventListener('beforeinstallprompt', offer)
      window.removeEventListener('appinstalled', complete)
    }
  }, [])
  async function install() {
    setPrompt(undefined)
    await prompt?.prompt()
  }
  return { ready, installed, install: prompt && !installed ? install : undefined }
}
