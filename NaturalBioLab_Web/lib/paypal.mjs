import { isTesting } from './testing.mjs'

export function getPayPalConfig() {
  const sandbox=isTesting()
  const mode=sandbox?'sandbox':'live'
  const clientId=(sandbox ? process.env.PAYPAL_SANDBOX_CLIENT_ID : process.env.PAYPAL_CLIENT_ID)?.trim() || ''
  const clientSecret=(sandbox ? process.env.PAYPAL_SANDBOX_CLIENT_SECRET : process.env.PAYPAL_CLIENT_SECRET)?.trim() || ''
  const baseUrl=sandbox?'https://api-m.sandbox.paypal.com':'https://api-m.paypal.com'
  return {clientId,clientSecret,mode,baseUrl}
}

import { randomUUID } from 'node:crypto'

const sku = 'NBL-RELIEF-PDF-30'
const price = { currency_code: 'USD', value: '7.00' }
const samePrice = a => a?.currency_code === 'USD' && a.value === '7.00'
const site = 'https://natural-biolab-relief.vercel.app'
const validId = id => typeof id === 'string' && /^[A-Z0-9]{10,32}$/.test(id)
const failure = code => Object.assign(new Error(code), { code })
const note = (stage, r, data) => console.error('PayPal',stage,r.status,
  String(data?.details?.[0]?.issue || data?.name || data?.error || '').replace(/[^a-z_0-9]/ig,'').slice(0,60),
  r.headers.get('paypal-debug-id') || '')

function settings() {
  const cfg = getPayPalConfig()
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production' && cfg.mode !== 'sandbox')
    throw failure('preview')
  if (!['live','sandbox'].includes((process.env.PAYPAL_MODE || 'live').trim().toLowerCase()))
    throw failure('setup')
  const clean = s => s.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
  const id = clean(cfg.clientId), secret = clean(cfg.clientSecret)
  if (!id || !secret) throw failure('setup')
  const host = cfg.mode === 'sandbox' ? 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || 'natural-biolab-testing.vercel.app') : site
  return { ...cfg, id, secret, host }
}

async function request(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(9500), redirect: 'error' })
  const data = await r.json().catch(()=>({}))
  return { r, data }
}
async function connect(cfg) {
  const credentials = Buffer.from(cfg.id + ':' + cfg.secret).toString('base64')
  const { r,data } = await request(cfg.baseUrl + '/v1/oauth2/token', {
    method:'POST', headers:{ Authorization:'Basic '+credentials,'Content-Type':'application/x-www-form-urlencoded' },
    body:'grant_type=client_credentials'
  })
  if (!r.ok || !data.access_token) {
    note('oauth',r,data)
    throw failure(r.status === 401 || data.error === 'invalid_client' ? 'auth':'unavailable')
  }
  return async (path='',body,requestId) => {
    const headers = {Authorization:'Bearer '+data.access_token,'Content-Type':'application/json',Prefer:'return=representation'}
    if (requestId) headers['PayPal-Request-Id']=requestId
    const response = await request(cfg.baseUrl+'/v2/checkout/orders'+path,
      { method:body?'POST':'GET', headers, body:body ? JSON.stringify(body) : undefined })
    if (!response.r.ok) note(!path?'create':body?'capture':'lookup',response.r,response.data)
    return response
  }
}

