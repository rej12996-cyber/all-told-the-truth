// Alternative submissions retain the actual player-entered trace at attachment time.
// The normal claim list and the submitted trace share the same evidence predicates.
const traces = {
  '1/0': {
    label: '婚宴照片',
    help: '收齐四张婚宴照片，在试验纸上按拍摄时间从早到晚排好。',
    usesSheet: true,
    read(p) {
      const r = p.lab.photos
      if (!Array.isArray(r) || r.length !== 4 || !['A', 'B', 'C', 'D'].every((x) => r.includes(x))) {
        return null
      }
      return [r.slice(), '从早到晚　' + r.join(' → ')]
    },
    test: (r) => Array.isArray(r) && r.length === 4 && r.join(',') === 'B,D,C,A',
  },
  '1/5': {
    label: '坠楼现场',
    help: '在时间线上，把许舟放在你认定的露台上，再把你认为当时也在场的人放上去。每个人的时间都要覆盖 20:18。',
    read(p, c) {
      const at = p.events.find(
        (e) => e.who === 1 && [1, 3].includes(e.at) && e.t <= 1080 && 1080 <= e.end,
      )?.at
      if (at == null) return null
      const [ids, text] = occupants(p, c, at, 1080)
      return [[at, ids], text]
    },
    test: ([at, ids]) => at === 3 && ids.length === 2 && ids.includes(1) && ids.includes(2),
  },
  '2/1': {
    label: '三袋终点',
    help: '用试验纸设定三次经手。这里只引用末行的红、蓝、灰三个罐号。',
    read(p) {
      let tins = [31, 74, 24]
      ;[
        [0, 1],
        [0, 2],
        [1, 2],
      ].forEach(([u, v], i) => {
        if (p.lab['turn' + (i + 1)]) [tins[u], tins[v]] = [tins[v], tins[u]]
      })
      return [tins, '红 / 蓝 / 灰　' + tins.join(' · ')]
    },
    test: (r) => r.join() === '24,31,74',
  },
  '2/4': {
    label: '途中换罐记录',
    help: '在试验纸复原三次净交换和底片拍到的内容。',
    read(p) {
      const r = [1, 2, 3].map((i) => p.lab['turn' + i] || 0)
      return [
        r,
        r.map((v, i) => ['绣台', '侧台', '寄廊'][i] + (v ? '互换' : '原样')).join(' → ') +
          '　底片红袋 ' +
          (r[0] ? 74 : 31),
      ]
    },
    test: (r) => r.join() === '1,1,0',
  },
  '3/3': {
    label: '分线试音',
    help: '在试验纸上接好一、二、三档。',
    read(p) {
      let r = [0, 1, 2].map((i) => p.lab['line' + i])
      return r.every(Boolean) ? [r, r.map((i) => ['', '对谈', '江堤', '公回'][i]).join(' → ')] : null
    },
    test: (r) => r.join() === '2,3,1',
  },
  '3/4': {
    label: '岗亭落位',
    help: '用时间线表示选线轴转动之时的室内人员。',
    read(p, c) {
      return occupants(p, c, 1, 720)
    },
    test: (r) => r.length === 1 && r[0] === 3,
  },
  '4/3': {
    label: '夜片对孔',
    help: '用试验纸选夜片并试一个档位。',
    read(p) {
      if (p.lab.early) return null
      const shift = (p.lab.gear ?? 1) - 1
      return [shift, '甲 1～8 叠乙 ' + (1 + shift) + '～' + (8 + shift)]
    },
    test: (d) => d === 1,
  },
  '5/3': {
    label: '班长的实走路线',
    help: '在「测距」选择西井起点、每个转向点和东井终点，保留这条路线。按静态最短路展开，时间封锁由你自行排除。',
    read(p, c) {
      const r = Logic.trip(c, p.route).path
      return r.length > 1 ? [r, r.map((i) => c.places[i][0]).join(' → ')] : null
    },
    test: (r) => r.join() === '1,2,5,4,3',
  },
  '6/2': {
    label: '机厂两笔抵账',
    help: '试验纸逐票填好机厂冲销的运费与夜饭。',
    read(p) {
      const r = [p.lab.bill1 || 0, p.lab.bill2 || 0]
      return [r, '划掉运费 ' + r[0] * 300 + ' 元，夜饭 ' + r[1] * 600 + ' 元']
    },
    test: (r) => r.join() === '1,1',
  },
  '6/5': {
    label: '前两印时间线',
    help: '在联账窗添加最先两次落印的人和时刻。',
    read(p, c) {
      return stamps(p, c, 19, 26)
    },
    test: (r) => r.join() === '2,1',
  },
  '6/6': {
    label: '后两印时间线',
    help: '在联账窗添加最后两次落印的人和时刻。',
    read(p, c) {
      return stamps(p, c, 33, 40)
    },
    test: (r) => r.join() === '0,3',
  },
  '7/1': {
    label: '装载分配',
    help: '在试验纸放好三批人货。',
    read(p) {
      let r = [0, 1, 2].map((i) => p.lab['cargo' + i])
      return r.every(Boolean)
        ? [r, r.map((n, i) => ['众人', '云箱', '泵'][i] + '在' + ['', '北台', '南台'][n]).join('，')]
        : null
    },
    test: (r) => r.join() === '1,2,1',
  },
  '7/2': {
    label: '载人台行程',
    help: '试验纸上为载人的候渡台选定启机时刻和行时。',
    read(p) {
      let idx = p.lab.cargo0 - 1,
        d = p.lab['depart' + idx] - 1,
        t = [0, 12, 16][p.lab['speed' + idx]]
      return d >= 0 && t
        ? [[idx, d, t], ['北', '南'][idx] + '台　21:' + pad(d) + ' – 21:' + pad(d + t)]
        : null
    },
    test: (r) => r.join() === '0,4,12',
  },
}
function occupants(p, c, at, t) {
  const ids = [...new Set(p.events.filter((e) => e.at === at && e.t <= t && e.end >= t).map((e) => e.who))]
  return ids.length
    ? [ids, c.places[at][0] + ' · ' + stamp(t) + '　' + ids.map((i) => c.people[i][0]).join('、')]
    : null
}
function stamps(p, c, t1, t2) {
  const r = [t1, t2].map((t) => occupants(p, c, 1, t * 60))
  return r.every((x) => x && x[0].length === 1)
    ? [r.map((x) => x[0][0]), r.map((x) => x[1]).join(' / ')]
    : null
}
const traceKey = (c, i) => Object.values(window.CASES).indexOf(c) + 1 + '/' + i
function displayTrace(i, ans) {
  const rule = traces[traceKey(C, i)]
  if (!rule) return ''
  return (
    '<div class="trace">' +
    b(ic('Layers') + '用推演替代选项 · ' + rule.label, 'trace:' + i, 'plain') +
    (ans.choice === 'trace' ? '<p>' + esc(ans.trace[1]) + '　（已封存）</p>' : '') +
    '</div>'
  )
}
function tracePop() {
  const rule = traces[traceKey(C, +args[0])],
    result =
      (rule.usesSheet || ['2/1', '2/4', '3/3', '4/3', '6/2', '7/1', '7/2'].includes(traceKey(C, +args[0]))) &&
      !labPaper.unlocked()
        ? null
        : rule.read(P, C)
  return modal(
    '用推演替代选项　/　' + rule.label,
    '<p>' +
      rule.help +
      '</p><div class="ask">' +
      esc(result ? result[1] : '未取得完整的推演记录') +
      '</div><p>封存后将用这份记录作答，仍需引用原件。以后修改试验纸或时间线不影响已封存的内容。点任何选项即可替换。</p><div class="row spread">' +
      b('前往时空推演', 'nav:sim', 'outline') +
      (result ? b('封存为本问答案', 'freeze:' + args[0], 'primary') : '') +
      '</div>',
  )
}
