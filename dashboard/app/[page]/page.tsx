import { notFound } from 'next/navigation'
import { Castle, Check, Layers, Sparkles } from 'lucide-react'
import { AuthForm, type AuthView } from '../../components/AuthForm'
import { ThemeToggle } from '../../components/navigation'
import { transaction } from '../../server/db'
import { pricing } from '../../server/access'
import { rupees } from '../../../src/services/entitlements'

const policies: Record<string, [string, ...string[]]> = {
  'privacy-policy': [
    'Privacy policy',
    'Your profile, preferences, rooms, images and study history are stored with your account so they can sync across devices. Browser backups stay on your device until you choose to import them. Your theme and session use browser storage.',
    'Amplify handles sign-in. Google receives sign-in information if you choose Google. Razorpay handles payment details. KeyPalace stores order and payment references, amounts and status for receipts and access.',
    'AI generation sends your key and study material to your chosen provider through our server. The key is temporary. Provider retention and charges depend on your provider agreement. Avoid submitting sensitive material.',
    'You can control optional diagnostics, export your data and request deletion in Settings. Retention periods, legal basis, data regions and the privacy contact need review before launch.',
  ],
  terms: [
    'Terms and conditions',
    'Keep your account secure. Only upload material you have permission to use. Check generated answers before using them to study.',
    'Premium is a single purchase in INR. Lifetime access applies to the purchasing account for the operating life of KeyPalace, subject to these terms. Refunds, disputes or account deletion can end access. There are no automatic renewals.',
    'Your own AI provider key is required on both plans. External fees and rate limits apply separately. Business identity, tax terms, jurisdiction and statutory protections require legal review.',
  ],
  'refund-policy': [
    'Refund policy',
    'For duplicate charges, missing access or a refund request, contact support with your account email, order reference, date and reason. Never send a card number, CVV, password, API key or PIN.',
    'Support will check the transaction with Razorpay and confirm the outcome. A refunded purchase loses Premium access. Eligibility, submission deadlines and processing times are pending review.',
  ],
  cancellation: [
    'Cancellations and purchases',
    'You can close Checkout before paying. Check Billing for any pending payment before retrying. A completed purchase has no recurring subscription to cancel.',
    'For a completed payment, follow the refund process. Deleting your account does not request a refund.',
  ],
  delivery: [
    'Digital service delivery',
    'Premium is delivered digitally to the signed-in account after payment capture is verified. No physical goods are shipped.',
    'If your payment is pending, refresh the status in Billing. If your bank confirms a debit but access is missing, contact support with the order reference before paying again.',
  ],
  contact: [
    'Contact and support',
    'For help with access, payments or privacy, include your account email and a short description. For payment issues include the order reference. Never share credentials, card details or a UPI PIN.',
    'Support email, business address, grievance contact and response times will be published after verification.',
  ],
  'account-deletion': [
    'Account deletion',
    'Export your data and receipts first. Open Settings, choose Delete account and enter the signed-in email to confirm. This removes the cloud workspace, saved progress, receipts and Premium access.',
    'Separate browser backups, payment provider records and backup retention cycles are outside this immediate deletion. Remove local data on shared devices separately. Retention and recovery terms require review.',
  ],
}

async function Pricing() {
  const plans = await transaction('', pricing).catch(() => null)
  return (
    <section className="price-page">
      <h1>Choose your plan</h1>
      <p>Build your memory palace for free. Pay once to unlock every study mode.</p>
      <div className="plans">
        <article className="card">
          <Layers />
          <h2>Free</h2>
          <strong>₹0</strong>
          <ul>
            {[
              '10 rooms across all palaces',
              '1 AI generation every 7 days',
              'Keyboard Trainer and Recall Practice',
              'Progress and cross-device sync',
            ].map((line) => (
              <li key={line}>
                <Check />
                {line}
              </li>
            ))}
          </ul>
          <a className="purchase" href="/signup">
            Create a free account
          </a>
        </article>
        <article className="card featured">
          <Sparkles />
          <h2>Lifetime Premium</h2>
          <strong>
            {plans ? rupees(plans.price) : '₹299'}{' '}
            {(!plans || plans.standardPrice > plans.price) && (
              <small>
                <s>{plans ? rupees(plans.standardPrice) : '₹499'}</s> Early bird
              </small>
            )}
          </strong>
          <ul>
            {[
              'Unlimited rooms across all palaces',
              'Unlimited AI generations',
              'Quiz Mode and Spaced Repetition',
              'Walkthrough and all Free features',
            ].map((line) => (
              <li key={line}>
                <Check />
                {line}
              </li>
            ))}
          </ul>
          {plans?.salesOpen ? (
            <a className="purchase" href="/billing">
              Upgrade to Premium
            </a>
          ) : (
            <p>Indicative pricing. Checkout is currently unavailable.</p>
          )}
        </article>
      </div>
      <p>
        One payment in INR, with no automatic renewals. Both plans require your own AI key. Provider fees and
        rate limits apply.
      </p>
      <p>
        Already have an account? <a href="/login">Sign in</a>
      </p>
    </section>
  )
}

export default async function PublicPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params
  const auth = ['login', 'signup', 'forgot-password', 'reset-password', 'verify-email'].includes(page)
  if (!auth && page !== 'pricing' && !Object.hasOwn(policies, page)) notFound()
  const [heading, ...copy] = Object.hasOwn(policies, page) ? policies[page] : []
  return (
    <main className="public-page">
      <header className="flex items-center justify-between">
        <a className="brand" href="/">
          <b>
            <Castle size={21} />
          </b>
          KeyPalace
        </a>
        <div className="flex items-center gap-4">
          <a href="/pricing">Pricing</a>
          <ThemeToggle />
        </div>
      </header>
      {auth ? (
        <AuthForm key={page} view={page as AuthView} />
      ) : page === 'pricing' ? (
        <Pricing />
      ) : (
        <article className="policy card">
          <h1>{heading}</h1>
          <strong>Draft for review before launch</strong>
          {copy.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {page === 'contact' && process.env.SUPPORT_EMAIL && (
            <a href={'mailto:' + process.env.SUPPORT_EMAIL}>{process.env.SUPPORT_EMAIL}</a>
          )}
        </article>
      )}
      <footer>
        {Object.entries(policies).map(([path, [title]]) => (
          <a key={path} href={'/' + path}>
            {title}
          </a>
        ))}
      </footer>
    </main>
  )
}
