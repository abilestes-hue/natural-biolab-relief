import { getPayPalConfig } from './paypal.mjs'

export const defaultCheckout = ''

export function paymentLink(raw) {
  if (typeof raw !== 'string' || raw.length > 1024) throw Error('Tautan PayPal tidak valid.')
  const input = raw.trim()
  if (!input) return ''
  const invalid = 'Gunakan Payment Link PayPal resmi untuk produk ini, misalnya https://www.paypal.com/ncp/payment/…'
  let url
  try { url = new URL(input) } catch { throw Error(invalid) }
  if (url.protocol !== 'https:' || !['paypal.com', 'www.paypal.com'].includes(url.host)
      || url.username || url.password) throw Error(invalid)
  const hosted = /^\/ncp\/payment\/([a-zA-Z0-9_-]{6,80})\/?$/.exec(url.pathname)
  if (hosted) return 'https://www.paypal.com/ncp/payment/' + hosted[1]
  const id = url.searchParams.get('hosted_button_id')
  if (url.pathname === '/cgi-bin/webscr' && url.searchParams.get('cmd') === '_s-xclick'
      && id && /^[A-Z0-9]{6,32}$/.test(id)) {
    return 'https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=' + id
  }
  throw Error(invalid)
}

export function renderCheckout(page, checkout) {
  const { clientId } = getPayPalConfig()

  // Priority 1: Embedded PayPal + Debit/Credit Card SDK when PAYPAL_CLIENT_ID is set
  if (clientId) {
    const sdkUrl = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture&enable-funding=card`
    return page
      .replace('<!--PAYPAL_SDK-->', `<script src="${sdkUrl}"></script>`)
      .replace('<!--PAYMENT_INFO-->', '<small class="payment-note"><svg aria-hidden="true"><use href="#shield"/></svg><span>Secure checkout · PayPal, Debit &amp; Credit Card accepted</span></small>')
      .replace(/<!--DELIVERY-->[\s\S]*?<!--END_DELIVERY-->/,
        '<details><summary>How can I pay?</summary><p>Click “Get Now for $7” to pay directly on this page using your PayPal account or any Debit / Credit Card (no PayPal account required).</p></details>\n<details><summary>How do I get the full PDF?</summary><p>Right after payment completes, your instant PDF download unlocks immediately on screen. You can also save your PayPal order ID or contact <a class="textlink" href="https://ig.me/m/naturalbiolab" target="_blank" rel="noopener">@naturalbiolab</a> if you ever need a fresh copy.</p></details>')
      .replace('<!--ORDER_BODY-->',
        '<div id="paypal-checkout-wrap">\n<p class="checkout-sub">Pay securely with PayPal or Debit / Credit Card below:</p>\n<div id="paypal-button-container"></div>\n<p id="paypal-status" role="status" aria-live="polite"></p>\n</div>\n<div id="paypal-success" hidden>\n<div class="success-badge">Payment Confirmed!</div>\n<p>Thank you! Order ID: <strong id="paypal-order-id"></strong></p>\n<a id="paypal-download-btn" class="btn primary" href="#" target="_blank" rel="noopener" hidden>Download Full PDF Now</a>\n<p id="paypal-fallback-msg" hidden>Send your Order ID above to <a class="textlink" href="https://ig.me/m/naturalbiolab" target="_blank" rel="noopener">@naturalbiolab</a> on Instagram for instant delivery.</p>\n</div>')
  }

  // Priority 2: Hosted PayPal payment link fallback
  if (checkout) {
    const href = paymentLink(checkout).replaceAll('&', '&amp;')
    return page
      .replace('<!--PAYPAL_SDK-->', '')
      .replace(/<button class="(buy(?: small)?)">([\s\S]*?)<\/button>/g,
        (_, cls, body) => '<a class="btn ' + cls + '" href="' + href + '" rel="noreferrer" target="_top">' + body + '</a>')
      .replace('<!--PAYMENT_INFO-->', '<small class="payment-note"><svg aria-hidden="true"><use href="#shield"/></svg><span>PayPal checkout · Debit or credit card where available</span></small>')
      .replace(/<!--DELIVERY-->[\s\S]*?<!--END_DELIVERY-->/,
        '<details><summary>How can I pay?</summary><p>Choose “Get Now for $7” to open PayPal checkout. You can pay with PayPal or choose “Pay with Debit or Credit Card” if PayPal offers that option.</p></details>\n<details><summary>How do I get the full PDF?</summary><p>Keep your PayPal receipt. For PDF delivery, contact <a class="textlink" href="https://ig.me/m/naturalbiolab" target="_blank" rel="noopener">@naturalbiolab</a> with your order reference.</p></details>')
      .replace(/<dialog aria-labelledby="order-heading">[\s\S]*?<\/dialog>/, '')
  }

  return page.replace('<!--PAYPAL_SDK-->', '')
}
