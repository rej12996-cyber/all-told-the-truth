const $ = (q) => document.querySelector(q),
  all = (q) => Array.from(document.querySelectorAll(q)),
  G = window.CASES
const esc = (t) =>
  String(t ?? '').replace(
    /[<>"'&]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[c],
  )
const ic = (n) => glyphs[n] || '',
  pad = (n) => String(n).padStart(2, '0')
const b = (label, act, cls = '', att = '') =>
    `<button class="${cls}" data-a="${act}" ${att}>${label}</button>`,
  ib = (n, act, title, cls = '') => b(ic(n), act, 'icon ' + cls, `title="${title}" aria-label="${title}"`)
const opts = (arr, id) =>
  arr.map((v, i) => `<option value="${i}" ${i == id ? 'selected' : ''}>${esc(v)}</option>`).join('')
const art = (i, cls = '') =>
  i === 1
    ? '<div aria-hidden="true" class="art weddingArt ' + cls + '"></div>'
    : `<div aria-hidden="true" class="art ${cls}" style="background-image:url(art/${i > 4 ? 'dawn' : 'dusk'}.png);background-position:${((i - 1) % 2) * 100}% ${Math.floor(((i - 1) % 4) / 2) * 100}%"></div>`
const digits = '〇一二三四五六七',
  vol = (i) => (i === 7 ? '终 卷' : '卷 ' + digits[i])
const read = (k) => {
  try {
    const data = JSON.parse(window.files ? files.read(String(k)) : localStorage.getItem('tw1.' + k))
    // Upgrade in memory only. Inspecting or loading a manual slot must never rewrite it.
    return k === 'prefs' ? data : Logic.migrate(data)
  } catch {
    return null
  }
}
const write = (k, v) => {
  try {
    let raw = JSON.stringify(v)
    if (window.files) {
      if (!files.write(String(k), raw)) throw Error()
    } else localStorage.setItem('tw1.' + k, raw)
    return true
  } catch {
    toast('无法存档，请检查可用空间和写入权限')
    return false
  }
}
let D = read('auto'),
  prefs = read('prefs') || { sound: true, rain: true, font: 0 },
  C,
  J,
  P,
  N,
  view = 'home',
  popup = '',
  args = [],
  state = {},
  last = Date.now(),
  ctx,
  ambience,
  tt,
  playing,
  drag
function setContext() {
  N = D?.current || 1
  C = G[N]
  J = D?.cases[N]
  P = J?.plans[J.active]
}
setContext()
function toast(msg) {
  clearTimeout(tt)
  $('#toast').textContent = msg
  $('#toast').classList.add('show')
  tt = setTimeout(() => $('#toast').classList.remove('show'), 3200)
}
function save(k = 'auto') {
  if (!D) return
  const now = Date.now()
  if (view !== 'home' && document.hasFocus()) D.elapsed += Math.min(now - last, 30000)
  last = now
  D.updated = now
  if (write(k, D) && k !== 'auto') toast('快照 ' + k + ' 已保存')
}
function sound(t = 1) {
  if (!prefs.sound || !window.AudioContext || !navigator.userActivation.hasBeenActive) return
  if (!ctx) {
    ctx = new AudioContext()
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
      a = buf.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    let s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter()
    ambience = ctx.createGain()
    s.buffer = buf
    s.loop = true
    f.type = 'lowpass'
    f.frequency.value = 980
    ambience.gain.value = 0.036
    s.connect(f).connect(ambience).connect(ctx.destination)
    s.start()
    ctx.noise = buf
  }
  ambience.gain.value = prefs.rain ? 0.036 : 0
  let s = ctx.createBufferSource(),
    a = ctx.createGain(),
    f = ctx.createBiquadFilter()
  s.buffer = ctx.noise
  f.type = 'bandpass'
  f.frequency.value = t === 2 ? 950 : 1850
  f.Q.value = 1.1
  let now = ctx.currentTime
  a.gain.setValueAtTime(0.105, now)
  a.gain.exponentialRampToValueAtTime(0.0001, now + (t === 2 ? 0.24 : 0.065))
  s.connect(f).connect(a).connect(ctx.destination)
  s.start(0, Math.random())
  s.stop(now + 0.26)
}
const seal =
  '<svg class="seal" width="43" height="43" viewBox="0 0 48 48" fill="none"><path d="M2 24Q24 -2 46 24Q24 50 2 24Z" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="24" r="10" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="24" r="5" fill="#e55d46"/></svg>'
const tabs = [
  ['field', 'Map', '走访现场'],
  ['book', 'BookOpen', '证词簿'],
  ['sim', 'Clock', '时空推演'],
  ['board', 'Network', '推理板'],
  ['press', 'Send', '交稿'],
]
const tools = () => ib('FolderOpen', 'slots', '存档与读档') + ib('Settings', 'settings', '偏好设置')
function header() {
  return `<header>${b(seal + '<span><small>' + vol(N) + '　/　' + C.date + '</small><strong>' + C.title + '</strong></span>', 'shelf', 'brand', 'title="卷宗目录"')}
 <nav>${tabs.map(([k, n, t]) => b(ic(n) + t, 'nav:' + k, view === k ? 'on' : '') + (k === 'field' ? peopleTab() : '')).join('')}</nav>
 <div class="row buttons">${ib('NotebookPen', 'jot', '随手记 · N') + ib('Lightbulb', 'help', '向阿澄求助') + ib('CircleHelp', 'guide', '操作手册') + tools() + ib('House', 'home', '返回标题')}</div></header>`
}
function home() {
  return `<main class="home"><div class="rain"></div>
 <section class="titlepage"><div class="eyebrow">${seal} 海汀晚报　·　复核组</div>
 <h1>所有人都<br><span>说了实话<span class="dot">。</span></span></h1>
 <div class="subline"><i></i>${D ? '一九九三年的江水，十年后才退。' : '婚宴还没散，新郎从五楼摔了下去。'} </div>
 <div class="startlist">${b((D ? '继续调查' : '开始调查') + ic('ArrowRight'), D ? 'resume' : 'new', 'start')}${D ? b('卷宗目录', 'shelf') + b('重新开始', 'reset') : ''}${b('读取存档', 'slots') + b('操作手册', 'guide') + b('偏好设置', 'settings')}</div></section>
 <footer>海汀市　/　2003 年<span>独立推理游戏　　1.2</span></footer></main>`
}
function intro() {
  return `<main class="story briefing"><div class="cover">${art(N)}<div>
 ${N === 1 ? placeCard() : ''}
 <div>${vol(N)}　/　2003.${C.date}<h1>${C.title}</h1>${C.site}</div>
 ${b(
   ic('Users') +
     ' 人物档案　' +
     cast
       .map((i) => C.people[i][0])
       .slice(0, 3)
       .join('、') +
     (cast.length > 3 ? ' 等' : '') +
     ic('ChevronRight'),
   'nav:people',
   'coverPeople',
 )}
 </div></div><article class="scroll">
 <div class="eyebrow">海汀晚报　/　复核记者 · 纪岑<span>案情　${pad(N)}</span></div>
 <h2>${C.headline}</h2><div class="mission"><strong>调查目标</strong><span>${C.request}</span></div>
 ${C.intro.map((p) => '<p>' + p + '</p>').join('')}
 ${initialQuestions()}
 <div class="row spread gofield">${b(ic('ArrowLeft') + ' 目录', 'shelf', 'plain')}${b('走进现场 ' + ic('ArrowRight'), 'nav:field', 'primary')}</div></article></main>`
}
function shelf() {
  return `<main class="shelf scroll"><section><div class="row spread"><div class="eyebrow">${seal} 海汀晚报　/　合订本</div>${b(ic('ArrowLeft') + ' 返回标题', 'home', 'outline')}</div><h1>卷宗目录</h1><div class="volumes">${Object.values(
    G,
  )
    .map((c, i) => {
      let j = D.cases[i + 1]
      return b(
        art(i + 1) +
          '<div class="volume"><small>' +
          vol(i + 1) +
          '　·　' +
          c.date +
          '</small><h2>' +
          (j ? c.title : '尚未启封') +
          '</h2><p>' +
          (j ? c.subtitle : '结清前卷后启封') +
          '</p><div class="row">' +
          ic(j ? (j.done ? 'CheckCircle2' : 'BookOpen') : 'LockKeyhole') +
          (j
            ? j.done
              ? '已刊发　·　复查'
              : '调查中　' + j.seen.length + ' / ' + c.clues.length
            : '封存中') +
          '</div></div>',
        'case:' + (i + 1),
        'vol ' + (!j ? 'locked' : ''),
        !j ? 'disabled' : '',
      )
    })
    .join(
      '',
    )}${D.cases[7]?.done ? b(art(8) + '<div class="volume"><small>尾声</small><h2>明日见报</h2>重读最后一版</div>', 'ending', 'vol') : ''}</div></section></main>`
}
function branch() {
  return `<div class="row branch">${[0, 1].map((i) => b('假说 ' + (i ? '乙' : '甲'), 'branch:' + i, J.active === i ? 'active' : '')).join('')}${ib('Copy', 'copy', '复制到另一份假说')} </div>`
}
function modal(title, body, cls = '') {
  return `<div class="veil"><div role="dialog" aria-label="${esc(title)}" class="modal ${cls}"><div class="modalhead row spread"><h2>${title}</h2>${ib('X', 'close', '关闭')}</div><div class="modalbody scroll">${body}</div></div></div>`
}
const act = (t, x) => b(t + ic('ArrowRight'), x, 'primary')
const legacyButton = (from) => (D?.legacyFirst ? b('《一寸红》旧笔记', 'oldNotes:' + from, 'outline') : '')
function legacyNotes() {
  const old = D.legacyFirst.journal
  // These labels describe the original records, not the current case.
  const labels = {
    log: '走纸上的六声',
    seal: '内间清场簿',
    tea: '给他挪了个位',
    bag: '褪色的提包',
    press: '没有电线的机子',
    tick: '受压纸带',
    sole: '工时津贴的底联',
    red: '一只绯红的袖子',
    look: '窗框里的两台机件',
    wall: '铅板隔墙',
    film: '同高度的试片',
    rain: '五副袖套',
    sample: '十六扇窗',
    order: '红黑分印委托单',
    trace: '从进纸到开匣',
    plates: '双床联动图',
    needle: '行程针的阶梯',
    cal: '校零时的拓条',
    patrol: '夜班长镜头',
    walk: '两段双向折返栏',
    clock: '吊篮检修单',
    cover: '替他挡一挡',
    paper: '你印的时候，看得见那条红线吗？',
    black: '两种灯色',
    will: '修船牌照背面',
    rent: '退回的章',
    fork: '认得北吗',
    dust: '隔墙听声',
    tag: '封场签字',
    x: '洪线图的背衬',
  }
  const names = ['唐梅', '祝平', '戚惟', '沈舟', '伍雁']
  const sites = ['单人闸', '压印间', '折廊', '移版台', '描图窗', '签样亭']
  const time = (s) => '19:' + pad(Math.floor(s / 60)) + ':' + pad(s % 60)
  const note = (title, body) =>
    body
      ? '<h3>' +
        esc(title) +
        '</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">' +
        esc(body) +
        '</p>'
      : ''
  const part = (title, text) => (text ? '<div class="division">' + title + '</div>' + text : '')
  const planNotes = (p) => {
    const cards = p.nodes.filter((n) => !n.ref).map((n) => note(n.title, n.body || '（仅标题）'))
    const tracks = p.events.map((e) =>
      note(names[e.who] + ' · ' + sites[e.at] + '　' + time(e.t) + ' – ' + time(e.end), e.note),
    )
    return note('随手记', p.notes) + cards.join('') + tracks.join('') + note('待记录的动作', p.memo)
  }
  const plans = old.plans.map(planNotes)
  const printed = old.printed && planNotes(old.printed)
  const remarks = Object.entries(old.remarks)
    .map(([id, text]) => note(labels[id] || id, text))
    .join('')
  const body =
    part('材料边注', remarks) +
    part('假说甲', plans[0]) +
    part('假说乙', plans[1]) +
    (printed && !plans.includes(printed) ? part('交稿时的笔记', printed) : '')
  return modal(
    '《一寸红》旧笔记',
    '<div class="row spread"><small>' +
      (old.done ? '已结案' : '未结案') +
      '　·　已收录 ' +
      old.seen.length +
      ' 件材料</small>' +
      b('返回', args[0] === 'jot' ? 'jot' : 'slots', 'outline') +
      '</div>' +
      (body || '<p>这份旧存档里没有留下笔记。</p>'),
    'reading',
  )
}
function menuPop() {
  if (popup === 'oldNotes' && D?.legacyFirst) return legacyNotes()
  if (popup === 'jot')
    return modal(
      '随手记　/　假说' + (J.active ? '乙' : '甲'),
      '<p class="fine">记下暂时无法归类的念头。两份假说各有一页，输入时自动保存。</p><textarea id="jot" style="min-height:35vh" maxlength="16000" placeholder="观察到了……　我以为……　如果我猜错了……">' +
        esc(P.notes) +
        '</textarea><div class="row spread">' +
        b('查看另一页', 'otherNotes', 'outline') +
        legacyButton('jot') +
        b('合上', 'close', 'primary') +
        '</div>',
    )
  if (popup === 'otherNotes')
    return modal(
      '另一份假说的随手记',
      '<p>' + esc(J.plans[1 - J.active].notes || '尚未记录。') + '</p>' + b('返回当前假说', 'jot', 'outline'),
    )
  if (popup === 'guide')
    return modal(
      '复核记者手册',
      `<p>每条引语都为真。留意说话人有没有明确把某件事说成猜想。地点图采用示意比例，插画只描绘气氛。</p>` +
        [
          [
            '走访现场',
            '点地图上的地点，再点右栏中的记录、物证或证词。红点表示有新材料。读到新线索后，旧地点可能开放追问。点标题可换卷。',
          ],
          [
            '人物档案',
            '点顶部「人物」或按 R。名单随谈话和原件更新。点击人物即可约访、追问或重读。私下交谈记在人物页，交稿引用正式归档的材料。',
          ],
          ['证词簿', '查找原话、记边注或标星。把两份材料放进对照栏，逐句比读。旧卷可以随时重访。'],
          [
            '时空推演',
            '点地点查视线或设定人物位置。拖时间尺，选起止时间，落位。用行程检查找冲突，用试验纸重排本案记录。交稿需要一条标为关键的短记录。',
          ],
          [
            '推理板',
            '钉材料，写自己的假设。拖动页眉挪卡，点卡下方的连线按钮再点另一张卡。甲乙保留不同推演、板面和稿件。',
          ],
          [
            '交稿',
            '每问先作判断，引用能共同证明它的材料。部分论点可直接封存试验、行程或时间线代替选项。前问成立的结论可沿用。每问留给补充材料的空间为两件。最后整稿交给编辑，不会边填边评分。卡住可点灯泡逐级求助。',
          ],
          [
            '存档和按键',
            '改动自动保存。文件夹内有三份手动快照。按 N 打开随手记，数字 1 到 5 切页，Esc 返回，F11 切换全屏。',
          ],
        ]
          .map(([a, d], i) => '<h3>0' + (i + 1) + '　' + a + '</h3><p>' + d + '</p>')
          .join(''),
    )
  if (popup === 'settings')
    return modal(
      '偏好设置',
      `<div class="setting">翻页与按键音 ${b(prefs.sound ? '开启' : '关闭', 'pref:sound', 'outline')}</div><div class="setting">远处的雨声 ${b(prefs.rain ? '开启' : '关闭', 'pref:rain', 'outline')}</div><div class="setting">正文大小 ${b(['标准', '较大', '大字'][prefs.font], 'pref:font', 'outline')}</div><p>声音均为实时合成的环境与操作音。F11 可切换全屏。</p>`,
    )
  if (popup === 'slots')
    return modal(
      '存档与读档',
      legacyButton('slots') +
        ['auto', 1, 2, 3]
          .map((k, i) => {
            const r = read(k)
            const legacy = r?.legacyFirst?.notify ? '　·　原第一卷《一寸红》' : ''
            return `<div class="slot"><div><small>${i ? '快照 0' + i : '自动保存'}${legacy}</small><h3>${r ? G[r.current].title : '空白'}</h3>${r ? new Date(r.updated).toLocaleString('zh-CN') : ''}</div><div class="row">${D && i ? b('写入', 'write:' + i, 'outline') : ''}${r ? b('读取', 'read:' + k, 'primary') : ''}</div></div>`
          })
          .join('') +
        '<p>读取后会从这份进度继续自动保存。</p>',
    )
  if (popup === 'help')
    return modal(
      '阿澄的暗房',
      `<small>主动求助　·　已拆 ${J.hints} / 4</small>` +
        C.hints
          .slice(0, J.hints)
          .map((t, i) => '<h3>第' + digits[i + 1] + '封</h3><p>' + t + '</p>')
          .join('') +
        (J.hints < 4
          ? act(['给我一个方向', '指一处关联', '再近一点', '给我关键组合'][J.hints], 'hint')
          : '<p>如果仍卡在编辑退稿，交稿页可以逐题索取一组引证。请谨慎拆阅。</p>'),
    )
  if (popup === 'confirm')
    return modal(
      args[0],
      '<p>' +
        args[1] +
        '</p><div class="row end">' +
        b('取消', 'close', 'plain') +
        b('确定', args[2], 'primary') +
        '</div>',
    )
}
function openPop(key, ...a) {
  popup = key
  args = a
  renderPop()
}
function confirmBox(t, msg, action) {
  openPop('confirm', t, msg, action)
}
function renderPop() {
  $('#overlay').innerHTML = popup
    ? menuPop() || interviewPop() || fieldPop() || simPop() || boardPop() || pressPop() || ''
    : ''
}
function closePop() {
  popup = ''
  args = []
  $('#overlay').innerHTML = ''
}
function render(keep = false) {
  const sc = keep ? all('[data-scroll]').map((e) => [e.dataset.scroll, e.scrollTop, e.scrollLeft]) : []
  document.documentElement.style.setProperty('--body', 16 + prefs.font * 2 + 'px')
  const full = { home, intro, shelf, recap, ending }
  if (J) {
    cast = Logic.roster(C, J)
    if (!cast.includes(P.person)) P.person = cast[0]
  }
  const fn = { field, people, book, sim, board, press }
  $('#app').innerHTML = full[view] ? full[view]() : header() + '<main class="desk">' + fn[view]() + '</main>'
  for (let [id, x, y] of sc) {
    let el = $('[data-scroll="' + id + '"]')
    if (el) {
      el.scrollTop = x
      el.scrollLeft = y
    }
  }
  if (view === 'board') wireBoard()
  renderPop()
}
function go(k) {
  clearInterval(playing)
  playing = null
  closePop()
  view = k
  state = state.views?.[view] || { views: state.views || {} }
  state.views[view] = state
  render()
  save()
}
function enter(i, k) {
  D.current = +i
  setContext()
  state = {}
  const old = D.legacyFirst
  const notify = old?.notify
  if (notify) old.notify = false
  // A carried-over survey record is not a visit to the new first case.
  // An explicit destination (e.g. recovering it from the finale) takes priority.
  const firstVisit = N === 1 && old?.showIntro && !k
  if (firstVisit) old.showIntro = false
  const hasClues = firstVisit ? J.seen.some((id) => id !== 'x') : J.seen.length
  const start = !J.done && !J.asked?.length && !hasClues
  go(k || (start ? 'intro' : 'field'))
  if (notify) {
    const message = D.cases[2] ? '第一卷换了新案，后续进度已保留。' : '第一卷换了新案。'
    toast(message + '点「存档与读档」可看《一寸红》的笔记。')
  }
}
