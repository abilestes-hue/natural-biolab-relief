import { isTesting, sandboxActions, testControls } from './testing.mjs'
import {getPayPalConfig} from './paypal.mjs'

// Customer-facing copy can also be changed through Vercel environment variables.
const fields = {
  heading: 'Additional details',
  note: 'One-time payment · No subscription',
  button: 'Continue to PayPal',
  accent: '#1873ba'
}
function escape(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
const text=(name,fallback)=>escape((process.env[name]?.trim()||fallback).slice(0,250))
const regions='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ')
const names=new Intl.DisplayNames(['en'],{type:'region'})
const countries=regions.map(code=>[code,names.of(code)]).sort((a,b)=>a[1].localeCompare(b[1],'en'))

export function renderCheckoutPage(params=new URLSearchParams(),country='US') {
  const testing=isTesting()
  const {clientId,clientSecret}=getPayPalConfig()
  const demo=testing && !(clientId && clientSecret)
  const id=demo ? 'sb' : clientId.replace(/^(['"])(.*)\1$/, '$2').trim()
  const sdk=new URL(testing?'https://www.sandbox.paypal.com/sdk/js':'https://www.paypal.com/sdk/js')
  sdk.search=new URLSearchParams({'client-id':id,currency:'USD',components:'buttons',intent:'capture',
    'enable-funding':'card','disable-funding':'paylater,venmo,credit',locale:'en_US',commit:'true'})
  const accent=/^#[0-9a-f]{6}$/i.test(process.env.CHECKOUT_ACCENT||'')?process.env.CHECKOUT_ACCENT:fields.accent
  const selected=regions.includes(country)?country:'US'
  const options=countries.map(([code,name])=>'<option value="'+code+'"'+(code===selected?' selected':'')+'>'+escape(name)+'</option>').join('')
  const message=testing && params.get('simulate')==='declined'?'Test payment declined. No charge was made. Try another payment method.':
    params.has('error')?'We couldn’t open PayPal. Please try again later or contact Natural BioLab.':
    params.has('canceled')?'Checkout canceled. No payment was taken.':''
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout – Natural BioLab</title>
<link rel="icon" href="/mark.svg">
<style>
@font-face{font-family:DM;src:url('/DMSans_400Regular.woff');font-display:swap}
@font-face{font-family:DM;src:url('/DMSans_700Bold.woff');font-weight:700;font-display:swap}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;background:white;color:#242628;font:15px/1.45 DM,Arial,sans-serif;-webkit-font-smoothing:antialiased}
main{min-height:100vh;min-height:100svh;display:grid;grid-template-columns:calc(50% + 64px) auto}
.left{width:100%;max-width:674px;justify-self:end;display:flex;flex-direction:column;padding:58px 58px 28px}
.right{background:#fafafa;border-left:1px solid #dedede;padding:58px}
aside{max-width:430px}
p,h1,h2,dl,dd{margin:0}
a{color:${accent};text-underline-offset:2px}
a:focus-visible,button:focus-visible{outline:3px solid ${accent};outline-offset:4px}
h1{font-size:19px;line-height:1.3;letter-spacing:-.25px;margin:32px 0 18px}
h2{font-size:15px;font-weight:700;line-height:1.35}
.line,.item,.money{display:flex;align-items:center;justify-content:space-between;gap:12px}
label{display:block;font-size:14px;font-weight:500}
input,select{display:block;width:100%;margin-top:6px;font:inherit;color:inherit;border:1px solid #cfd1d4;border-radius:5px;background:#fff;padding:0 12px}
input{height:52px;font-size:16px}
select{height:41px}
input:focus,select:focus{border-color:${accent};box-shadow:0 0 0 3px color-mix(in srgb,${accent} 21%,transparent);outline:none}
.line a{font-size:14px}
.pay{margin:32px 0 0}
#buttons{width:100%;position:relative;isolation:isolate}
#pending,.hint{font-size:14px;text-align:center;color:#64686d}
#feedback{font-size:14px;color:#a5381a;line-height:1.5}
#feedback:not(:empty){margin:0 0 16px}
#fallback button{background:#ffc439;border:none;border-radius:5px;min-height:55px;width:100%;font:700 17px DM,Arial,sans-serif;cursor:pointer;color:#172d54}
#fallback p{margin-top:12px}
.item{align-items:flex-start;gap:15px}
.book{width:63px;height:70px;border-radius:7px;object-fit:cover;border:1px solid #ddd;background:#111}
.product{flex:1;padding-top:6px}
.product p{color:#64686d;font-size:13px;margin-top:5px}
.original{margin-top:6px;font-variant-numeric:tabular-nums;white-space:nowrap}
.offer{display:flex;align-items:center;gap:9px;border:1px solid #dfe1df;border-radius:5px;padding:12px 14px;margin:28px 0 20px;background:#fff;color:#28583f;font-size:14px}
.money{margin:15px 0;font-variant-numeric:tabular-nums}
.total{border-top:1px solid #e0e0e0;padding-top:17px;font-size:20px;font-weight:700}
.total small{color:#686b70;font-size:13px;font-weight:400;margin-right:6px}
.note{color:#686b70;font-size:13px}
footer{margin-top:auto;padding-top:56px;font-size:13px;text-align:center;color:#686b70}
footer p{display:flex;align-items:center;gap:6px;justify-content:center;margin-bottom:4px}
footer a{color:inherit}
svg{flex:none;width:16px;height:16px;stroke:currentColor;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:1100px){.left,.right{padding:42px 32px 24px}}
@media(max-width:780px){
 main{display:flex;flex-direction:column}
 .left,.right{padding:24px max(20px,calc((100% - 520px)/2));max-width:none}
 .left{flex:1}
 .right{order:-1;border:0;border-bottom:1px solid #dedede}
 aside{max-width:none}
 .item{align-items:center}
 .product,.original{padding:0;margin:0}
 .book{width:48px;height:55px}
 .money{font-size:14px;margin:7px 0}
 .total{font-size:18px;margin:10px 0 0;padding-top:10px}
 .offer{margin:14px 0 10px;padding:0;background:none;border:none;font-size:13px}
 .note{margin-top:3px}
 h1{margin:22px 0 12px}
 select{height:46px;font-size:16px}
 .pay{margin-top:24px}
 footer{padding-top:36px}
}
</style>
</head>
<body>
<main>
<section class="left" aria-label="Payment">
  ${testing?'<p style="margin:0 0 20px;font-weight:700;color:#804800">Sandbox only · Never enter a real card or PayPal password.</p>':''}
  <form id="details" onsubmit="return false">
    <div class="line"><label for="email">Email address</label><a href="/">Back to store</a></div>
    <input id="email" type="email" maxlength="254" placeholder="Your email address" autocomplete="email" inputmode="email">
    <h1>${text('CHECKOUT_HEADING',fields.heading)}</h1>
    <label for="country">Country</label>
    <select id="country" autocomplete="country">${options}</select>
  </form>
  <section class="pay" aria-label="Payment methods">
    <p id="feedback" role="alert">${message}</p>
    <p id="pending" role="status">Loading secure payment options…</p>
    <div id="buttons"></div>
    ${demo?'<div id="fallback" hidden><p class="hint">Sandbox buttons unavailable. Use the simulation controls in the order summary.</p></div>':`<form id="fallback" hidden method="post" action="/api/paypal-create">
      <button type="submit">${text('CHECKOUT_BUTTON',fields.button)}</button>
      <p class="hint">You can also pay by debit or credit card if PayPal offers guest checkout.</p>
    </form>
    <noscript><style>#pending,#details{display:none}</style><form method="post" action="/api/paypal-create"><button>Continue to PayPal</button></form></noscript>`}
  </section>
  <footer>
    <p><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Payments are securely processed by PayPal</p>
    <a href="/">Natural BioLab</a> &nbsp;·&nbsp; <a href="https://ig.me/m/naturalbiolab" target="_blank" rel="noopener">Contact support</a>
  </footer>
</section>
<section class="right" aria-label="Order summary">
 <aside>
  <div class="item">
    <img class="book" alt="" src="/cover.png">
    <div class="product"><h2>The 5-Minute Natural Relief Bible</h2><p>Digital PDF · 30 protocols</p></div>
    <span class="original">$39.00</span>
  </div>
  <div class="offer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>$32.00 discount applied</div>
  <dl>
    <div class="money"><dt>Subtotal</dt><dd>$39.00</dd></div>
    <div class="money"><dt>On sale</dt><dd>− $32.00</dd></div>
    <div class="money"><dt>Shipping</dt><dd>$0.00</dd></div>
    <div class="money total"><dt>Total</dt><dd><small>USD</small>$7.00</dd></div>
  </dl>
  <p class="note">${text('CHECKOUT_NOTE',fields.note)}</p>
  ${testing?testControls:''}
 </aside>
</section>
</main>
<script>
const get=id=>document.getElementById(id)
const pending=get('pending'),fallback=get('fallback'),feedback=get('feedback')
let rendered=false,approved=false
function showFallback(){
  if(rendered||approved)return
  get('buttons').hidden=true
  pending.hidden=true
  fallback.hidden=false
}
const timeout=setTimeout(showFallback,12000)
function startCheckout(){
  if(!window.paypal?.Buttons)return showFallback()
  const buttons=window.paypal.Buttons({
    style:{layout:'vertical',color:'gold',shape:'rect',height:55,label:'paypal'},
    onClick(data,actions){
      feedback.textContent=''
      return get('details').reportValidity()?actions.resolve():actions.reject()
    },
    ${demo?sandboxActions:`async createOrder(){
      const email=get('email').value.trim()
      const country=get('country').value
      const r=await fetch('/api/paypal-create',{method:'POST',
        headers:{'Content-Type':'application/json','X-NBL-Checkout':'sdk'},
        body:JSON.stringify({email,country})})
      const order=await r.json()
      if(!r.ok || !order.id)throw Error('Order unavailable')
      return order.id
    },
    onApprove(data){
      approved=true
      get('buttons').hidden=true
      fallback.hidden=true
      pending.hidden=false
      pending.textContent='Verifying payment…'
      window.location.assign('/success?token='+encodeURIComponent(data.orderID))
    },`}
    onCancel(){
      feedback.textContent='Checkout canceled. You can choose another payment method.'
    },
    onError(){
      if(approved)return
      feedback.textContent='We couldn’t open the payment form. Please try again or continue on PayPal.'
      fallback.hidden=false
      pending.hidden=true
    }
  })
  if(!buttons.isEligible())return showFallback()
  buttons.render('#buttons').then(()=>{
    clearTimeout(timeout)
    rendered=true
    get('buttons').hidden=false
    pending.hidden=true
    fallback.hidden=true
  }).catch(showFallback)
}
</script>
${id?'<script async src="'+escape(sdk.href)+'" onload="startCheckout()" onerror="showFallback()"></script>':'<script>showFallback()</script>'}
</body>
</html>`
}
