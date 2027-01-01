function action(a, v, z) {
  sound(['readclue', 'nav', 'case', 'submit'].includes(a) ? 2 : 1)
  if (a !== 'play' && playing) {
    halt()
    let btn = $('[data-a="play"]')
    if (btn) btn.innerHTML = ic('Play')
  }
  if (a.startsWith('lab') && a !== 'lab') {
    labAct(a, v, z)
    return
  }
  switch (a) {
    case 'close':
      closePop()
      break
    case 'home':
      go('home')
      break
    case 'resume':
      enter(D.current)
      break
    case 'new':
      D = Logic.fresh()
      enter(1, 'intro')
      break
    case 'reset':
      confirmBox('重新开始', '当前自动存档将被替换。三份手动快照仍保留。', 'new')
      break
    case 'shelf':
      go('shelf')
      break
    case 'case':
      if (D.cases[v]) enter(+v)
      break
    case 'nav':
      go(v)
      break
    case 'ending':
      go('ending')
      break
    case 'epilogue':
      D.ending = v === 'again' ? '' : v
      render()
      break
    case 'oldNotes':
      if (D?.legacyFirst) openPop(a, v)
      break
    case 'jot':
    case 'otherNotes':
    case 'settings':
    case 'slots':
    case 'guide':
    case 'help':
      openPop(a)
      break
    case 'hint':
      J.hints = Math.min(4, J.hints + 1)
      renderPop()
      break
    case 'pref':
      prefs[v] = v === 'font' ? (prefs.font + 1) % 3 : !prefs[v]
      write('prefs', prefs)
      if (ambience) ambience.gain.value = prefs.sound && prefs.rain ? 0.036 : 0
      render(true)
      break
    case 'write':
      if (read(v)) confirmBox('替换快照', '此位置已有手动存档，替换后原快照将不再显示。', 'snap:' + v)
      else {
        save(v)
        renderPop()
      }
      break
    case 'snap':
      save(v)
      openPop('slots')
      break
    case 'read':
      confirmBox('读取存档', '当前进度将被读入的快照替代，并继续自动保存。', 'load:' + v)
      break
    case 'load':
      D = read(v)
      enter(D.current)
      break
    case 'copy':
      confirmBox(
        '复制到假说' + (J.active ? '甲' : '乙'),
        '另一份假说中的板面、试验、轨迹和稿件都会被替换。',
        'clone',
      )
      break
    case 'clone':
      J.plans[1 - J.active] = structuredClone(P)
      closePop()
      toast('两份假说已经相同')
      break
    case 'branch':
      J.active = +v
      setContext()
      for (let o of Object.values(state.views || {})) {
        o.link = null
        o.edit = null
      }
      render()
      break
    default:
      peopleAct(a, v) || fieldAct(a, v, z) || boardAct(a, v, z) || simAct(a, v, z) || pressAct(a, v, z)
  }
  if (view === 'book' && !popup && $('#search')) searchRows(state.find)
  if (D && view !== 'home') save()
}
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]')
  if (el?.dataset.a === 'zoomPrint') {
    el.setAttribute('aria-pressed', String(el.classList.toggle('enlarged')))
    return
  }
  if (el && !el.disabled) action(...el.dataset.a.split(':'))
  else if (ev.target.classList.contains('veil')) closePop()
})
document.addEventListener('input', (ev) => {
  const el = ev.target
  if (el.id === 'jot') {
    P.notes = el.value
    clearTimeout(window.padSave)
    window.padSave = setTimeout(() => save(), 420)
    return
  }
  if (el.id === 'clock') {
    halt()
    stepTime(+el.value)
    updateMap()
  }
  if (el.id === 'search' || el.id === 'find') {
    if (el.id === 'search') state.find = el.value
    searchRows(el.value)
  }
  if (el.dataset.value === 'memo') P.memo = el.value
})
document.addEventListener('change', (ev) => {
  const el = ev.target,
    d = el.dataset
  if (d.lab !== undefined) return
  if (d.clock || d.second) {
    halt()
    const k = d.clock || d.second,
      x = Math.min(maxT(), d.clock ? +el.value * 60 + (P[k] % 60) : Math.floor(P[k] / 60) * 60 + +el.value)
    if (k === 'clock') stepTime(x)
    else P.end = x
  } else if (d.value) P[d.value] = d.value === 'memo' ? el.value : +el.value
  else if (el.id === 'rel') state.rel = +el.value
  else if (el.id !== 'clock') return
  if (d.value === 'memo') {
    save()
    return
  }
  render(true)
  save()
})
document.addEventListener('keydown', (ev) => {
  let el = ev.target
  if (ev.key === 'Escape') {
    if (popup) closePop()
    else if (view === 'board' && state.link) action('cancelLink')
    else if (view === 'home') return
    else if (view === 'shelf') go('home')
    else if (view === 'intro' || view === 'recap') go('field')
    else go('shelf')
    return
  }
  if (el.matches('input,textarea,select') || popup) return
  if (
    ev.key.toLowerCase() === 'r' &&
    (view === 'intro' || tabs.some(([k]) => view === k)) &&
    !ev.ctrlKey &&
    !ev.metaKey &&
    !ev.altKey
  ) {
    ev.preventDefault()
    go('people')
    return
  }
  if (
    ev.key.toLowerCase() === 'n' &&
    (view === 'people' || tabs.some(([k]) => view === k)) &&
    !ev.ctrlKey &&
    !ev.metaKey
  ) {
    ev.preventDefault()
    action('jot')
    $('#jot').focus()
    return
  }
  if (el.matches('[role="button"]') && ['Enter', ' '].includes(ev.key)) {
    ev.preventDefault()
    action(...el.dataset.a.split(':'))
    return
  }
  if (view !== 'home' && view !== 'shelf' && view !== 'ending' && /^[1-5]$/.test(ev.key))
    go(tabs[+ev.key - 1][0])
})
window.addEventListener('beforeunload', () => save())
setInterval(() => {
  if (view !== 'home' && document.hasFocus()) save()
}, 20000)
render()
