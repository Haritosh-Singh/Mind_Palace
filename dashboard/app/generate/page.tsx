'use client'

import { useEffect } from 'react'

// Fallback for Next dev and static hosts without the /generate rewrite.
export default function Generate() {
  useEffect(() => {
    location.replace('/study/index.html?page=generate')
  }, [])
  return <p role="status">Opening AI Palace Generator…</p>
}
