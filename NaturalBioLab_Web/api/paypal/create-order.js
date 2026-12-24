import { getPayPalAccessToken } from '../../lib/paypal.mjs'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  try {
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
        application_context: {
          brand_name: 'Natural BioLab',
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
        },
      }),
    })
    const order = await resp.json()
    if (!resp.ok || !order.id) {
      return res.status(500).json({ error: order.message || 'Unable to create PayPal order' })
    }
    return res.status(200).json({ id: order.id })
  } catch (err) {
    return res.status(500).json({ error: err.message || 'PayPal order error' })
  }
}
