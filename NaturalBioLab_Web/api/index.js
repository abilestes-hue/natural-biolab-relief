import { published, render, origin } from '../lib/content.mjs'
import snapshot from '../lib/snapshot.mjs'

let last = snapshot

export default async function handler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD')
    res.statusCode = 405
    return res.end()
  }
  let fresh = true
  try {
    last = await published()
  } catch {
    fresh = false
  }
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control', fresh ? 's-maxage=30, stale-while-revalidate=60' : 's-maxage=10')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' https://www.paypal.com https://www.sandbox.paypal.com https://www.paypalobjects.com",
      "frame-src 'self' https://www.paypal.com https://www.sandbox.paypal.com",
      "connect-src 'self' https://www.paypal.com https://www.sandbox.paypal.com https://api-m.paypal.com https://api-m.sandbox.paypal.com",
      `img-src 'self' data: blob: https://www.paypalobjects.com https://www.paypal.com ${origin}`,
      `media-src 'self' blob: ${origin}`,
      "style-src 'self' 'unsafe-inline'",
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self' https://www.paypal.com https://www.sandbox.paypal.com",
    ].join('; ')
  )
  res.statusCode = 200
  res.end(req.method === 'HEAD' ? undefined : render(last))
}
