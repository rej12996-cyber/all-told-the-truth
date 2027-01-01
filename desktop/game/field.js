const clue = (id) => C.clues.find((e) => e.id === id),
  seen = (id) => J.seen.includes(id),
  atSite = (i) => C.clues.filter((e) => e.at === i),
  ready = (e) => Logic.available(J, e)
const kindIcon = (k) =>
  ic({ 证词: 'Quote', 追问: 'Users', 勘验: 'Search', 物证: 'Paperclip', 记录: 'FileText' }[k])
const refCode = (e) => (e.origin ? '旧' + digits[e.origin] : pad(C.clues.indexOf(e) + 1))
const mini = (e, cls = '') => `<span class="ref ${cls}">${kindIcon(e.kind)}${e.kind} ${refCode(e)}</span>`
const rowE = (e) =>
  `<div class="row">${mini(e)}<strong>${e.title}</strong>${J.marks.includes(e.id) ? ic('Star') : ''}</div>`
const mapMode = () => state.mode || 'walk'
function siteMap(selected, mode, route = [], clock = P.clock) {
  let f = mode === 'sight',
    r = mode === 'route',
    path = Logic.trip(C, route).path
  const line = (a, b, cls) => `<line x1="${a[1]}" y1="${a[2]}" x2="${b[1]}" y2="${b[2]}" class="${cls}"/>`
  let streets = C.roads
    .map(([i, j, w]) => {
      let a = C.places[i],
        z = C.places[j],
        hot = r && path.some((p, k) => (p === i && path[k + 1] === j) || (p === j && path[k + 1] === i))
      return (
        line(a, z, 'under') +
        line(a, z, hot ? 'rline' : 'road') +
        `<g transform="translate(${(a[1] + z[1]) / 2},${(a[2] + z[2]) / 2})"><circle r="15" fill="#11292b"/><text y="5" font-size="15" fill="${hot ? '#edae77' : '#b3ccc1'}">${w}</text></g>`
      )
    })
    .join('')
  let rays = f
    ? C.places
        .map((p, i) =>
          i === selected
            ? ''
            : line(C.places[selected], p, Logic.blocked(C, selected, i) ? 'blocked' : 'ray'),
        )
        .join('')
    : ''
  let wall = C.walls.map(([x, y, u, v]) => line([0, x, y], [0, u, v], 'wall')).join('')
  return `<svg class="map" viewBox="0 0 800 460" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
 <defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M 22 0 H0 V22" fill="none" stroke="#88aa9d" stroke-opacity=".11"/></pattern>
 <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0" stroke="#789585" opacity=".26"/></pattern></defs>
 <rect width="800" height="460" fill="url(#grid)"/>
 <g fill="none" stroke="#6c9a8e" opacity=".35"><path d="M12 36V12H36 M764 12H788V36 M788 424V448H764 M36 448H12V424"/><path d="M28 407v28m-7 -15 7 -16 7 16"/><text x="28" y="396" stroke="none" fill="#e7eadb">北</text></g>
 ${C.places.map(([, x, y], i) => `<g transform="translate(${x},${y})"><path d="M-74 -46h148v92h-148z M-62 -36v72h124v-72z" fill="url(#hatch)" fill-rule="evenodd"/><path d="M-66 -15V-39H64V-15M64 16V39H-66V15" stroke="#577875" opacity=".65" fill="none"/></g>`).join('')}
 ${streets}${rays}${wall}
 ${C.places
   .map((p, i) => {
     const here = selected === i,
       items = atSite(i),
       left = items.filter((e) => ready(e) && !seen(e.id)).length,
       ok = f && !here && !Logic.blocked(C, selected, i)
     const chars =
       view === 'sim'
         ? P.events.filter((e) => e.at === i && e.t <= clock && clock <= e.end).map((e) => C.people[e.who][0])
         : []
     let sub = f
       ? here
         ? '观察点'
         : ok
           ? '无遮挡'
           : '墙体阻隔'
       : r && route.includes(i)
         ? '途经 ' + (route.indexOf(i) + 1)
         : view === 'field'
           ? items.filter((e) => seen(e.id)).length + ' / ' + items.length
           : p[4]
     return `<g role="button" tabindex="0" aria-label="${p[0]}" data-a="site:${i}" class="mnode ${here ? 'here' : f ? (ok ? 'lit' : 'dim') : ''}" transform="translate(${p[1]},${p[2]})">
 <rect x="-60" y="-35" width="120" height="70" rx="2"/><text class="mname" y="-3">${p[0]}</text><text y="21" class="mstat">${sub}</text>
 ${left && view === 'field' && !f ? '<circle r="6" cx="57" cy="-32" fill="#ef7554" stroke="#11272a" stroke-width="2"/>' : ''}
 ${chars.map((s, k) => `<g transform="translate(${((k % 3) - 1) * 46} ${-42 + Math.floor(k / 3) * 26})"><rect x="-23" y="-12" width="46" height="24" style="fill:#c04834"/><text y="5" style="fill:white;font-size:13px">${s}</text></g>`).join('')}</g>`
   })
   .join('')}</svg>`
}
function modeTabs(items) {
  return (
    '<div class="row modes">' +
    items.map(([k, n, t]) => b(ic(n) + t, 'mode:' + k, mapMode() === k ? 'active' : '')).join('') +
    '</div>'
  )
}
function sightInfo(i) {
  return (
    '<h3>从' +
    C.places[i][0] +
    '看出去</h3>' +
    b(ic('Camera') + '站到这里', 'eye:' + i, 'outline eye') +
    '<p>仅计算两标记点间的平面遮挡。朝向、高度、光照和当时注意力仍需对照原话。</p>' +
    C.places
      .map(([name], k) =>
        k === i
          ? ''
          : b(
              name + '<span>' + (Logic.blocked(C, i, k) ? '墙体阻隔' : '无遮挡') + '</span>',
              'site:' + k,
              'sightrow',
            ),
      )
      .join('')
  )
}
function field() {
  const i = J.here,
    where = C.places[i],
    group = atSite(i),
    f = mapMode() === 'sight',
    counts = group.filter((e) => !ready(e))
  return `<div class="split">
 <section class="land">
 <div class="dispatch">${art(N)}<div><div class="eyebrow">2003.${C.date}　　${C.site}</div><h2>${C.headline}</h2><p><strong>目标　</strong>${C.request}</p></div>${b(ic('BookOpen') + '案情', 'nav:intro', 'icon reread', 'title="重读案情与目标"')}</div>
 <div class="maparea"><div class="row spread mapbar">${modeTabs([
   ['walk', 'MapPin', '走访'],
   ['sight', 'Eye', '视线'],
 ])}<span>现场示意图　/　路径标注最短分钟</span></div>
 <div class="mapbody">${siteMap(i, mapMode())}</div>
 <div class="legend row">${f ? '<i></i>无遮挡 <i class="bad"></i>受阻　　只计墙体' : '<em></em>可调查　　<i></i>通行路线　　<i class="heavy"></i>挡墙'}<span>${J.seen.length} / ${C.clues.length} 件已归档</span></div></div>
 </section>
 <aside class="paper scroll walk" data-scroll="site${N}-${i}">
 <div class="eyebrow">驻足　/　${pad(i + 1)}　　 ${where[4]}</div><h2>${where[0]}</h2><p>${redact(where[3])}</p>
 ${
   f
     ? sightInfo(i)
     : `<div class="division">此处可查 <span>${group.filter((e) => seen(e.id)).length} / ${group.length}</span></div>
 ${group
   .filter(ready)
   .map((e) =>
     b(
       '<div>' +
         mini(e) +
         ' ' +
         redact(e.source) +
         '</div><strong>' +
         redact(e.title) +
         '</strong>' +
         (seen(e.id) ? ic('Check') : ic('ArrowUpRight')),
       'readclue:' + e.id,
       'item ' + (seen(e.id) ? 'read' : ''),
     ),
   )
   .join('')}
 ${counts.length ? '<div class="later">' + ic('LockKeyhole') + ' 另有 ' + counts.length + ' 处待追查，取得相关材料后开放。</div>' : ''}
 ${N === 1 && J.seen.length < 5 ? '<p class="tip">阿澄的便笺<br>四张照片我都搁在喜宴厅了。你看完了，咱们找个地方，把它们按先后顺序摆一摆。</p>' : ''}`
 }
 </aside></div>`
}
function weddingPhoto(e) {
  if (N !== 1 || !/^shot[A-D]$/.test(e.id)) return ''
  return (
    '<button type="button" aria-pressed="false" data-a="zoomPrint" title="点按放大或还原" aria-label="放大或还原 ' +
    esc(e.title) +
    '" class="weddingPrint photo' +
    e.id.at(-1) +
    '"></button>'
  )
}
function photoShelf(e) {
  if (N !== 1 || !(e.id === 'proofs' || /^shot[A-D]$/.test(e.id))) return ''
  const letters = ['A', 'B', 'C', 'D']
  return (
    '<div class="photoShelf">' +
    letters
      .map((k) =>
        b(
          '<span class="weddingPrint photo' +
            k +
            '"></span><small>' +
            k +
            (seen('shot' + k) ? '　✓' : '') +
            '</small>',
          'readclue:shot' + k,
          e.id === 'shot' + k ? 'focused' : '',
          'aria-label="翻看照片 ' + k + '"',
        ),
      )
      .join('') +
    '</div>' +
    (letters.every((k) => seen('shot' + k)) ? b(ic('Layers') + ' 排列照片', 'sortShots', 'outline') : '')
  )
}
function proofText(e) {
  let quote = ['证词', '追问'].includes(e.kind)
  return `<article class="original"><div class="row spread">${mini(e)}<span>${e.time}</span></div>
 <h2>${e.title}</h2><div class="byline">${ic(quote ? 'User' : 'MapPin')}${e.source}　·　${C.places[e.at][0]}</div>
 ${weddingPhoto(e)}<div class="originaltext ${quote ? 'quote' : ''}">${esc(e.text)}</div>
 ${e.note ? '<div class="asideNote">随记　' + esc(e.note) + '</div>' : ''}
 ${J.remarks[e.id] ? '<div class="asideNote mine">我的推断　' + esc(J.remarks[e.id]) + '</div>' : ''}</article>`
}
function clueActions(e) {
  let id = e.id
  return (
    '<div class="row wrap actions">' +
    b(ic('Star') + (J.marks.includes(id) ? '取消标星' : '标星'), 'mark:' + id, 'outline') +
    b(ic('Files') + (J.pick.includes(id) ? '移出对照' : '加入对照'), 'compare:' + id, 'outline') +
    b(ic('Pin') + '钉到假说' + (J.active ? '乙' : '甲'), 'pin:' + id, 'outline') +
    b(ic('PenLine') + '边注', 'remark:' + id, 'outline') +
    '</div>'
  )
}
function fieldPop() {
  if (popup === 'eye') return eyeView()
  if (popup === 'clue') {
    let e = clue(args[0])
    return modal(
      '采访袋　/　' + C.title,
      proofText(e) +
        photoShelf(e) +
        additions(args[1] || []) +
        followups(e) +
        clueActions(e) +
        (J.pick.length === 2 ? b('并排阅读 ' + ic('ArrowRight'), 'pair', 'primary') : '') +
        (view === 'field' ? b('收好材料', 'close', 'primary right') : ''),
      'reading',
    )
  }
  if (popup === 'pair')
    return modal(
      '原件对照　/　并读',
      '<div class="compare">' +
        J.pick
          .map((id) => '<div>' + proofText(clue(id)) + b('移出对照', 'unpair:' + id, 'outline') + '</div>')
          .join('') +
        '</div>',
      'wide',
    )
  if (popup === 'remark')
    return modal(
      '边注　/　' + clue(args[0]).title,
      '<textarea id="entry" maxlength="1600" placeholder="你的观察或推断…">' +
        esc(J.remarks[args[0]]) +
        '</textarea>' +
        act('保存边注', 'annotate:' + args[0]),
    )
}
function book() {
  const filter = state.filter || '全部',
    e = clue(state.file) || clue(J.seen.at(-1)),
    allFiles = C.clues.filter((x) => seen(x.id))
  const filtered = allFiles.filter(
    (x) =>
      filter === '全部' ||
      (filter === '星标' && J.marks.includes(x.id)) ||
      (filter === '原话' && ['追问', '证词'].includes(x.kind)) ||
      filter === x.kind,
  )
  return `<div class="catalog"><div class="index"><div class="row spread"><h2>证词簿</h2><small>${J.seen.length} / ${C.clues.length}</small></div>
 <div class="row modes wrap">${['全部', '原话', '记录', '物证', '勘验', '星标'].map((t) => b(t, 'filter:' + t, t === filter ? 'active' : '')).join('')}</div>
 ${'<label class="search">' + ic('Search') + '<input id="search" placeholder="搜索原话、姓名和边注" value="' + esc(state.find) + '"></label>'}
 <div class="scroll list" data-scroll="book">${filtered.map((x) => b(rowE(x) + '<small>' + x.time + '　' + x.source + '</small>', 'file:' + x.id, e === x ? 'sel' : '', 'data-find="' + esc([x.title, x.text, x.source, x.time, x.note, J.remarks[x.id]].join(' ').toLowerCase()) + '"')).join('') || '<p>本栏尚无材料。</p>'}</div>
 ${b(ic('Files') + '并排阅读　' + J.pick.length + ' / 2', 'pair', 'primary', J.pick.length < 2 ? 'disabled' : '')}</div>
 <section class="paper scroll bookpage">${
   e
     ? proofText(e) +
       clueActions(e) +
       '<div class="division">对照栏</div>' +
       J.pick.map((id) => b(clue(id).title + ' ×', 'compare:' + id, 'tag')).join('')
     : '<h2>还没有找到材料</h2>' + act('先去走访', 'nav:field')
 }</section>
 </div>`
}
function searchRows(txt) {
  all('[data-find]').forEach(
    (el) => (el.hidden = !el.dataset.find.includes((txt || '').trim().toLowerCase())),
  )
}
function toggle(list, v) {
  const i = list.indexOf(v)
  if (i < 0) list.push(v)
  else list.splice(i, 1)
}
function fieldAct(a, v) {
  if (['eye', 'turn', 'toward'].includes(a)) {
    eyeAct(a, v)
    return true
  }
  switch (a) {
    case 'site':
      if (view === 'sim') return simAct(a, v)
      J.here = +v
      render()
      break
    case 'mode':
      state.mode = v
      render()
      break
    case 'sortShots':
      go('sim')
      openPop('lab')
      break
    case 'readclue': {
      const e = clue(v)
      if (!ready(e)) break
      if (e.origin && !D.cases[e.origin].seen.includes('x')) {
        confirmBox(
          '回查旧卷',
          '这份旧件还未收录。去《' +
            G[e.origin].title +
            '》的' +
            G[e.origin].places[G[e.origin].clues.find((x) => x.id === 'x').at][0] +
            '取原件？',
          'recover:' + e.origin,
        )
        break
      }
      const before = cast
      if (!seen(v)) {
        const count = C.clues.filter(ready).length
        J.seen.push(v)
        if (C.clues.filter(ready).length > count) toast('有新的调查内容了，请留意地图红点')
      }
      render(true)
      openPop(
        'clue',
        v,
        cast.filter((i) => !before.includes(i)),
      )
      break
    }
    case 'recover':
      D.cases[v].here = G[v].clues.find((x) => x.id === 'x').at
      enter(v, 'field')
      toast('取得旧件后可点左上角卷名返回终卷')
      break
    case 'mark':
      toggle(J.marks, v)
      render(true)
      break
    case 'compare':
      toggle(J.pick, v)
      if (J.pick.length > 2) J.pick.shift()
      render(true)
      toast('对照栏　' + J.pick.map((k) => clue(k).title).join('　/　'))
      break
    case 'pair':
      if (J.pick.length === 2) openPop('pair')
      break
    case 'unpair':
      toggle(J.pick, v)
      closePop()
      render(true)
      break
    case 'remark':
      openPop('remark', v)
      break
    case 'annotate':
      J.remarks[v] = $('#entry').value
      closePop()
      render(true)
      break
    case 'filter':
      state.filter = v
      state.find = ''
      render()
      break
    case 'file':
      state.file = v
      render(true)
      break
    default:
      return false
  }
  return true
}
