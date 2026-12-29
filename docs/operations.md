# Preview rollout and security checklist

This is a preparation guide. The repository does not provision infrastructure, switch to live payments or publish a production release. Cloud services and alarms can incur charges. Obtain approval for their creation and for any deployment.

## Environment separation

| Stage | Authentication and PostgreSQL | Payments |
| --- | --- | --- |
| Local | Local Gen 3 backend, Mailpit and development database | Test |
| Preview | Dedicated preview backend, database, IAM role and secret | Test |
| Production | Separate backend, database, keys and IAM boundary | Disabled until a reviewed live-mode change |

The current checkout refuses any key without the `rzp_test_` prefix. Do not point this build at live keys. Review the terms, account deletion and tax obligations before taking payments. Legal copy is a draft. Supply a verified business identity, privacy contact, support email, address, grievance process, jurisdiction, retention schedule, delivery expectations and refund deadlines.

## GitHub and Amplify Gen 3

1. Run the checks in [setup](setup.md). The GitHub workflow has read-only repository access and starts a disposable database. It performs no deployment. Require a green result before promotion.
2. After approval, connect the correct GitHub repository to a **preview** environment through the Amplify console. Select `feature/keypalace-saas`, using the repository root. A Git push alone does not add a Gen 3 backend. Prepare the backend and exact auth origins first, following the [Gen 3 configuration reference](https://docs.aws.amazon.com/amplify/latest/userguide/yml-specification-syntax.html). Disable automatic production deployments. Keep unrelated branches and pull requests isolated from secrets.
3. Use the checked-in `amplify.jsonc` with Node.js 24. It installs with `npm ci`, builds the study files and invokes the official Next adapter in `dashboard`. Output goes to `dashboard/.amplify`. Keep the middleware and compute destinations in the generated manifest. A single-page fallback would incorrectly intercept protected pages, APIs and provider callbacks.
4. Supply the two public Amplify settings at build time and to the runtime. Set APP_ORIGIN at runtime and configure the matching HTTPS hostname, DNS, managed certificate, HTTPS redirects and verified email sender. Set Google credentials per [setup](setup.md). Confirm direct refreshes of every protected path including the old `/generate`, `/keyboard-trainer?key=KeyQ` and `/study/index.html?page=quiz` links.
5. Use a network-restricted managed PostgreSQL instance reachable from server compute. Enforce TLS with certificate verification, encryption at rest, connection limits and point-in-time recovery. Run the database migration as a separate owner before the feature reaches preview. Confirm the runtime login cannot assume a privileged role. Never publish database access to browsers.
6. Store a JSON object containing DATABASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET in AWS Secrets Manager. Set KEYPALACE_SECRET_ARN to that environment's ARN. Grant the compute identity only `secretsmanager:GetSecretValue` on the specified secret, plus `kms:Decrypt` on the exact customer-managed key if used. Limit administrative auth calls to the intended backend. Verify SigV4 admin deletion with a disposable account. Keep deployment, migration and runtime permissions separate. Rotate by replacing the secret and restarting compute so warm pools reload it.
7. Configure CloudWatch log retention, a confirmed SNS alarm destination and a monthly account budget. The optional [CloudFormation template](../ops/monitoring.yml) takes the log group, topic ARN, contact and amount in USD. It alerts on three API failures in five minutes, 80% actual expenditure and 100% forecast. Review and test notifications before relying on them. Budget alerts do not cap spending. SENTRY_DSN enables fixed server failure messages with automatic integrations disabled. Browser error counts are opt-in. Never enable request body capture, replay or credential logging.

## Razorpay test configuration

Use [Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) with automatic capture. Configure test keys and a separate test webhook secret. Register `https://<preview-host>/api/payments/webhook` for payment.captured, order.paid, payment.failed, refund.processed and applicable payment.dispute events. Preserve the raw body and both Razorpay signature and event-ID headers. Follow [Razorpay webhook validation](https://razorpay.com/docs/webhooks/validate-test/). Test retries during secret rotation before switching secrets.

Only a server-owned order and provider-confirmed capture in INR can activate access. Closing checkout leaves the order reusable. Billing refresh reconciles outstanding orders against the provider. The server records one receipt per capture. Refunds including partial refunds and disputes conservatively suspend the grant. Review disputes manually with the provider before reinstatement. Replayed payment events cannot restore revoked access. The text download is a test receipt.

Pricing lives in `keypalace.plans`. Change prices through reviewed owner migrations. The default is 29900 paise and the standard price is 49900. Clear or reconcile earlier pending orders before changing the price. An order with a different price is blocked for support review.

## Verification before rollout

- Register, reject weak passwords and missing consent, verify email, resend a link, sign in and reset a password. Confirm Google callback, link, logout, revoked sessions, expiry and account deletion on disposable users.
- Use two isolated browser profiles. Check cross-device sync and sign-out. Confirm RLS rejects cross-account palace, room, progress and receipt access. Check that a local backup and a failed import leave originals unchanged.
- Fill ten rooms across palaces. Race two creations at nine rooms. Delete, replace, import, duplicate and accept AI previews. Check the failed-request retry and weekly countdown. Verify provider keys are absent from storage, server logs, exports and telemetry.
- Test checkout cancellation, retry, failure, provider delay, capture, duplicate or reordered webhooks, refund and dispute. Check history after sign-out and sign-in. Verify webhook delivery and repeat the test with a deliberately invalid signature.
- Validate mobile layouts, keyboard navigation, focus, both themes and direct route refreshes. Verify CSP with the actual Google and Razorpay flows. Confirm real response size and compute time limits with image-heavy workspaces and multi-batch generations.
- Review the npm overrides after upgrading the Amplify SDK or Workbox. Recheck audit and cross-host sessions. Test alerts, restore a backup and exercise rollback.

## Backup and rollback

Take an encrypted snapshot before a release. Configure and test automated backups, retention and point-in-time restore in each environment. Keep a restricted logical backup with `pg_dump -Fc` using an authorized backup role that can read all protected rows. Store it encrypted with a dedicated key and verify a restore into an isolated database with the roles recreated. Validate the migration ledger, row counts, account isolation, entitlements and receipts before cutover.

To roll back, pause writes and checkout, keep provider event history, select the last verified Amplify artifact and check schema compatibility. Apply a reviewed forward correction or restore into a separate database at the chosen point in time. Validate first, switch the runtime secret, recycle connections, reconcile orders and replay unprocessed signed events. Never force-push or destroy the original database. Reconcile interrupted account deletions across Amplify and PostgreSQL before reopening access. Auth deletion and PostgreSQL commits are separate systems.
