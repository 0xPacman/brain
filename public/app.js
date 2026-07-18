/* ═══════════════════════════════════════════════════════════
   Brainful — calm console. App logic (zero dependencies).
   ═══════════════════════════════════════════════════════════ */

import { LivingOrb } from "./orb.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = (n) => String(n).padStart(2, "0");
const prefersReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || (state.settings && state.settings.reduce);

/* living-orb mounting (mount after the host is in the DOM & measurable) */
let activeOrbs = [];
function mountOrbs(node) {
  $$(".orb-host", node).forEach((host) => { const orb = new LivingOrb(host, { reduced: prefersReduced() }); host._orb = orb; activeOrbs.push(orb); });
}
function clearOrbs() { activeOrbs.forEach((o) => { try { o.destroy(); } catch {} }); activeOrbs = []; }

/* split a heading into word spans for the hero stagger */
function splitWords(parts) {
  // parts: array of {t} plain words or {t, em:true}
  let i = 0, out = "";
  parts.forEach((seg) => {
    seg.t.split(/(\s+)/).forEach((w) => {
      if (/^\s+$/.test(w)) { out += w; return; }
      if (!w) return;
      out += `<span class="rw" style="--i:${i++}">${seg.em ? `<em>${escapeHTML(w)}</em>` : escapeHTML(w)}</span>`;
    });
  });
  return out;
}

/* session-complete moment */
let celebrateT;
function celebrate(title, sub) {
  const v = $("#doneVeil"); if (!v) return;
  $("#dvTitle").textContent = title; $("#dvSub").textContent = sub || "";
  v.classList.add("show"); clearTimeout(celebrateT);
  const dismiss = () => { v.classList.remove("show"); v.removeEventListener("pointerdown", dismiss); };
  v.addEventListener("pointerdown", dismiss);
  celebrateT = setTimeout(dismiss, 3800);
}

/* ─── persistence ─── */
const NS = "brainful.v2.";
const store = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch {} },
};
const dayKey = (ts = Date.now()) => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

const state = {
  settings: store.get("settings", { accent: "jade", sound: false, reduce: false }),
  mood: store.get("mood", []),        // {d, v(0..4), t}
  journal: store.get("journal", []),  // {id, t, body, mood}
  focus: store.get("focus", []),      // {d, mins, t}
  breathe: store.get("breathe", []),  // {d, cycles, pattern, t}
  tasks: store.get("tasks", []),      // {id, text, done}
  goal: store.get("goal", ""),
};
const save = (k) => store.set(k, state[k]);

/* ─── accent palettes ─── */
// [hi, base, deep, glow] — no lavender as a control (aura-only per the design)
const ACCENTS = {
  jade: ["#8bdbbc", "#68c2a2", "#41a083", "#70ddb1"],
  teal: ["#8fd8cf", "#5bb8ac", "#3c9186", "#79d6c9"],
  sand: ["#e9d1ac", "#e0c69f", "#c89b69", "#e6cfa4"],
  sky:  ["#a6d6ea", "#7cbfda", "#4f9ac0", "#93cee6"],
  rose: ["#f0b3ad", "#e59a93", "#cf7b73", "#efb0aa"],
};
function applyAccent(name) {
  const c = ACCENTS[name] || ACCENTS.jade;
  const r = document.documentElement.style;
  r.setProperty("--accent", c[1]); r.setProperty("--accent-hi", c[0]);
  r.setProperty("--accent-deep", c[2]); r.setProperty("--accent-glow", c[3]);
}
function applyReduce(on) { document.documentElement.style.setProperty("scroll-behavior", "auto");
  document.body.classList.toggle("reduce", !!on); }

/* ─── icons ─── */
const ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/></svg>',
  breathe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17M12 3.5a8.5 8.5 0 0 0 0 17"/></svg>',
  reflect: '<svg viewBox="0 0 24 24"><path d="M4 20s1-4 5-8 8-6 11-8c0 4-2 9-6 12s-8 4-10 4Z"/><path d="M4 20c2-2 4-3 6-4"/></svg>',
  focus: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="7.5"/><path d="M12 13l3-3M9.5 3.5h5M12 3.5v2"/></svg>',
  insights: '<svg viewBox="0 0 24 24"><path d="M4 20V4M4 20h16"/><rect x="7.5" y="12" width="3" height="5" rx="1"/><rect x="13" y="8" width="3" height="9" rx="1"/><rect x="18" y="14" width="0.5" height="3"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3l4 3.5v-12L7 9.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M4 12.5 9 17.5 20 6.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
function paintIcons(root = document) { $$("[data-i]", root).forEach((n) => { if (ICONS[n.dataset.i] && !n.dataset.done) { n.innerHTML = ICONS[n.dataset.i]; n.dataset.done = "1"; } }); }

