// Journal and Insights share local dates and stored events. Never invent history
// for a day without an entry, including gaps between mood check-ins.
const dateLabel = (time, options) => new Date(time).toLocaleDateString("en-US", options);
const fullDate = time => dateLabel(time, { weekday: "long", month: "long", day: "numeric" });
const shortDate = time => dateLabel(time, { month: "short", day: "numeric", year: "numeric" });
const timeLabel = time => new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const isMood = value => Number.isInteger(value) && value >= 0 && value <= 4;
const plural = (count, singular, many = singular + "s") => `${count} ${count === 1 ? singular : many}`;
const isDraft = state => Boolean(state.draft?.body?.trim());
const dayNumber = () => {
  const now = new Date();
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
};
let promptOffset = 0;
const promptFor = ctx => ctx.prompts[(dayNumber() + promptOffset) % ctx.prompts.length] || "";
const nextPrompt = (ctx, previous) => {
  for (let i = 0; i < ctx.prompts.length; i++) {
    promptOffset++;
    if (promptFor(ctx) !== previous) break;
  }
  return promptFor(ctx);
};

// Hand-drawn sprig for the reflection card. Paths use the page palette in both themes.
const sprig = `<svg class="jr-sprig" aria-hidden="true" viewBox="0 0 220 110" fill="none">
  <circle cx="148" cy="53" r="40" fill="var(--jr-sun)" opacity=".86"/>
  <g stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M225 97C168 103 163 56 96 55S35 88 3 86M167 78C139 58 149 47 119 25M77 57C63 56 43 44 29 50"/>
    <path d="M181 88C168 72 183 51 171 36M106 56C84 54 82 32 65 25M130 61C107 61 103 79 82 81"/>
  </g>
  <g fill="currentColor">
    <path d="M123 29Q103 26 100 9Q118 12 123 29M144 53Q162 35 149 17Q142 32 144 53M138 45Q135 28 118 34Q126 45 138 45M99 56Q73 42 60 64Q87 64 99 56M82 41Q85 22 64 18Q67 31 82 41"/>
    <path opacity=".75" d="M179 68Q201 51 193 34Q177 49 179 68M176 49Q178 26 162 21Q163 39 176 49M118 65Q92 55 79 81Q103 78 118 65M106 72Q88 93 65 89Q75 80 106 72M52 53Q31 37 13 54Q36 55 52 53M58 61Q40 57 24 76Q43 73 58 61M38 71Q28 93 11 87Q22 76 38 71"/>
  </g>
</svg>`;

function moodChoices(ctx, selected) {
  return ctx.moods.map((name, i) => `<button type="button" data-jr-mood="${i}" aria-pressed="${i === selected}">
    ${ctx.face(i, 36)}<span>${ctx.esc(name)}</span></button>`).join("");
}

function archive(entries, ctx, filtered) {
  const { esc, icon, moods, face } = ctx;
  if (!entries.length) {
    return `<section class="jr-empty">
      <span class="jr-emblem">${icon(filtered ? "search" : "book", 32)}</span>
      <h2>${filtered ? "No matching entries" : "Your first page"}</h2>
      <p>${filtered ? "Try another word or clear your filters." : "A few words about today are enough. Your entries will appear here."}</p>
      <button class="btn secondary" data-jr-action="${filtered ? "clear" : "create"}">${filtered ? "Clear filters" : icon("pen", 17) + (isDraft(ctx.state) ? " Continue writing" : " Write an entry")}</button>
    </section>`;
  }
  return entries.map(entry => `<article class="jr-entry" data-jr-id="${esc(String(entry.id))}">
    <button type="button" class="jr-read" data-jr-action="edit" aria-label="Open entry from ${shortDate(entry.t)} at ${timeLabel(entry.t)}">
      <span class="jr-stamp">${isMood(entry.mood) ? `<span title="${esc(moods[entry.mood])}">${face(entry.mood, 25)}</span>` : ""}
        <time datetime="${new Date(entry.t).toISOString()}">${shortDate(entry.t)} · ${timeLabel(entry.t)}</time>
      </span>
      ${entry.prompt ? `<span class="jr-question">${esc(entry.prompt)}</span>` : ""}
      <span class="jr-body" dir="auto">${esc(entry.body)}</span>
    </button>
    <button class="icon-btn jr-fav" data-jr-action="favorite" aria-pressed="${!!entry.favorite}" aria-label="Favorite entry from ${shortDate(entry.t)} at ${timeLabel(entry.t)}">${icon("heart", 18)}</button>
  </article>`).join("");
}

