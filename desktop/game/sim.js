const stamp = (s) => {
  const [h, m] = C.start.split(':').map(Number)
  const t = h * 3600 + m * 60 + Math.round(s)
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map(pad).join(':')
}
const maxT = () => C.span * 60
const lengthText = (s) =>
  [Math.floor(s / 60) ? Math.floor(s / 60) + ' 分' : '', s % 60 ? (s % 60) + ' 秒' : ''].join(' ').trim() ||
  '0 分'
const eventName = (e) =>
  C.people[e.who][0] +
  ' · ' +
  C.places[e.at][0] +
  '　' +
  stamp(e.t) +
  (e.t === e.end ? '' : ' – ' + stamp(e.end))
const focusEv = () => P.events.find((x) => x.id === P.focus)
const chronology = () => [...P.events].sort((a, b) => a.t - b.t || a.end - b.end)
function clockInput(what) {
  const t = P[what]
  return `<div class="row timepick"><select aria-label="${what} 分" data-clock="${what}">${opts(
    Array.from({ length: C.span + 1 }, (_, i) => stamp(i * 60).slice(0, 5)),
    Math.floor(t / 60),
  )}</select><select aria-label="${what} 秒" data-second="${what}">${opts(
    Array.from({ length: 60 }, (_, i) => pad(i)),
    t % 60,
  )}</select></div>`
}
function stepTime(s) {
  const d = P.end - P.clock
  P.clock = Math.max(0, Math.min(maxT(), s))
  P.end = Math.min(maxT(), P.clock + Math.max(0, d))
}
const castOptions = () =>
  cast
    .map(
      (i) =>
        '<option value="' +
        i +
        '" ' +
        (P.person === i ? 'selected' : '') +
        '>' +
        C.people[i][0] +
        '</option>',
    )
    .join('')
