import { isTesting } from './testing.mjs'

export function renderSuccessPage(params=new URLSearchParams()) {
  const testing=isTesting()
  const simulation=testing && ['success','sandbox'].includes(params.get('simulate'))
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Download Your Playbook | Natural BioLab</title>
<meta name="theme-color" content="#060606"><link rel="icon" href="/mark.svg">
<link rel="stylesheet" href="/style.css?v=7">
<style>
  .ok-wrap{max-width:620px;margin:60px auto;padding:20px}
  .ok-card{background:#111214;border:1px solid rgba(114,214,162,.35);border-radius:18px;padding:32px;text-align:center}
  .ok-pill{display:inline-block;padding:5px 14px;border-radius:99px;background:#245c43;color:#fff;font-size:.84rem;font-weight:700;margin-bottom:14px}
  .ok-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:16px 20px;border-radius:12px;background:linear-gradient(135deg,#e8c56b,#c99d3b);color:#111;font-weight:700;font-size:1.05rem;text-decoration:none;margin-top:18px}
  [hidden]{display:none!important}
</style>
</head>
<body>
<div class="ok-wrap">
  <div class="ok-card">
    <div id="ok-status" class="ok-pill">Verifying your payment...</div>
    <h1 style="color:#fff;margin:0 0 10px;font-size:1.7rem">The 5-Minute Natural Relief Bible</h1>
    <p id="ok-msg" style="color:#b9b6ae;margin:0 0 16px">Please wait a moment while we confirm your PayPal receipt.</p>
    <a id="ok-dl" class="ok-btn" href="#" target="_blank" rel="noopener" hidden>${testing?'Download test PDF ↓':'Download Full PDF Now ↓'}</a>
    <p id="ok-order" style="margin-top:14px;font-size:.85rem;color:#8e8b84"></p>
    ${testing?'<p><a href="/checkout" style="color:#ffc262">Run another test</a></p>':''}
    <a href="/" style="display:inline-block;margin-top:20px;color:#b9b6ae;font-size:.9rem">← Return to Natural BioLab</a>
  </div>
</div>
<script>
(async () => {
  const token = new URLSearchParams(location.search).get('token');
  const statusEl = document.getElementById('ok-status');
  const msgEl = document.getElementById('ok-msg');
  const dlEl = document.getElementById('ok-dl');
  const orderEl = document.getElementById('ok-order');
  ${simulation?`
  statusEl.textContent='Test only'
  msgEl.textContent='The test flow is complete. No real money was charged.'
  orderEl.textContent='Simulation · USD 7.00'
  dlEl.href='/api/index?route=test-pdf'
  dlEl.hidden=false
  return
  `:''}
  if (!token) {
    statusEl.textContent = 'Missing Order Token';
    msgEl.textContent = 'No PayPal order token was found. If you already paid, message @naturalbiolab on Instagram with your receipt.';
    return;
  }
  try {
    const r = await fetch('/api/paypal-capture', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderID: token })
    });
    const d = await r.json();
    if (!r.ok || d.status !== 'COMPLETED') throw new Error(d.error || 'Could not confirm payment.');
    statusEl.textContent = '${testing?'Sandbox payment confirmed':'Payment Confirmed ✓'}';
    msgEl.textContent = '${testing?'Your test PDF is ready. No money was charged.':'Thank you! Your complete 30-protocol digital PDF is ready below.'}';
    orderEl.textContent = 'Order Reference: ' + d.orderID;
    if (d.downloadUrl) {
      dlEl.href = d.downloadUrl;
      dlEl.hidden = false;
    } else {
      msgEl.innerHTML = 'Payment confirmed! Message <a class="textlink" href="https://ig.me/m/naturalbiolab">@naturalbiolab</a> with Order Reference <strong>' + d.orderID + '</strong> for your instant PDF.';
    }
  } catch (e) {
    statusEl.textContent = 'Verification Issue';
    msgEl.textContent = e.message || 'Please contact @naturalbiolab with your PayPal receipt.';
  }
})();
</script>
</body>
</html>`
}
