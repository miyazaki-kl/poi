// Rebuilds assets/data/quest-tree.json from KC3Kai's quest data (MIT licensed).
// Usage: node scripts/gen-quest-tree.js
const fs = require('fs')
const path = require('path')

const RAW = 'https://raw.githubusercontent.com/KC3Kai'
const META = `${RAW}/KC3Kai/master/src/data/quests_meta.json`
const TEXT = `${RAW}/kc3-translations/master/data/jp/quests.json`

const getJson = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return JSON.parse((await res.text()).replace(/^\uFEFF/, ''))
}

const main = async () => {
  const [meta, text] = await Promise.all([getJson(META), getJson(TEXT)])
  const lines = Object.entries(text)
    .filter(([, quest]) => quest.code)
    .map(([id, { code, name, desc, memo }]) => {
      const unlock = (meta[id]?.unlock ?? []).filter((next) => text[next]?.code)
      return `${JSON.stringify(id)}: ${JSON.stringify({ code, name, desc, memo, unlock })}`
    })
  const file = path.join(__dirname, '..', 'assets', 'data', 'quest-tree.json')
  fs.writeFileSync(file, `{\n${lines.join(',\n')}\n}\n`)
  console.info(`${lines.length} quests -> ${file}`)
}

main()
