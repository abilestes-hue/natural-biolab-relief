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

export const directForm = '<form hidden id="start-paypal" action="/api/paypal-create" method="post"></form>'
export const busy = `<script>
  const payForm=document.getElementById('start-paypal')
  const payButtons=document.querySelectorAll('button[form="start-paypal"]')
  const unlock=()=>payButtons.forEach(button=>{button.disabled=false;button.removeAttribute('aria-busy')})
  payForm.addEventListener('submit',e=>{
    if(e.submitter?.disabled){e.preventDefault();return}
    payButtons.forEach(button=>{button.disabled=true;button.setAttribute('aria-busy','true')})
  })
  window.addEventListener('pageshow',unlock)
</script>`

export function renderCheckout(page, checkout) {
  const { clientId, clientSecret } = getPayPalConfig()
  const review = process.env.CHECKOUT_FLOW === 'review'
  const direct = Boolean(clientId && clientSecret)
  if (!direct && !checkout) return page.replace('<!--PAYPAL_SDK-->', '')
  const href = direct ? '/checkout' : paymentLink(checkout).replaceAll('&', '&amp;')
  const delivery = direct
    ? 'Return to this site after payment to download your guide. If you need help, contact @naturalbiolab with your order reference.'
    : 'Keep your PayPal receipt. Contact @naturalbiolab with your order reference for PDF delivery.'
  const immediate = direct && !review
  return page
    .replace('<!--PAYPAL_SDK-->', '')
    .replace(/<button class="(buy(?: small)?)">([\s\S]*?)<\/button>/g, (_, cls, label) => immediate
      ? '<button type="submit" class="'+cls+'" form="start-paypal">'+label+'</button>'
      : '<a class="btn '+cls+'" href="'+href+'">'+label+'</a>')
    .replace('<!--PAYMENT_INFO-->', '<small class="payment-note"><svg aria-hidden="true"><use href="#shield"/></svg><span>PayPal · Debit or credit card where available</span></small>')
    .replace(/<!--DELIVERY-->[\s\S]*?<!--END_DELIVERY-->/,
      '<details><summary>How can I pay?</summary><p>Choose “Get Now for $7” to pay through PayPal. If available, select “Pay with Debit or Credit Card” to check out as a guest. PayPal determines eligibility.</p></details><details><summary>How do I get the full PDF?</summary><p>'+delivery+'</p></details>')
    .replace(/<dialog aria-labelledby="order-heading">[\s\S]*?<\/dialog>/, '')
    .replace('</body>', immediate ? directForm + busy + '</body>' : '</body>')
}
