export function getPayPalConfig() {
  const clientId = (process.env.PAYPAL_CLIENT_ID || '').trim()
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET || '').trim()
  const mode = (process.env.PAYPAL_MODE || 'live').trim().toLowerCase() === 'sandbox' ? 'sandbox' : 'live'
  const baseUrl = mode === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com'
  return { clientId, clientSecret, mode, baseUrl }
}

export async function getPayPalAccessToken() {
  const { clientId, clientSecret, baseUrl } = getPayPalConfig()
  if (!clientId || !clientSecret) {
    throw new Error('Missing PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET in Vercel Environment Variables.')
  }
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const resp = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const data = await resp.json()
  if (!resp.ok || !data.access_token) {
    throw new Error(data.error_description || 'Failed to authenticate with PayPal API')
  }
  return { accessToken: data.access_token, baseUrl }
}
