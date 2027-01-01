window.CASES = {}
const Logic = {
  plan(c) {
    return {
      nodes: [],
      edges: [],
      name: '',
      notes: '',
      events: [],
      clock: 0,
      end: 0,
      person: c.openPeople?.[0] ?? 0,
      place: 0,
      focus: null,
      lab: {},
      answers: c.issues.map(() => ({ choice: null, refs: [] })),
      seq: 0,
      route: [],
    }
  },
  journal(c) {
    return {
      ...(c.storyId ? { storyId: c.storyId } : {}),
      seen: [],
      asked: [],
      introduced: [],
      marks: [],
      remarks: {},
      pick: [],
      hints: 0,
      reviews: [],
      tries: 0,
      active: 0,
      plans: [Logic.plan(c), Logic.plan(c)],
      done: false,
      here: 0,
    }
  },
  fresh() {
    return {
      version: 1,
      current: 1,
      started: Date.now(),
      elapsed: 0,
      cases: { 1: Logic.journal(window.CASES[1]) },
      ending: '',
    }
  },
  // The original first case had no storyId. Its indices and even some clue
  // IDs mean different things in the replacement. Never merge the journals.
  migrate(data, c = window.CASES[1]) {
    const old = data?.cases?.[1]
    if (!old || !c?.storyId || old.storyId) return data
    const first = Logic.journal(c)
    // The survey record belongs to the finale in both editions.
    if (old.seen.includes('x')) first.seen.push('x')
    return {
      ...data,
      cases: { ...data.cases, 1: first },
      legacyFirst: { journal: old, notify: true, showIntro: true },
    }
  },
  available(j, e) {
    return (
      (e.after || []).every((x) => j.seen.includes(x)) && (e.needs || []).every((n) => j.asked?.includes(n))
    )
  },
  // Kept independent of clue availability. Reading a name or actually speaking
  // to someone reveals them. Merely visiting a room never does.
  roster(c, j) {
    const ids = new Set(c.openPeople || [0])
    function mention(text) {
      c.people.forEach(([name], i) => {
        if (text.includes(name)) ids.add(i)
      })
    }
    if (c.storyId === 'wedding' && j.readPlaceCard) mention('方建国')
    for (const id of j.seen) {
      const e = c.clues.find((x) => x.id === id)
      if (e) mention([e.source, e.title, e.text, e.note].join(' '))
    }
    for (const n of j.asked || []) {
      const e = c.leads?.[n]
      if (e) mention([e.speaker, e.question, e.reply].join(' '))
    }
    // Never orphan a timeline created before individual introductions existed.
    for (const p of j.plans) for (const ev of p.events) ids.add(ev.who)
    if (j.done) c.people.forEach((_, i) => ids.add(i))
    return Array.from(ids)
  },
  shortest(c, a, b) {
    const cost = c.places.map(() => Infinity),
      prev = [],
      seen = new Set()
    cost[a] = 0
    while (seen.size < c.places.length) {
      let k = cost.reduce((r, m, i) => (!seen.has(i) && (r < 0 || cost[r] > m) ? i : r), -1)
      if (k === b || k < 0) break
      seen.add(k)
      for (let [l, r, w] of c.roads) {
        if (r === k) [l, r] = [r, l]
        if (l === k && cost[k] + w < cost[r]) {
          cost[r] = cost[k] + w
          prev[r] = k
        }
      }
    }
    let p = [b]
    while (prev[p[0]] !== undefined) p.unshift(prev[p[0]])
    return { min: Math.round(cost[b] * 60) / 60, path: p }
  },
  trip(c, r) {
    let min = 0,
      path = r.slice(0, 1)
    for (let i = 1; i < r.length; i++) {
      let leg = this.shortest(c, r[i - 1], r[i])
      min += leg.min
      path.push(...leg.path.slice(1))
    }
    return { min, path }
  },
  blocked(c, a, b) {
    const [, x, y] = c.places[a],
      [, X, Y] = c.places[b]
    const cross = (a, b, c, d) => a * d - b * c
    return c.walls.some(([m, n, u, v]) => {
      let z = cross(X - x, Y - y, u - m, v - n)
      if (!z) return false
      let t = cross(m - x, n - y, u - m, v - n) / z,
        h = cross(m - x, n - y, X - x, Y - y) / z
      return t > 0 && t < 1 && h >= 0 && h <= 1
    })
  },
  valid(c, j, p, i) {
    const ans = p.answers[i],
      q = c.issues[i]
    const correct =
      ans.choice === q.answer ||
      (ans.choice === 'trace' && ans.trace && traces[traceKey(c, i)]?.test(ans.trace[0]))
    return (
      correct &&
      ans.refs.every((id) => j.seen.includes(id)) &&
      q.proof.some((set) => set.every((id) => ans.refs.includes(id)) && ans.refs.length <= set.length + 2)
    )
  },
  check(c, j, p) {
    const ev = p.events.find((e) => e.id === p.focus)
    const ready = !!ev && p.answers.every((a) => a.choice != null && a.refs.length >= 2)
    const when =
      ev &&
      c.replay.solutions.some(
        ([u, v, l, h]) =>
          ev.who === u && ev.at === v && ev.t <= h * 60 && ev.end >= l * 60 && ev.end - ev.t <= 120,
      )
    return { ready, ok: ready && when && c.issues.every((q, i) => Logic.valid(c, j, p, i)) }
  },
  // Only numeric feasibility is inferred. A route is an assumption, never evidence of a journey.
  conflicts(c, p) {
    const out = []
    for (let i = 0; i < c.people.length; i++) {
      let events = p.events.filter((e) => e.who === i).sort((a, b) => a.t - b.t || a.end - b.end)
      events.forEach((e, k) => {
        for (let j = 0; j < k; j++) {
          const a = events[j],
            diff = e.t - a.end
          if (e.at === a.at) continue
          let min = Math.round(60 * this.shortest(c, a.at, e.at).min)
          if (diff < min) out.push({ a, b: e, diff, min })
        }
      })
    }
    return out
  },
}
if (typeof module !== 'undefined') module.exports = Logic
