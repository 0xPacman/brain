// The session belongs to the app, not a page. Store an absolute deadline while
// running so hiding the tab or closing the browser does not extend the timer.
const rhythms = [
  { id: 'box', name: 'Box breathing', steps: [['Inhale', 4, 1], ['Hold', 4, 1], ['Exhale', 4, 0], ['Hold', 4, 0]] },
  { id: '478', name: '4-7-8 breathing', steps: [['Inhale', 4, 1], ['Hold', 7, 1], ['Exhale', 8, 0]] },
  { id: 'coherent', name: 'Coherent breathing', steps: [['Inhale', 6, 1], ['Exhale', 6, 0]] },
  { id: 'sigh', name: 'Double inhale', steps: [['Inhale', 2, .68], ['Top up', 1, 1], ['Exhale', 5, 0]] },
];
const choice = { mode: 'focus', focus: 25, break: 5, pattern: 'box', cycles: 4 };
const presets = { focus: [15, 25, 45], break: [5, 10, 15] };
const rhythm = id => rhythms.find(r => r.id === id) || rhythms[0];
const cycleLength = id => rhythm(id).steps.reduce((n, step) => n + step[1] * 1000, 0);
const pad = n => String(n).padStart(2, '0');
function clock(ms) {
  const seconds = Math.ceil(ms / 1000);
  return pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
}
const remaining = (timer, now = Date.now()) => timer.end == null ? timer.left : Math.min(timer.left, Math.max(0, timer.end - now));
const label = mode => mode === 'breathe' ? 'Breathe' : mode === 'break' ? 'Break' : 'Focus';
const viewRoot = () => typeof document === 'undefined' ? null : document.querySelector('#view .pr-page');

function remember(t) {
  if (t.route === 'breathe') {
    choice.pattern = t.pattern;
    choice.cycles = t.cycles;
  } else {
    choice.mode = t.mode;
    choice[t.mode] = t.minutes;
  }
}

function selection(route) {
  const { pattern, cycles } = choice;
  const mode = route === 'breathe' ? route : choice.mode;
  const minutes = choice[mode];
  const duration = route === 'breathe' ? cycleLength(pattern) * cycles : minutes * 60000;
  return { route, mode, pattern, cycles, minutes, duration, left: duration, end: null };
}

export function activeSession({ state }) {
  const t = state.timer;
  if (!t) return null;
  return { route: t.route, label: label(t.mode) + (t.end == null ? ' paused' : ''), time: clock(remaining(t)) };
}

function finalize(ctx, timer, completed) {
  if (timer !== ctx.state.timer) return;
  const elapsed = completed ? timer.duration : timer.duration - remaining(timer);
  const t = completed ? timer.end : Date.now();
  const event = { d: ctx.dayKey(t), t, sessionId: timer.id };
  let message = completed ? 'Session complete' : 'Session ended';
  const isBreath = timer.mode === 'breathe';
  const units = Math.floor(elapsed / (isBreath ? cycleLength(timer.pattern) : 60000));
  if (timer.mode === 'break') {
    choice.mode = 'focus';
    message = completed ? 'Break complete' : 'Break ended';
  } else if (units > 0) {
    const rows = ctx.state[timer.route];
    if (!rows.some(row => row.sessionId === timer.id)) {
      const data = isBreath ? { cycles: units, pattern: timer.pattern } : { mins: units };
      rows.push({ ...event, ...data });
      ctx.save(timer.route);
    }
    message += ' · ' + units + (isBreath ? ' breath cycle' + (units === 1 ? '' : 's') : ' min of focus');
  }
  ctx.state.timer = null;
  ctx.save('timer');
  ctx.toast(message);
}

export function tickPractice(ctx) {
  const t = ctx.state.timer;
  if (!t) return false;
  if (t.end != null && remaining(t) <= 0) {
    remember(t);
    finalize(ctx, t, true);
    refresh(ctx);
    return true;
  }
  const el = viewRoot();
  if (el?.dataset.practice === t.route) paintTimer(el, t);
  return false;
}

function dailyTotal(route, { state, dayKey, icon }) {
  const today = dayKey();
  const isBreath = route === 'breathe';
  const total = state[route].reduce((n, row) => n + (row.d === today ? (isBreath ? row.cycles : row.mins) : 0), 0);
  return icon(isBreath ? 'wind' : 'target', 18) + total + (isBreath ? ' cycle' + (total === 1 ? '' : 's') : ' min') + ' today';
}

