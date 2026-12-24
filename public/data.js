export const prefix = 'brainful.v2.';
export const dayKey = (ts = Date.now()) => {
  const d = new Date(ts);
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>(''+n).padStart(2,'0')).join('-');
};
export const uid = () => crypto.randomUUID();
export const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const prompts = [
  'What made you smile today, even for a moment?',
  'What would you like to make more time for?',
  'What is one small thing that went right today?',
  'What are you ready to leave behind today?',
  'What gave you energy today?',
  'What would a slower day look like for you?',
  'What felt easier this week than last week?',
  'What’s taking up the most space in your mind?',
  'Who made your day a little lighter?',
  'What would you tell a friend who felt this way?',
  'What do you want to remember about today?',
  'What’s one thing you can do for yourself tomorrow?'
];
export const defaults = name => ({
  settings:{name,accent:'jade',theme:'light',reduce:false},
  mood:[],journal:[],focus:[],breathe:[],tasks:[],goal:'',draft:null,timer:null
});
const text = s => typeof s === 'string';
// Older backups can contain preferences for features that no longer exist.
export function readSettings(value,name=''){
  const settings=defaults(name).settings;
  for(const key of Object.keys(settings)){
    if(typeof value?.[key]===typeof settings[key])settings[key]=value[key];
  }
  return settings;
}
const validTime = t => Number.isFinite(t) && !Number.isNaN(new Date(t).getTime());
const mood = n => Number.isInteger(n) && n>=0 && n<5;
const dated = r=>text(r.d)&&validTime(r.t);
const id = n=>text(n)||Number.isSafeInteger(n);
const predicates = {
  mood:r=>dated(r)&&mood(r.v),
  journal:r=>id(r.id)&&validTime(r.t)&&text(r.body)&&(r.mood==null||mood(r.mood))&&(r.prompt==null||text(r.prompt)),
  focus:r=>dated(r)&&Number.isFinite(r.mins)&&r.mins>=0,
  breathe:r=>dated(r)&&Number.isFinite(r.cycles)&&r.cycles>=0&&text(r.pattern),
  tasks:r=>id(r.id)&&text(r.text)&&typeof r.done==='boolean'
};
export function readBackup(input){
  if(!input||input.app!=='brainful'||input.version!==3||!input.data) throw Error('Please select a Brainful backup.');
  const data = input.data;
  const clean = defaults('');
  for (const [k,fn] of Object.entries(predicates)) {
    if(!Array.isArray(data[k]) || !data[k].every(r=>r && fn(r))) throw Error('The backup has invalid '+k+' data.');
    clean[k]=data[k];
  }
  if(!text(data.goal)||!text(data.settings?.name)) throw Error('Missing preferences.');
  clean.goal=data.goal;
  clean.settings=readSettings(data.settings);
  if(data.draft && text(data.draft.body) && (data.draft.prompt==null || text(data.draft.prompt))) clean.draft=data.draft;
  return clean;
}
export function snapshot(state){
  return {app:'brainful', version:3, createdAt:new Date().toISOString(),data:{...state,settings:readSettings(state.settings),timer:null}};
}
export function daily(state,d=dayKey()){
  const onDay = e=>e.d===d;
  const cycles=state.breathe.filter(onDay).reduce((a,r)=>a+r.cycles,0);
  const mins=state.focus.filter(onDay).reduce((a,r)=>a+r.mins,0);
  const entries=state.journal.filter(r=>dayKey(r.t)===d).length;
  const latest=state.mood.filter(onDay).sort((a,b)=>b.t-a.t)[0];
  return {cycles,mins,entries,latest,count:[cycles,mins,entries].filter(Boolean).length};
}
export function week(state,date=new Date()) {
  const base=new Date(date);
  base.setHours(12,0,0,0);
  base.setDate(base.getDate() - ((date.getDay()+6)%7));
  return Array.from({length:7},(_,i)=>{
    const dt=new Date(base);
    dt.setDate(dt.getDate()+i);
    const key=dayKey(dt);
    return {dt,key,...daily(state,key)};
  });
}