function sim() {
  const mode = mapMode(),
    at = P.place,
    r = P.route,
    trip = Logic.trip(C, r)
  return `<div class="split sim"><section class="land">
 <div class="row spread toolbar">${branch()}${b(ic('Layers') + '试验纸', 'lab', 'paperbtn')}${b(ic('Scale') + '行程检查', 'feasible', 'outline')}</div>
 <div class="maparea"><div class="mapbar row spread">${modeTabs([
   ['walk', 'MapPin', '落位'],
   ['sight', 'Eye', '视线'],
   ['route', 'Route', '测距'],
 ])}<small>直线表示通路　·　按分钟计</small></div>
 <div class="mapbody" id="simmap">${siteMap(at, mode, r)}</div></div>
 <div class="timeline">
 <div class="row">${ib(playing ? 'Pause' : 'Play', 'play', '试演时间')}${b('−1 分', 'step:-60', 'outline')}<strong id="cursor">${stamp(P.clock)}</strong>${b('+1 分', 'step:60', 'outline')}<small>时间尺　·　拖动查看在场人物</small></div>
 <div class="scale"><input type="range" min="0" max="${maxT()}" step="1" value="${P.clock}" aria-label="现场时刻" id="clock">
 <div class="row spread">${Array.from({ length: 6 }, (_, i) => '<span>' + stamp((i * maxT()) / 5).slice(0, 5) + '</span>').join('')}</div></div>
 <div class="tracks">${C.people
   .map(([name], i) =>
     !cast.includes(i)
       ? ''
       : '<div class="track"><label>' +
         name +
         '</label>' +
         P.events
           .filter((e) => e.who === i)
           .map((e) =>
             b(
               '',
               'edit:' + e.id,
               'tick ' + (P.focus === e.id ? 'primary' : ''),
               `style="left:${(100 * e.t) / maxT()}%;width:${(100 * (e.end - e.t)) / maxT()}%" title="${eventName(e)}"`,
             ),
           )
           .join('') +
         '</div>',
   )
   .join('')}<i id="needle" style="left:${(P.clock * 100) / maxT()}%"></i></div></div>
 </section>
 <aside class="paper scroll walk" data-scroll="sim">
 ${
   mode === 'sight'
     ? sightInfo(at)
     : mode === 'route'
       ? `<h2>试走路线</h2><p>在图上依次选择起点和途经点，按最短通路展开。仅计算常态行时，遇封路另查。${N === 5 ? '可在试验纸测算蓝桥。' : ''}</p>
 <strong>${trip.path.map((i) => C.places[i][0]).join(' → ') || '点地图选择起点'}</strong><p>至少 ${lengthText(Math.round(trip.min * 60))}<br>此刻出发　${stamp(P.clock + trip.min * 60)} 抵达</p>
 <div class="row">${b('退一步', 'unroute', 'outline') + b('清空', 'routeclear', 'outline') + (r.length > 1 ? b('记入轨迹', 'makeTrip', 'primary') : '')}</div>
 <p>当前人物　<select data-value="person">${castOptions()}</select></p>`
       : `<div class="eyebrow">关键复原　/　${P.focus ? '已选记录' : '待选择'}</div><p>${replayTask()}</p>
 <div class="formgrid"><label>人物<select data-value="person">${castOptions()}</select></label>
 <label>地点<select data-value="place">${opts(
   C.places.map((p) => p[0]),
   at,
 )}</select></label>
 <label>起始${clockInput('clock')}</label><label>结束${clockInput('end')}</label></div>
 <input class="lineinput" data-value="memo" maxlength="120" placeholder="动作或理由（选填）" value="${esc(P.memo)}">
 <div class="row wrap">${b(state.edit ? '更新位置' : '添加位置', 'place', 'primary') + b('标为关键', 'keyplace', 'outline') + (state.edit ? b('取消修改', 'noedit', 'plain') : '')}</div>
 <p class="fine">点地图选定地点。起止相同代表一个时刻。关键记录最多跨两分钟。</p>`
 }
 <div class="division">假说${J.active ? '乙' : '甲'}的轨迹 <span>${P.events.length}</span></div>
 ${
   chronology()
     .map(
       (e) =>
         `<div class="event ${P.focus === e.id ? 'chosen' : ''}">${b('<strong>' + eventName(e) + '</strong><br>' + esc(e.note), 'edit:' + e.id, 'plain')}${ib('Target', 'focus:' + e.id, '选为交稿记录')}${ib('Trash2', 'remove:' + e.id, '删除')}</div>`,
     )
     .join('') || '<p>尚未落位。</p>'
 }
 </aside></div>`
}
function simPop() {
  if (popup === 'lab') return labPop()
  if (popup === 'feasible') {
    const bad = Logic.conflicts(C, P)
    return modal(
      '行程检查',
      `<p>按地图最短时间检查同一人的两次落位。封桥、领钥匙、停留和等待等额外条件，请结合证据另算。</p>${bad.map(({ a, b, diff, min }) => '<div class="ask">' + eventName(a) + '<br>→ ' + eventName(b) + '<br>需 ' + lengthText(min) + '，' + (diff >= 0 ? '仅余 ' + lengthText(diff) : '时段重叠') + '</div>').join('') || '<h3>已录入的地点和时间没有明显路程冲突。</h3>'}`,
    )
  }
}
function eventSet(t = P.clock, at = P.place, end = P.end, note = P.memo || '') {
  const ev = { t, at, end, note, who: P.person, id: state.edit || ++P.seq }
  if (state.edit) P.events = P.events.filter((x) => x.id !== state.edit)
  P.events.push(ev)
  state.edit = null
  P.memo = ''
  return ev
}
function updateMap() {
  $('#cursor').textContent = stamp(P.clock)
  $('#clock').value = P.clock
  $('#needle').style.left = (P.clock * 100) / maxT() + '%'
  $('#simmap').innerHTML = siteMap(P.place, mapMode(), P.route)
  for (let el of all('[data-clock]')) el.value = Math.floor(P[el.dataset.clock] / 60)
  for (let el of all('[data-second]')) el.value = P[el.dataset.second] % 60
}
function halt() {
  if (playing) {
    clearInterval(playing)
    playing = null
  }
}
function simAct(a, v) {
  let e = P.events.find((x) => x.id === +v)
  switch (a) {
    case 'site':
      P.place = +v
      if (mapMode() === 'route') P.route.push(+v)
      break
    case 'step':
      stepTime(P.clock + +v)
      break
    case 'play':
      if (playing) halt()
      else {
        if (P.clock === maxT()) stepTime(0)
        playing = setInterval(() => {
          if (view !== 'sim' || P.clock >= maxT()) {
            halt()
            render(true)
            save()
            return
          }
          stepTime(P.clock + 1)
          updateMap()
        }, 32)
      }
      break
    case 'place':
    case 'keyplace': {
      if (P.end < P.clock) {
        toast('结束时刻早于开始')
        return true
      }
      if (a === 'keyplace' && P.end - P.clock > 120) {
        toast('请把关键事件缩短到两分钟内')
        return true
      }
      let ev = eventSet()
      if (a === 'keyplace') P.focus = ev.id
      toast(a === 'keyplace' ? '已选作交稿记录' : '位置已写入时间线')
      break
    }
    case 'focus':
      if (e.end - e.t > 120) toast('请先缩短到两分钟以内')
      else P.focus = e.id
      break
    case 'edit':
      state.edit = e.id
      state.mode = 'walk'
      P.memo = e.note
      P.clock = e.t
      P.end = e.end
      P.person = e.who
      P.place = e.at
      render()
      return true
    case 'noedit':
      state.edit = null
      P.memo = ''
      break
    case 'remove':
      if (P.focus === +v) P.focus = null
      if (state.edit === +v) state.edit = null
      P.events = P.events.filter((x) => x.id !== +v)
      break
    case 'routeclear':
      P.route = []
      break
    case 'unroute':
      P.route.pop()
      break
    case 'makeTrip': {
      const trip = Logic.trip(C, P.route)
      if (P.clock + Math.round(trip.min * 60) > maxT()) {
        toast('路线超出了时间尺')
        return true
      }
      state.edit = null
      let last = P.clock
      trip.path.forEach((at, i) => {
        if (i) last += Math.round(Logic.shortest(C, trip.path[i - 1], at).min * 60)
        eventSet(last, at, last, '试走 · 最短路')
      })
      P.route = []
      state.mode = 'walk'
      break
    }
    case 'feasible':
    case 'lab':
      openPop(a)
      return true
    default:
      return false
  }
  render(true)
  return true
}
