import { published, render, origin } from '../lib/content.mjs'
import { renderCheckoutPage } from '../lib/checkout-page.mjs'
import { renderSuccessPage } from '../lib/success-page.mjs'
import { getPayPalAccessToken } from '../lib/paypal.mjs'
import snapshot from '../lib/snapshot.mjs'

let last = snapshot

function jsonRes(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  return res.end(JSON.stringify(data))
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}')
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

export default async function handler(req, res) {
  const route = new URL(req.url, 'http://localhost').searchParams.get('route') || ''

  if (route === 'paypal-create') {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return jsonRes(res, 405, { error: 'Method not allowed' })
    }
    try {
      const host = req.headers['x-forwarded-host'] || req.headers.host || 'natural-biolab-relief.vercel.app'
      const proto = req.headers['x-forwarded-proto'] || 'https'
      const baseOrigin = `${proto}://${host}`
      const { accessToken, baseUrl } = await getPayPalAccessToken()
      const resp = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              description: 'The 5-Minute Natural Relief Bible (Digital PDF Playbook)',
              amount: { currency_code: 'USD', value: '7.00' },
            },
          ],
          payment_source: {
            paypal: {
              experience_context: {
                brand_name: 'Natural BioLab',
                landing_page: 'GUEST_CHECKOUT',
                shipping_preference: 'NO_SHIPPING',
                user_action: 'PAY_NOW',
                return_url: `${baseOrigin}/success`,
                cancel_url: `${baseOrigin}/checkout?canceled=1`,
              },
            },
          },
        }),
      })
      const order = await resp.json()
      const approveUrl = (order.links || []).find(
        (l) => l.rel === 'payer-action' || l.rel === 'approve'
      )?.href
      if (!resp.ok || !order.id || !approveUrl) {
        return jsonRes(res, 500, {
          error: order.message || order.details?.[0]?.description || 'Unable to start PayPal checkout',
          details: order,
        })
      }
      return jsonRes(res, 200, { id: order.id, approveUrl })
    } catch (err) {
      return jsonRes(res, 500, { error: err.message || 'PayPal create-order error' })
    }
  }

  if (route === 'paypal-capture') {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return jsonRes(res, 405, { error: 'Method not allowed' })
    }
    try {
      const body = await readJsonBody(req)
      const orderID = (body.orderID || '').trim()
      if (!/^[A-Z0-9]{10,32}$/.test(orderID)) {
        return jsonRes(res, 400, { error: 'Invalid PayPal order token' })
      }
      const { accessToken, baseUrl } = await getPayPalAccessToken()
      const resp = await fetch(`${baseUrl}/v2/checkout/orders/${orderID}/capture`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      })
      const capture = await resp.json()
      const alreadyCaptured = capture.details?.[0]?.issue === 'ORDER_ALREADY_CAPTURED'
      if (!alreadyCaptured && (!resp.ok || capture.status !== 'COMPLETED')) {
        return jsonRes(res, 400, {
          error: capture.message || capture.details?.[0]?.description || 'Payment not completed',
        })
      }
      const downloadUrl = (process.env.PDF_DOWNLOAD_URL || '').trim()
      return jsonRes(res, 200, { status: 'COMPLETED', orderID, downloadUrl })
    } catch (err) {
      return jsonRes(res, 500, { error: err.message || 'PayPal capture error' })
    }
  }

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD')
    res.statusCode = 405
    return res.end()
  }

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
