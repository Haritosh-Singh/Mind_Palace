'use client'

import { useEffect } from 'react'
import { keyByCode } from '../../../src/data/keyLayout'
import { study } from '../../../src/utils/studyUrl'

export default function KeyboardTrainer() {
  useEffect(() => {
    const code = new URLSearchParams(location.search).get('key')
    const target = new URL(study('trainer'), location.origin)
    if (code && keyByCode.has(code)) target.searchParams.set('key', code)
    location.replace(target.href)
  }, [])

  return (
    <p className="p-8 text-muted-foreground" role="status">
      Opening Keyboard Trainer…
    </p>
  )
}
