import { defaults, prefix, snapshot, readBackup } from './data.js';

function downloadBackup({state,dayKey}){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(state),null,2)],{type:'application/json'}));
  link.download='brainful-'+dayKey()+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
function replaceData(ctx,next){
  const {state,openDialog,closeDialog,render,toast}=ctx;
  const dialog=openDialog(`<h2>${next?'Restore this backup?':'Reset Brainful?'}</h2>
    <p class="pref-info">${next?'This backup includes '+next.journal.length+' journal entries and '+next.mood.length+' check-ins. Restoring it replaces all Brainful data in this browser.':'This will permanently remove all Brainful entries, moods, tasks, sessions, and preferences in this browser.'} Any running timer will stop.</p>
    <div class="pref-actions"><button class="btn secondary" id="keep">Cancel</button><button class="btn" id="replace">${next?'Restore backup':'Erase all data'}</button></div>`);
  dialog.querySelector('#keep').onclick=()=>preferences(ctx);
  dialog.querySelector('#replace').onclick=()=>{
    const incoming=next||defaults('');
    const original=new Map();
    try{
      for(const [k,v] of Object.entries(incoming)){
        const key=prefix+k;
        original.set(key,localStorage.getItem(key));
        localStorage.setItem(key,JSON.stringify(v));
      }
      Object.assign(state,incoming);
      closeDialog();render();toast(next?'Backup restored':'Data cleared');
    }catch{
      for(const [key,v] of original) {
        try{if(v===null)localStorage.removeItem(key);else localStorage.setItem(key,v);}catch{}
      }
      dialog.querySelector('p').textContent='The browser could not save this change. Check the available space.';
    }
  };
}
export function preferences(ctx){
  const {state,esc,icon,save,applyTheme,render,openDialog}=ctx;
  const s=state.settings;
  const palette={jade:'#52785e',teal:'#348c87',sand:'#c1834c',sky:'#5684aa',rose:'#ad6777'};
  const dialog=openDialog(`<div class="eyebrow">${icon('sliders',16)} Preferences</div><h2>Your space</h2>
  <label class="pref-row">First name<input type="text" id="name" maxlength="22" value="${esc(s.name)}" placeholder="Optional" autocomplete="off"></label>
  <div class="pref-row">Accent color<div class="swatches">${Object.entries(palette).map(([key,c])=>`<button title="${key}" data-color="${key}" aria-label="${key}" aria-pressed="${s.accent===key}" style="--swatch:${c}"></button>`).join('')}</div></div>
  <label class="pref-row">Dark mode<input type="checkbox" id="dark" ${s.theme==='dark'?'checked':''}></label>
  <label class="pref-row">Reduce motion<input type="checkbox" id="reduce" ${s.reduce?'checked':''}></label>
  <div class="pref-row">Your data</div>
  <p class="pref-info">Entries and sessions stay in this browser. Export a backup before clearing browser data or switching devices. The file contains your journal in plain text.</p>
  <div class="pref-actions">
    <button class="btn secondary" id="export">${icon('download',15)} Export</button>
    <button class="btn secondary" id="import">${icon('upload',15)} Restore</button>
    <input id="file" type="file" accept=".json" hidden>
    <button class="danger" id="erase">Reset data</button>
  </div><p role="alert" class="pref-info" id="pref-error"></p>
  <button class="btn" id="pref-done">Done ${icon('check',16)}</button>`);
  const get=key=>dialog.querySelector('#'+key);
  const change=()=>{save('settings');applyTheme();};
  get('name').oninput=e=>{s.name=e.target.value;change();};
  get('dark').onchange=e=>{s.theme=e.target.checked?'dark':'light';change();};
  get('reduce').onchange=e=>{s.reduce=e.target.checked;change();};
  dialog.querySelectorAll('[data-color]').forEach(btn=>btn.onclick=()=>{
    s.accent=btn.dataset.color;
    dialog.querySelectorAll('[data-color]').forEach(el=>el.setAttribute('aria-pressed',String(el===btn)));
    change();
  });
  get('export').onclick=()=>downloadBackup(ctx);
  get('erase').onclick=()=>replaceData(ctx,null);
  get('import').onclick=()=>get('file').click();
  get('file').onchange=async e=>{
    const [file]=e.target.files;
    if(!file)return;
    try{
      if(file.size>10000000)throw Error();
      const data=readBackup(JSON.parse(await file.text()));
      if(dialog.open&&get('file')===e.target)replaceData(ctx,data);
    }catch{get('pref-error').textContent='Choose a valid Brainful JSON backup under 10 MB.';}
  };
  get('pref-done').onclick=ctx.closeDialog;
  dialog.addEventListener('close',render,{once:true});
}