// Each petal shares a base point. Separate layers expand at slightly different
// rates, but the text in the centre stays still throughout the breathing cycle.
function blossom() {
  return `<svg viewBox="0 0 320 320" class="pr-lotus" aria-hidden="true">
    <defs><linearGradient id="pr-silk" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="var(--accent)" stop-opacity=".44"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".035"/>
    </linearGradient></defs>
    ${[0, 1].map(k => `<g opacity="${k ? '.68' : '.92'}" transform="rotate(${k * 15},160,160)">
      ${Array.from({length:12}, (_, i) => `<ellipse cx="160" cy="101" rx="49" ry="81" fill="url(#pr-silk)" stroke="var(--accent)" stroke-opacity=".16" stroke-width=".7" transform="rotate(${i*30},160,160)"/>`).join('')}
    </g>`).join('')}
  </svg>`;
}

function dial(t, breathing) {
  const value = remaining(t);
  const ticks = Array.from({length:60}, (_,i) => `<path transform="rotate(${i * 6} 160 160)" d="M160 23v${i % 5 === 0 ? 10 : 4}" opacity="${i % 5 === 0 ? '.85' : '.4'}"/>`).join('');
  return `<div class="pr-dial${breathing ? ' pr-flower' : ''}">
    <svg viewBox="0 0 320 320" class="pr-track" aria-hidden="true">
      ${breathing ? '' : `<g stroke="currentColor" stroke-linecap="round" stroke-width="1.5">${ticks}</g>`}
      <circle cx="160" cy="160" r="149" fill="none" stroke="currentColor" stroke-opacity=".21" stroke-width="${breathing ? 1 : 4}"/>
      <circle class="pr-progress" cx="160" cy="160" r="149" transform="rotate(-90 160 160)" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      <circle class="pr-bead" cx="160" cy="11" r="6" fill="currentColor"/>
    </svg>
    ${breathing ? blossom() : ''}
    <div class="pr-time" role="timer">
      <span class="pr-hint eyebrow">${breathing ? 'Ready' : label(t.mode)}</span>
      <span class="pr-digits"${breathing ? ' aria-live="polite"' : ''}>${clock(value)}</span>
      ${breathing ? '<span class="pr-phase-count"></span>' : ''}
    </div>
  </div>`;
}