const byNewest = (a, b) => b.t - a.t;
function journalPage(ctx) {
  const { state, icon, esc } = ctx;
  const hasDraft = isDraft(state);
  const entries = [...state.journal].sort(byNewest);
  return `<div class="jr-root">
    <header class="jr-head">
      <h1>Journal</h1>
      <button class="btn" data-jr-action="create">${icon(hasDraft ? "edit" : "plus", 18)} ${hasDraft ? "Resume draft" : "New entry"}</button>
    </header>
    <div class="jr-layout">
      <section class="card jr-archive" aria-label="Journal entries">
        <div class="jr-tools">
          <label>${icon("search", 18)}<input type="search" placeholder="Search entries" aria-label="Search journal entries" autocomplete="off"></label>
          <button class="jr-filter" aria-label="Show only favorites" aria-pressed="false" data-jr-action="filter">${icon("heart", 17)}<span>Favorites</span></button>
        </div>
        <div class="jr-count" aria-live="polite"></div>
        <div class="jr-entries">${archive(entries, ctx, false)}</div>
      </section>
      <aside class="jr-side">
        ${hasDraft ? `<button class="card jr-draft" data-jr-action="create"><span class="eyebrow">${icon("pen", 15)} Unfinished draft</span><span dir="auto">${esc(state.draft.body)}</span></button>` : ""}
        <section class="card jr-prompt">
          <div class="jr-prompt-top"><span class="eyebrow">${icon("spark", 16)} Daily prompt</span>
            <button class="icon-btn" data-jr-action="shuffle" aria-label="Another prompt" title="Another prompt">${icon("shuffle", 18)}</button>
          </div>
          <h2 aria-live="polite">${esc(promptFor(ctx))}</h2>
          <button class="jr-link" data-jr-action="prompt">Write about this ${icon("arrow", 17)}</button>
          ${sprig}
        </section>
      </aside>
    </div>
  </div>`;
}

function mountArchive(root, ctx) {
  const { state, save } = ctx;
  const find = selector => root.querySelector(selector);
  const query = find('input[type="search"]');
  const filter = find(".jr-filter");
  const list = find(".jr-entries");
  function refresh() {
    const text = query.value.trim().toLocaleLowerCase();
    const onlySaved = filter.getAttribute("aria-pressed") === "true";
    const matches = state.journal.filter(e => (!onlySaved || e.favorite) &&
      (!text || [e.body, e.prompt, ctx.moods[e.mood], shortDate(e.t)].some(v => v?.toLocaleLowerCase().includes(text))));
    list.innerHTML = archive(matches.sort(byNewest), ctx, Boolean(text || onlySaved));
    find(".jr-count").textContent = plural(matches.length, "entry", "entries");
  }
  query.addEventListener("input", refresh);
  root.addEventListener("click", event => {
    const button = event.target.closest("[data-jr-action]");
    if (!button) return;
    const row = button.closest(".jr-entry");
    const entry = row && state.journal.find(e => String(e.id) === row.dataset.jrId);
    switch (button.dataset.jrAction) {
      case "create": compose(ctx); break;
      case "edit": if (entry) editor(ctx, entry); break;
      case "prompt": compose(ctx, { prompt: find(".jr-prompt h2").textContent }); break;
      case "shuffle": find(".jr-prompt h2").textContent = nextPrompt(ctx, find(".jr-prompt h2").textContent); break;
      case "clear":
        query.value = "";
        filter.setAttribute("aria-pressed", "false");
        refresh();
        query.focus();
        break;
      case "filter":
        filter.setAttribute("aria-pressed", String(filter.getAttribute("aria-pressed") !== "true"));
        refresh();
        break;
      case "favorite":
        if (!entry) return;
        entry.favorite = !entry.favorite;
        save("journal");
        button.setAttribute("aria-pressed", String(entry.favorite));
        if (filter.getAttribute("aria-pressed") === "true") {
          refresh();
          (find(".jr-fav") || filter).focus({ preventScroll: true });
        }
        break;
    }
  });
}

