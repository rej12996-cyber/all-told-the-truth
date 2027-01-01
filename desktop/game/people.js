let cast = []
const personId = (name) => C.people.findIndex((p) => p[0] === name)
const spoken = (n) => J.asked?.includes(n)
const newFace = (i) => !C.openPeople.includes(i) && !J.introduced?.includes(i)
const availableQuestions = () =>
  C.leads
    .map((e, n) => n)
    .filter((n) => {
      const e = C.leads[n]
      return ready(e) && cast.includes(personId(e.speaker))
    })
const pending = () => availableQuestions().filter((n) => !spoken(n))
const toInterview = (i) => C.clues.filter((e) => ready(e) && !seen(e.id) && e.source === C.people[i][0])
function redact(text) {
  for (const [i, [name, job]] of C.people.entries())
    if (!cast.includes(i)) text = text.replaceAll(name, job.split(' · ')[0])
  return text
}
function replayTask() {
  if (J.done) return C.replay.label
  if (N === 1 && !seen('scope')) return '标出坠楼的地点、时间和当时在场的关键人物。'
  if (N === 7 && !seen('party')) return '还原十二人离开西岸的那一刻，标出相关操作人所在的位置。'
  return C.replay.label
}
function peopleTab() {
  const fresh = cast.some(newFace) || pending().length
  return b(
    ic('Users') + '人物<span class="castCount">' + cast.length + '</span>',
    'nav:people',
    'castTab ' + (view === 'people' ? 'on ' : '') + (fresh ? 'news' : ''),
    'title="人物档案 · R"',
  )
}
function placeCard() {
  const back = state.reverse ?? false
  return b(
    '<span>' +
      (back ? '主桌　/　背面' : '春江饭店　·　主桌') +
      '</span><strong>' +
      (back ? '方建国' : '女 方 父 亲') +
      '</strong><small>' +
      ic('RotateCcw') +
      (back ? '翻回正面' : '翻看背面') +
      '</small>',
    'turnNote',
    'confession' + (back ? ' reverse' : ''),
    'aria-pressed="' + !!back + '"',
  )
}
function initialQuestions() {
  if (N === 1)
    return (
      '<div class="openingTalk">' +
      [0, 1].map((n) => askButton(n)).join('') +
      b(
        '<span>' + ic('Camera') + ' 看照片</span><strong>打开阿澄送来的相片袋</strong>' + ic('ChevronRight'),
        'visit:proofs',
        'askLine',
      ) +
      '</div>'
    )
  const list = C.firstQuestions
    .map(([id, question]) => {
      const e = clue(id)
      return b(
        '<span>' +
          ic(seen(id) ? 'History' : 'Quote') +
          (seen(id) ? '回看 ' : '问 ') +
          e.source +
          '</span><strong>' +
          question +
          '</strong>' +
          ic('ChevronRight'),
        'visit:' + id,
        'askLine',
      )
    })
    .join('')
  return '<div class="openingTalk">' + list + '</div>'
}
function askButton(n, showName = true) {
  const l = C.leads[n]
  return b(
    '<span>' +
      ic(spoken(n) ? 'History' : 'Quote') +
      (spoken(n) ? '重听' : showName ? '问' : '追问') +
      (showName ? ' ' + l.speaker : '') +
      '</span><strong>' +
      esc(l.question) +
      '</strong>' +
      ic('ChevronRight'),
    'ask:' + n,
    'askLine',
  )
}
function goInterview(e) {
  return b(
    '<span>' +
      ic('MapPin') +
      C.places[e.at][0] +
      '</span><strong>' +
      e.title +
      '</strong>' +
      ic('ArrowUpRight'),
    'visit:' + e.id,
    'askLine',
  )
}
function additions(ids) {
  return !ids.length
    ? ''
    : '<div class="discovered row wrap">' +
        ic('Users') +
        '新人物' +
        ids.map((i) => b(C.people[i][0] + ic('ChevronRight'), 'person:' + i, 'plain')).join('') +
        '</div>'
}
function followups(e) {
  const list = pending().filter((n) => C.leads[n].after.includes(e.id))
  return list.map((n) => askButton(n)).join('')
}
function people() {
  const current = cast.includes(state.bio) ? state.bio : cast[0]
  const [name, job, bio] = C.people[current]
  const files = J.seen.map(clue).filter(Boolean)
  const quotes = files.filter((x) => x.source === name)
  const mentioned = files.filter(
    (x) => x.source !== name && [x.text, x.title, x.source, x.note].join(' ').includes(name),
  )
  const talks = availableQuestions().filter((n) => C.leads[n].speaker === name)
  const interviews = toInterview(current)
  const newTalk = talks.filter((n) => !spoken(n))
  const past = talks.filter(spoken)
  const rows = cast
    .map((i) => {
      const [n, job] = C.people[i]
      let status = newFace(i)
        ? '新入册'
        : pending().some((k) => C.leads[k].speaker === n)
          ? '可追问'
          : toInterview(i).length
            ? '可走访'
            : ''
      return b(
        '<span class="faceSeal">' +
          n[0] +
          '</span><span><strong>' +
          n +
          '</strong><small>' +
          job +
          '</small></span>' +
          (status ? '<em>' + status + '</em>' : ''),
        'bio:' + i,
        i === current ? 'sel' : '',
      )
    })
    .join('')
  return (
    '<div class="catalog roster"><div class="index"><div class="row spread"><h2>人物档案</h2><small>已知 ' +
    cast.length +
    ' 人</small></div>' +
    '<div class="rosterHint">走访或读到姓名后，新人物会在这里入册。</div>' +
    '<div class="scroll list" data-scroll="cast">' +
    rows +
    '</div>' +
    '<div class="row spread">' +
    b(ic('BookOpen') + '案情与目标', 'nav:intro', 'outline') +
    b('返回现场' + ic('ArrowRight'), 'nav:field', 'paperbtn') +
    '</div></div>' +
    '<section class="paper scroll bookpage" data-scroll="profile' +
    current +
    '"><div class="eyebrow">海汀晚报　/　' +
    C.title +
    '</div>' +
    '<div class="personTitle"><h1>' +
    name +
    '</h1><span>' +
    job +
    '</span></div><p>' +
    esc(redact(bio)) +
    '</p>' +
    (newTalk.length || interviews.length
      ? '<div class="division">当面问问</div>' +
        newTalk.map((n) => askButton(n, false)).join('') +
        interviews.map(goInterview).join('')
      : '') +
    (past.length
      ? '<div class="division">谈话手记<span>仅供回看</span></div>' +
        past.map((n) => askButton(n, false)).join('')
      : '') +
    (mentioned.length
      ? '<div class="division">提到此人的材料</div>' +
        mentioned.map((e) => b(e.title, 'readclue:' + e.id, 'tag')).join('')
      : '') +
    '<div class="division">已收录的原话<span>' +
    quotes.length +
    ' 份</span></div>' +
    (quotes.map((e) => proofText(e) + clueActions(e)).join('') ||
      '<p class="fine">尚无此人的正式证词。' +
        (interviews.length ? '可从上方的地点前去走访。' : '') +
        '</p>') +
    '</section></div>'
  )
}
function interviewPop() {
  if (popup !== 'talk') return
  const [n, ids] = args
  const l = C.leads[n],
    id = personId(l.speaker)
  const next = l.next ? clue(l.next) : null
  const other = availableQuestions().filter(
    (k) => k !== n && !spoken(k) && (!C.leads[k].after.length || C.leads[k].speaker === l.speaker),
  )
  return modal(
    '谈话手记　/　' + l.speaker,
    '<div class="dialogue"><div class="eyebrow">纪岑　·　提问</div><h3>' +
      esc(l.question) +
      '</h3>' +
      '<div class="byline">' +
      ic('User') +
      l.speaker +
      '　·　' +
      C.people[id][1] +
      '</div><div class="originaltext quote">' +
      esc(l.reply) +
      '</div></div>' +
      additions(ids) +
      other.map((k) => askButton(k)).join('') +
      (next && ready(next) && !seen(next.id) ? goInterview(next) : '') +
      '<div class="row spread talkFooter">' +
      b(ic('Users') + '人物档案', 'person:' + id, 'outline') +
      (view === 'intro' ? act('走进现场', 'nav:field') : b('收起手记', 'close', 'primary')) +
      '</div>',
    'reading',
  )
}
function peopleAct(a, v) {
  switch (a) {
    case 'turnNote': {
      state.reverse = !state.reverse
      if (state.reverse && !J.readPlaceCard) {
        J.readPlaceCard = true
        render(true)
      } else $('.confession').outerHTML = placeCard()
      $('.confession').focus({ preventScroll: true })
      return true
    }
    case 'ask': {
      const n = +v
      if (!availableQuestions().includes(n)) return true
      const before = cast
      if (!spoken(n)) (J.asked ??= []).push(n)
      closePop()
      render(true)
      openPop(
        'talk',
        n,
        cast.filter((i) => !before.includes(i)),
      )
      return true
    }
    case 'person':
    case 'bio': {
      if (!cast.includes(+v)) return true
      if (!J.introduced?.includes(+v)) (J.introduced ??= []).push(+v)
      if (view !== 'people') go('people')
      state.bio = +v
      closePop()
      render(true)
      return true
    }
    case 'visit': {
      const e = clue(v)
      if (!e || !ready(e)) return true
      J.here = e.at
      if (state.views?.field) state.views.field.mode = 'walk'
      go('field')
      return fieldAct('readclue', v)
    }
    default:
      return false
  }
}
