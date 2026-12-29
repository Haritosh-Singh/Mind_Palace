// Never forward the error, request, URL, stack, cookies, user identity or third-party response.
let ready = false
export async function reportFailure(method: string) {
  const operation = ['GET', 'PATCH', 'POST', 'DELETE'].includes(method) ? method : 'OTHER'
  console.error(JSON.stringify({ event: 'keypalace.api.failure', operation }))
  const dsn = process.env.SENTRY_DSN
  if (!dsn) return
  try {
    const Sentry = await import('@sentry/node')
    if (!ready) {
      Sentry.init({
        dsn,
        defaultIntegrations: false,
        sendClientReports: false,
        enableRuntimeChannelInjection: false,
        maxBreadcrumbs: 0,
        includeLocalVariables: false,
        beforeSend: ({ type, message, event_id, timestamp, level }) => ({
          type,
          message,
          event_id,
          timestamp,
          level,
        }),
      })
      ready = true
    }
    Sentry.captureMessage('KeyPalace API failure · ' + operation, 'error')
    await Sentry.flush(1200)
  } catch {
    // Diagnostics should never replace the API response.
  }
}
