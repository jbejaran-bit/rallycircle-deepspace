import { readFileSync } from 'node:fs'
const text = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8')
const id = /^DEEPSPACE_APP_ID\s*=\s*"([^"]+)"/m.exec(text)?.[1]
const name = /^name\s*=\s*"([^"]+)"/m.exec(text)?.[1]
if (name !== 'rallycircle-espana' || !id || id === 'REPLACE_WITH_NEW_DEEPSPACE_APP_ID' || id === 'app_01M7TZXN9ENSBS8QQ6XMG0FSYK') {
  console.error('Spain needs its own provisioned DeepSpace app ID. Do not deploy against the USA app.')
  process.exit(1)
}
