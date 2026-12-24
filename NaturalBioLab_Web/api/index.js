import {isTesting,testBar,testPdf} from '../lib/testing.mjs'
import { published, render, origin } from '../lib/content.mjs'
import { renderCheckoutPage } from '../lib/checkout-page.mjs'
import { renderSuccessPage } from '../lib/success-page.mjs'
import snapshot from '../lib/snapshot.mjs'
import { payment } from '../lib/paypal.mjs'

// Vercel Web Analytics for server-rendered HTML. Retain campaign attribution,
// but never include checkout tokens, form values or arbitrary query strings.
const analytics = `<script>
window.va = window.va || function(){ (window.vaq = window.vaq || []).push(arguments) }
window.va('beforeSend', function(event) {
  const url = new URL(event.url,location.origin)
  const clean = new URL(url.pathname,url.origin)
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']) {
    const value = url.searchParams.get(key)
    if (value) clean.searchParams.set(key,value)
  }
  return { ...event, url:clean.href }
})
</script>
<script defer src="/_vercel/insights/script.js"></script>`

let last = snapshot

export default async function handler(req,res) {
  const params = new URL(req.url,'https://natural-biolab-relief.vercel.app').searchParams
  const route=params.get('route')
  if(route==='paypal-create') return payment(req,res,'create')
  if(route==='paypal-capture') return payment(req,res,'capture')
  if(!['GET','HEAD'].includes(req.method)) {
    res.setHeader('Allow','GET, HEAD')
    res.statusCode=405
    return res.end()
  }
  const testing=isTesting()
  if(testing) res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive')
  if(route==='test-pdf') {
    res.setHeader('Cache-Control','no-store')
    if(!testing){res.statusCode=404;return res.end()}
    res.statusCode=200
    res.setHeader('Content-Type','application/pdf')
    res.setHeader('Content-Disposition','attachment; filename="Natural-BioLab-TEST.pdf"')
    return res.end(req.method==='HEAD'?undefined:testPdf())
  }
  const send=page=>{
    if(testing) page=page.replace('<title>','<title>TEST ONLY | ').replace(/<body[^>]*>/,tag=>tag+testBar)
    else if(process.env.VERCEL_ENV==='production' && (!route || route==='checkout')) {
      page=page.replace('</head>',analytics+'\n</head>')
    }
    return res.end(req.method==='HEAD'?undefined:page)
  }
  res.setHeader('Content-Type','text/html; charset=utf-8')
  const paypal = route==='checkout' ? ' https://*.paypal.com https://*.paypalobjects.com https://*.venmo.com' : ''
  res.setHeader('Content-Security-Policy',[
    "default-src 'self'", "script-src 'self' 'unsafe-inline'"+paypal, "connect-src 'self'"+paypal,
    "frame-src 'self'"+paypal,
    "img-src 'self' data: blob: "+origin+paypal,"media-src 'self' blob: "+origin+paypal,
    "style-src 'self' 'unsafe-inline'"+paypal, "base-uri 'self'", "object-src 'none'",
    "form-action 'self' https://*.paypal.com", "frame-ancestors 'self'"
  ].join('; '))
  res.statusCode=200
  if(route==='checkout'||route==='success') {
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Robots-Tag','noindex')
    const html=route==='success' ? renderSuccessPage(params) : renderCheckoutPage(params,req.headers?.['x-vercel-ip-country'])
    return send(html)
  }
  let fresh=true
  try { last=await published() } catch { fresh=false }
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control',fresh?'s-maxage=30, stale-while-revalidate=60':'s-maxage=10')
  if(testing) return send(render({...last,current:{...last.current,paypalUrl:''}}))
  return send(render(last))
}
