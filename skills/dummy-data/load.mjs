// Fills a running poi with dummy game data over CDP, and optionally screenshots it.
// Usage: node skills/dummy-data/load.mjs [screenshot.png]
// poi must already be running with --remote-debugging-port=9222.
import { readFileSync, writeFileSync } from 'node:fs'

const [shotPath] = process.argv.slice(2)
const repo = new URL('../../', import.meta.url)
const read = (p) => JSON.parse(readFileSync(new URL(p, repo), 'utf8'))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let target
for (let i = 0; i < 90 && !target; i++) {
  try {
    const list = await (await fetch('http://127.0.0.1:9222/json/list')).json()
    target = list.find((t) => t.url.includes('index.html'))
  } catch {
    // not listening yet
  }
  if (!target) await sleep(1000)
}
if (!target) throw new Error('poi is not listening on port 9222')

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve) => ws.addEventListener('open', resolve))
let id = 0
const waiting = new Map()
ws.addEventListener('message', (e) => {
  const message = JSON.parse(e.data)
  waiting.get(message.id)?.(message)
})
const send = (method, params = {}) =>
  new Promise((resolve) => {
    waiting.set(++id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })
const run = async (expression) => {
  const res = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })
  if (res.result.exceptionDetails) {
    throw new Error(res.result.exceptionDetails.exception?.description)
  }
  return res.result.result.value
}

for (let i = 0; i < 90; i++) {
  if (await run("!!(window.dispatch && document.querySelector('kan-game'))")) break
  await sleep(1000)
}
await sleep(5000)

const fixtures = 'views/redux/info/__tests__/__fixtures__/'
const actions = [
  {
    path: '/kcsapi/api_start2/getData',
    body: read('views/utils/__tests__/fixtures/api_start2.json'),
  },
  read(fixtures + 'api_get_member_require_info_large_snapshot.json'),
  read(fixtures + 'api_port_port_typical.json'),
]
const bodyOf = (a) => a.body.api_data ?? a.body

// Shape the first fleet so that every display case shows up.
const port = bodyOf(actions[2])
const first = port.api_deck_port[0].api_ship
const ship = (i) => port.api_ship.find((s) => s.api_id === first[i])
const pool = [0, 1, 2, 3, 4, 5].flatMap((i) => ship(i).api_slot).filter((slot) => slot > 0)
const exItem = bodyOf(actions[1]).api_slot_item.find((e) =>
  [39, 40, 42, 43, 49, 131].includes(e.api_slotitem_id),
).api_id
// five slots and a filled expansion slot
Object.assign(ship(0), {
  api_lv: 62,
  api_slotnum: 5,
  api_slot: pool.slice(0, 5),
  api_onslot: [0, 0, 6, 0, 0],
  api_slot_ex: exItem,
})
// damaged and short of supplies
Object.assign(ship(1), { api_lv: 41, api_fuel: 6, api_bull: 9, api_nowhp: 12, api_slot_ex: exItem })
// expansion slot open but empty
ship(2).api_slot_ex = -1
// cond without sparkle: normal, slightly tired, tired, exhausted
Object.assign(ship(2), { api_cond: 49 })
Object.assign(ship(3), { api_cond: 35 })
Object.assign(ship(4), { api_cond: 25 })
Object.assign(ship(5), { api_cond: 12 })
// 明石改 leads the first fleet, which starts the anchorage repair timer
ship(0).api_ship_id = 187

for (const action of actions) {
  const payload = {
    method: 'POST',
    path: action.path,
    body: bodyOf(action),
    postBody: {},
    time: Date.now(),
  }
  const type = '@@Response' + action.path
  await run(`void window.dispatch(${JSON.stringify({ type, payload, ...payload })})`)
}

// Full HD, which is what this fork is laid out for.
await run("void require('@electron/remote').getCurrentWindow().unmaximize()")
await sleep(1000)
await run("void require('@electron/remote').getCurrentWindow().setContentSize(1920, 1040)")
await run("void window.config.set('poi.layout.fleetbelow', true)")
await run("void window.config.set('poi.webview.useFixedResolution', true)")

if (shotPath) {
  await sleep(4000)
  const res = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(shotPath, Buffer.from(res.result.data, 'base64'))
}
ws.close()
console.info('dummy data loaded')