/* ─── toast ─── */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }

/* ─── ambient audio (gentle pad) ─── */
const Ambient = {
  ctx: null, nodes: null, on: false,
  toggle() { this.on ? this.stop() : this.start(); return this.on; },
  start() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = this.ctx; if (ctx.state === "suspended") ctx.resume();
      const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 620; lp.Q.value = 0.6; lp.connect(master);
      const freqs = [110, 164.81, 220, 277.18]; const oscs = [];
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i % 2 ? "sine" : "triangle"; o.frequency.value = f;
        o.detune.value = (i - 1.5) * 6;
        const g = ctx.createGain(); g.gain.value = 0.16 / (i + 1);
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + i * 0.017;
        const lg = ctx.createGain(); lg.gain.value = 0.08; lfo.connect(lg); lg.connect(g.gain);
        o.connect(g); g.connect(lp); o.start(); lfo.start(); oscs.push(o, lfo);
      });
      master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
      this.nodes = { master, oscs }; this.on = true;
    } catch { toast("Audio unavailable"); }
  },
  stop() {
    if (!this.nodes) { this.on = false; return; }
    const { master, oscs } = this.nodes; const ctx = this.ctx;
    try { master.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.2);
      setTimeout(() => oscs.forEach((o) => { try { o.stop(); } catch {} }), 1400); } catch {}
    this.nodes = null; this.on = false;
  },
  cue(freq = 528, dur = 0.5) { // soft chime on phase change
    if (!this.on || !this.ctx) return; const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = 0; o.connect(g); g.connect(ctx.destination);
    g.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.start(); o.stop(ctx.currentTime + dur + 0.05);
  },
};