let nextBreathTick;
function paintTimer(el, t) {
  const left = remaining(t);
  const passed = t.duration - left;
  const ratio = passed / t.duration;
  const text = (selector, value) => {
    const target = el.querySelector(selector);
    if (target && target.textContent !== value) target.textContent = value;
  };
  el.querySelector('.pr-progress').setAttribute('stroke-dashoffset', 1 - ratio);
  el.querySelector('.pr-bead').setAttribute('transform', 'rotate(' + (ratio * 360) + ' 160 160)');
  if (t.route === 'focus') {
    text('.pr-digits', clock(left));
    text('.pr-hint', t.end == null ? 'Paused' : label(t.mode));
    return;
  }
  const span = cycleLength(t.pattern);
  const inCycle = passed % span;
  const count = Math.min(t.cycles, 1 + Math.floor(passed / span));
  let at = 0;
  for (const [name, seconds] of rhythm(t.pattern).steps) {
    at += seconds * 1000;
    if (at > inCycle) {
      text('.pr-hint', 'Cycle ' + count + ' / ' + t.cycles);
      text('.pr-digits', t.end == null ? 'Paused' : name);
      text('.pr-phase-count', Math.ceil((at - inCycle) / 1000) + 's');
      break;
    }
  }
  text('.pr-caption', clock(left) + ' remaining');
  // The app's global heartbeat can be out of phase with a new session. Align
  // the instructions to the actual second, including the one-second top-up.
  const flower = el.querySelector('.pr-lotus');
  clearTimeout(nextBreathTick);
  if (flower && t.end != null && left > 0) {
    nextBreathTick = setTimeout(() => {
      if (flower.isConnected && t.end != null && remaining(t) > 0) paintTimer(el, t);
    }, 1002 - passed % 1000);
  }
  if (!flower || !flower.animate || document.body.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let motion = flower.getAnimations()[0];
  if (!motion) {
    let offset = 0;
    const frames = [{ transform: 'scale(.71) rotate(-8deg)', offset: 0 }];
    for (const [, seconds, size] of rhythm(t.pattern).steps) {
      offset += seconds * 1000;
      frames.push({ transform: `scale(${.71 + size * .31}) rotate(${-8 + size * 16}deg)`, offset: offset / span });
    }
    motion = flower.animate(frames, { duration: span, iterations: t.cycles, fill: 'both' });
  }
  if (t.end == null) motion.pause();
  if (t.end == null || Math.abs(motion.currentTime - passed) > 100) motion.currentTime = passed;
}

function action(name, text, icon, cls = '') {
  return `<button type="button" class="${cls}" data-pr="${name}">${icon || ''}${text}</button>`;
}

function consoleCard(route, { state, icon, esc }) {
  const breathing = route === 'breathe';
  const active = state.timer?.route === route;
  const t = active ? state.timer : selection(route);
  const running = active && t.end != null;
  const isCustom = !breathing && !presets[t.mode].includes(t.minutes);
  const minutes = !breathing && `<div class="pr-lengths" role="group" aria-label="Timer length">
    ${presets[t.mode].map(n => `<button data-pr="minutes" data-value="${n}" aria-pressed="${t.minutes === n}">${n} min</button>`).join('')}
    <button data-pr="custom" aria-pressed="${isCustom}">${isCustom ? t.minutes + ' min' : 'Custom'} ${icon('edit', 12)}</button>
  </div>`;
  const tabs = `<div class="pr-tabs" role="group" aria-label="Timer type">
    ${['focus','break'].map(mode => `<button data-pr="mode" data-value="${mode}" aria-pressed="${mode === t.mode}">${icon(mode === 'focus' ? 'target' : 'coffee',16)}${label(mode)}</button>`).join('')}
  </div>`;
  const title = breathing ? rhythm(t.pattern).name : (t.mode === 'break' ? 'Time for a break' : 'Focus session');
  const start = active ? (running ? 'Pause' : 'Resume') : (breathing ? 'Start breathing' : 'Start ' + label(t.mode).toLowerCase());
  return `<section class="card pr-console ${breathing ? 'pr-mint' : 'pr-apricot'} ${active ? 'pr-active' : ''}" aria-label="${breathing ? 'Guided breathing' : 'Timer'}">
      ${breathing || active ? `<h2 class="pr-session-name">${title}</h2>` : tabs}
      ${dial(t,breathing)}
      ${breathing ? `<div class="pr-caption">${t.cycles} ${t.cycles === 1 ? 'cycle' : 'cycles'} · ${clock(t.duration)}</div>` :
        active ? `<div class="pr-caption pr-focus-name">${esc((t.mode === 'focus' && state.goal.trim()) || (t.minutes + ' min session'))}</div>` : minutes}
      <div class="pr-actions">
        ${active ? `<button type="button" class="icon-btn pr-reset" title="Reset timer" aria-label="Reset timer" data-pr="reset">${icon('reset',18)}</button>` : ''}
        ${action('toggle', start, icon(running ? 'pause' : 'play',17), 'btn pr-start')}
        ${active ? action('finish', 'Finish', '', 'pr-end') : ''}
      </div>
    </section>`;
}

function wave(r) {
  const total = cycleLength(r.id);
  let x = 2;
  const lines = r.steps.map(([,seconds,height]) => {
    const w = seconds * 1000 / total * 38;
    x += w;
    return `L${x} ${26 - height * 20}`;
  });
  return `<svg width="42" height="32" viewBox="0 0 42 32" aria-hidden="true"><path d="M2 26${lines.join(' ')}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function rhythmCard({ state, icon }) {
  const locked = state.timer?.route === 'breathe';
  return `<section class="card pr-options">
    <h2>Breathing rhythm</h2>
    <div class="pr-rhythms" role="group" aria-label="Breathing rhythm">
    ${rhythms.map(r => `<button class="pr-rhythm" data-pr="rhythm" data-value="${r.id}" aria-pressed="${choice.pattern === r.id}" ${locked ? 'disabled' : ''}>
      ${wave(r)}
      <span><b>${r.name}</b><small>${r.steps.map(([k,s]) => k + ' ' + s + 's').join(' · ')}</small></span>
      <span class="pr-dot"></span>
    </button>`).join('')}
    </div>
    <div class="pr-steps">
      <span>Cycles</span>
      <div class="pr-counter">
        <button type="button" class="icon-btn" data-pr="less" aria-label="Fewer cycles" ${locked || choice.cycles <= 1 ? 'disabled' : ''}>${icon('minus',17)}</button>
        <output>${choice.cycles}</output>
        <button type="button" class="icon-btn" data-pr="more" aria-label="More cycles" ${locked || choice.cycles >= 30 ? 'disabled' : ''}>${icon('plus',17)}</button>
      </div>
    </div>
    <p class="pr-note">${locked ? 'Finish or reset to change your rhythm.' : 'Follow the flower at a pace that feels comfortable.'}</p>
  </section>`;
}

function taskRows({ state, esc, icon }) {
  const done = state.tasks.filter(task => task.done).length;
  const list = state.tasks.map(({id, text, done}) => `<li class="${done ? 'pr-done' : ''}" data-id="${esc(String(id))}">
    <label><input type="checkbox" data-pr="check" ${done ? 'checked' : ''}><span>${esc(text)}</span></label>
    <button type="button" data-pr="use" title="Make this my focus" aria-label="Set ${esc(text)} as focus" ${done ? 'hidden' : ''}>${icon('target',17)}</button>
    <button type="button" data-pr="remove" title="Remove task" aria-label="Remove ${esc(text)}">${icon('x',17)}</button>
  </li>`).join('');
  return `<div class="pr-task-head"><h2>Tasks</h2>${list ? `<span>${done} of ${state.tasks.length} done</span>` : ''}</div>
    ${list ? `<ul class="pr-tasks">${list}</ul>` : ''}`;
}

function planner(ctx) {
  return `<section class="pr-planner">
    <div class="card pr-priority">
      <h2><label for="pr-goal">One thing to focus on</label></h2>
      <input id="pr-goal" type="text" maxlength="160" autocomplete="off" placeholder="What matters most right now?" value="${ctx.esc(ctx.state.goal)}">
    </div>
    <div class="card pr-task-card">
      <div class="pr-items">${taskRows(ctx)}</div>
      <form class="pr-add">
        <input type="text" aria-label="Task name" placeholder="Add a task" maxlength="160" autocomplete="off" required>
        <button type="submit" class="icon-btn" aria-label="Add task">${ctx.icon('plus',19)}</button>
      </form>
      <p class="pr-empty" ${ctx.state.tasks.length ? 'hidden' : ''}>Add a few steps to get started. Select a task’s target to make it your focus.</p>
    </div>
  </section>`;
}

export function practice(route, ctx) {
  if (ctx.state.timer) remember(ctx.state.timer);
  return `<div class="pr-page" data-practice="${route}">
    <header class="pr-heading">
      <h1>${label(route)}</h1>
      <span class="pr-total">${dailyTotal(route, ctx)}</span>
    </header>
    <div class="pr-layout">
      ${consoleCard(route, ctx)}
      ${route === 'breathe' ? rhythmCard(ctx) : planner(ctx)}
    </div>
  </div>`;
}

// Update only timer controls. A session may end while a task is being typed.
function refresh(ctx) {
  const el = viewRoot();
  if (!el) return;
  const route = el.dataset.practice;
  const current = document.activeElement;
  const wasInside = current?.closest('.pr-console, .pr-options');
  const button = current?.dataset.pr;
  const previousValue = current?.dataset.value;
  el.querySelector('.pr-console').outerHTML = consoleCard(route, ctx);
  el.querySelector('.pr-total').innerHTML = dailyTotal(route, ctx);
  if (route === 'breathe') el.querySelector('.pr-options').outerHTML = rhythmCard(ctx);
  if (ctx.state.timer?.route === route) paintTimer(el, ctx.state.timer);
  if (wasInside && button) {
    const replacement = [...el.querySelectorAll('[data-pr]')].find(n => n.dataset.pr === button && n.dataset.value === previousValue && !n.disabled);
    (replacement || el.querySelector('.pr-start')).focus({preventScroll:true});
  }
}

function ask(ctx, title, detail, yes, callback) {
  const dialog = ctx.openDialog(`<div class="pr-modal"><h2>${title}</h2><p>${detail}</p>
    <div class="pr-confirm"><button class="btn secondary">Cancel</button><button class="btn">${yes}</button></div></div>`);
  dialog.querySelector('.pr-confirm .secondary').onclick = () => ctx.closeDialog();
  dialog.querySelector('.pr-confirm .btn:last-child').onclick = () => { ctx.closeDialog(); callback(); };
}

function setCustom(ctx) {
  const mode = choice.mode;
  const dialog = ctx.openDialog(`<form class="pr-modal"><h2>Custom ${label(mode).toLowerCase()}</h2>
      <label for="pr-custom">Duration in minutes</label>
      <input id="pr-custom" type="number" min="1" max="180" step="1" value="${choice[mode]}" required>
      <button class="btn" type="submit">Set duration</button></form>`);
  const input = dialog.querySelector('#pr-custom');
  input.focus();
  input.select();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    choice[mode] = input.valueAsNumber;
    ctx.closeDialog();
    refresh(ctx);
  };
}

function changeTimer(ctx, route, command) {
  const { state, save } = ctx;
  if (tickPractice(ctx)) return;
  const t = state.timer;
  const persist = () => { save('timer'); refresh(ctx); };
  const start = () => {
    const fresh = selection(route);
    state.timer = { ...fresh, id: ctx.uid(), end: Date.now() + fresh.duration };
    persist();
  };
  if (!t) { if (command === 'toggle') start(); return; }
  const detail = t.mode === 'break' ? 'Your break will end.' :
    t.mode === 'breathe' ? 'Only completed breathing cycles will be saved.' : 'Only full minutes of focus will be saved.';
  if (t.route !== route) {
    ask(ctx, 'Switch sessions?', label(t.mode) + ' is still active. ' + detail, 'Switch', () => {
      if (state.timer && state.timer !== t) return;
      if (state.timer) finalize(ctx, t, false);
      start();
    });
    return;
  }
  if (command === 'toggle') {
    if (t.end == null) t.end = Date.now() + t.left;
    else { t.left = remaining(t); t.end = null; }
    persist();
  } else if (command === 'reset') {
    ask(ctx, 'Reset timer?', 'This will discard the current session.', 'Reset', () => {
      if (t !== state.timer) return;
      state.timer = null;
      persist();
    });
  } else if (command === 'finish') {
    ask(ctx, 'Finish early?', detail, 'Finish', () => {
      finalize(ctx, t, false);
      refresh(ctx);
    });
  }
}

function renderTasks(el, ctx) {
  el.querySelector('.pr-items').innerHTML = taskRows(ctx);
  el.querySelector('.pr-empty').hidden = ctx.state.tasks.length > 0;
  ctx.save('tasks');
}

function mountPlanner(el, ctx) {
  const goal = el.querySelector('#pr-goal');
  const form = el.querySelector('.pr-add');
  const input = form.querySelector('input');
  const syncGoal = () => {
    ctx.state.goal = goal.value;
    ctx.save('goal');
    const current = el.querySelector('.pr-focus-name');
    if (current && ctx.state.timer?.mode === 'focus') current.textContent = goal.value.trim() || ctx.state.timer.minutes + ' min session';
  };
  goal.oninput = syncGoal;
  goal.onkeydown = event => { if (event.key === 'Enter') goal.blur(); };
  form.onsubmit = event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    ctx.state.tasks.push({ id: ctx.uid(), text, done: false });
    input.value = '';
    renderTasks(el, ctx);
    input.focus();
  };
  el.querySelector('.pr-items').onclick = event => {
    const row = event.target.closest('li');
    const control = event.target.closest('[data-pr]');
    if (!row || !control) return;
    const index = ctx.state.tasks.findIndex(t => String(t.id) === row.dataset.id);
    if (index < 0) return;
    const task = ctx.state.tasks[index];
    if (control.dataset.pr === 'use') {
      goal.value = task.text;
      syncGoal();
      ctx.toast('Focus updated');
    } else if (control.dataset.pr === 'remove') {
      ctx.state.tasks.splice(index, 1);
      renderTasks(el, ctx);
      input.focus();
      ctx.toast('Task removed', () => {
        if (ctx.state.tasks.some(item => item.id === task.id)) return;
        ctx.state.tasks.splice(index, 0, task);
        const current = viewRoot();
        if (current?.dataset.practice === 'focus') renderTasks(current, ctx);
        else ctx.save('tasks');
      });
    } else if (control.dataset.pr === 'check') {
      task.done = control.checked;
      renderTasks(el, ctx);
      el.querySelectorAll('.pr-items input')[index]?.focus({preventScroll:true});
    }
  };
}

export function mountPractice(route, ctx) {
  const el = viewRoot();
  if (!el) return;
  if (route === 'focus') mountPlanner(el, ctx);
  el.addEventListener('click', event => {
    const control = event.target.closest('button[data-pr]');
    if (!control || control.disabled) return;
    const { pr, value } = control.dataset;
    switch (pr) {
      case 'toggle': case 'reset': case 'finish': changeTimer(ctx, route, pr); return;
      case 'custom': setCustom(ctx); return;
      case 'mode': choice.mode = value; break;
      case 'minutes': choice[choice.mode] = Number(value); break;
      case 'rhythm': choice.pattern = value; break;
      case 'less': choice.cycles = Math.max(1, choice.cycles - 1); break;
      case 'more': choice.cycles = Math.min(30, choice.cycles + 1); break;
      default: return;
    }
    refresh(ctx);
  });
  tickPractice(ctx);
}