export function compose(ctx, { prompt, mood } = {}) {
  editor(ctx, null, { prompt, mood });
}

function editor(ctx, entry, options = {}) {
  const { state, esc, icon, save, closeDialog, render, toast } = ctx;
  const initialDraft = state.draft;
  const current = entry || initialDraft || {};
  let completed = false;
  let question = options.prompt ?? current.prompt ?? "";
  let mood = isMood(options.mood) ? options.mood : isMood(current.mood) ? current.mood : null;
  let favorite = Boolean(current.favorite);
  const dialog = ctx.openDialog(`<form class="jr-editor">
    <div class="eyebrow">${fullDate(current.t || Date.now())}</div>
    <h2>${entry ? "Edit entry" : isDraft(state) ? "Resume draft" : "New entry"}</h2>
    <div class="jr-inspire">
      <button type="button" data-pick aria-label="Change writing prompt">${icon("shuffle", 17)}<span aria-live="polite"></span></button>
      <button type="button" data-clear class="icon-btn" aria-label="Remove prompt">${icon("x", 16)}</button>
    </div>
    <textarea dir="auto" aria-label="Journal entry" placeholder="What’s on your mind?" rows="6" required></textarea>
    <div class="jr-editor-meta"><span role="status"></span><button type="button" class="icon-btn jr-fav" aria-label="Favorite entry" aria-pressed="${favorite}">${icon("heart", 18)}</button></div>
    <fieldset><legend>${entry ? "How did you feel?" : "How do you feel?"} <span>Optional</span></legend>
      <div class="jr-moods">${moodChoices(ctx, mood)}</div>
    </fieldset>
    <div class="jr-actions">
      <button type="button" data-delete class="jr-delete">${icon("trash", 16)} ${entry ? "Delete" : "Discard draft"}</button>
      <button class="btn" type="submit">${icon("check", 17)} ${entry ? "Save changes" : "Save entry"}</button>
    </div>
    <div class="jr-confirm" hidden role="group" aria-label="Confirm deletion">
      <p>${entry ? "Delete this entry" : "Discard this draft"} permanently?</p>
      <button type="button" class="btn secondary" data-keep>Keep writing</button>
      <button type="button" class="btn" data-confirm>${entry ? "Delete" : "Discard"}</button>
    </div>
  </form>`);
  const form = dialog.querySelector(".jr-editor");
  const el = selector => form.querySelector(selector);
  const area = el("textarea");
  area.value = current.body || "";
  const submit = el('[type="submit"]');
  function syncUI() {
    submit.disabled = !area.value.trim();
    el("[data-delete]").hidden = !entry && !isDraft(state);
    el("[data-pick] span").textContent = question || "Give me a prompt";
    el("[data-pick]").setAttribute("aria-label", question ? "Change writing prompt" : "Give me a prompt");
    el("[data-clear]").hidden = !question;
    el(".jr-fav").setAttribute("aria-pressed", String(favorite));
    form.querySelectorAll("[data-jr-mood]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.jrMood) === mood)));
  }
  function changed() {
    if (!entry) {
      state.draft = area.value.trim() ? { body: area.value, mood, favorite, prompt: question } : null;
      const ok = save("draft");
      el('[role="status"]').textContent = ok === false ? "Draft is in memory only" : state.draft ? "Draft saved on this device" : "";
    }
    if (!el(".jr-confirm").hidden) confirmDelete(false);
    syncUI();
  }
  function confirmDelete(show) {
    el(".jr-actions").hidden = show;
    el(".jr-confirm").hidden = !show;
    if (show) el("[data-keep]").focus();
  }
  function done(message) {
    completed = true;
    closeDialog();
    render();
    toast(message);
  }
  el("[data-pick]").onclick = () => { question = nextPrompt(ctx, question); changed(); };
  el("[data-clear]").onclick = () => { question = ""; changed(); area.focus(); };
  el(".jr-fav").onclick = () => { favorite = !favorite; changed(); };
  form.querySelectorAll("[data-jr-mood]").forEach(b => b.onclick = () => {
    const value = Number(b.dataset.jrMood);
    mood = mood === value ? null : value;
    changed();
  });
  area.oninput = changed;
  area.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !submit.disabled) {
      e.preventDefault();
      form.requestSubmit();
    }
  };
  el("[data-delete]").onclick = () => confirmDelete(true);
  el("[data-keep]").onclick = () => { confirmDelete(false); area.focus(); };
  el("[data-confirm]").onclick = () => {
    const key = entry ? "journal" : "draft";
    const previous = state[key];
    if (entry) {
      state.journal = state.journal.filter(e => e.id !== entry.id);
    } else {
      state.draft = null;
    }
    if (save(key) === false) {
      state[key] = previous;
      confirmDelete(false);
      el('[role="status"]').textContent = "Couldn’t delete. Check browser storage.";
      return;
    }
    done(entry ? "Entry deleted" : "Draft discarded");
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (!area.value.trim() || !el(".jr-confirm").hidden) return;
    const item = { body: area.value.trim(), mood, favorite, prompt: question };
    const previous = state.journal;
    state.journal = entry
      ? previous.map(e => e === entry ? { ...entry, ...item, updated: Date.now() } : e)
      : [{ ...item, id: ctx.uid(), t: Date.now() }, ...previous];
    if (save("journal") === false) {
      state.journal = previous;
      el('[role="status"]').textContent = "Couldn’t save. Copy your text before closing.";
      return;
    }
    if (!entry) {
      const latest = state.mood.filter(e => e.d === ctx.dayKey()).sort(byNewest)[0];
      if (isMood(mood) && latest?.v !== mood) ctx.logMood(mood);
      state.draft = null;
      save("draft");
    }
    done(entry ? "Changes saved" : "Entry saved");
  };
  // Dismissing a draft by Escape or backdrop must also refresh the archive.
  if (!entry) dialog.addEventListener("close", () => {
    if (!completed && state.draft !== initialDraft && document.querySelector("#view .jr-archive")) render();
  }, { once: true });
  syncUI();
  if (!entry && isDraft(state)) el('[role="status"]').textContent = "Draft restored";
  area.focus({ preventScroll: true });
  area.setSelectionRange(area.value.length, area.value.length);
}

