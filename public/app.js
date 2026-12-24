import { dayKey,defaults,prefix,esc,prompts,uid,readSettings } from './data.js';
import { face,icon,moods } from './ui.js';
import { mountRadio } from './radio.js';
import { home,mountHome } from './home.js';
import { practice,mountPractice,tickPractice,activeSession } from './practice.js';
import { journalView,mountJournal } from './journal.js';
import { preferences } from './preferences.js';

const $ = s=>document.querySelector(s);
const state=defaults('');
for(const k of Object.keys(state)){
  try {
    const value=JSON.parse(localStorage.getItem(prefix+k));
    if(value==null)continue;
    if(k==='settings')state.settings=readSettings(value,state.settings.name);
    else if(Array.isArray(state[k]) ? Array.isArray(value) : k!=='goal'||typeof value==='string')state[k]=value;
  } catch { /* Storage can be disabled, even in a regular window. */ }
}
let timeout;
function toast(message,undo){
  const t=$('#toast');
  clearTimeout(timeout);
  t.replaceChildren(document.createTextNode(message));
  if(undo){
    const button=document.createElement('button');
    button.innerText='Undo';
    button.onclick=()=>{t.classList.remove('visible');undo();};
    t.append(button);
  }
  t.classList.add('visible');
  timeout=setTimeout(()=>t.classList.remove('visible'),undo?5000:3200);
}
let storageWarning=false;
function save(key){
  try{localStorage.setItem(prefix+key,JSON.stringify(state[key])); return true;}
  catch {storageWarning=true;$('#private').textContent='Storage unavailable. Changes are in memory only.';toast('Changes are only saved in this tab');return false;}
}
function logMood(v){state.mood.unshift({v,d:dayKey(),t:Date.now()});save('mood');}
const dialog=$('#dialog');
function closeDialog(){if(dialog.open)dialog.close();}
function openDialog(html){
  dialog.innerHTML='<button type="button" class="icon-btn close" aria-label="Close dialog">'+icon('x',18)+'</button>'+html;
  dialog.querySelector('.close').onclick=closeDialog;
  const heading=dialog.querySelector('h2');
  dialog.setAttribute('aria-label',heading?.textContent||'Brainful');
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  return dialog;
}
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const {left,right,top,bottom}=dialog.getBoundingClientRect();
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)closeDialog();
});

const ctx={state,dayKey,esc,prompts,uid,face,icon,moods,toast,save,logMood,render,go,openDialog,closeDialog,applyTheme};
const radio=mountRadio(ctx);
const pages=[
  ['home','home','Today'],['breathe','wind','Breathe'],['focus','target','Focus'],['journal','book','Journal'],['insights','chart','Insights']
];
function route(){
  const key=location.hash.replace(/^#\/?/,'').split('/')[0];
  return key==='reflect'?'journal':pages.some(([id])=>id===key)?key:'home';
}
function go(id){location.hash=id==='home'?'/':'/'+id;}
function applyTheme(){
  const {theme,accent,reduce}=state.settings;
  document.body.classList.toggle('dark',theme==='dark');
  document.body.classList.toggle('reduce',!!reduce);
  document.body.dataset.accent=accent;
  $('meta[name="theme-color"]').content=theme==='dark'?'#192420':'#faf9f4';
  const initial=String(state.settings.name||'').trim().slice(0,1).toUpperCase();
  $('#utilities').innerHTML=`<button class="icon-btn" aria-label="Switch to ${theme==='dark'?'light':'dark'} mode" title="Change theme" data-action="theme">${icon(theme==='dark'?'sun':'moon',21)}</button>
  <div class="radio-controls">
    <button class="icon-btn radio-button" aria-label="Radio" aria-haspopup="dialog" data-action="radio">${icon('radio',21)}<span>Radio</span></button>
    <button class="icon-btn radio-stop" hidden aria-label="Stop radio" title="Stop radio" data-action="stop-radio">${icon('stop',15)}</button>
  </div>
  <button class="icon-btn" data-action="settings" aria-label="Settings" title="Settings">${icon('settings',22)}</button>
  <button class="profile" data-action="settings" title="Profile" aria-label="Edit profile">${esc(initial)||icon('leaf')}</button>`;
  radio.paint();
}
function paintSession(){
  const info=activeSession(ctx), banner=$('#session'),current=route();
  const title=pages.find(([id])=>id===current)[2];
  document.title=(info?info.time+' · ':'')+'Brainful · '+title;
  banner.hidden=!info||current===info.route;
  if(!banner.hidden){
    const newLabel=info.label+' · '+info.time;
    if(banner.dataset.route!==info.route||!banner.firstChild){
      banner.innerHTML=`<a href="#/${info.route}">${icon(info.route==='focus'?'target':'wind',16)}<span></span> ${icon('arrow',16)}</a>`;
      banner.dataset.route=info.route;
    }
    if(banner.querySelector('span').textContent!==newLabel)banner.querySelector('span').textContent=newLabel;
  }
}
let renderedDate;
function render(){
  const id=route();
  renderedDate=dayKey();
  $('#nav').innerHTML=pages.map(([key,symbol,name])=>`<a href="#/${key==='home'?'':key}" ${id===key?'aria-current="page"':''}>${icon(symbol,18)}<span>${name}</span></a>`).join('');
  const view=$('#view');
  if(id==='home'){view.innerHTML=home(ctx);mountHome(ctx);}
  else if(id==='breathe'||id==='focus'){view.innerHTML=practice(id,ctx);mountPractice(id,ctx);}
  else {view.innerHTML=journalView(id,ctx);mountJournal(id,ctx);}
  applyTheme();paintSession();
  if(!storageWarning)$('#private').innerHTML=icon('lock',14)+' Saved in this browser only';
}
function navigate(){
  if(location.hash==='#view') {
    $('#view').focus();
    return;
  }
  closeDialog();
  render();
  window.scrollTo(0,0);
  $('#view').focus({preventScroll:true});
  if(location.hash==='#/settings') preferences(ctx);
}
$('.skip').addEventListener('click',e=>{e.preventDefault();$('#view').focus();});
window.addEventListener('hashchange',navigate);
document.addEventListener('click',e=>{
  switch(e.target.closest('[data-action]')?.dataset.action){
    case 'theme':state.settings.theme=state.settings.theme==='dark'?'light':'dark';save('settings');applyTheme();break;
    case 'settings':preferences(ctx);break;
    case 'radio':radio.open();break;
    case 'stop-radio':radio.stop();break;
  }
});
window.addEventListener('storage',e=>{
  if(!e.key?.startsWith(prefix))return;
  const key=e.key.slice(prefix.length);
  if(!Object.hasOwn(state,key))return;
  try{
    const value=e.newValue===null?defaults('')[key]:JSON.parse(e.newValue);
    state[key]=key==='settings'?readSettings(value):value;
    if(!dialog.open && !document.activeElement?.matches('input,textarea'))render();
  }catch{}
});
function tick(){
  const done=tickPractice(ctx);
  if((done||renderedDate!==dayKey())&&['home','insights'].includes(route())&&!dialog.open)render();
  paintSession();
}
tickPractice(ctx);
navigate();
setInterval(tick,500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
