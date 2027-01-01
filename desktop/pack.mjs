import fs from 'node:fs'

import path from 'node:path'
import electron from 'electron'
import { createPackage } from '@electron/asar'
import rcedit from 'rcedit'
import { PNG } from 'pngjs'
import ico from 'png-to-ico'
const meta = JSON.parse(fs.readFileSync('package.json')),
  name = meta.productName,
  exe = name + '.exe'
if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('请在 Windows x64 构建')
fs.copyFileSync('../notebook.html','随身推理册.html')
fs.mkdirSync('game/art',{recursive:true})
for (const art of ['rain.png','dawn.png','dusk.png','wedding.png','prints.png']) fs.copyFileSync('../'+art,'game/art/'+art)
const dest = path.resolve('release', name),
  stage = path.resolve('.stage', 'package')
const runtime = path.dirname(electron)
for (let d of [stage, dest, path.join(dest, 'resources'), path.join(dest, 'locales')])
  fs.mkdirSync(d, { recursive: true })
const pic = new PNG({ width: 256, height: 256 })
for (let y = 0; y < 256; y++)
  for (let x = 0; x < 256; x++) {
    const u = x - 127,
      v = y - 127,
      d = Math.hypot(u, v)
    const rim = Math.abs(Math.hypot(u, Math.abs(v) + 49) - 120) < 6 && Math.abs(u) < 112
    const color = d < 21 ? [237, 75, 51] : rim || (d > 33 && d < 41) ? [239, 223, 186] : [13, 39, 40]
    pic.data.set([...color, Math.abs(u) ** 6 + Math.abs(v) ** 6 < 126 ** 6 ? 255 : 0], 4 * (y * 256 + x))
  }
fs.writeFileSync('icon.ico', await ico(PNG.sync.write(pic)))
for (const f of fs.readdirSync(runtime)) {
  if (['resources', 'locales', 'version', 'electron.exe'].includes(f)) continue
  fs.cpSync(path.join(runtime, f), path.join(dest, f), { recursive: true })
}
for (const lang of ['zh-CN', 'zh-TW', 'en-US'])
  fs.copyFileSync(path.join(runtime, 'locales', lang + '.pak'), path.join(dest, 'locales', lang + '.pak'))
let binary = path.join(dest, exe)
fs.copyFileSync(electron, binary)
await rcedit(binary, {
  icon: path.resolve('icon.ico'),
  'file-version': meta.version,
  'product-version': meta.version,
  'version-string': {
    ProductName: name,
    FileDescription: name,
    OriginalFilename: exe,
    InternalName: 'TrueWords',
    CompanyName: 'TrueWords',
    LegalCopyright: 'TrueWords',
  },
})
for (const f of ['main.cjs', 'preload.cjs', 'package.json', 'game', 'icon.ico'])
  fs.cpSync(f, path.join(stage, f), { recursive: true })
await createPackage(stage, path.join(dest, 'resources', 'app.asar'))
if (fs.existsSync('上手指南.txt')) fs.copyFileSync('上手指南.txt', path.join(dest, '上手指南.txt'))
fs.copyFileSync('随身推理册.html', path.join(dest, '随身推理册.html'))
console.log(binary)
