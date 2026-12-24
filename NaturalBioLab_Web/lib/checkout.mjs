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

  // Priority 1: Redirect to our custom /checkout page -> PayPal full-page GUEST_CHECKOUT (with Debit/Credit Card)
  if (clientId) {
    return page
      .replace('<!--PAYPAL_SDK-->', '')
      .replace(/<button class="(buy(?: small)?)">([\s\S]*?)<\/button>/g,
        (_, cls, body) => '<a class="btn ' + cls + '" href="/checkout">' + body + '</a>')
      .replace('<!--PAYMENT_INFO-->', '<small class="payment-note"><svg aria-hidden="true"><use href="#shield"/></svg><span>Secure checkout · PayPal, Debit &amp; Credit Card accepted</span></small>')
      .replace(/<!--DELIVERY-->[\s\S]*?<!--END_DELIVERY-->/,
        '<details><summary>How can I pay?</summary><p>Click “Get Now for $7” to open our secure checkout page, then pay via PayPal or “Pay with Debit or Credit Card” on PayPal’s official page.</p></details>\n<details><summary>How do I get the full PDF?</summary><p>Right after payment completes, PayPal returns you to our instant download page where your PDF unlocks immediately.</p></details>')
      .replace(/<dialog aria-labelledby="order-heading">[\s\S]*?<\/dialog>/, '')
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
        '<details><summary>How can I pay?</summary><p>Choose “Get Now for $7” to open PayPal checkout. You can pay with PayPal or choose “Pay with Debit or Credit Card”.</p></details>\n<details><summary>How do I get the full PDF?</summary><p>Keep your PayPal receipt. For PDF delivery, contact <a class="textlink" href="https://ig.me/m/naturalbiolab" target="_blank" rel="noopener">@naturalbiolab</a> with your order reference.</p></details>')
      .replace(/<dialog aria-labelledby="order-heading">[\s\S]*?<\/dialog>/, '')
  }

  return page.replace('<!--PAYPAL_SDK-->', '')
}
