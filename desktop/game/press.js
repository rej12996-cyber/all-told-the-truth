function picker(action, refs = []) {
  return `<label class="search">${ic('Search')}<input id="find" placeholder="查原话、材料名、证人"></label><div class="picks scroll" data-scroll="refs">
 ${
   C.clues
     .filter((e) => seen(e.id))
     .sort((a, d) => +J.marks.includes(d.id) - J.marks.includes(a.id))
     .map((e) => {
       const on = action === 'pin' ? P.nodes.some((n) => n.ref === e.id) : refs.includes(e.id)
       return `<div data-find="${esc([e.title, e.text, e.source, e.note, e.time].join(' ').toLowerCase())}" class="pick ${on ? 'attached' : ''}">
 ${b(rowE(e) + '<small>' + e.time + '　' + e.source + '</small>', action + ':' + e.id, 'pickbtn')}<details><summary>原文</summary><p>${esc(e.text)}${e.note ? '\n' + esc(e.note) : ''}</p></details>${on ? ic('Check') : ic('Plus')}</div>`
     })
     .join('') || '<p>还没有收录材料。</p>'
 }</div>`
}
function press() {
  const i = state.q || 0,
    x = C.issues[i],
    ans = P.answers[i],
    ev = focusEv()
  return `<div class="catalog draft"><div class="index"><div class="row spread"><h2>交稿</h2>${branch()}</div>
 <div class="scroll list" data-scroll="qs">${C.issues.map((q, k) => b('<small>论点 ' + pad(k + 1) + '　/　' + P.answers[k].refs.length + ' 份引证　' + (P.answers[k].choice != null ? '已作答' : '待拟') + '</small><div>' + redact(q.q) + '</div>', 'question:' + k, k === i ? 'sel' : '')).join('')}
 ${b('<small>最后一项</small><div>关键复原　' + (ev ? '已选取' : '待放置') + '</div>', 'question:' + C.issues.length, i === C.issues.length ? 'sel' : '')}</div>
 ${J.done ? b('刊发记录 ' + ic('BookOpen'), 'nav:recap', 'paperbtn') : b(ic('Send') + '整稿送审', 'submit', 'primary')}</div>
 <section class="paper scroll bookpage" data-scroll="draft${i}">
 ${
   x
     ? `<div class="eyebrow">论点 ${pad(i + 1)} / ${pad(C.issues.length)}　　${N === 7 ? '更正启事' : '复核报道'}</div>
 <h2>${redact(x.q)}</h2><div class="options">${x.options.map((t, k) => b('<span>' + String.fromCharCode(65 + k) + '</span>' + redact(t), 'answer:' + k, ans.choice === k ? 'checked' : '')).join('')}</div>
 ${displayTrace(i, ans)}<div class="division">引用依据　${ans.refs.length} ${b(ic('Plus') + '从证词簿选取', 'refs', 'outline')}</div>
 <p class="fine">可沿用前问结论。每问至少引两份，足以证明本问即可，最多额外附两份旁证。顺序不限。</p>
 ${ans.refs.map((id) => '<div class="cited">' + b(rowE(clue(id)), 'readclue:' + id, 'plain') + ib('X', 'cite:' + id, '移除依据') + '</div>').join('')}
 <div class="row spread lower">${J.tries && J.hints === 4 ? b('索取一组引证', 'reveal', 'plain') : '<span></span>'}${b('下一项 ' + ic('ArrowRight'), 'question:' + (i + 1), 'primary')}</div>`
     : `<div class="eyebrow">关键复原</div><h2>${replayTask()}</h2><p>在时空推演页选人物、地点、起止时刻，点「标为关键」。也可点击已有轨迹旁的靶心。</p><div class="ask">${ev ? eventName(ev) : '还没有选定关键记录'}</div><div class="row wrap">${b('前往时空推演', 'nav:sim', 'outline') + b(ic('Send') + '整稿送审', 'submit', 'primary')}</div>`
 }
 </section></div>`
}
function pressPop() {
  if (popup === 'trace') return tracePop()
  if (popup === 'refs')
    return modal(
      '点选引证　/　' + pad((state.q || 0) + 1),
      picker('cite', P.answers[state.q || 0].refs) + b('选好了', 'close', 'primary right'),
    )
  if (popup === 'reject')
    return modal(
      '退回重核',
      `<p>你的解释还有未能成立的环节。核对关键复原的时间和地点，留意材料能否排除另一种解释，或有没有引入过多旁证。</p><p>换一个假说试一遍，原稿还在。需要方向时，可以主动找阿澄。</p><div class="row spread">${b('我自己再想想', 'close', 'outline') + b('只看第一处边批', 'feedback', 'outline') + act('求助', 'help')}</div>`,
    )
  if (popup === 'margin')
    return modal(
      '编辑边批　/　' + (state.q === C.issues.length ? '关键复原' : '论点 ' + pad(state.q + 1)),
      '<p>' + args[0] + '</p>' + act('回到稿件', 'close'),
    )
  if (popup === 'sampleProof') {
    const i = state.q || 0,
      q = C.issues[i]
    return modal(
      '编辑的铅笔稿',
      '<p>' +
        redact(q.q) +
        '</p><div class="ask">' +
        q.proof[0]
          .map((id) => '《' + clue(id).title + '》' + (seen(id) ? '' : ' · 去' + C.places[clue(id).at][0]))
          .join('<br>') +
        '</div><p>这些材料可以合用。还有别的解法时，编辑也会收。</p>',
    )
  }
}
function pressAct(a, v) {
  let answer = P.answers[state.q || 0]
  switch (a) {
    case 'trace':
      openPop('trace', v)
      return true
    case 'freeze':
      answer.trace = traces[traceKey(C, +v)].read(P, C)
      answer.choice = 'trace'
      closePop()
      break
    case 'feedback': {
      const i = C.issues.findIndex((q, k) => !Logic.valid(C, J, P, k))
      J.feedback = (J.feedback || 0) + 1
      state.q = i === -1 ? C.issues.length : i
      let why = '复核标为关键的事件。核对动作发生的时刻、人物和地点，以及时间段是否压在两分钟以内。'
      if (i >= 0) {
        const q = C.issues[i],
          r = P.answers[i].refs
        const exact = q.proof.some((set) => set.every((k) => r.includes(k)))
        why = exact
          ? q.proof.some((set) => set.every((k) => r.includes(k)) && r.length <= set.length + 2)
            ? '材料可以合用。请再推一遍它们能得出什么结论。如果用了推演，确认封存的内容是修改后的。'
            : '引证里夹带的旁证太多了。留下能直接支撑结论的关键原件，另加至多两件旁证。'
          : '目前的原件还不能组成一条完整的引证链。留意题干指定的证明角度和排除条件。必要时可在第四封提示后索取一套引证。'
      }
      closePop()
      render()
      openPop('margin', why)
      return true
    }
    case 'question':
      state.q = +v
      render()
      return true
    case 'answer':
      answer.choice = +v
      break
    case 'refs':
      openPop('refs')
      return true
    case 'cite': {
      const pos = $('.picks')?.scrollTop,
        query = $('#find')?.value,
        open = all('details[open]').map((x) => x.parentElement.dataset.find)
      toggle(answer.refs, v)
      render(true)
      if (popup) {
        $('#find').value = query
        searchRows(query)
        for (let d of all('details')) d.open = open.includes(d.parentElement.dataset.find)
        $('.picks').scrollTop = pos
      }
      return true
    }
    case 'reveal':
      confirmBox('拆开铅笔稿', '这会直接列出一套能证明本问的材料，不会代填。', 'sampleProof')
      return true
    case 'sampleProof':
      J.reviews.push(state.q || 0)
      openPop(a)
      return true
    case 'submit': {
      const chk = Logic.check(C, J, P)
      if (!chk.ready) {
        toast('每问需作答并引两件以上材料，另选一条关键复原')
        return true
      }
      J.tries++
      if (!chk.ok) {
        openPop('reject')
        return true
      }
      J.done = true
      J.printed = structuredClone(P)
      if (N < 7 && !D.cases[N + 1]) D.cases[N + 1] = Logic.journal(G[N + 1])
      go('recap')
      return true
    }
    default:
      return false
  }
  render(true)
  return true
}
function recap() {
  return `<main class="story summary"><div class="cover">${art(N)}<div>海汀晚报　/　2003.${C.date}<h1>${C.title}</h1>已刊发　 ·　 ${C.issues.length} 个论点　 /　 拆信 ${J.hints} 封　/　边批 ${J.feedback || 0} 次</div></div>
 <article class="scroll"><div class="eyebrow">复核手记　　/　　${vol(N)}　结案</div>
 ${C.truth.map((t) => '<p>' + t + '</p>').join('')}<div class="division">全过程复盘</div>
 ${C.issues.map((x, i) => `<details><summary>${pad(i + 1)}　${x.options[x.answer]}</summary><p>${x.why}</p>${J.printed.answers[i].refs.map((id) => b(clue(id).title, 'readclue:' + id, 'tag')).join('')}</details>`).join('')}
 <p>${C.outro}</p>${C.postscript && spoken(6) ? '<p>' + C.postscript + '</p>' : ''}<div class="row spread">${b('回看现场', 'nav:field', 'outline') + act(N < 7 ? '启封下一卷' : '去排字房', N < 7 ? 'case:' + (N + 1) : 'ending')}</div></article></main>`
}
function ending() {
  return `<main class="story"><div class="cover">${art(8)}<div>2003.11.12　　晨<h1>明日见报</h1>海汀晚报　·　终刊校样</div></div>
 <article class="scroll"><div class="eyebrow">最后一次签字</div>
 <p>会馆电话接通了。接线的人跑去后院，拖出一只轮子锈死的云箱。洪峰过后，会馆一直用它给附近几家没了房顶的人存东西。</p><p>『他们来取东西的时候，有人记过名字吗？』</p><p>『有个小本。你们肯等，我就找。』</p>
 ${
   !D.ending
     ? '<div class="ask">更正的正文已经付印。副刊空了四百字。你想留下哪段话？</div>' +
       b('记下一班运货的工时', 'epilogue:work', 'optionend') +
       b('记下这间报馆的失误', 'epilogue:press', 'optionend')
     : '<h2>' +
       (D.ending === 'work' ? '一只云箱的路' : '两个字的重量') +
       '</h2><p>' +
       (D.ending === 'work'
         ? '货单上只有一句，云箱一只，重七百一十六公斤。我在旁边写上了走过的十六分钟，开机人的名字，以及她没有望见的那条河。'
         : '十年前，我们用「据此」把两件真事缝成了一件假事。今天印在同一处的，是经办人、机号、时刻，还有我们自己的名字。') +
       '</p><p>阿澄按了快门。照片上没有人回头。每个人都在忙一件明天的事。</p><div class="division">全七卷完　　海汀，再见。</div><div class="row">' +
       b('重选副刊', 'epilogue:again', 'outline') +
       b('卷宗目录', 'shelf', 'primary') +
       b('标题画面', 'home', 'plain') +
       '</div>'
 }
 </article></main>`
}