/* ─── helpers for views ─── */
function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function greeting() { const h = new Date().getHours(); return h < 5 ? "Rest well" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }
function last7Days() { const out = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); out.push(dayKey(d.getTime())); } return out; }
function streak() {
  const active = new Set([...state.focus, ...state.breathe, ...state.mood, ...state.journal.map(j => ({ d: dayKey(j.t) }))].map(x => x.d));
  let s = 0; const d = new Date();
  for (;;) { if (active.has(dayKey(d.getTime()))) { s++; d.setDate(d.getDate() - 1); } else break; if (s > 999) break; }
  // allow today to be empty without breaking a prior streak
  if (s === 0) { d.setDate(new Date().getDate() - 1); if (active.has(dayKey(d.getTime()))) { /* yesterday only */ } }
  return s;
}
const MOODS = [
  { v: 0, lbl: "Heavy", face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5s1.2-1.5 3.5-1.5 3.5 1.5 3.5 1.5"/><path d="M9 10h.01M15 10h.01"/>' },
  { v: 1, lbl: "Low", face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 15s1.5-1 3.5-1 3.5 1 3.5 1"/><path d="M9 10h.01M15 10h.01"/>' },
  { v: 2, lbl: "Okay", face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5h7"/><path d="M9 10h.01M15 10h.01"/>' },
  { v: 3, lbl: "Good", face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14s1.5 1.5 3.5 1.5 3.5-1.5 3.5-1.5"/><path d="M9 10h.01M15 10h.01"/>' },
  { v: 4, lbl: "Bright", face: '<circle cx="12" cy="12" r="9"/><path d="M8 13.5s1.5 2.5 4 2.5 4-2.5 4-2.5"/><path d="M9 9.5h.01M15 9.5h.01"/>' },
];
const moodGlyph = (v) => v == null ? "·" : ["🌑", "🌘", "🌗", "🌖", "🌕"][v];

const PROMPTS = [
  "What is one small thing that went right today?",
  "Where in your body are you holding tension right now?",
  "Name something you can let go of before you sleep.",
  "What would rest actually look like tonight?",
  "Who or what are you grateful for in this moment?",
  "If your mind were weather right now, what would it be?",
];

/* ─── breathing patterns ─── */
const PATTERNS = [
  { id: "478", name: "4·7·8 Calm", meta: "3 phases · 19s", desc: "Dr. Weil's classic for the nervous system. A long exhale tips you toward calm.",
    phases: [{ k: "Inhale", s: 4, b: 1 }, { k: "Hold", s: 7, b: 1 }, { k: "Exhale", s: 8, b: 0 }] },
  { id: "box", name: "Box Breathing", meta: "4 phases · 16s", desc: "Four equal sides. Used to stay steady under pressure.",
    phases: [{ k: "Inhale", s: 4, b: 1 }, { k: "Hold", s: 4, b: 1 }, { k: "Exhale", s: 4, b: 0 }, { k: "Hold", s: 4, b: 0 }] },
  { id: "coherent", name: "Coherent", meta: "2 phases · 12s", desc: "Five breaths a minute. Balances the heart and mind.",
    phases: [{ k: "Inhale", s: 6, b: 1 }, { k: "Exhale", s: 6, b: 0 }] },
  { id: "sigh", name: "Physiological Sigh", meta: "3 phases · 8s", desc: "Double inhale, long exhale. The fastest reset when overwhelmed.",
    phases: [{ k: "Inhale", s: 2, b: 0.7 }, { k: "Top up", s: 1, b: 1 }, { k: "Exhale", s: 5, b: 0 }] },
];

/* ═══════════════ VIEWS ═══════════════ */
const views = {};

/* ── Sanctuary / home ── */
views.home = () => {
  const todayMood = state.mood.filter(m => m.d === dayKey()).slice(-1)[0];
  const todayFocus = state.focus.filter(f => f.d === dayKey()).reduce((a, f) => a + f.mins, 0);
  const todayBreathe = state.breathe.filter(b => b.d === dayKey()).reduce((a, b) => a + b.cycles, 0);
  const st = streak();
  const prompt = PROMPTS[new Date().getDate() % PROMPTS.length];
  const headWords = `${greeting()}. A quiet space to breathe, reflect, and rest.`.split(" ");
  const headHTML = headWords.map((w, i) => `<span class="rw" style="--i:${i}">${w.startsWith("breathe") ? `<em>breathe</em>${w.slice(8)}` : w}</span>`).join(" ");
  const ARROW = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M12 6l6 6-6 6"/></svg>`;
  const v = el(`<section class="view view-enter">
    <div class="hero">
      <div>
        <span class="eyebrow reveal" style="animation-delay:.05s">Sanctuary</span>
        <h1 class="display display--big hero-head" aria-label="${greeting()}. A quiet space to breathe, reflect, and rest." style="margin-top:20px">${headHTML}</h1>
        <p class="lede reveal" style="animation-delay:.5s">Nothing here is urgent. Move at an easy pace. A single breath is enough to begin.</p>
        <div class="reveal" style="animation-delay:.6s; margin-top:28px; display:flex; gap:12px; flex-wrap:wrap">
          <a class="btn" href="#/breathe">Begin a breath</a>
          <a class="btn ghost" href="#/reflect">Check in</a>
        </div>
      </div>
      <div class="hero-orb-wrap reveal" style="animation-delay:.35s">
        <div class="orb-scene" style="--orb:300px">
          <div class="orb-halo"></div><div class="orb-halo h2"></div>
          <div class="orb-host" id="homeOrb"></div>
        </div>
      </div>
    </div>

    <div class="reveal today-head" style="animation-delay:.04s">
      <span class="eyebrow">Today</span>
      <span class="faint" style="font-size:12.5px">${new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
    </div>
    <div class="grid g-4" style="margin:14px 0 42px">
      ${statTile("Mood", todayMood ? moodGlyph(todayMood.v) + " " + MOODS[todayMood.v].lbl : "—", todayMood ? "checked in today" : "no check-in yet")}
      ${statTile("Focus today", todayFocus ? todayFocus + "<small> min</small>" : "0<small> min</small>", "time in flow")}
      ${statTile("Breaths", todayBreathe ? String(todayBreathe) : "0", "cycles completed")}
      ${statTile("Streak", st + `<small> ${st === 1 ? "day" : "days"}</small>`, "days in a row")}
    </div>

    <span class="eyebrow reveal" style="animation-delay:.1s">Begin here</span>
    <div class="ac-grid" style="margin:16px 0 18px">
      <button class="action-card reveal ac-breathe" style="animation-delay:.14s" onclick="location.hash='#/breathe'" aria-label="Breathe">
        <div class="ac-emblem"><span class="ac-ring"></span><span class="ac-ring r2"></span><span class="ac-halo"></span><span class="ac-core"></span></div>
        <div class="ac-body"><h3 class="ac-title">Breathe</h3><p class="ac-desc">Four guided rhythms, from 4·7·8 to the physiological sigh.</p></div>
        <span class="ac-go">Begin a breath ${ARROW}</span>
      </button>
      <button class="action-card reveal ac-focus" style="animation-delay:.2s" onclick="location.hash='#/focus'" aria-label="Focus">
        <div class="ac-emblem"><span class="ac-sweep"></span><span class="ac-halo"></span><span class="ac-core"></span></div>
        <div class="ac-body"><h3 class="ac-title">Focus</h3><p class="ac-desc">One thing at a time. A gentle timer and a short list.</p></div>
        <span class="ac-go">Start a session ${ARROW}</span>
      </button>
    </div>

    <div class="prompt-band reveal" style="animation-delay:.28s">
      <div>
        <span class="eyebrow">A prompt for today</span>
        <p class="prompt-q">${prompt}</p>
      </div>
      <a href="#/reflect" class="btn ghost prompt-btn">Write about it ${ARROW}</a>
    </div>
  </section>`);
  return v;
};
function statTile(k, v, note) {
  return `<div class="card stat reveal"><span class="k">${k}</span><span class="v">${v}</span><span class="note">${note}</span></div>`;
}

/* ── Breathe ── */
views.breathe = () => {
  const v = el(`<section class="view view-enter">
    <span class="eyebrow">Breathe</span>
    <h1 class="display" style="font-size:clamp(30px,4vw,44px)">Find your <em>rhythm</em>.</h1>
    <div class="breathe-wrap" style="margin-top:34px">
      <div class="pattern-list" id="patterns"></div>
      <div>
        <div class="breathe-stage">
          <div class="orb-scene" style="--orb:320px">
            <div class="orb-halo"></div><div class="orb-halo h2"></div>
            <div class="orb-host" id="borbHost"></div>
            <span class="orb-count" id="ocount"></span>
            <div class="orb-phase" id="ophase">Press begin when you're ready</div>
          </div>
          <div class="breathe-controls">
            <button class="btn" id="bstart"><span class="ni-ico" data-i="play" style="width:16px;height:16px"></span><span id="bstartlbl">Begin</span></button>
            <div class="session-dots" id="bdots" title="cycles this session"></div>
          </div>
        </div>
      </div>
    </div>
  </section>`);

  // render patterns
  const list = $("#patterns", v);
  let current = PATTERNS.find(p => p.id === (store.get("lastPattern", "478"))) || PATTERNS[0];
  PATTERNS.forEach((p) => {
    const b = el(`<button class="pattern ${p.id === current.id ? "on" : ""}" data-p="${p.id}">
      <div class="p-name">${p.name}</div><div class="p-meta">${p.meta}</div><div class="p-desc">${p.desc}</div></button>`);
    b.addEventListener("click", () => { engine.stop(); current = p; store.set("lastPattern", p.id);
      $$(".pattern", v).forEach(x => x.classList.toggle("on", x.dataset.p === p.id)); resetOrb(); });
    list.appendChild(b);
  });

  const count = $("#ocount", v), phase = $("#ophase", v), dots = $("#bdots", v);
  const startBtn = $("#bstart", v), startLbl = $("#bstartlbl", v);
  const orbOf = () => { const h = $("#borbHost", v); return h && h._orb; };
  let cycles = 0;
  function drawDots() { dots.innerHTML = ""; for (let i = 0; i < Math.max(6, cycles); i++) dots.appendChild(el(`<i class="${i < cycles ? "done" : ""}"></i>`)); }
  drawDots();

  const engine = {
    running: false, ph: 0, timer: null, tick: null,
    start() {
      this.running = true; this.ph = 0; startLbl.textContent = "Pause";
      const ic = startBtn.querySelector("[data-i]"); ic.dataset.done = ""; ic.dataset.i = "pause"; paintIcons(startBtn);
      this.run();
    },
    run() {
      if (!this.running) return;
      const p = current.phases[this.ph];
      const inhaling = p.k.startsWith("Inhale") || p.k === "Top up";
      Ambient.cue(inhaling ? 528 : p.k === "Exhale" ? 396 : 480, 0.4);
      const o = orbOf(); if (o) o.rampTo(p.b, p.s, inhaling ? 1 : 0);
      phase.textContent = p.k;
      let remain = p.s; count.textContent = remain;
      clearInterval(this.tick);
      this.tick = setInterval(() => { remain -= 1; count.textContent = Math.max(1, remain); }, 1000);
      this.timer = setTimeout(() => {
        clearInterval(this.tick);
        this.ph = (this.ph + 1) % current.phases.length;
        if (this.ph === 0) { cycles++; drawDots(); }
        this.run();
      }, p.s * 1000);
    },
    stop(silent) {
      if (this.timer) clearTimeout(this.timer); clearInterval(this.tick);
      const finished = this.running && cycles > 0;
      if (finished) logBreathe(cycles, current.id);
      this.running = false; startLbl.textContent = cycles > 0 ? "Resume" : "Begin";
      const ic = startBtn.querySelector("[data-i]"); ic.dataset.done = ""; ic.dataset.i = "play"; paintIcons(startBtn);
      count.textContent = ""; phase.textContent = cycles > 0 ? `${cycles} cycle${cycles > 1 ? "s" : ""}, beautifully done` : "Press begin when you're ready";
      const o = orbOf(); if (o) o.rest();
      if (finished && !silent && cycles >= 3) celebrate("Beautifully done", `${cycles} breath cycles of calm`);
    },
  };
  startBtn.addEventListener("click", () => engine.running ? engine.stop() : engine.start());
  v.addEventListener("view:leave", () => engine.stop(true));
  paintIcons(v);
  return v;
};
function logBreathe(cycles, pattern) {
  state.breathe.push({ d: dayKey(), cycles, pattern, t: Date.now() }); save("breathe");
  toast(`Logged ${cycles} breath cycle${cycles > 1 ? "s" : ""} · well done`);
}

/* ── Reflect ── */
views.reflect = () => {
  const todayMood = state.mood.filter(m => m.d === dayKey()).slice(-1)[0];
  const v = el(`<section class="view view-enter" data-accent="sand">
    <span class="eyebrow">Reflect</span>
    <h1 class="display" style="font-size:clamp(30px,4vw,44px)">How are you, <em>really</em>?</h1>
    <p class="lede">No right answer. Just notice, name it, and let it be.</p>

    <div class="card" style="margin-top:30px">
      <span class="k" style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--text-faint)">Mood check-in</span>
      <div class="mood-row" id="moodrow" style="margin-top:14px"></div>
    </div>

    <div class="grid g-2" style="margin-top:16px; grid-template-columns: 1.1fr .9fr">
      <div class="card composer">
        <span class="k" style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--text-faint)">Journal</span>
        <p class="muted" style="font-size:13px;margin:6px 0 12px" id="jprompt"></p>
        <textarea id="jbody" placeholder="Let it out. This never leaves your device."></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px">
          <span class="faint" style="font-size:12px" id="jcount">0 words</span>
          <button class="btn sm" id="jsave">Save entry</button>
        </div>
      </div>
      <div class="card">
        <span class="k" style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--text-faint)">Recent entries</span>
        <div id="entries" style="display:flex;flex-direction:column;gap:10px;margin-top:14px;max-height:360px;overflow:auto"></div>
      </div>
    </div>
  </section>`);

  // mood
  const row = $("#moodrow", v);
  MOODS.forEach((m) => {
    const b = el(`<button class="mood ${todayMood && todayMood.v === m.v ? "on" : ""}" data-v="${m.v}">
      <svg class="face" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${m.face}</svg>
      <span class="lbl">${m.lbl}</span></button>`);
    b.addEventListener("click", () => {
      $$(".mood", v).forEach(x => x.classList.toggle("on", x.dataset.v === String(m.v)));
      state.mood.push({ d: dayKey(), v: m.v, t: Date.now() }); save("mood"); toast("Mood saved · thank you for noticing");
    });
    row.appendChild(b);
  });

  // journal
  $("#jprompt", v).textContent = PROMPTS[(new Date().getDate() + 2) % PROMPTS.length];
  const body = $("#jbody", v), jcount = $("#jcount", v);
  body.addEventListener("input", () => { const w = body.value.trim() ? body.value.trim().split(/\s+/).length : 0; jcount.textContent = `${w} word${w === 1 ? "" : "s"}`; });
  const entriesBox = $("#entries", v);
  function renderEntries() {
    entriesBox.innerHTML = "";
    if (!state.journal.length) { entriesBox.appendChild(el(`<p class="faint" style="font-size:13px">Your reflections will gather here.</p>`)); return; }
    [...state.journal].reverse().slice(0, 30).forEach((e) => {
      const d = new Date(e.t);
      const entry = el(`<div class="entry"><div class="e-top"><span class="e-date">${d.toLocaleDateString(undefined, { month: "short", day: "numeric" })} · ${pad(d.getHours())}:${pad(d.getMinutes())}</span><span class="e-mood">${moodGlyph(e.mood)}</span></div><div class="e-body">${escapeHTML(e.body)}</div></div>`);
      entriesBox.appendChild(entry);
    });
  }
  $("#jsave", v).addEventListener("click", () => {
    const text = body.value.trim(); if (!text) { toast("Write a little first"); return; }
    const tm = state.mood.filter(m => m.d === dayKey()).slice(-1)[0];
    state.journal.push({ id: uid(), t: Date.now(), body: text, mood: tm ? tm.v : null }); save("journal");
    body.value = ""; jcount.textContent = "0 words"; renderEntries(); toast("Entry saved");
  });
  renderEntries();
  return v;
};
const escapeHTML = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ── Focus ── */
views.focus = () => {
  const v = el(`<section class="view view-enter">
    <span class="eyebrow">Focus</span>
    <h1 class="display" style="font-size:clamp(30px,4vw,44px)">One thing, <em>done gently</em>.</h1>
    <div class="focus-wrap" style="margin-top:30px">
      <div class="card" style="padding:34px 28px">
        <input class="goal-input" id="goal" placeholder="What's your one thing right now?" value="${escapeHTML(state.goal)}" />
        <div class="timer-ring" style="margin-top:26px">
          <svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="54"/><circle class="prog" id="ring" cx="60" cy="60" r="54" stroke-dasharray="339.29" stroke-dashoffset="0"/></svg>
          <div class="timer-face"><span class="t-time" id="ttime">25:00</span><span class="t-state" id="tstate">ready</span></div>
        </div>
        <div class="dur-row" id="durs"></div>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:22px">
          <button class="btn" id="tstart"><span class="ni-ico" data-i="play" style="width:16px;height:16px"></span><span id="tlbl">Start</span></button>
          <button class="btn ghost sm" id="treset">Reset</button>
        </div>
      </div>
      <div class="card">
        <span class="k" style="font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--text-faint)">Small list</span>
        <div style="display:flex;gap:8px;margin-top:12px">
          <input class="goal-input" id="taskin" placeholder="Add a small step…" style="flex:1" />
          <button class="btn sm" id="taskadd"><span class="ni-ico" data-i="plus" style="width:15px;height:15px"></span></button>
        </div>
        <div class="tasks" id="tasks"></div>
      </div>
    </div>
  </section>`);

  // goal persist
  const goal = $("#goal", v);
  goal.addEventListener("input", () => { state.goal = goal.value; save("goal"); });

  // timer
  const DURS = [15, 25, 45, 60]; let dur = store.get("lastDur", 25); let remain = dur * 60; let running = false, tid = null;
  const ring = $("#ring", v), ttime = $("#ttime", v), tstate = $("#tstate", v), tlbl = $("#tlbl", v), startBtn = $("#tstart", v);
  const C = 2 * Math.PI * 54;
  const durBox = $("#durs", v);
  function renderDurs() { durBox.innerHTML = ""; DURS.forEach(d => { const b = el(`<button class="pill ${d === dur ? "on" : ""}">${d}m</button>`); b.addEventListener("click", () => { if (running) return; dur = d; store.set("lastDur", d); remain = dur * 60; store.set("lastDur", d); renderDurs(); paint(); }); durBox.appendChild(b); }); }
  function paint() { ttime.textContent = `${pad(Math.floor(remain / 60))}:${pad(remain % 60)}`; const frac = 1 - remain / (dur * 60); ring.style.strokeDashoffset = String(C * frac); }
  function done() { running = false; clearInterval(tid); tstate.textContent = "complete"; tlbl.textContent = "Start"; setIco("play");
    logFocus(dur); Ambient.cue(660, 0.8); setTimeout(() => Ambient.cue(880, 0.9), 220);
    celebrate("Focus complete", `${dur} minutes of deep work`);
    remain = dur * 60; paint(); tstate.textContent = "ready"; }
  function setIco(name) { const ic = startBtn.querySelector("[data-i]"); ic.dataset.done = ""; ic.dataset.i = name; paintIcons(startBtn); }
  function tick() { remain -= 1; if (remain <= 0) { remain = 0; paint(); done(); return; } paint(); }
  startBtn.addEventListener("click", () => {
    if (running) { running = false; clearInterval(tid); tstate.textContent = "paused"; tlbl.textContent = "Resume"; setIco("play"); }
    else { running = true; tid = setInterval(tick, 1000); tstate.textContent = "in focus"; tlbl.textContent = "Pause"; setIco("pause"); }
  });
  $("#treset", v).addEventListener("click", () => { running = false; clearInterval(tid); remain = dur * 60; tstate.textContent = "ready"; tlbl.textContent = "Start"; setIco("play"); paint(); });
  renderDurs(); paint();
  v.addEventListener("view:leave", () => { running = false; clearInterval(tid); });

  // tasks
  const tasksBox = $("#tasks", v), taskin = $("#taskin", v);
  function renderTasks() {
    tasksBox.innerHTML = "";
    if (!state.tasks.length) { tasksBox.appendChild(el(`<p class="faint" style="font-size:13px;margin-top:10px">A short list keeps the mind quiet.</p>`)); return; }
    state.tasks.forEach((t) => {
      const row = el(`<div class="task ${t.done ? "done" : ""}"><button class="check">${ICONS.check}</button><span class="t-text">${escapeHTML(t.text)}</span><button class="t-del">${ICONS.x}</button></div>`);
      row.querySelector(".check").addEventListener("click", () => { t.done = !t.done; save("tasks"); renderTasks(); });
      row.querySelector(".t-del").addEventListener("click", () => { state.tasks = state.tasks.filter(x => x.id !== t.id); save("tasks"); renderTasks(); });
      tasksBox.appendChild(row);
    });
  }
  function addTask() { const txt = taskin.value.trim(); if (!txt) return; state.tasks.push({ id: uid(), text: txt, done: false }); save("tasks"); taskin.value = ""; renderTasks(); }
  $("#taskadd", v).addEventListener("click", addTask);
  taskin.addEventListener("keydown", (e) => { if (e.key === "Enter") addTask(); });
  renderTasks();
  return v;
};
function logFocus(mins) { state.focus.push({ d: dayKey(), mins, t: Date.now() }); save("focus"); toast(`${mins} focused minutes — logged`); }

/* ── Insights ── */
views.insights = () => {
  const days = last7Days();
  const focusByDay = days.map(d => state.focus.filter(f => f.d === d).reduce((a, f) => a + f.mins, 0));
  const breatheByDay = days.map(d => state.breathe.filter(b => b.d === d).reduce((a, b) => a + b.cycles, 0));
  const moodByDay = days.map(d => { const ms = state.mood.filter(m => m.d === d); return ms.length ? ms.reduce((a, m) => a + m.v, 0) / ms.length : null; });
  const maxFocus = Math.max(30, ...focusByDay);
  const totalFocus = state.focus.reduce((a, f) => a + f.mins, 0);
  const totalBreathe = state.breathe.reduce((a, b) => a + b.cycles, 0);
  const dayLbl = (d) => new Date(d + "T00:00").toLocaleDateString(undefined, { weekday: "narrow" });

  const v = el(`<section class="view view-enter">
    <span class="eyebrow">Insights</span>
    <h1 class="display" style="font-size:clamp(30px,4vw,44px)">Your <em>rhythm</em>, over time.</h1>
    <p class="lede">Gentle patterns, never pressure. All computed privately on your device.</p>

    <div class="grid g-4" style="margin:28px 0">
      ${statTile("Streak", streak() + `<small> ${streak() === 1 ? "day" : "days"}</small>`, "keep it soft")}
      ${statTile("Focus total", totalFocus + "<small> min</small>", "all time")}
      ${statTile("Breath cycles", String(totalBreathe), "all time")}
      ${statTile("Entries", String(state.journal.length), "reflections written")}
    </div>

    <div class="grid g-2">
      <div class="card chart-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="section-title">Focus minutes</h2><span class="faint mono" style="font-size:11px">last 7 days</span></div>
        <div class="bars">${focusByDay.map((val, i) => `<div class="bar-col"><div class="bar ${val ? "" : "empty"}" style="height:0" data-h="${clamp((val / maxFocus) * 100, 3, 100)}"></div><span class="bar-lbl">${dayLbl(days[i])}</span></div>`).join("")}</div>
      </div>
      <div class="card chart-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="section-title">Mood trend</h2><span class="faint mono" style="font-size:11px">last 7 days</span></div>
        <svg class="mood-line" id="moodline" viewBox="0 0 300 120" preserveAspectRatio="none"></svg>
        <div style="display:flex;justify-content:space-between;margin-top:6px">${days.map(d => `<span class="bar-lbl">${dayLbl(d)}</span>`).join("")}</div>
      </div>
    </div>

    <div class="card chart-card" style="margin-top:16px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="section-title">Breath cycles</h2><span class="faint mono" style="font-size:11px">last 7 days</span></div>
      <div class="bars" style="height:90px">${breatheByDay.map((val, i) => `<div class="bar-col"><div class="bar ${val ? "" : "empty"}" style="height:0" data-h="${clamp((val / Math.max(6, ...breatheByDay)) * 100, 3, 100)}"></div><span class="bar-lbl">${dayLbl(days[i])}</span></div>`).join("")}</div>
    </div>
  </section>`);

  // animate bars in
  requestAnimationFrame(() => setTimeout(() => $$(".bar", v).forEach(b => { b.style.height = (b.dataset.h || 0) + "%"; }), 60));

  // mood line
  const svg = $("#moodline", v);
  const pts = moodByDay.map((m, i) => ({ x: (i / 6) * 300, y: m == null ? null : 108 - (m / 4) * 96 }));
  const valid = pts.filter(p => p.y != null);
  if (valid.length) {
    let dpath = ""; let started = false;
    pts.forEach(p => { if (p.y == null) return; dpath += (started ? " L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); started = true; });
    svg.innerHTML = `<path d="${dpath}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px color-mix(in srgb,var(--accent) 50%,transparent))"/>${valid.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="var(--accent)"/>`).join("")}`;
  } else {
    svg.innerHTML = `<text x="150" y="64" text-anchor="middle" fill="var(--text-faint)" font-size="11" font-family="var(--sans)">Check in a few days to see your trend</text>`;
  }
  return v;
};

/* ── Settings ── */
views.settings = () => {
  const s = state.settings;
  const v = el(`<section class="view view-enter">
    <span class="eyebrow">Settings</span>
    <h1 class="display" style="font-size:clamp(30px,4vw,44px)">Make it <em>yours</em>.</h1>
    <div class="card" style="margin-top:28px;padding:6px 24px">
      <div class="set-row"><div class="s-info"><b>Accent</b><p>The color of your calm.</p></div>
        <div class="swatches" id="swatches"></div></div>
      <div class="set-row"><div class="s-info"><b>Ambient sound</b><p>A soft generated pad while you breathe.</p></div>
        <button class="toggle ${s.sound ? "on" : ""}" id="setSound" aria-label="Ambient sound"></button></div>
      <div class="set-row"><div class="s-info"><b>Reduced motion</b><p>Calm the animations and drifting light.</p></div>
        <button class="toggle ${s.reduce ? "on" : ""}" id="setReduce" aria-label="Reduced motion"></button></div>
      <div class="set-row"><div class="s-info"><b>Your data</b><p>Everything lives only in this browser. Nothing is uploaded.</p></div>
        <button class="btn ghost sm" id="clearData">Clear all data</button></div>
    </div>
    <p class="faint" style="font-size:12.5px;margin-top:20px;text-align:center">Brainful v2 · made quietly · 100% on-device</p>
  </section>`);

  const sw = $("#swatches", v);
  Object.entries(ACCENTS).forEach(([name, [c]]) => {
    const b = el(`<button class="swatch ${s.accent === name ? "on" : ""}" style="background:${c}" data-a="${name}" aria-label="${name}"></button>`);
    b.addEventListener("click", () => { s.accent = name; save("settings"); applyAccent(name); $$(".swatch", v).forEach(x => x.classList.toggle("on", x.dataset.a === name)); });
    sw.appendChild(b);
  });
  $("#setSound", v).addEventListener("click", (e) => { const on = Ambient.toggle(); s.sound = on; save("settings"); e.target.classList.toggle("on", on); syncSoundBtn(); });
  $("#setReduce", v).addEventListener("click", (e) => { s.reduce = !s.reduce; save("settings"); e.target.classList.toggle("on", s.reduce); applyReduce(s.reduce); });
  $("#clearData", v).addEventListener("click", () => {
    if (!confirm("Clear all moods, journal entries, tasks and history? This can't be undone.")) return;
    ["mood", "journal", "focus", "breathe", "tasks"].forEach(k => { state[k] = []; save(k); }); state.goal = ""; save("goal");
    toast("A clean slate. Be gentle with yourself."); location.hash = "#/";
  });
  return v;
};

/* ═══════════════ ROUTER ═══════════════ */
const routeOf = () => { const h = location.hash.replace(/^#\/?/, ""); return (h.split("/")[0] || "home"); };
let currentView = null;
function render() {
  const r = routeOf(); const view = views[r] || views.home;
  const stage = $("#stage");
  if (currentView) currentView.dispatchEvent(new CustomEvent("view:leave"));
  clearOrbs();
  stage.innerHTML = ""; const node = view(); stage.appendChild(node); currentView = node;
  paintIcons(node);
  mountOrbs(node);
  requestAnimationFrame(() => { if (!$("#app").hidden) node.classList.add("is-in"); });
  $$(".nav-item, .tabbar a").forEach(a => a.classList.toggle("active", a.dataset.route === r));
  stage.scrollTop = 0; window.scrollTo(0, 0);
  document.title = r === "home" ? "Brainful — a calm console for your mind" : `Brainful · ${r[0].toUpperCase() + r.slice(1)}`;
}
window.addEventListener("hashchange", render);

/* ═══════════════ BOOT ═══════════════ */
function boot() {
  if (!prefersReduced()) document.documentElement.classList.add("js-anim");
  applyAccent(state.settings.accent);
  applyReduce(state.settings.reduce);
  paintIcons(document);
  syncSoundBtn();
  $("#soundToggle").addEventListener("click", () => { const on = Ambient.toggle(); state.settings.sound = on; save("settings"); syncSoundBtn(); });

  render();
  const boot = $("#boot"); const app = $("#app");
  const reveal = () => { app.hidden = false; requestAnimationFrame(() => { boot.classList.add("done"); if (currentView) requestAnimationFrame(() => currentView.classList.add("is-in")); }); };
  // keep boot briefly, unless reduced motion
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || state.settings.reduce) { reveal(); }
  else setTimeout(reveal, 1300);
}
function syncSoundBtn() { const b = $("#soundToggle"); if (b) b.setAttribute("aria-pressed", String(Ambient.on)); const b2 = $("#soundToggle span:last-child"); if (b2) b2.textContent = Ambient.on ? "Ambient on" : "Ambient"; }

boot();
