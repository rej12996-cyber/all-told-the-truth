const nodeBy = (id) => P.nodes.find((n) => n.id === +id)
const rels = ['支持', '反驳', '相关', '先于']
function pin(data) {
  const el = $('#canvas')
  let x = (el?.scrollLeft || 0) + 35,
    y = (el?.scrollTop || 0) + 35
  const cols = Math.max(2, Math.floor((el?.clientWidth || 940) / 252))
  for (let i = 0; i < 150; i++) {
    const x1 = x + (i % cols) * 252,
      y1 = y + Math.floor(i / cols) * 183
    if (P.nodes.every((n) => Math.abs(n.x - x1) > 235 || Math.abs(n.y - y1) > 162)) {
      x = x1
      y = y1
      break
    }
  }
  const n = { id: ++P.seq, x, y, ...data }
  P.nodes.push(n)
  return n
}
function graphic() {
  return P.edges
    .map(([a, z, k], i) => {
      let u = nodeBy(a),
        v = nodeBy(z),
        x = u.x + 114,
        y = u.y + 77,
        X = v.x + 114,
        Y = v.y + 77
      let dx = (x + X) / 2,
        dy = (y + Y) / 2,
        angle = (Math.atan2(Y - y, X - x) * 180) / Math.PI
      return `<g class="edge rel${k}" data-a="unlink:${i}" role="button" tabindex="0"><path d="M${x} ${y} L${X} ${Y}"/><path d="M-6 -5 L2 0 -6 5" fill="none" transform="translate(${dx} ${dy}) rotate(${angle})"/><rect x="${dx - 24}" y="${dy - 34}" width="48" height="23" rx="2"/><text x="${dx}" y="${dy - 18}" text-anchor="middle">${rels[k]}</text></g>`
    })
    .join('')
}
function board() {
  let l = state.link
  return `<div class="boardview">
 <div class="row toolbar spread">${branch()}<div class="row">${b(ic('Pin') + '钉材料', 'pinlist', 'outline') + b(ic('Plus') + '写假设', 'note', 'paperbtn')}</div><div class="row"><span>连线含义</span><select id="rel">${opts(rels, state.rel || 0)}</select></div>${b(ic('List') + '关系', 'relations', 'outline')}</div>
 <div class="boarddesc row spread">${l ? '选择终点卡片，或再次点起点取消' : '拖页眉移动卡片，点下方连线。点线上的文字可删除关系。'}${l ? b('取消连线', 'cancelLink', 'outline') : b('比较甲乙', 'contrast', 'outline')}</div>
 <div class="scroll" id="canvas" data-scroll="board${J.active}">
 ${!P.nodes.length ? '<div class="empty">' + ic('Network') + '<h2>第一根线，由你来牵。</h2><p>把亲眼所见与自己的推断分开。试着写下两种解释，分别寻找能推翻它们的证据。</p>' + b('从证词簿选一件材料', 'pinlist', 'outline') + '</div>' : ''}
 <section id="cork" style="width:${Math.max(2200, ...P.nodes.map((n) => n.x + 310))}px;height:${Math.max(1440, ...P.nodes.map((n) => n.y + 220))}px">
 <svg id="links" width="100%" height="100%">${graphic()}</svg>
 ${P.nodes
   .map((n) => {
     let e = n.ref ? clue(n.ref) : null
     return `<article class="slip ${e ? '' : 'idea'} ${l === n.id ? 'linking' : ''}" style="left:${n.x}px;top:${n.y}px" data-node="${n.id}">
 <div class="handle row">${ic('GripVertical')}${e ? e.kind + ' ' + refCode(e) + ' · ' + e.source : '我的假设'}${ib('X', 'unpin:' + n.id, '取下')}</div>
 ${b('<strong>' + esc(e ? e.title : n.title) + '</strong><p>' + esc(e ? e.text : n.body) + '</p>', l ? 'link:' + n.id : e ? 'readclue:' + e.id : 'note:' + n.id, 'slipmain')}
 <div class="row spread">${b(ic('Link2') + (l ? '接到这里' : '连线'), 'link:' + n.id, 'plain')}${!e ? b('引入交稿', 'import:' + n.id, 'plain') : ''}</div></article>`
   })
   .join('')}</section></div></div>`
}
function wireBoard() {
  const area = $('#canvas')
  if (!area) return
  area.onpointerdown = (e) => {
    if (e.target.closest('button,.edge')) return
    const h = e.target.closest('.handle'),
      n = h && nodeBy(h.parentElement.dataset.node)
    if (!n && e.target.closest('.slip')) return
    drag = {
      area,
      n,
      x: e.clientX,
      y: e.clientY,
      u: n ? n.x : area.scrollLeft,
      v: n ? n.y : area.scrollTop,
      el: h?.parentElement,
    }
    area.setPointerCapture(e.pointerId)
  }
  area.onpointermove = (e) => {
    if (!drag) return
    let { x, y, u, v, n, el } = drag,
      dx = e.clientX - x,
      dy = e.clientY - y
    if (n) {
      n.x = Math.max(0, u + dx)
      n.y = Math.max(0, v + dy)
      el.style.left = n.x + 'px'
      el.style.top = n.y + 'px'
      $('#links').innerHTML = graphic()
    } else {
      area.scrollLeft = u - dx
      area.scrollTop = v - dy
    }
  }
  area.onlostpointercapture = () => {
    if (drag) {
      drag = null
      save()
    }
  }
}
function boardPop() {
  const n = nodeBy(args[0])
  if (popup === 'pinlist') return modal('材料袋　/　点击钉上推理板', picker('pin'))
  if (popup === 'note')
    return modal(
      '写下你的假设',
      '<input class="lineinput" id="ideaTitle" maxlength="54" placeholder="假设标题" value="' +
        esc(n?.title) +
        '"><textarea id="ideaBody" maxlength="3000" placeholder="如果这是真的，还会看见什么？">' +
        esc(n?.body) +
        '</textarea>' +
        act('钉好', 'post:' + (n?.id || 0)),
    )
  if (popup === 'relations')
    return modal(
      '板上关系',
      P.edges
        .map(([a, d, r], i) => {
          let name = (id) => nodeBy(id).title || clue(nodeBy(id).ref).title
          return (
            '<div class="slot">' +
            esc(name(a)) +
            '　→ ' +
            rels[r] +
            ' →　' +
            esc(name(d)) +
            ib('Trash2', 'unlink:' + i, '删除关系') +
            '</div>'
          )
        })
        .join('') || '<p>尚未连线。</p>',
    )
  if (popup === 'contrast')
    return modal(
      '两份假说',
      '<div class="compare">' +
        J.plans
          .map(
            (p, i) =>
              '<div><h2>假说 ' +
              (i ? '乙' : '甲') +
              '</h2>' +
              p.nodes
                .filter((x) => !x.ref)
                .map((x) => '<h3>' + esc(x.title) + '</h3><p>' + esc(x.body) + '</p>')
                .join('') +
              p.events.map((e) => '<p>' + eventName(e) + '</p>').join('') +
              p.answers
                .map((a, k) =>
                  a.choice != null
                    ? '<p>' +
                      pad(k + 1) +
                      ' ' +
                      (a.choice === 'trace' ? esc(a.trace[1]) : redact(C.issues[k].options[a.choice])) +
                      '</p>'
                    : '',
                )
                .join('') +
              '</div>',
          )
          .join('') +
        '</div>',
      'wide',
    )
  if (popup === 'import')
    return modal(
      '将关联材料用于哪一问？',
      '<p>合并这张假设直接连到的所有材料，保留你的原有引证。</p>' +
        C.issues.map((x, i) => b(redact(x.q), 'use:' + n.id + ':' + i, 'item')).join(''),
    )
}
function boardAct(a, v, z) {
  const n = nodeBy(v)
  switch (a) {
    case 'post': {
      const title = $('#ideaTitle').value.trim(),
        body = $('#ideaBody').value
      if (!title) {
        toast('先写一个标题')
        return true
      }
      if (n) Object.assign(n, { title, body })
      else pin({ title, body })
      closePop()
      break
    }
    case 'pin':
      if (P.nodes.some((n) => n.ref === v)) {
        toast('已经在这份假说上')
        return true
      }
      pin({ ref: v })
      toast('已钉上推理板')
      break
    case 'unpin':
      P.nodes = P.nodes.filter((n) => n.id !== +v)
      P.edges = P.edges.filter(([x, y]) => x !== +v && y !== +v)
      state.link = null
      break
    case 'link':
      if (!state.link) state.link = +v
      else {
        if (state.link !== +v) P.edges.push([state.link, +v, state.rel || 0])
        state.link = null
      }
      break
    case 'cancelLink':
      state.link = null
      break
    case 'unlink':
      P.edges.splice(+v, 1)
      break
    case 'use': {
      const ids = P.edges
        .filter(([x, y]) => x === +v || y === +v)
        .flatMap(([x, y]) => [nodeBy(x).ref, nodeBy(y).ref])
        .filter(Boolean)
      const ans = P.answers[+z]
      ans.refs = [...new Set([...ans.refs, ...ids])]
      go('press')
      state.q = +z
      break
    }
    case 'pinlist':
    case 'note':
    case 'relations':
    case 'contrast':
    case 'import':
      openPop(a, v)
      return true
    default:
      return false
  }
  render(true)
  return true
}
