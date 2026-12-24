import { getPayPalAccessToken } from '../lib/paypal.mjs'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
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
            amount: {
              currency_code: 'USD',
              value: '7.00',
            },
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
    const approveLink = (order.links || []).find(
      (l) => l.rel === 'payer-action' || l.rel === 'approve'
    )?.href

    if (!resp.ok || !order.id || !approveLink) {
      return res.status(500).json({
        error: order.message || order.details?.[0]?.description || 'Unable to start PayPal checkout',
        details: order,
      })
    }
    return res.status(200).json({ id: order.id, approveUrl: approveLink })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'PayPal create-order error' })
  }
}
