import { daily,week } from './data.js';
import { compose } from './journal.js';

const cards = [
  ['breathe','Breathe','wind','Guided breathing','cycles','cycle'],
  ['focus','Focus','target','Focus timer','mins','min'],
  ['journal','Journal','book','Guided reflection','entries','entry']
];
let offset=0;
const datePrompt = list=>{
  const d=new Date();
  return list[(Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)+offset)%list.length];
};
export function home(ctx){
  const {state,dayKey,icon,esc,moods,face,prompts}=ctx;
  const now = new Date(), d = dayKey(), today=daily(state,d), name=state.settings.name?.trim();
  const greeting=now.getHours()<5?'Good evening':now.getHours()<12?'Good morning':now.getHours()<18?'Good afternoon':'Good evening';
  const datestring=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
  const days=week(state,now);
  const current=today.latest?.v;
  return `<div class="today">
    <section class="vista" aria-labelledby="hello">
      <div class="greeting">
        <div class="date-line">${icon(now.getHours()>=19?'moon':'sunrise',21)} ${datestring}</div>
        <h1 id="hello">${greeting}${name?', <em>'+esc(name)+'</em>':''}</h1>
        <div class="question">How are you feeling today?${today.latest?`<button data-action="note">Add a note ${icon('edit',14)}</button>`:''}</div>
        <div class="feelings" role="group" aria-label="Check in with your mood">
          ${moods.map((m,i)=>`<button data-feel="${i}" aria-pressed="${i===current}">${face(i,46)}<span>${m}</span></button>`).join('')}
        </div>
      </div>
    </section>
    <section aria-labelledby="practices" class="paths">
      <div class="line-title"><h2 id="practices">Daily practices</h2>
        <div class="completion">${[1,2,3].map(i=>`<i class="${i<=today.count?'filled':''}"></i>`).join('')} <span>${today.count} of 3 completed</span></div>
      </div>
      <div class="paths-grid">
        ${cards.map(([id,title,symbol,subtitle,key])=>`<a class="path path-${id}" href="#/${id}">
          <div class="art" aria-hidden="true"></div>
          <span class="symbol">${icon(symbol,23)}</span>
          <strong>${title}</strong>
          <span class="path-label">${subtitle}</span>
          <span class="path-link">${today[key]?`${icon('check',16)} Done today`:`${id==='journal'?(state.draft?'Resume draft':'Write an entry'):id==='focus'?'Start focusing':'Take a breath'}`} ${icon('arrow',17)}</span>
        </a>`).join('')}
      </div>
    </section>
    <div class="home-lower">
      <section class="card rhythm">
        <div class="line-title"><h2>This week</h2><a href="#/insights" class="sub-link">View insights ${icon('arrow',16)}</a></div>
        <div class="days">${days.map(({dt,key,latest,count})=>`<button data-date="${key}" ${key>d?'disabled':''} class="${key===d?'is-today':''}" title="${dt.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}">
          <span>${dt.toLocaleDateString('en-US',{weekday:'short'})}</span>
          <b>${latest?face(latest.v,36):dt.getDate()}</b>
          <i class="${count?'has-data':''}"></i></button>`).join('')}</div>
      </section>
      <section class="card reflection">
        <div class="line-title"><span class="eyebrow">${icon('spark',17)} Daily prompt</span><button class="icon-btn" data-action="shuffle" title="Another prompt" aria-label="Another prompt">${icon('shuffle',18)}</button></div>
        <h2 id="question" aria-live="polite">${esc(datePrompt(prompts))}</h2>
        <button class="sub-link" data-action="respond">${icon('pen',17)} Write a reflection ${icon('arrow',16)}</button>
      </section>
    </div>
  </div>`;
}
export function mountHome(ctx) {
  const {state,logMood,render,toast,icon,face,esc,moods,prompts,openDialog,closeDialog,dayKey}=ctx;
  document.querySelectorAll('[data-feel]').forEach(button=>button.onclick=()=>{
    const v=Number(button.dataset.feel);
    if(daily(state).latest?.v===v){compose(ctx,{mood:v});return;}
    logMood(v);
    render();
    document.querySelector('[data-feel="'+v+'"]')?.focus({preventScroll:true});
    toast('Mood saved · '+moods[v],()=>{state.mood.shift();ctx.save('mood');render();});
  });
  document.querySelector('[data-action="note"]')?.addEventListener('click',()=>compose(ctx,{mood:daily(state).latest?.v}));
  document.querySelector('[data-action="respond"]').onclick=()=>compose(ctx,{prompt:datePrompt(prompts),mood:daily(state).latest?.v});
  document.querySelector('[data-action="shuffle"]').onclick=()=>{
    offset=(offset+1)%prompts.length;
    document.querySelector('#question').textContent=datePrompt(prompts);
  };
  for(const btn of document.querySelectorAll('[data-date]'))btn.onclick=()=>{
    const d=btn.dataset.date, {latest,mins,cycles,entries}=daily(state,d);
    const stamp=new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
    const dialog=openDialog(`<div class="daily-detail"><div class="eyebrow">${icon('calendar',17)} Daily summary</div><h2>${stamp}</h2>
      <p>${latest?face(latest.v,34)+' '+esc(moods[latest.v]):'No mood recorded'}</p>
      <div class="totals"><span><b>${cycles}</b>Breaths</span><span><b>${mins}</b>Focus min</span><span><b>${entries}</b>Entries</span></div>
      <button class="btn" id="deep">${d===dayKey()?'Write an entry':'View insights'} ${icon('arrow',17)}</button></div>`);
    dialog.querySelector('#deep').onclick=()=>{closeDialog();if(d===dayKey())compose(ctx,{mood:latest?.v});else ctx.go('insights');};
  };
}
