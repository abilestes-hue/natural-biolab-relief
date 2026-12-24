import { writeFileSync } from 'node:fs'
import { published } from './lib/content.mjs'
try {
  const content = await published()
  writeFileSync('lib/snapshot.mjs', 'export default ' + JSON.stringify(content) + '\n')
  console.log('Saved public content for offline fallback.')
} catch (error) {
  console.warn('Using packaged snapshot. The live page will retry.', error.message)
}
