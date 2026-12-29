import { Castle, Check, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useAccount } from '../services/account'
import { rupees } from '../services/entitlements'

export function UpgradeModal() {
  const { account, upgrade } = useAccount()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (upgrade && account) ref.current?.showModal()
    else ref.current?.close()
  }, [upgrade, account])
  if (!upgrade || !account) return null
  return (
    <dialog
      ref={ref}
      aria-labelledby="premium-title"
      className="upgrade"
      onClose={() => useAccount.setState({ upgrade: undefined })}
    >
      <div className="flex items-center justify-between">
        <Castle className="text-primary" />
        <button className="tool" aria-label="Close upgrade" onClick={() => ref.current?.close()}>
          <X />
        </button>
      </div>
      <h2 id="premium-title">Unlock Premium</h2>
      <p>{upgrade}</p>
      <ul>
        <li>
          <Check /> Unlimited rooms across all palaces
        </li>
        <li>
          <Check /> Quiz Mode, Spaced Repetition and Walkthrough
        </li>
        <li>
          <Check /> Unlimited AI generations with your own provider key
        </li>
      </ul>
      <p>
        Pay {rupees(account.access.price)} once for lifetime access. AI provider charges apply separately.
      </p>
      <a className="purchase" href="/billing">
        Upgrade to Premium
      </a>
    </dialog>
  )
}