export async function createOrder(buyer=null) {
  const cfg = settings()
  const send = await connect(cfg)
  const item = (process.env.PAYPAL_ITEM_NAME?.trim() || 'The 5-Minute Natural Relief Bible (PDF)').slice(0,120)
  const context = {
    brand_name: (process.env.PAYPAL_BRAND_NAME?.trim() || 'Natural BioLab').slice(0,100),
    landing_page:'BILLING', shipping_preference:'NO_SHIPPING', user_action:'PAY_NOW',
    return_url: cfg.host+'/success', cancel_url: cfg.host+'/checkout?canceled=1'
  }
  const order = {
    intent:'CAPTURE',
    purchase_units:[{custom_id:sku,description:item,amount:{...price,breakdown:{item_total:price}},
      items:[{name:item,sku,quantity:'1',category:'DIGITAL_GOODS',unit_amount:price}]}],
    payment_source:{paypal:{experience_context:context}}
  }
  if (buyer) {
    // The JS SDK selects the funding source, including PayPal-hosted card fields.
    // Do not preselect a wallet or supply a redirect-only payment_source.
    delete order.payment_source
    order.application_context={brand_name:context.brand_name,shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW'}
    if (buyer.email) order.payer={email_address:buyer.email,address:{country_code:buyer.country}}
  }
  let {r,data}=await send('',order,randomUUID())
  // Some PayPal profiles only accept the default landing page.
  if ([400,422].includes(r.status) && !data.id && data.details?.some(d=>d.field?.endsWith('/landing_page'))) {
    delete context.landing_page
    ;({r,data}=await send('',order,randomUUID()))
  }
  if (buyer && r.ok && validId(data.id)) return {id:data.id}
  const action=data.links?.find(l=>l.rel==='payer-action'||l.rel==='approve')?.href
  if (!r.ok || !validId(data.id) || !action) throw failure('order')
  const target = new URL(action)
  const allowed=cfg.mode==='sandbox'?'www.sandbox.paypal.com':'www.paypal.com'
  if (target.origin !== 'https://'+allowed || target.username || target.password ||
      target.searchParams.get('token')!==data.id) throw failure('redirect')
  return {id:data.id,approveUrl:target.href}
}

function verifyOrder(data,id) {
  const unit = data.purchase_units?.[0]
  if (data.id !== id || data.intent !== 'CAPTURE' || data.purchase_units?.length!==1 ||
      unit.custom_id!==sku || !samePrice(unit.amount)) throw failure('mismatch')
  return unit
}

export async function captureOrder(id) {
  if (!validId(id)) throw failure('invalid')
  const send = await connect(settings())
  const lookup = async () => {
    const {r,data}=await send('/'+id)
    if (!r.ok) throw failure('lookup')
    verifyOrder(data,id)
    return data
  }
  let order=await lookup()
  if(order.status==='APPROVED') {
    const {r,data}=await send('/'+id+'/capture',{},'nbl-'+id)
    if(!r.ok && !data.details?.some(d=>d.issue==='ORDER_ALREADY_CAPTURED')) throw failure('capture')
    order=await lookup()
  }
  const unit = verifyOrder(order,id)
  const payments=unit.payments?.captures
  if (order.status!=='COMPLETED' || payments?.length!==1 || payments[0].status!=='COMPLETED' ||
      !samePrice(payments[0].amount) || unit.payments?.refunds?.length) throw failure('unconfirmed')
  if (isTesting()) return {status:'COMPLETED',orderID:id,downloadUrl:'/api/index?route=test-pdf'}
  let downloadUrl=''
  try {
    const url=new URL(process.env.PDF_DOWNLOAD_URL?.trim())
    if(url.protocol==='https:' && !url.username && !url.password) downloadUrl=url.href
  }catch{}
  return {status:'COMPLETED',orderID:id,downloadUrl}
}

export async function payment(req,res,action) {
  res.setHeader('Cache-Control','private, no-store')
  const json=(status,obj)=>{
    res.statusCode=status
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify(obj))
  }
  if(req.method!=='POST') {
    res.setHeader('Allow','POST')
    return json(405,{error:'POST required.'})
  }
  if(req.headers['sec-fetch-site']==='cross-site') return json(403,{error:'Please return to Natural BioLab.'})
  const direct = action==='create' && (req.headers['content-type']||'').includes('application/x-www-form-urlencoded')
  const redirect=location=>{
    res.statusCode=303
    res.setHeader('Location',location)
    return res.end()
  }
  try {
    if(action==='create') {
      let buyer=null
      if (!direct && req.headers['x-nbl-checkout']==='sdk') {
        let fields=req.body
        if (typeof fields==='string') fields=JSON.parse(fields)
        const email=typeof fields?.email==='string'?fields.email.trim():''
        const country=fields?.country
        if (typeof country!=='string' || !/^[A-Z]{2}$/.test(country) ||
            (email && (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
          return json(400,{error:'Check your email address and billing country.'})
        }
        buyer={email,country}
      }
      const result=await createOrder(buyer)
      return direct ? redirect(result.approveUrl) : json(200,result)
    }
    let body=req.body
    if(body==null) {
      const parts=[]
      for await (const chunk of req) parts.push(Buffer.from(chunk))
      body=Buffer.concat(parts).toString()
    }
    if(typeof body==='string') body=JSON.parse(body)
    return json(200,await captureOrder(body?.orderID))
  }catch(e) {
    const category=['auth','setup','preview','order','invalid','unconfirmed','mismatch','capture','lookup'].includes(e.code)?e.code:'unavailable'
    console.error('Natural BioLab payment',action,category)
    if(direct) return redirect('/checkout?error='+category)
    const message=action==='create'?'PayPal checkout is temporarily unavailable. No payment was taken. Please try again later.':
      'Payment could not be verified. Check your PayPal receipt or contact @naturalbiolab before paying again.'
    return json(['invalid','unconfirmed','mismatch'].includes(category)?400:502,{error:message})
  }
}