const metrics = [
  { id: "mood", name: "Check-ins", icon: "heart", title: "Mood", empty: "How are you feeling today?" },
  { id: "focus", name: "Focus minutes", icon: "target", title: "Minutes focused", empty: "Time for one thing", action: "Start focusing" },
  { id: "breathe", name: "Breath cycles", icon: "wind", title: "Breath cycles", empty: "Take a quiet moment", action: "Try breathing" },
  { id: "journal", name: "Entries", icon: "book", title: "Journal entries", empty: "A page for today", action: "Write an entry" },
];
let windowDays = 7;
let selected = "mood";
let selectedDate = "";

function collectDays({ state, dayKey, moods }) {
  // Use local noon rather than subtracting 24-hour intervals across DST changes.
  const now = new Date();
  const days = Array.from({ length: windowDays }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - windowDays + 1 + i, 12);
    return { date, key: dayKey(date.getTime()), events: [], mood: 0, focus: 0, breathe: 0, journal: 0 };
  });
  const range = new Map(days.map(day => [day.key, day]));
  for (const { id, icon } of metrics) {
    for (const record of state[id]) {
      const day = range.get(record.d || dayKey(record.t));
      if (!day) continue;
      let label;
      if (id === "mood") {
        if (!isMood(record.v)) continue;
        day.mood++;
        if (!day.latest || record.t > day.latest.t) day.latest = record;
        label = moods[record.v];
      } else if (id === "focus") {
        day.focus += record.mins;
        label = `${record.mins} min focused`;
      } else if (id === "breathe") {
        day.breathe += record.cycles;
        label = plural(record.cycles, "breath cycle");
      } else {
        day.journal++;
        label = "Journal entry";
      }
      day.events.push({ t: record.t, icon, label, id, v: record.v });
    }
  }
  return days;
}

