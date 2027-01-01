/* Local experiments derive only from the player's chosen inputs and collected records.
   No issue answer, conclusion or authored reconstruction is read here. */
const labPaper = (() => {
  const sheets = [
    null,
    ['婚宴照片', ['shotA', 'shotB', 'shotC', 'shotD'], photographs],
    ['三袋过手', ['b', 'c', 'ab', 'f', 'j', 'o'], parcels],
    ['分线试音', ['net', 'fork', 'knob', 'branch'], wires],
    ['套孔试机', ['rule', 'main', 'limit'], punches],
    ['行车尺', ['map', 'stop'], bridge],
    ['联账试算', ['ledger', 'class', 'factory', 'truck', 'cook'], balances],
    ['装载与行程', ['party', 'scale', 'z2', 'iron', 'speed'], river],
  ]
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i))
  const val = (k, d = 0) => P.lab[k] ?? d
  const names = () => C.places.map((p) => p[0])
  const get = (id) => C.clues.find((c) => c.id === id)
  const btn = (label, k, z, sel = false, title = '') =>
    b(
      esc(label),
      'labSet:' + k + ':' + z,
      'labBtn' + (sel ? ' labOn' : ''),
      'aria-pressed="' + sel + '"' + (title ? ' title="' + esc(title) + '"' : ''),
    )
  const pick = (k, labels, label, d = 0) =>
    '<select aria-label="' + esc(label) + '" data-lab="' + k + '">' + opts(labels, val(k, d)) + '</select>'
  const switches = (k, labels, d = 0) =>
    '<div class="labSwitch">' + labels.map((txt, i) => btn(txt, k, i, val(k, d) === i)).join('') + '</div>'
  const ele = (cls, body) => '<div class="lab' + cls + '">' + body + '</div>'
  const chip = (text, cls = '') => '<span class="labChip ' + cls + '">' + esc(text) + '</span>'
  const info = (text) => ele('Info', esc(text))
  const item = (label, control) =>
    '<label class="labItem"><span>' + esc(label) + '</span>' + control + '</label>'
  const table = (titles, rows, cls = '') =>
    '<div class="labScroll"><table class="labTable ' +
    cls +
    '"><thead><tr>' +
    titles.map((t) => '<th scope="col">' + esc(t) + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((row) => '<tr>' + row.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>'
  function clock(s, seconds = true) {
    let [hh, mm] = C.start.split(':').map(Number)
    s += 3600 * hh + 60 * mm
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + (seconds ? ':' + pad(s % 60) : '')
  }
  // If an entry is not yet open, point at its nearest open prerequisites.
  function missing(ids) {
    let todo = new Set()
    function find(id) {
      if (seen(id)) return
      const c = get(id)
      if (!c) return
      const prev = (c.after || []).filter((id) => !seen(id))
      if (prev.length) prev.forEach(find)
      else todo.add(id)
    }
    ids.forEach(find)
    return Array.from(todo)
      .map((id) => {
        const c = get(id)
        return '<li>' + esc(C.places[c.at][0]) + '　·　' + esc(c.title) + '</li>'
      })
      .join('')
  }
  function source() {
    const files = J.seen.map(get).filter(Boolean),
      c = files[val('raw') - 1]
    const choice = pick(
      'raw',
      ['选取已读材料…', ...files.map((f) => C.places[f.at][0] + ' · ' + f.title)],
      '试验纸上的原件',
    )
    return ele(
      'Source',
      ele('Strip', '<strong>摊开原件</strong>' + choice) +
        (c
          ? '<div class="labAside">' +
            esc(c.source) +
            '　/　' +
            esc(c.time) +
            '</div>' +
            ele('Quote', esc(c.text)) +
            (c.note ? ele('Aside', esc(c.note)) : '')
          : ''),
    )
  }
  function render() {
    const [title, needed, fn] = sheets[N]
    const lock = needed.some((id) => !seen(id))
    const head = ele(
      'Head',
      '<strong>假说 ' + (J.active ? '乙' : '甲') + '</strong><span>只在这张纸上试算，改动随假说保存。</span>',
    )
    const body = lock
      ? ele('Lock', '<h3>还缺几份原始材料</h3>先到这些地方走访，再回来试验。<ul>' + missing(needed) + '</ul>')
      : fn() + source()
    return modal('试验纸　/　' + title, ele('Sheet', head + body), 'wide')
  }
  function dispatch(a, key, z) {
    const photo = N === 1 && ['labShot', 'labSlot', 'labUndo', 'labClear', 'labRemove'].includes(a)
    if (photo) {
      if (!sheets[1][1].every(seen)) return true
    } else {
      if (a !== 'labSet') return false
      if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key) || !Number.isFinite(+z)) return true
    }
    const body = document.querySelector('#overlay .modalbody')
    const top = body?.scrollTop || 0
    const left = body?.querySelector('.labScroll')?.scrollLeft || 0
    const control = document.activeElement
    const focus = control?.dataset?.lab
      ? '[data-lab="' + control.dataset.lab + '"]'
      : (photo || control?.dataset?.a?.startsWith('labSet:')) && control?.dataset?.a
        ? '[data-a="' + control.dataset.a + '"]'
        : null
    if (photo) editPhotos(a, key)
    else P.lab[key] = +z
    save()
    renderPop()
    const now = document.querySelector('#overlay .modalbody')
    if (now) {
      if (focus) now.querySelector(focus)?.focus({ preventScroll: true })
      now.scrollTop = top
      const grid = now.querySelector('.labScroll')
      if (grid) grid.scrollLeft = left
    }
    return true
  }

  const letters = ['A', 'B', 'C', 'D']
  const layout = () => list(4, (i) => P.lab.photos?.[i] || null)

  // Only real changes go onto the undo stack. A selected slot is a cursor,
  // and is saved with this hypothesis without altering the frozen submission.
  function editPhotos(a, key) {
    const p = P.lab,
      row = layout(),
      previous = row.slice(),
      selected = p.photoSlot
    const history = (p.photoUndo ??= [])
    if (a === 'labUndo') {
      if (history.length) p.photos = history.pop()
      p.photoSlot = null
      return
    }
    if (a === 'labClear') row.fill(null)
    else if (a === 'labRemove') {
      if (selected == null) return
      row[selected] = null
    } else {
      const card = a === 'labShot'
      if (card ? !letters.includes(key) : !/^[0-3]$/.test(key)) return
      const index = card ? row.indexOf(key) : +key
      if (index < 0) {
        const target = selected ?? row.indexOf(null)
        if (target < 0) return
        row[target] = key
      } else if (selected == null) {
        p.photoSlot = index
        return
      } else {
        ;[row[selected], row[index]] = [row[index], row[selected]]
      }
    }
    p.photoSlot = null
    if (row.some((v, i) => previous[i] !== v)) {
      history.push(previous)
      if (history.length > 64) history.shift()
      p.photos = row
    }
  }
  function photographs() {
    const row = layout(),
      selected = P.lab.photoSlot
    const slots = row.map((letter, i) => {
      const active = selected === i
      return b(
        '<small>' +
          ['最早', '第二张', '第三张', '最晚'][i] +
          '</small><strong>' +
          (letter || '＋') +
          '</strong>',
        'labSlot:' + i,
        'labPhotoSlot' + (letter ? ' hasPhoto' : '') + (active ? ' labSelected' : ''),
        'data-slot="' +
          i +
          '" data-photo="' +
          (letter || '') +
          '" aria-pressed="' +
          active +
          '" aria-label="第' +
          (i + 1) +
          '格，' +
          (letter || '空') +
          '"',
      )
    })
    const cards = letters.map((letter) => {
      const clue = get('shot' + letter),
        index = row.indexOf(letter)
      const active = index >= 0 && selected === index
      return b(
        '<span class="labShotHead"><span class="labShotPrint">' +
          letter +
          '</span><strong>' +
          esc(clue.title) +
          '</strong><small>' +
          (index < 0 ? '待排' : '第 ' + (index + 1) + ' 格') +
          '</small></span><span class="weddingPrint photo' +
          letter +
          '"></span><span class="labShotCopy">' +
          esc(clue.text) +
          '</span>',
        'labShot:' + letter,
        'labShot' + (active ? ' labSelected' : ''),
        'aria-pressed="' + active + '" data-shot="' + letter + '"',
      )
    })
    const guidance =
      selected == null
        ? '从早到晚依次点照片。重排时，先点一格，再点另一格互换。'
        : '已选第 ' + (selected + 1) + ' 格。点另一格或照片调换，再点原格取消。'
    return (
      ele('PhotoSlots', slots.join('')) +
      ele(
        'PhotoTools',
        '<span aria-live="polite">' +
          guidance +
          '</span>' +
          '<span class="labPhotoActions">' +
          b('取下', 'labRemove', 'labBtn', selected != null && row[selected] ? '' : 'disabled') +
          b('撤销', 'labUndo', 'labBtn', P.lab.photoUndo?.length ? '' : 'disabled') +
          b('清空', 'labClear', 'labBtn', row.some(Boolean) ? '' : 'disabled') +
          '</span>',
      ) +
      ele('Shots', cards.join(''))
    )
  }

  function parcels() {
    const bags = ['红', '蓝', '灰'],
      nums = [31, 74, 24],
      legend = ['清唱', '长带', '空白']
    const steps = [
      ['东厢', null],
      ['绣台', [0, 1]],
      ['侧台', [0, 2]],
      ['寄廊', [1, 2]],
    ]
    const trace = val('trace')
    const state = [0, 1, 2],
      rows = []
    for (const [k, [name, pair]] of steps.entries()) {
      const swap = pair && val('turn' + k)
      if (swap) {
        const [a, b] = pair
        ;[state[a], state[b]] = [state[b], state[a]]
      }
      const controls = pair
        ? '<span class="labPair">' +
          pair.map((i) => bags[i]).join(' / ') +
          '</span>' +
          switches('turn' + k, ['原样', '互换'])
        : '系扣时'
      rows.push([
        '<strong>' + name + '</strong>',
        controls,
        ...state.map((id, i) => {
          const arrow = swap && pair.includes(i) ? (pair[0] === i ? '←' : '→') : ''
          return (
            '<span class="labTin' +
            (trace === id + 1 ? ' labTrace' : '') +
            '"><small>' +
            arrow +
            '</small>' +
            nums[id] +
            '</span>'
          )
        }),
      ])
    }
    return (
      info(
        '每行显示这一步之后三只袋子的内容，没经过此处的袋子原样列出。切换两袋的净去向，追踪一只罐子。换出又换回按原样计算。',
      ) +
      ele('Strip', '沿途标记' + switches('trace', ['全部', ...nums.map((v, i) => v + ' ' + legend[i])])) +
      table(['节点', '这一手', '红袋', '蓝袋', '灰袋'], rows, 'labParcels') +
      info('袋色不变。箭头指向罐子移动的方向，交换只作用于这一对。')
    )
  }

  function wires() {
    const labels = ['未接', '对谈', '江堤', '公回']
    const outs = ['未定', '对谈', '江堤', '静音']
    let map = list(3, (i) => val('line' + i)),
      dial = val('dial')
    let line = map[dial],
      sound = line === 3 ? outs[val('bus')] : labels[line]
    const tone = (k) => (val(k) ? '静音' : sound)
    let phone = ''
    if (seen('tag') && seen('pbx')) {
      const room = val('phone')
      phone =
        ele(
          'Circuit',
          pick('phone', ['不接通', '17 交易厅', '27 绷架旁', '37 对谈室'], '模拟电话对端') +
            '<span>→ 话筒 → 47 伞铺</span>' +
            chip(['未接通', tone('muteC'), tone('muteD'), '对谈'][room]),
        ) + info('电话只模拟同室声源被话筒拾到，不计环境杂音、距离和说话人自己的声音。')
    } else phone = info('另接电话试音，需要先在缝被间与河西伞铺核对分机和通联记录。')
    const lines = map
      .map((n, i) =>
        ele(
          'Jack',
          btn('第' + ['一', '二', '三'][i] + '档', 'dial', i, dial === i) +
            pick('line' + i, labels, '第' + (i + 1) + '档进线'),
        ),
      )
      .join('')
    return (
      info(
        '设定公线送什么，再把三根线接入旋钮。一根线只接一档，重复选择会和原档交换。点击档位，查看各末端收到的信号。',
      ) +
      ele('Strip', '公线总口' + switches('bus', outs)) +
      ele('Rack', lines) +
      ele('Circuit', '<strong>选线柜</strong> ' + chip(labels[line]) + ' → 送出 ' + chip(sound)) +
      ['丙支 · 交易厅北柱', '丁支 · 缝被间']
        .map((n, i) => {
          const key = i ? 'muteD' : 'muteC'
          return ele(
            'Circuit',
            '<span>' + n + '</span>' + switches(key, ['开音量', '关小到零']) + chip(tone(key)),
          )
        })
        .join('') +
      phone
    )
  }

  function punches() {
    const old = seen('old') && val('early'),
      off = val('gear', 1) - 1
    const pins = ['铃', '窗', '卷', '雨']
    const read = (id) => {
      let rows = {}
      for (const m of get(id).text.matchAll(/[甲乙](\d)\s+([铃窗卷雨、]+)/gu))
        rows[+m[1]] = pins.reduce((bits, p, k) => bits | (m[2].includes(p) ? 1 << k : 0), 0)
      return rows
    }
    const a = read('main'),
      b0 = read('limit')
    if (old) {
      b0[4] |= 1
      b0[6] &= 7
    }
    const holes = (bits) =>
      '<span class="labHoles">' +
      pins.map((ch, i) => '<i class="' + (bits & (1 << i) ? 'labFilled' : '') + '">' + ch + '</i>').join('') +
      '</span>'
    const timed = seen('beats') && !old
    const rows = list(8, (k) => {
      const i = k + 1,
        j = i + off,
        shared = a[i] & b0[j]
      return [
        (timed ? clock(28 * 60 + 30 * k) + '　' : '') + '甲' + i,
        holes(a[i]),
        '乙' + j,
        holes(b0[j]),
        '<strong>' +
          pins.filter((p, k) => shared & (1 << k)).join(' · ') +
          '</strong>' +
          (shared ? '' : '空'),
      ]
    })
    return (
      info('实心为孔。同一列两层都有孔时，该列动作一次。换档会让乙片整排移动，可以对照每格的结果。') +
      ele(
        'Strip',
        switches('gear', ['－ 档', '正 档', '＋ 档'], 1) +
          (seen('old') ? switches('early', ['夜片', '早片']) : '<span>夜片　·　检票厅另有待查的底稿</span>'),
      ) +
      table([timed ? '时刻 / 甲行' : '甲行', '上层', '乙行', '下层', '合孔动作'], rows, 'labPins')
    )
  }

  // This is a FIFO time-dependent network. Waiting at a stop never makes a
  // previously forbidden crossing faster, so one arrival label per stop suffices.
  function rail(c, from, to, t0, mode) {
    const arrival = c.places.map(() => Infinity),
      back = [],
      done = new Set()
    arrival[from] = t0
    while (done.size < c.places.length) {
      let k = -1
      for (let i = 0; i < arrival.length; i++) if (!done.has(i) && (k < 0 || arrival[i] < arrival[k])) k = i
      if (k < 0 || !Number.isFinite(arrival[k]) || k === to) break
      done.add(k)
      for (let [a, b, min] of c.roads) {
        if (b === k) [a, b] = [b, a]
        if (a !== k) continue
        if (
          ((a === 2 && b === 3) || (a === 3 && b === 2)) &&
          (mode === 2 || (mode === 0 && arrival[a] > 540))
        )
          continue
        const end = arrival[a] + min * 60
        if (end < arrival[b]) {
          arrival[b] = end
          back[b] = a
        }
      }
    }
    if (!Number.isFinite(arrival[to])) return null
    let nodes = [to]
    while (nodes[0] !== from) nodes.unshift(back[nodes[0]])
    return nodes.map((i) => [i, arrival[i]])
  }

  function bridge() {
    const places = names(),
      mode = val('bridge')
    const lanes = list(3, (k) => {
      const from = val('from' + k),
        to = val('to' + k),
        via = val('via' + k)
      const t0 = val('mm' + k) * 60 + val('ss' + k)
      const controls =
        item('起站', pick('from' + k, ['自选', ...places], '起站 ' + (k + 1))) +
        item(
          '出发',
          pick(
            'mm' + k,
            list(31, (i) => '20:' + pad(i)),
            '出发时分 ' + (k + 1),
          ) +
            ' ' +
            pick(
              'ss' + k,
              list(60, (i) => pad(i) + ' 秒'),
              '出发秒 ' + (k + 1),
            ),
        ) +
        item('经停', pick('via' + k, ['不限', ...places], '经停 ' + (k + 1))) +
        item('终站', pick('to' + k, ['自选', ...places], '终站 ' + (k + 1)))
      let trip = ''
      if (from && to) {
        const route = rail(C, from - 1, (via || to) - 1, t0, mode)
        const next = route && via ? rail(C, via - 1, to - 1, route.at(-1)[1], mode) : null
        if (route && (!via || next)) {
          const path = route.concat(next ? next.slice(1) : []),
            end = path.at(-1)[1]
          trip = path.map(([i, t]) => chip(places[i] + ' ' + clock(t))).join(' → ')
          if (seen('handle') && (to === 2 || to === 4))
            trip += '<div class="labAside">若到站即连续握杆，四分钟满时为 ' + clock(end + 240) + '</div>'
        } else trip = '所选时段内无通路。'
      }
      return ele(
        'Lane',
        ele('Strip', '<strong>' + pad(k + 1) + '</strong>' + controls) + (trip ? ele('Path', trip) : ''),
      )
    }).join('')
    return (
      info('每行独立算最早到站时刻。允许指定一处经停，沿途随到随走。发车、候车与握杆由你决定。') +
      ele('Strip', '蓝桥' + switches('bridge', ['按记录', '一直通行', '一直封闭'])) +
      info('按记录时，20:09:00 整仍能从任一端驶入。出发时间取你填写的值，超出事故记录时段的结果只作顺延。') +
      lanes +
      (seen('shift') ? info('原车解锁　值哨房 20:04　/　转台 20:09　/　泵室 20:10。外车过站不受限。') : '')
    )
  }

  function balances() {
    const company = ['夜校', '机厂', '车队', '食堂']
    const bills = [
      [0, 1, '场租', 900, 1],
      [1, 2, '运费', 300, 3],
      [1, 3, '夜饭', 600, 1],
      [2, 0, '识图', 300, 3],
      [3, 2, '搬灶', 600, 1],
      [3, 0, '冬班', 600, 1],
    ]
    const inc = [0, 0, 0, 0],
      due = [0, 0, 0, 0]
    const rows = bills.map(([a, b, what, unit, n], i) => {
      const x = unit * val('bill' + i)
      inc[b] += x
      due[a] += x
      return [
        company[a] + ' → ' + company[b],
        what,
        unit + ' × ' + n,
        pick(
          'bill' + i,
          list(n + 1, (k) => k + ' 张'),
          what + '抵账张数',
        ),
        x,
        unit * n - x,
      ]
    })
    let summary = company
      .map((co, i) => {
        const delta = inc[i] - due[i]
        return ele(
          'Book',
          '<strong>' +
            co +
            '</strong><div>应收 ' +
            inc[i] +
            '　应付 ' +
            due[i] +
            '</div><span>相差 ' +
            (delta > 0 ? '+' : '') +
            delta +
            '</span>',
        )
      })
      .join('')
    return (
      info('箭头从欠款一方指向收款一方。逐票选择抵掉几张。下栏只算选入联账的金额，相差为应收减去应付。') +
      table(['欠账方向', '票种', '单价 × 张数', '选入', '抵账额', '原账余款'], rows) +
      ele('Books', summary) +
      (seen('tyre') && seen('pawn')
        ? info('胎行担保试算　160 ＋ ' + rows[1][5] + ' × 80% ＝ ' + (160 + rows[1][5] * 0.8) + ' 元')
        : '')
    )
  }

  function river() {
    const goods = [
        ['十二人与随身物', 716],
        ['整只云箱', 716],
        ['水泵', 324],
      ],
      weight = [0, 0, 0]
    let cargo = goods
      .map(([s, kg], i) => {
        weight[val('cargo' + i)] += kg
        return ele(
          'Load',
          '<strong>' +
            s +
            '</strong><div>' +
            kg +
            ' kg</div>' +
            switches('cargo' + i, ['待放', '北台', '南台']),
        )
      })
      .join('')
    let rows = ['北台', '南台'].map((name, i) => {
      const m = val('depart' + i) - 1,
        d = [0, 12, 16][val('speed' + i)]
      const has = m >= 0 && d
      return [
        name,
        weight[i + 1] + ' kg',
        pick('depart' + i, ['待定', ...list(31, (k) => clock(60 * k, false))], name + '启机时刻'),
        pick('speed' + i, ['待定', '12 分', '16 分'], name + '固定齿行时'),
        has ? clock((m + d / 2) * 60, false) : '—',
        has ? clock((m + d) * 60, false) : '—',
      ]
    })
    return (
      info('选择各批装在哪一台，再分别设启机时刻与固定齿。过中点和触岸时刻按匀速推算。') +
      ele('Cargo', cargo) +
      ele(
        'Strip',
        chip('未分配 ' + weight[0] + ' kg') +
          chip('北台 ' + weight[1] + ' kg') +
          chip('南台 ' + weight[2] + ' kg'),
      ) +
      table(['候渡台', '净载', '启机', '行时', '中点', '到岸'], rows) +
      info('只计算装上去的重量和行程，不检查通道能否通过，也不指定对应的绞盘房。')
    )
  }

  function change(k, n) {
    // When a lead is already in use, exchange the two terminals.
    if (N === 3 && /^line[0-2]$/.test(k) && n) {
      const prev = ['line0', 'line1', 'line2'].find((x) => x !== k && val(x) === n)
      if (prev) P.lab[prev] = val(k)
    }
    dispatch('labSet', k, n)
  }
  return { render, dispatch, change, unlocked: () => sheets[N][1].every(seen) }
})()

function labPop() {
  return labPaper.render()
}
function labAct(a, v, z) {
  return labPaper.dispatch(a, v, z)
}
document.addEventListener('change', (e) => {
  const el = e.target
  if (el.matches('#overlay .labSheet select[data-lab]')) labPaper.change(el.dataset.lab, +el.value)
})
