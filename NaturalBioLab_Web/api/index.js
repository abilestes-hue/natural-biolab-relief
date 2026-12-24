import { published, render, origin } from '../lib/content.mjs'
import { renderCheckoutPage } from '../lib/checkout-page.mjs'
import { renderSuccessPage } from '../lib/success-page.mjs'
import snapshot from '../lib/snapshot.mjs'
import { payment } from '../lib/paypal.mjs'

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
    const html=route==='success' ? renderSuccessPage() : renderCheckoutPage(params,req.headers?.['x-vercel-ip-country'])
    return res.end(req.method==='HEAD'?undefined:html)
  }
  let fresh=true
  try { last=await published() } catch { fresh=false }
  res.setHeader('Cache-Control','public, max-age=0, must-revalidate')
  res.setHeader('Vercel-CDN-Cache-Control',fresh?'s-maxage=30, stale-while-revalidate=60':'s-maxage=10')
  return res.end(req.method==='HEAD'?undefined:render(last))
}
