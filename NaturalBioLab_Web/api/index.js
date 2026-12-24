import { published, render, origin } from '../lib/content.mjs'
import { renderCheckoutPage } from '../lib/checkout-page.mjs'
import { renderSuccessPage } from '../lib/success-page.mjs'
import snapshot from '../lib/snapshot.mjs'

let last = snapshot

export default async function handler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD')
    res.statusCode = 405
    return res.end()
  }

  const route = new URL(req.url, 'http://localhost').searchParams.get('route') || ''
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      `img-src 'self' data: blob: ${origin}`,
      `media-src 'self' blob: ${origin}`,
      "style-src 'self' 'unsafe-inline'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'",
    ].join('; ')
  )

  if (route === 'checkout') {
    res.setHeader('Cache-Control', 'no-store')
    res.statusCode = 200
    return res.end(req.method === 'HEAD' ? undefined : renderCheckoutPage())
  }

  if (route === 'success') {
    res.setHeader('Cache-Control', 'no-store')
    res.statusCode = 200
    return res.end(req.method === 'HEAD' ? undefined : renderSuccessPage())
  }

  let fresh = true
  try {
    last = await published()
  } catch {
    fresh = false
  }
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control', fresh ? 's-maxage=30, stale-while-revalidate=60' : 's-maxage=10')
  res.statusCode = 200
  res.end(req.method === 'HEAD' ? undefined : render(last))
}
