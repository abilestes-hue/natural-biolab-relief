export function renderCheckoutPage() {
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
  .co-badge{display:inline-block;padding:4px 12px;border-radius:99px;background:rgba(212,175,55,.14);color:#e8c56b;font-size:.78rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;margin-bottom:12px}
  .co-title{font-family:'Poppins',sans-serif;font-size:1.75rem;line-height:1.2;margin:0 0 10px;color:#fff}
  .co-sub{color:#b9b6ae;font-size:.96rem;margin:0 0 18px}
  .co-cover{width:100%;border-radius:12px;margin-bottom:18px;border:1px solid rgba(255,255,255,.08)}
  .co-list{list-style:none;padding:0;margin:0;display:grid;gap:10px;color:#e5e3dc;font-size:.94rem}
  .co-list li{display:flex;gap:10px;align-items:flex-start}
  .co-list li::before{content:"✓";color:#4ade80;font-weight:700}
  .co-summary{border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1);padding:16px 0;margin:18px 0;display:flex;justify-content:space-between;align-items:center}
  .co-price{font-size:1.6rem;font-weight:700;color:#e8c56b}
  .co-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:16px 20px;border-radius:12px;border:none;background:linear-gradient(135deg,#e8c56b,#c99d3b);color:#111;font-weight:700;font-size:1.05rem;cursor:pointer;transition:transform .15s}
  .co-btn:hover{transform:translateY(-1px)}
  .co-btn:disabled{opacity:.65;cursor:wait}
  .co-methods{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:14px;font-size:.82rem;color:#a8a59e}
  .co-pill{padding:4px 10px;border-radius:6px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1)}
  .co-err{margin-top:12px;color:#f87171;font-size:.9rem;min-height:1.2em;text-align:center}
  .co-note{margin-top:16px;font-size:.84rem;color:#9e9b93;line-height:1.5;text-align:center}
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
      <h2 style="margin:0 0 6px;color:#fff;font-size:1.35rem">Complete Your Access</h2>
      <p style="margin:0;color:#a8a59e;font-size:.9rem">One-time payment in USD · No subscription</p>
      <div class="co-summary">
        <div>
          <strong style="color:#fff;display:block">Complete Digital Playbook (PDF)</strong>
          <small style="color:#9e9b93">US Letter &amp; Mobile-Friendly · 39–45 Pages</small>
        </div>
        <div class="co-price">$7 <s style="font-size:.95rem;color:#78756e;font-weight:400">$39</s></div>
      </div>
      <button id="pay-redirect-btn" class="co-btn" type="button">
        Continue to PayPal / Debit &amp; Credit Card →
      </button>
      <div class="co-methods">
        <span class="co-pill">PayPal</span>
        <span class="co-pill">Visa / Mastercard Debit</span>
        <span class="co-pill">Credit Card</span>
        <span class="co-pill">256-Bit SSL</span>
      </div>
      <p id="co-err" class="co-err" role="alert"></p>
      <p class="co-note">
        You will be taken securely to PayPal’s official checkout page, where you can sign in to PayPal or choose <strong>“Pay with Debit or Credit Card”</strong> without a PayPal account. Right after payment, you will return here for your instant PDF download.
      </p>
    </div>
  </div>
</div>
<script>
const btn = document.getElementById('pay-redirect-btn');
const errEl = document.getElementById('co-err');
if (new URLSearchParams(location.search).get('canceled')) {
  errEl.textContent = 'Checkout was canceled. You can try again anytime below.';
}
btn.addEventListener('click', async () => {
  btn.disabled = true;
  btn.textContent = 'Opening secure PayPal checkout...';
  errEl.textContent = '';
  try {
    const r = await fetch('/api/paypal-create', { method: 'POST' });
    const d = await r.json();
    if (!r.ok || !d.approveUrl) {
      throw new Error(d.error || 'Could not open PayPal checkout.');
    }
    window.location.href = d.approveUrl;
  } catch (e) {
    errEl.textContent = e.message || 'Unable to connect to PayPal. Please try again.';
    btn.disabled = false;
    btn.textContent = 'Continue to PayPal / Debit & Credit Card →';
  }
});
</script>
</body>
</html>`
}
