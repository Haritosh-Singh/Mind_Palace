import { useEffect, useState } from 'react'
import { Check, Download, LockKeyhole } from 'lucide-react'
import { PageTitle } from '../components/Common'
import { Usage } from '../components/Usage'
import { api, syncWorkspace, useAccount } from '../services/account'
import { isPremium, rupees } from '../services/entitlements'

type Order = { orderId: string; keyId: string; amount: number; currency: string }
type Row = {
  payment_id: string
  razorpay_order_id: string
  created_at: string
  amount_paise: number
  status: string
  invoice_id?: string
}
type Checkout = new (options: {
  key: string
  order_id: string
  amount: number
  currency: string
  name: string
  description: string
  handler: (result: Record<string, string>) => void
  modal: { ondismiss: () => void }
  theme: { color: string }
}) => { open: () => void; on: (event: string, callback: () => void) => void }

async function checkout() {
  const target = window as Window & { Razorpay?: Checkout }
  if (!target.Razorpay) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Unable to load Razorpay Checkout.'))
      document.head.append(script)
    })
  }
  if (!target.Razorpay) throw new Error('Checkout unavailable.')
  return target.Razorpay
}

export function Billing() {
  const account = useAccount((s) => s.account)
  const [history, setHistory] = useState<Row[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function refresh() {
    try {
      await api('billing/status')
      await syncWorkspace()
      setHistory(await api<Row[]>('billing/history'))
    } catch {
      setMessage('Could not refresh payments. Try again shortly.')
    }
  }
  useEffect(() => {
    const timer = window.setTimeout(refresh, 0)
    return () => window.clearTimeout(timer)
  }, [])
  if (!account) return null
  const { access } = account
  async function verify(result: Record<string, string>) {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = result
      const status = await api<{ active: boolean }>('payments/verify', 'POST', {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
      })
      setMessage(
        status.active
          ? 'Payment confirmed. Lifetime Premium is active.'
          : 'Waiting for capture. Refresh to check payment status.',
      )
    } catch {
      setMessage('Unable to confirm payment. Refresh the status before trying again.')
    } finally {
      await refresh()
      setBusy(false)
    }
  }
  async function purchase() {
    setBusy(true)
    setMessage('')
    try {
      const Razorpay = await checkout()
      const order = await api<Order>('payments/create-order', 'POST', {})
      const widget = new Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'KeyPalace',
        description: 'KeyPalace Premium Lifetime',
        theme: { color: '#e11d2e' },
        handler: (result) => void verify(result),
        modal: {
          ondismiss: () => {
            setBusy(false)
            setMessage('Checkout closed. Refresh to check your payment status.')
          },
        },
      })
      widget.on('payment.failed', () => setMessage('Payment failed. You can try again.'))
      widget.open()
    } catch (e) {
      setBusy(false)
      setMessage(e instanceof Error ? e.message : 'Unable to open checkout.')
    }
  }
  return (
    <>
      <PageTitle title="Plan and billing" sub={account.profile.email} />
      <Usage />
      {!isPremium(access) && (
        <section className="card stack items-start">
          <h2>Premium for life · {rupees(access.price)}</h2>
          <p>
            One payment unlocks unlimited rooms, AI generations, Quiz Mode, Spaced Repetition and Walkthrough.
          </p>
          <p className="muted">Use your own API key. Provider charges still apply. No automatic renewal.</p>
          <p className="small">Test mode only. No real payment will be collected.</p>
          <button className="primary" disabled={busy || !access.salesOpen} onClick={purchase}>
            <LockKeyhole /> {!access.salesOpen ? 'Checkout unavailable' : busy ? 'Waiting for payment…' : 'Upgrade to Premium'}
          </button>
          <a className="link" href="/pricing">
            Compare plans
          </a>
        </section>
      )}
      {isPremium(access) && (
        <h2 className="flex gap-2">
          <Check /> Lifetime Premium is active
        </h2>
      )}
      {message && <p role="status">{message}</p>}
      <section className="card stack">
        <div className="row wrap">
          <h2>Payment history</h2>
          <button className="button" onClick={refresh}>
            Refresh status
          </button>
        </div>
        {!history.length && <p className="muted">No purchases yet.</p>}
        {history.map((row) => (
          <div className="row wrap" key={row.payment_id}>
            <span>
              {new Date(row.created_at).toLocaleDateString()} · {rupees(row.amount_paise)} · {row.status} ·{' '}
              {row.razorpay_order_id}
            </span>
            {row.invoice_id && (
              <a className="link" href={'/api/billing/receipt/' + row.invoice_id}>
                <Download /> Receipt
              </a>
            )}
          </div>
        ))}
      </section>
      <div className="flex flex-wrap gap-4">
        <a href="/refund-policy">Refund policy</a>
        <a href="/terms">Terms</a>
        <a href="/contact">Contact support</a>
      </div>
    </>
  )
}
