// school_kid.js: the robot child inside the page. K.boot(pace), K.open(grade), K.day(id, day, howOftenRight), K.poke() for one answer.
window.K = {
  async boot(pace) {
    this.sch = await import('/js/school/school.js'); this.st = await import('/js/school/state.js'); this.vo = await import('/js/school/voice.js'); this.gen = await import('/js/school/gen.js'); this.days = await import('/js/school/days.js'); this.plan = await import('/js/school/plan.js');
    this.vo.voice.pace = pace;
    const s = await import('/js/save.js'); this.save = s;
    if (!s.store.slots[0]) s.store.slots[0] = s.fresh('Sammy');
    s.pickSlot(0); s.cur().pets = { bunny: 1 }; s.cur().pet = 'bunny';
  },
  async open(grade) { const S = this.st.schoolOf(this.save.cur()); if (grade >= 0 && S.g !== grade) { await this.plan.load(grade); this.st.pickGrade(S, grade); } void this.sch.open(() => { this.left = true; }); await this.until(() => this.sch.school.at === 'home' || this.sch.school.at === 'first'); },
  until(f, ms = 60000) { return new Promise((res, rej) => { const t0 = Date.now(), k = () => { let v; try { v = f(); } catch { v = false; } if (v) res(v); else if (Date.now() - t0 > ms) rej(new Error('waited too long: ' + f)); else setTimeout(k, 8); }; k(); }); },
  get pl() { return this.sch.school.pl; },
  press(el) { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 })); el.click(); },
  // Types or taps one answer. right: true or false.
  give(probe, right) {
    const { p, pad, board } = probe;
    if (!p?.ans && p?.opts && !p.gen) { pad.press(2); return; }
    if (probe.mode === 'do') { board.set({ ...board.spec, ...this.build(board, probe.want) }); probe.done(); return; }
    if (p.mode === 'pick' || p.mode === 'explain') { const i = p.opts.findIndex((o) => (JSON.stringify(o.v) === JSON.stringify(p.ans)) === right); pad.press(Math.max(0, i)); return; }
    if (p.mode === 'num') { const v = right ? p.ans : (p.slips || []).find((s) => typeof s.v !== 'object')?.v ?? 987; pad.clear(); this.type(pad, String(v), p.type); pad.press('go'); return; }
    // pictures: the answer is given straight to the marking, the touching itself is tested in school_boards.mjs
    if (!p.gen) { board.read = () => p.ans; this.pl.answered?.(p.ans); return; }
    const want = right ? p.ans : { nope: 1 };
    this.pl.answered ? this.pl.answered(want) : (this.fake = want, board.read = () => want, probe.done?.());
  },
  build() { return {}; },
  type(pad, v, type) {
    if (/\//.test(v) || type === 'frac' || type === 'mixed') { const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(v); const parts = m ? (type === 'mixed' ? [m[1] || '', m[2], m[3]] : [m[2], m[3]]) : [v]; parts.forEach((q, i) => { if (i) pad.press('next'); for (const c of q) pad.press(c); }); return; }
    for (const c of v.replace(/[$¢,:]/g, '')) pad.press(c);
  },
  // Plays until the lesson is over. rate: how often the first answer is right. After help he usually gets it.
  async play(rate, r = Math.random) {
    let last = null, n = 0, guard = 0; const log = {};
    while (this.pl && !this.pl.dead && /^day|^out|^reteach|^warm|^placement/.test(this.sch.school.at) && guard++ < 200000) {
      const pl = this.pl, all = [...pl.foot.querySelectorAll('.btn')], b = all.find((q) => q.textContent !== 'Talk to Blip'), pr = pl.probe;
      if (pr && pr !== last && (pl.answered || pr.done)) { last = pr; const k = pr.p?.key || 'do'; log[k] = (log[k] || 0) + 1; const right = pr.mode === 'do' ? true : log[k] > 1 ? r() < Math.max(rate, 0.75) : r() < rate; n++; if (pr.mode === 'do') { pr.board.read = () => pr.want.any?.[0] ?? pr.want; pr.done(); } else this.give(pr, right); await this.nap(); continue; }
      if (b && !(pl.probe && pl.probe.done && pl.probe !== last)) { b.click(); await this.nap(); continue; }
      await this.nap();
    }
    return n;
  },
  nap() { return new Promise((r) => setTimeout(r, 6)); },
};
