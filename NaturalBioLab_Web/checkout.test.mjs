import test from 'node:test'
import assert from 'node:assert/strict'
import {renderCheckoutPage} from './lib/checkout-page.mjs'
import {render} from './lib/content.mjs'
import snapshot from './lib/snapshot.mjs'
import {createOrder,captureOrder,payment} from './lib/paypal.mjs'
import create from './api/paypal-create.js'
import capture from './api/paypal/capture-order.js'
process.env.PAYPAL_CLIENT_ID='example-id'
process.env.PAYPAL_CLIENT_SECRET='notreal'
process.env.PDF_DOWNLOAD_URL='https://example.org/playbook.pdf'
const id='SAMPLE1234567890'
const approval='https://www.paypal.com/checkoutnow?token='+id
const mock=(t,steps)=>t.mock.method(globalThis,'fetch',async(url,options)=>{
 const next=steps.shift()
 assert(next,'unexpected request')
 if(typeof next==='function')return next(url,options)
 return Response.json(next)
})
const token={access_token:'demo'}
const amount={currency_code:'USD',value:'7.00'}
const unit={custom_id:'NBL-RELIEF-PDF-30',amount}
const order={id,intent:'CAPTURE',status:'APPROVED',purchase_units:[unit]}
const paid={...order,status:'COMPLETED',purchase_units:[{...unit,payments:{captures:[{status:'COMPLETED',amount}]}}]}
const res=()=>({headers:{},setHeader(k,v){this.headers[k]=v},end(data){this.body=data}})
const post={method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'}}
test('three checkout links open separately without contacting PayPal on the landing page',()=>{
 const page=render(snapshot)
 assert(!page.includes('<dialog'))
 assert.equal(page.split('href="/checkout" target="_blank" rel="noopener noreferrer"').length-1,3)
 assert(!page.includes('www.paypal.com/sdk/js'))
})
test('eligible PayPal and card buttons use the public client id, with a fixed total and a redirect fallback',()=>{
 const page=renderCheckoutPage(new URLSearchParams(),'ID')
 assert(page.includes('enable-funding=card'))
 assert(page.includes('client-id=example-id'))
 assert(!page.includes('notreal')&&!page.includes(process.env.PDF_DOWNLOAD_URL))
 assert(page.includes('<option value="ID" selected>'))
 assert(page.includes('<small>USD</small>$7.00'))
 assert(page.includes('action="/api/paypal-create" method="post"') || page.includes('method="post" action="/api/paypal-create"'))
 assert(page.includes('window.paypal.Buttons('))
 assert(page.includes('/success?token='))
})
test('SDK orders leave funding selection to PayPal and ignore browser price',async t=>{
 const r=res()
 mock(t,[token,(url,opts)=>{
   const o=JSON.parse(opts.body)
   assert.equal(o.purchase_units[0].amount.value,'7.00')
   assert.equal(o.application_context.shipping_preference,'NO_SHIPPING')
   assert.equal(o.payment_source,undefined)
   assert.equal(o.payer.email_address,'buyer@example.org')
   return Response.json({id})
 }])
 await create({method:'POST',headers:{'x-nbl-checkout':'sdk','content-type':'application/json'},body:{country:'US',email:'buyer@example.org',amount:'0.01'}},r)
 assert.equal(r.statusCode,200)
 assert.deepEqual(JSON.parse(r.body),{id})
})
test('reject malformed shopper information before API call',async()=>{
 const r=res()
 await create({method:'POST',headers:{'x-nbl-checkout':'sdk'},body:{country:'US',email:'invalid'}},r)
 assert.equal(r.statusCode,400)
})
test('escaped configuration, canceled checkout and manual retry only',()=>{
 process.env.CHECKOUT_HEADING='<test>'
 const page=renderCheckoutPage(new URLSearchParams('canceled=1'))
 assert(page.includes('&lt;test&gt;')&&page.includes('Checkout canceled')&&!page.includes('old()'))
})
test('secure direct redirect with fixed USD total',async t=>{
 const r=res()
 mock(t,[token,(url,opts)=>{
   const o=JSON.parse(opts.body)
   assert.equal(o.purchase_units[0].amount.value,'7.00')
   assert.equal(o.payment_source.paypal.experience_context.landing_page,'BILLING')
   assert.equal(o.payment_source.paypal.experience_context.return_url,'https://natural-biolab-relief.vercel.app/success')
   return Response.json({id,links:[{rel:'payer-action',href:approval}]})
 }])
 await create({...post,body:{amount:'0.01'}},r)
 assert.equal(r.statusCode,303)
 assert.equal(r.headers.Location,approval)
})
test('reject unsafe URLs',async t=>{
 mock(t,[token,{id,links:[{rel:'approve',href:approval.replace('paypal.com','paypal.com.example.org')}]}])
 await assert.rejects(createOrder(),/redirect/)
})
test('authorization failure returns review page without secrets',async t=>{
 mock(t,[()=>Response.json({error:'invalid_client',error_description:'Client Authentication failed'},{status:401})])
 const r=res();await payment(post,r,'create');assert.equal(r.headers.Location,'/checkout?error=auth')
})
test('approved order verified after capture and retry without repeat charge',async t=>{
 const m=mock(t,[token,order,paid,paid,token,paid])
 assert.equal((await captureOrder(id)).downloadUrl,process.env.PDF_DOWNLOAD_URL)
 assert.equal((await captureOrder(id)).status,'COMPLETED')
 assert.equal(m.mock.calls.filter(c=>c.arguments[0].endsWith('/capture')).length,1)
})
test('pending, refunded and mismatched orders do not unlock PDF',async t=>{
 const pending=structuredClone(paid);pending.purchase_units[0].payments.captures[0].status='PENDING'
 const refunded=structuredClone(paid);refunded.purchase_units[0].payments.refunds=[{}]
 for(const o of [pending,refunded,{...paid,purchase_units:[{...unit,amount:{...amount,value:'1.00'}}]},{...order,status:'CREATED'}]){
   const m=mock(t,[token,o])
   const r=res();await capture({...post,body:{orderID:id}},r)
   assert.equal(r.statusCode,400);assert(!r.body.includes('playbook.pdf'))
   m.mock.restore()
 }
})
test('invalid ID fails without contacting PayPal',async()=>await assert.rejects(captureOrder('123'),/invalid/))

import handler from './api/index.js'
import {getPayPalConfig} from './lib/paypal.mjs'
import {renderSuccessPage} from './lib/success-page.mjs'
import {testPdf} from './lib/testing.mjs'

function setupTestEnv(t,values) {
 const original={...process.env}
 Object.assign(process.env,values)
 t.after(()=>{
   for(const key in values) {
     if(original[key]===undefined) delete process.env[key]
     else process.env[key]=original[key]
   }
 })
}
test('production ignores simulation URLs and does not serve test files',async()=>{
 const page=renderCheckoutPage(new URLSearchParams('simulate=declined'))
 assert(!page.includes('Simulate checkout'))
 assert(!page.includes('sandbox.paypal.com'))
 assert(!renderSuccessPage(new URLSearchParams('simulate=success')).includes('route=test-pdf'))
 const r=res()
 await handler({url:'/api/index?route=test-pdf',method:'GET'},r)
 assert.equal(r.statusCode,404)
})
test('testing project never uses production credentials, redirects or PDF',async t=>{
 setupTestEnv(t,{VERCEL_PROJECT_PRODUCTION_URL:'natural-biolab-testing.vercel.app',PAYPAL_MODE:'live',PAYPAL_SANDBOX_CLIENT_ID:'',PAYPAL_SANDBOX_CLIENT_SECRET:''})
 const cfg=getPayPalConfig()
 assert.equal(cfg.clientId,'')
 assert.equal(cfg.clientSecret,'')
 assert.equal(cfg.mode,'sandbox')
 const page=renderCheckoutPage()
 assert(page.includes('www.sandbox.paypal.com/sdk/js?client-id=sb'))
 assert(!page.includes('example-id')&&!page.includes('/api/paypal-create'))
 assert(page.includes('actions.order.create')&&page.includes('actions.order.capture'))
 assert(page.includes('Simulate checkout'))
 const result=renderSuccessPage(new URLSearchParams('simulate=success'))
 assert(result.includes('Download test PDF') && !result.includes('playbook.pdf'))
 await assert.rejects(createOrder(),/setup/)
 await assert.rejects(captureOrder(id),/setup/)
 for(const html of [page,result]){
   for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(match[1])
 }
})
test('test-only storefront offers three local links even if the editor supplies a live link',async t=>{
 setupTestEnv(t,{PAYPAL_MODE:'sandbox'})
 const fake=structuredClone(snapshot)
 fake.current.paypalUrl='https://www.paypal.com/ncp/payment/FAKECHECKOUT'
 mock(t,[()=>new Response(render(fake))])
 const r=res()
 await handler({method:'GET',url:'/'},r)
 assert(r.body.includes('TEST ONLY')&&!r.body.includes('FAKECHECKOUT'))
 assert.equal(r.body.split('href="/checkout"').length-1,3)
 assert(r.headers['X-Robots-Tag'].includes('noindex'))
})
test('sandbox fulfillment uses test-only credentials, API, and PDF',async t=>{
 setupTestEnv(t,{PAYPAL_MODE:'sandbox',PAYPAL_SANDBOX_CLIENT_ID:'test-merchant',PAYPAL_SANDBOX_CLIENT_SECRET:'demo'})
 const m=mock(t,[token,paid])
 assert.equal(getPayPalConfig().clientId,'test-merchant')
 const result=await captureOrder(id)
 assert.equal(result.downloadUrl,'/api/index?route=test-pdf')
 assert(m.mock.calls.every(c=>new URL(c.arguments[0]).hostname==='api-m.sandbox.paypal.com'))
 const r=res()
 await handler({url:result.downloadUrl,method:'GET'},r)
 assert.equal(r.headers['Content-Type'],'application/pdf')
 assert(r.body.equals(testPdf()))
 assert(r.body.includes('TEST ONLY'))
 assert(!r.body.includes('playbook.pdf'))
})

test('analytics counts production pages only and filters checkout identifiers',async t=>{
 setupTestEnv(t,{VERCEL_ENV:'production',PAYPAL_MODE:'live',VERCEL_PROJECT_PRODUCTION_URL:'natural-biolab-relief.vercel.app'})
 mock(t,[()=>new Response(render(snapshot))])
 const html=async route=>{
   const r=res()
   await handler({url:route,method:'GET'},r)
   return r.body
 }
 const script='/_vercel/insights/script.js'
 const checkout=await html('/api/index?route=checkout')
 for (const page of [await html('/'),checkout]) assert.equal(page.split(script).length,2)
 let filter
 const js=checkout.match(/<script>([\s\S]*?)<\/script>/)[1]
 new Function('window','location',js)({va:(name,f)=>{if(name==='beforeSend')filter=f}},{origin:'https://example.org'})
 assert.equal(filter({url:'https://example.org/?utm_source=instagram&token=private#reviews'}).url,'https://example.org/?utm_source=instagram')
 assert(!(await html('/api/index?route=success&token=test')).includes(script))
 process.env.VERCEL_ENV='preview'
 assert(!(await html('/api/index?route=checkout')).includes(script))
 process.env.VERCEL_ENV='production'
 process.env.PAYPAL_MODE='sandbox'
 assert(!(await html('/api/index?route=checkout')).includes(script))
})
