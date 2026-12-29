import { useEffect, useState } from 'react'
import { useAccount } from '../services/account'
import { isPremium } from '../services/entitlements'

export function Usage() {
  const access = useAccount((s) => s.account?.access)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  if (!access) return null
  const remaining = Math.ceil(((access.nextAI || 0) - now) / 60000)
  return (
    <div className="row wrap usage">
      <span>{isPremium(access) ? 'Lifetime Premium' : 'Free plan'}</span>
      <span>
        {access.rooms} / {access.limit ?? 'Unlimited'} rooms
      </span>
      <span>
        {access.generating
          ? 'Generating…'
          : isPremium(access)
            ? 'Unlimited AI generations'
            : remaining > 0
              ? 'Next AI generation ' +
                new Date(access.nextAI!).toLocaleString() +
                ' · ' +
                Math.floor(remaining / 60) +
                'h ' +
                (remaining % 60) +
                'm left'
              : '1 free AI generation available'}
      </span>
    </div>
  )
}
