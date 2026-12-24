import { directForm, busy } from './checkout.mjs'
// Customize /checkout here or override individual values in Vercel.
// Set CHECKOUT_FLOW to "review" to show the order summary before PayPal.
const fields = {
  heading: 'Complete your purchase',
  note: 'One payment in USD. No subscription.',
  button: 'Continue to PayPal',
  accent: '#ffc262'
}
function text(name, fallback) {
  const raw=process.env[name]?.trim() || fallback
  return raw.slice(0,250).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}

export function renderCheckoutPage(params=new URLSearchParams()) {
  const accent=/^#[0-9a-f]{6}$/i.test(process.env.CHECKOUT_ACCENT||'')?process.env.CHECKOUT_ACCENT:fields.accent
  const message=params.has('error')?'We couldn’t open PayPal. No payment was taken. Try again later or <a href="https://ig.me/m/naturalbiolab" style="text-decoration:underline">contact Natural BioLab</a>.':
    params.has('canceled')?'Checkout canceled. You can try again when you’re ready.':''
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Secure Checkout — The 5-Minute Natural Relief Bible | Natural BioLab</title>
<meta name="theme-color" content="#060606"><link rel="icon" href="/mark.svg">
<link rel="stylesheet" href="/style.css?v=7">
<style>
  .co-wrap{max-width:960px;margin:0 auto;padding:36px 20px 64px}
  .co-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:28px}
  .co-back{color:#b9b6ae;text-decoration:none;font-size:.92rem}
  .co-back:hover{color:#fff}
  .co-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:28px;align-items:start}
  @media(max-width:820px){.co-grid{grid-template-columns:1fr}}
  .co-card{background:#111214;border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:26px}
  .co-badge{display:inline-block;padding:4px 12px;border-radius:99px;background:rgba(212,175,55,.14);color:${accent};font-size:.78rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;margin-bottom:12px}
  .co-title{font-family:'Poppins',sans-serif;font-size:1.75rem;line-height:1.2;margin:0 0 10px;color:#fff}
  .co-sub{color:#b9b6ae;font-size:.96rem;margin:0 0 18px}
  .co-cover{width:100%;border-radius:12px;margin-bottom:18px;border:1px solid rgba(255,255,255,.08)}
  .co-list{list-style:none;padding:0;margin:0;display:grid;gap:10px;color:#e5e3dc;font-size:.94rem}
  .co-list li{display:flex;gap:10px;align-items:flex-start}
  .co-list li::before{content:"✓";color:#4ade80;font-weight:700}
  .co-summary{border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1);padding:16px 0;margin:18px 0;display:flex;justify-content:space-between;align-items:center}
  .co-price{font-size:1.6rem;font-weight:700;color:${accent}}
  .co-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:16px 20px;border-radius:12px;border:none;background:${accent};color:#111;font-weight:700;font-size:1.05rem;cursor:pointer;transition:transform .15s}
  .co-btn:hover{transform:translateY(-1px)}
  .co-btn:disabled{opacity:.65;cursor:wait}
  .co-methods{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px;font-size:.82rem;color:#a8a59e}
  .co-pill{padding:4px 10px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
  .co-err{margin-top:12px;color:#f87171;font-size:.9rem;min-height:1.2em;text-align:center}
  .co-note{margin-top:16px;font-size:.84rem;color:#9e9b93;line-height:1.5;text-align:center}
  .co-err:empty{display:none}
  .co-card{min-width:0}
  .co-summary{flex-wrap:wrap;gap:14px}
  .co-grid{overflow-wrap:anywhere}
  @media(max-width:820px){.co-card:last-child{grid-row:1}.co-wrap{padding:20px 14px}.co-card{padding:20px}.co-top{gap:8px;flex-wrap:wrap}.co-back{font-size:.85rem}}
</style>
</head>
<body>
<div class="co-wrap">
  <div class="co-top">
    <a class="logo" href="/"><img src="/mark.svg" alt="">Natural<span>BioLab</span></a>
    <a class="co-back" href="/">← Back to overview</a>
  </div>
  <div class="co-grid">
    <div class="co-card">
      <span class="co-badge">Instant Digital Edition</span>
      <h1 class="co-title">The 5-Minute Natural Relief Bible</h1>
      <p class="co-sub">30 Kitchen-Cabinet Protocols for Pain, Sinuses, Gut, Sleep &amp; Inflammation</p>
      <img class="co-cover" src="/cover.png" alt="The 5-Minute Natural Relief Bible Cover">
      <ul class="co-list">
        <li>All 30 step-by-step protocols with exact household ratios</li>
        <li>Master Safety &amp; Medication Contraindication Chart</li>
        <li>Printable 1-Page Fridge Cheat Sheet &amp; 7-Day Reset Tracker</li>
        <li>Instant PDF download immediately after checkout</li>
      </ul>
    </div>
    <div class="co-card">
      <span class="co-badge">Secure Order</span>
      <h2 style="margin:0 0 6px;color:#fff;font-size:1.35rem">${text('CHECKOUT_HEADING',fields.heading)}</h2>
      <p style="margin:0;color:#a8a59e;font-size:.9rem">${text('CHECKOUT_NOTE',fields.note)}</p>
      <div class="co-summary">
        <div>
          <strong style="color:#fff;display:block">Complete Digital Playbook (PDF)</strong>
          <small style="color:#9e9b93">US Letter &amp; Mobile-Friendly · 39–45 Pages</small>
        </div>
        <div class="co-price">$7 <s style="font-size:.95rem;color:#78756e;font-weight:400">$39</s></div>
      </div>
      ${directForm}
      <button class="co-btn" type="submit" form="start-paypal">${text('CHECKOUT_BUTTON',fields.button)} →</button>
      <div class="co-methods">
        <span class="co-pill">PayPal</span>
        <span class="co-pill">Debit or credit card where available</span>
      </div>
      <p id="co-err" class="co-err" role="alert">${message}</p>
      <p class="co-note">PayPal handles your payment. If offered, choose “Pay with Debit or Credit Card” to pay without a PayPal account. Return here after payment to download your PDF.</p>
    </div>
  </div>
</div>
${busy}
</body>
</html>`
}
