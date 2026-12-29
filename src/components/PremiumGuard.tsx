import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { upgrade, useAccount } from '../services/account'
import { hasFeatureAccess, premiumFeatures } from '../services/entitlements'

export function PremiumGuard({
  mode,
  children,
}: {
  mode: keyof typeof premiumFeatures
  children: ReactNode
}) {
  const { local, account } = useAccount()
  const allowed = local || (account && hasFeatureAccess(account.access, mode))
  const name = premiumFeatures[mode]
  useEffect(() => {
    if (!allowed) upgrade(name + ' is included with Premium.')
  }, [allowed, name])
  if (allowed) return children
  return (
    <section className="card stack items-start">
      <h1>{name}</h1>
      <p className="muted">Upgrade to Premium to use this study mode.</p>
      <Link to="/billing" className="primary">
        View Premium
      </Link>
      <Link to="/recall" className="link">
        Start free recall practice
      </Link>
    </section>
  )
}
