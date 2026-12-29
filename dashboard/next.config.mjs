import path from 'node:path'

const authOrigin = process.env.AMPLIFY_BACKEND_URL ? new URL(process.env.AMPLIFY_BACKEND_URL).origin : ''
const production = process.env.NODE_ENV === 'production'
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self' https://api.razorpay.com",
  "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com" + (production ? '' : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  'frame-src https://*.razorpay.com',
  "connect-src 'self' https://*.razorpay.com " + authOrigin + (production ? '' : ' ws:'),
].join('; ')

export default {
  devIndicators: false,
  turbopack: { root: path.resolve(import.meta.dirname, '..') },
  serverExternalPackages: ['pg', '@aws-sdk/client-secrets-manager', '@sentry/node'],
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL || '',
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || '',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
    ]
  },
}
