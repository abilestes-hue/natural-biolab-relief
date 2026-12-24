import { getPayPalAccessToken } from '../lib/paypal.mjs'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
    const orderID = (body.orderID || '').trim()
    if (!/^[A-Z0-9]{10,32}$/.test(orderID)) {
      return res.status(400).json({ error: 'Invalid PayPal order token' })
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
      return res.status(400).json({
        error: capture.message || capture.details?.[0]?.description || 'Payment not completed',
      })
    }

    const downloadUrl = (process.env.PDF_DOWNLOAD_URL || '').trim()
    return res.status(200).json({
      status: 'COMPLETED',
      orderID,
      downloadUrl,
    })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'PayPal capture error' })
  }
}
