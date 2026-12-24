// This is a deployment setting. Never take the environment from query parameters,
// cookies or request headers.
export function isTesting() {
  const productionName = process.env.VERCEL_PROJECT_PRODUCTION_URL || ''
  return productionName.startsWith('natural-biolab-testing.') ||
    (process.env.PAYPAL_MODE || '').trim().toLowerCase() === 'sandbox'
}

export const testBar = `<div role="status" style="font:700 14px/1.45 Arial,sans-serif;text-align:center;background:#ffe5ac;color:#482905;padding:11px 16px">
  TEST ONLY &nbsp;·&nbsp; PayPal Sandbox &nbsp;·&nbsp; No real charges. Use test data only.
</div>`

export const testControls = `<section aria-label="Simulate checkout" style="margin-top:28px;padding:18px;border:1px solid #e1cc9e;background:#fffbf2;border-radius:8px">
  <strong style="font-size:16px">Simulate checkout</strong>
  <p style="font-size:14px;margin:6px 0 14px;color:#57482e">Preview each result without entering card details or contacting PayPal. The download is a test PDF.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <a style="background:#183e33;color:#fff;padding:9px 13px;border-radius:5px;text-decoration:none" href="/success?simulate=success">Success</a>
    <a style="background:#fff;color:#852d1c;border:1px solid #eccac2;padding:8px 13px;border-radius:5px;text-decoration:none" href="/checkout?simulate=declined">Decline</a>
    <a style="background:#fff;color:#444;border:1px solid #d6d6d6;padding:8px 13px;border-radius:5px;text-decoration:none" href="/checkout?canceled=1">Cancel</a>
  </div>
</section>`

// PayPal's shared sandbox SDK uses browser-side test orders. Never use this
// as proof of payment. It can reach only the public, dummy fulfillment page.
export const sandboxActions = `
    createOrder(data,actions) {
      return actions.order.create({
        intent:'CAPTURE',
        purchase_units:[{description:'TEST ONLY - Natural BioLab PDF',amount:{currency_code:'USD',value:'7.00'}}],
        application_context:{shipping_preference:'NO_SHIPPING'}
      })
    },
    async onApprove(data,actions) {
      const result=await actions.order.capture()
      if(result.status!=='COMPLETED'){
        feedback.textContent='The sandbox transaction was not completed.'
        return
      }
      approved=true
      window.location.assign('/success?simulate=sandbox')
    },`

// Generate a stand-alone one-page PDF that cannot reference the real book.
export function testPdf() {
  const stream = [
    '0.07 0.08 0.09 rg 0 0 612 792 re f',
    '1 0.77 0.38 rg 48 715 516 3 re f',
    'BT /F1 15 Tf 48 674 Td (NATURAL BIOLAB   /   TEST ONLY) Tj ET',
    '1 1 1 rg BT /F1 30 Tf 48 595 Td (Test download successful) Tj ET',
    'BT /F1 14 Tf 48 544 Td (This file confirms that the test download works.) Tj ET',
    'BT /F1 14 Tf 48 516 Td (No real money was charged. This is not a payment receipt.) Tj ET',
    'BT /F1 14 Tf 48 488 Td (Your paid playbook is separate from this test file.) Tj ET'
  ].join('\n')+'\n'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'
  ]
  let pdf='%PDF-1.4\n'
  const offsets=[]
  objects.forEach((object,i)=>{
    offsets.push(pdf.length)
    pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n'
  })
  const start=pdf.length
  pdf+='xref\n0 6\n0000000000 65535 f \n'
  for(const pos of offsets) pdf+=String(pos).padStart(10,'0')+' 00000 n \n'
  return Buffer.from(pdf+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n','ascii')
}
