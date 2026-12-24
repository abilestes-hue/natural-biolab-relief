import { paymentLink, renderCheckout } from './checkout.mjs'
import { html } from './template.mjs'

export const origin = 'https://natural-biolab-relief.cloudyfrost1024.chatgpt.site'

export async function published(fetchURL = fetch) {
  const response = await fetchURL(origin + '/', {
    redirect: 'error', headers: { accept: 'text/html' }, signal: AbortSignal.timeout(4000)
  })
  if (!response.ok) throw Error('Public content not available')
  const page = await response.text()
  const match = page.match(/<script\b[^>]*\bid=["']page-content["'][^>]*>([\s\S]*?)<\/script>/i)
  if (!match) throw Error('Public content not found')
  const { current, mediaInfo, preview } = JSON.parse(match[1])
  if (preview !== false || !Array.isArray(current?.bullets) || !Array.isArray(current.reviews) ||
      typeof current.title !== 'string' || !mediaInfo) throw Error('Missing published data')
  current.paypalUrl = paymentLink(current.paypalUrl || '')
  for (const id of [current.heroFile, current.storyFile, ...current.reviews.map(r => r.file)]) {
    if (id && !/^[a-f0-9-]{36}$/.test(id)) throw Error('Invalid media')
  }
  return { current, mediaInfo, preview: false }
}

export function render(state) {
  const data = JSON.stringify(state).replaceAll('<', '\\u003c')
  return renderCheckout(html, state.current.paypalUrl)
    .replace('<!--PAGE_CONTENT-->', () => '<script type="application/json" id="page-content">' + data + '</script>')
}
