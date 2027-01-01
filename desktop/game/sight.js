// Perspective is derived from the same plan segments as the map. Only walls
// affect visibility. Marks represent points, not the width of real furniture.
function eyeView() {
  const [origin, angle] = args
  const [name, x, y] = C.places[origin],
    yaw = (angle * Math.PI) / 180
  const ray = (u, v) => [Math.cos(yaw) * u + Math.sin(yaw) * v, Math.cos(yaw) * v - Math.sin(yaw) * u]
  const wallSpan = ([a, b, c, d]) => {
    let [h, s] = ray(a - x, b - y),
      [k, t] = ray(c - x, d - y)
    if (h < 1 && k < 1) return ''
    if (h < 1) {
      s += ((t - s) * (1 - h)) / (k - h)
      h = 1
    }
    if (k < 1) {
      t += ((s - t) * (1 - k)) / (h - k)
      k = 1
    }
    const X = 450 + (460 * s) / h,
      Y = 450 + (460 * t) / k
    let w1 = 158 - 48500 / h,
      w2 = 158 - 48500 / k,
      f1 = 158 + 26600 / h,
      f2 = 158 + 26600 / k
    return `<path d="M${X} ${w1} L${Y} ${w2} ${Y} ${f2} ${X} ${f1}Z" fill="url(#stripes)" stroke="#bc9367" stroke-width="2"/>`
  }
  const names = [],
    markers = []
  const order = C.places
    .map(([n, a, b, desc, prop], i) => {
      let [h, s] = ray(a - x, b - y)
      const heading = (Math.atan2(b - y, a - x) * 180) / Math.PI
      return { i, h, s, heading, n, prop, blocked: Logic.blocked(C, origin, i) }
    })
    .filter((p) => p.i !== origin)
    .sort((a, b) => b.h - a.h)
  for (const { n, i, h, s, heading, prop, blocked } of order) {
    const shown = h > 0 && Math.abs(s / h) <= 0.978
    names.push(
      b(
        n + ' · ' + (blocked ? '被挡' : shown ? '在镜内' : '在镜外'),
        'toward:' + i,
        'outline ' + (shown && !blocked ? 'inframe' : ''),
      ),
    )
    if (shown && !blocked) {
      const px = 450 + (460 * s) / h,
        base = 158 + 26600 / h,
        z = Math.min(1.4, 245 / h)
      let xp = Math.min(828, Math.max(72, px)),
        yp = 103
      while (markers.some((o) => Math.abs(o.xp - xp) < 148 && Math.abs(o.yp - yp) < 48))
        yp = yp === 103 ? 51 : yp + 104
      markers.push({
        xp,
        yp,
        html: `<g><ellipse cx="${px}" cy="${base}" rx="${35 * z}" ry="${7 * z}" stroke="#a3c6ad" fill="#cedab619"/><path d="M${px} ${base} V158 L${xp} ${yp}" fill="none" stroke="#9fbeb3" stroke-dasharray="4 3"/><circle cx="${px}" cy="158" r="5" fill="#ff9d75"/><rect x="${xp - 68}" y="${yp - 24}" width="136" height="46" rx="2" fill="#ebdfc9"/><text x="${xp}" y="${yp - 4}" font-size="16" fill="#152d2a">${n}</text><text x="${xp}" y="${yp + 14}" fill="#8c4734" font-size="13">${prop}</text></g>`,
      })
    }
  }
  const tick = Math.round((angle + 450) % 360)
  const grid =
    Array.from(
      { length: 23 },
      (_, i) => `<line x1="450" y1="158" x2="${(i - 11) * 180 + 450}" y2="346"/>`,
    ).join('') + [5, 12, 22, 39, 63, 101, 158].map((k) => `<path d="M0 ${158 + k} h900"/>`).join('')
  return modal(
    '现场取景　/　' + name,
    `
 <div class="row spread visorbar">${b('左转 30°', 'turn:-30', 'outline')}<strong>朝向　${tick % 360}°　·　视角约 89°</strong>${b('右转 30°', 'turn:30', 'outline')}</div>
 <svg class="visor" viewBox="0 0 900 336" width="100%" text-anchor="middle">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0d292d"/><stop offset=".46" stop-color="#456362"/><stop offset=".48" stop-color="#1d4040"/><stop offset="1" stop-color="#091e21"/></linearGradient>
 <pattern id="stripes" width="11" height="11" patternUnits="userSpaceOnUse"><path fill="#494237" d="M0 0H11V11H0Z"/><path stroke="#9b815c" opacity=".5" d="M0 11L11 0"/></pattern>
 </defs>
 <rect width="900" height="336" fill="url(#sky)"/>
 <g stroke="#9fbdb4" stroke-opacity=".21">${grid}</g>
 ${C.walls.map(wallSpan).join('')}${markers.map((r) => r.html).join('')}
 <path stroke="#fff5ce" stroke-width="2" fill="none" d="M18 45V18H45 M855 18H882V45 M18 291V318H45 M855 318H882V291M432 158H443 M457 158H468 M450 140V151 M450 165V176"/>
 </svg>
 <div class="row wrap">${names.join('')}</div>
 <p class="fine">点击地名转向该点。取景器按示意图中心点和全高墙投影，斜纹是墙。北为 0°。这里只检验平面视线，距离、局部遮挡和证人是否留意，仍要查原件。</p>
 ${C.clues
   .filter((e) => e.at === origin && seen(e.id) && ['追问', '证词'].includes(e.kind))
   .map(
     (e) =>
       '<details><summary>' + e.source + ' · ' + e.title + '</summary><p>' + esc(e.text) + '</p></details>',
   )
   .join('')}`,
    'wide',
  )
}
function eyeAct(a, v) {
  if (a === 'eye') openPop('eye', +v, 0)
  if (a === 'turn') openPop('eye', args[0], (args[1] + +v + 360) % 360)
  if (a === 'toward') {
    const [, x, y] = C.places[args[0]],
      [, X, Y] = C.places[+v]
    openPop('eye', args[0], (Math.atan2(Y - y, X - x) * 180) / Math.PI)
  }
}