function dayTitle(day) {
  const { focus, breathe, journal, latest } = day;
  if (selected === "mood") return latest ? null : "No check-in";
  if (selected === "focus") return plural(focus, "minute");
  if (selected === "breathe") return plural(breathe, "cycle");
  return plural(journal, "entry", "entries");
}

function plot(days, metric, ctx) {
  const { face, esc, moods, icon } = ctx;
  const moodPlot = selected === "mood";
  const maximum = Math.max(...days.map(day => day[selected]));
  if (!maximum) {
    const intro = { focus: "Completed focus sessions add minutes to this chart.", breathe: "Your completed breathing cycles will appear here.", journal: "See how often you write over time." };
    return `<div class="jr-no-chart">
      <span class="jr-emblem">${icon(metric.icon, 30)}</span>
      <h3>${metric.empty}</h3>
      ${moodPlot ? `<p>Check in to start your mood chart.</p><div class="jr-moods">${moodChoices(ctx, null)}</div>`
        : `<p>${intro[selected]}</p><button class="btn secondary" data-jr-start>${metric.action} ${icon("arrow", 16)}</button>`}
    </div>`;
  }
  return `<div class="jr-plot-scroll">
    <div class="jr-plot ${windowDays === 30 ? "jr-long" : ""}" role="group" aria-label="${metric.title} by day">
      ${days.map((day, i) => {
        const { date, latest } = day;
        const label = esc(dayTitle(day) ?? moods[latest.v]);
        const mark = moodPlot
          ? latest && `<span class="jr-dot" style="bottom:${10 + latest.v * 20}%">${face(latest.v, windowDays === 30 ? 21 : 30)}</span>`
          : day[selected] > 0 && `<span class="jr-bar" style="height:${Math.max(2, 85 * day[selected] / maximum)}%"><span>${day[selected]}</span></span>`;
        return `<button type="button" data-jr-day="${i}" aria-label="${fullDate(date)}, ${label}" title="${fullDate(date)} · ${label}" aria-pressed="${day.key === selectedDate}">
          <span class="jr-column">${mark || '<span class="jr-gap"></span>'}</span>
          <span class="jr-tick">${windowDays === 7 ? dateLabel(date, { weekday: "short" }) : date.getDate()}</span>
        </button>`;
      }).join("")}
    </div>
  </div>`;
}

function dayDetail(days, ctx) {
  const { icon, face, esc } = ctx;
  const i = days.findIndex(day => day.key === selectedDate);
  const day = days[i];
  return `<header>
    <div><span class="eyebrow">Day view</span><h3>${dateLabel(day.date, { weekday: "short", month: "short", day: "numeric" })}</h3></div>
    <div class="jr-day-nav">
      <button class="icon-btn" data-jr-step="-1" aria-label="Previous day" ${i ? "" : "disabled"}>${icon("back", 17)}</button>
      <button class="icon-btn" data-jr-step="1" aria-label="Next day" ${i + 1 === days.length ? "disabled" : ""}>${icon("arrow", 17)}</button>
    </div>
  </header>
  ${day.events.length ? `<ol>${day.events.sort(byNewest).map(event =>
    `<li><span>${event.id === "mood" ? face(event.v, 24) : icon(event.icon, 19)}</span>${esc(event.label)}<time>${timeLabel(event.t)}</time></li>`
  ).join("")}</ol>` : '<p>No activity recorded for this day.</p>'}`;
}

function insightBody(ctx, days) {
  const metric = metrics.find(m => m.id === selected);
  const hasData = days.some(day => day.events.length);
  if (!days.some(day => day.key === selectedDate)) {
    selectedDate = (days.findLast(day => day[selected]) || days.findLast(day => day.events.length) || days.at(-1)).key;
  }
  const period = `${dateLabel(days[0].date, { month: "short", day: "numeric" })} – ${shortDate(days.at(-1).date)}`;
  return `<div class="jr-metrics" role="group" aria-label="Choose a chart">
      ${metrics.map(m => {
        const count = Number(days.reduce((n,d)=>n+d[m.id],0).toFixed(1));
        const label = count === 1 ? { mood: "Check-in", focus: "Focus minute", breathe: "Breath cycle", journal: "Entry" }[m.id] : m.name;
        return `<button class="card" data-jr-metric="${m.id}" aria-pressed="${m.id === selected}">
          <span class="jr-metric-icon">${ctx.icon(m.icon, 22)}</span>
          <span><strong>${count}</strong>${label}</span>
        </button>`;
      }).join("")}
  </div>
  <div class="jr-layout">
    <section class="card jr-chart">
      <div class="jr-chart-heading"><h2>${metric.title}</h2><span>${period}</span></div>
      ${plot(days, metric, ctx)}
      ${days.some(d => d[selected]) ? `<p class="jr-caption">${selected === "mood" ? "Last check-in each day. " : ""}Select a day to see its activity.</p>` : ""}
    </section>
    ${hasData ? `<section class="card jr-day" aria-label="Daily activity" aria-live="polite">${dayDetail(days, ctx)}</section>`
      : `<section class="card jr-prompt jr-first">
        <span class="eyebrow">${ctx.icon("leaf", 17)} Getting started</span>
        <h2>Your days, at a glance</h2>
        <p>As you check in, write or finish a session, a timeline of your day will appear here.</p>
        ${sprig}
      </section>`}
  </div>`;
}

function insightsPage(ctx) {
  return `<div class="jr-root"><header class="jr-head"><h1>Insights</h1>
    <div class="jr-range" role="group" aria-label="Date range">
      ${[7, 30].map(n => `<button data-jr-days="${n}" aria-pressed="${windowDays === n}">${n} days</button>`).join("")}
    </div>
  </header>
  <div class="jr-insights">${insightBody(ctx, collectDays(ctx))}</div></div>`;
}

function mountInsights(root, ctx) {
  const find = selector => root.querySelector(selector);
  let days = collectDays(ctx);
  function revealDay() {
    const label = find('.jr-plot [aria-pressed="true"]');
    const scroll = find(".jr-plot-scroll");
    if (label && scroll && scroll.scrollWidth > scroll.clientWidth) {
      scroll.scrollLeft = label.offsetLeft - (scroll.clientWidth - label.offsetWidth) / 2;
    }
  }
  revealDay();
  function selectDay(i, focus) {
    if (!days[i]) return;
    selectedDate = days[i].key;
    root.querySelectorAll("[data-jr-day]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.jrDay) === i)));
    const panel = find(".jr-day");
    if (panel) panel.innerHTML = dayDetail(days, ctx);
    if (focus) find(focus)?.focus({ preventScroll: true });
    revealDay();
  }
  root.addEventListener("keydown", event => {
    const bar = event.target.closest("[data-jr-day]");
    if (!bar) return;
    const index = Number(bar.dataset.jrDay);
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: days.length - 1 }[event.key];
    if (next == null) return;
    event.preventDefault();
    selectDay(next, `[data-jr-day="${next}"]`);
  });
  root.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const { jrMetric, jrDays, jrDay, jrStep, jrMood, jrStart } = button.dataset;
    if (jrDay != null) return selectDay(Number(jrDay));
    if (jrStep) return selectDay(days.findIndex(d => d.key === selectedDate) + Number(jrStep), `[data-jr-step="${jrStep}"]`);
    if (jrStart != null) return selected === "journal" ? compose(ctx) : ctx.go(selected);
    if (jrMetric) selected = jrMetric;
    else if (jrDays) {
      windowDays = Number(jrDays);
      root.querySelectorAll("[data-jr-days]").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    } else if (jrMood != null) {
      ctx.logMood(Number(jrMood));
      ctx.toast("Check-in saved");
    } else return;
    selectedDate = "";
    days = collectDays(ctx);
    find(".jr-insights").innerHTML = insightBody(ctx, days);
    if (jrMetric) find(`[data-jr-metric="${selected}"]`).focus({ preventScroll: true });
    revealDay();
  });
}

export function journalView(route, ctx) {
  return route === "journal" ? journalPage(ctx) : insightsPage(ctx);
}

export function mountJournal(route, ctx) {
  const root = document.querySelector("#view .jr-root");
  if (route === "journal") mountArchive(root, ctx);
  else mountInsights(root, ctx);
}
