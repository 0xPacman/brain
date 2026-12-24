import { icon } from './ui.js';

// Built-in CC0 recordings start immediately. A live feed is optional.
const stations = [
  {id:'mix', name:'Nature Mix', description:'Rain, birds and waves blended together', symbol:'shuffle', file:'./assets/nature-mix.mp3'},
  {id:'rain', name:'Rainy Day', description:'Rain against a window',source:'myNoise', symbol:'cloud', file:'./assets/rain.mp3', url:'https://rainyday-mynoise.radioca.st/stream'},
  {id:'ocean', name:'Ocean Waves', description:'Surf at Point Reyes',source:'myNoise', symbol:'ocean', file:'./assets/ocean.mp3', url:'https://oceanwaves-mynoise.radioca.st/autodj'},
  {id:'birds', name:'Birdsong', description:'Dawn chorus',source:'Birdsong.fm', symbol:'leaf', file:'./assets/birds.mp3', url:'https://a1.radio.co/s5c5da6a36/listen'}
];
const durations=[0,15,30,60];
const active = s=>s.status==='loading'||s.status==='playing';

export function createRadio({makeAudio=()=>new Audio(),onChange=()=>{}}={}){
  let audio=null, timeout, sleep;
  const state={station:'rain',status:'idle',volume:.25,minutes:0,stopAt:null,live:false,fallback:false};
  const getState=()=>({...state});
  const publish=()=>onChange(getState());
  // Match the surf recording to the other field recordings (about -29 LUFS).
  const level=()=>state.volume*(!state.live&&state.station==='ocean' ? 0.355 : 1);
  function release(){
    clearTimeout(timeout);
    const old=audio;
    audio=null;
    if(!old)return;
    old.pause();
    old.removeAttribute('src');
    old.load();
  }
  function stop(status='idle'){
    clearTimeout(sleep);
    release();
    state.status=status;
    state.stopAt=null;
    publish();
  }
  function schedule(){
    clearTimeout(sleep);
    state.stopAt=null;
    if(!state.minutes||!active(state))return;
    const ms=state.minutes*60000;
    state.stopAt=Date.now()+ms;
    sleep=setTimeout(()=>stop(),ms);
  }
  function play(id,fallback=false){
    const station=stations.find(item=>item.id===id);
    if(!station||(state.live&&!station.url))return;
    release();
    state.station=id;
    state.fallback=fallback;
    state.status='loading';
    if(!state.stopAt)schedule();
    publish();
    try{
      const stream=makeAudio();
      audio=stream;
      const fail=()=>{
        if(audio!==stream)return;
        if(state.live){state.live=false;play(id,true);return;}
        stop('error');
      };
      function buffering(){
        if(stream!==audio)return;
        if(state.status!=='loading'){
          state.status='loading';
          publish();
        }
        clearTimeout(timeout);
        timeout=setTimeout(fail,state.live?8500:12000);
      }
      stream.addEventListener('playing',()=>{
        if(stream!==audio)return;
        clearTimeout(timeout);
        state.status='playing';
        publish();
      });
      stream.addEventListener('waiting',buffering);
      stream.addEventListener('error',fail);
      stream.addEventListener('ended',fail);
      stream.addEventListener('pause',()=>{if(audio===stream)stop();});
      stream.preload='none';
      stream.volume=level();
      stream.loop=!state.live;
      stream.src=state.live?station.url:station.file;
      buffering();
      return stream.play().catch(fail);
    }catch{stop('error');}
  }
  function setVolume(value){
    if(!Number.isFinite(value))return;
    state.volume=Math.max(0,Math.min(value,1));
    if(audio)audio.volume=level();
    publish();
  }
  function setTimer(minutes){
    if(!durations.includes(minutes))return;
    state.minutes=minutes;
    schedule();
    publish();
  }
  function setLive(enabled){
    if(state.live===enabled)return;
    state.live=enabled;
    state.fallback=false;
    if(enabled&&state.station==='mix')state.station='rain';
    if(active(state))play(state.station);
    else publish();
  }
  return {getState,play,stop:()=>stop(),setVolume,setTimer,setLive};
}

export function radioMenu(){
  return `<section class="radio-menu">
    <div class="eyebrow">${icon('radio',17)} Brainful</div>
    <h2>Nature radio</h2>
    <div class="radio-modes" role="group" aria-label="Audio source">
      <button data-live="false" type="button">Built-in sounds</button>
      <button data-live="true" type="button">Live radio</button>
    </div>
    <div class="stations">${stations.map(({id,name,description,symbol})=>`
      <button type="button" class="station" data-station="${id}" aria-label="Play ${name}">
        <span class="station-symbol">${icon(symbol,23)}</span>
        <span><b>${name}</b><small>${description}</small></span>
        <span class="station-toggle">${icon('play',16)}</span>
      </button>`).join('')}
    </div>
    <div class="radio-volume">
      <label for="radio-volume">Volume</label>
      <input type="range" min="0" max="100" id="radio-volume">
      <output for="radio-volume" id="radio-level"></output>
    </div>
    <div class="radio-sleep"><label for="radio-timer">${icon('moon',16)} Sleep timer</label>
      <select id="radio-timer">${durations.map(n=>`<option value="${n}">${n?n+' min':'Off'}</option>`).join('')}</select>
    </div>
    <p class="radio-status" role="status"></p>
  </section>`;
}

export function mountRadio({openDialog,toast}){
  const radio=createRadio({onChange:s=>{
    paint(s);
    if(s.status==='error'&&!document.querySelector('dialog[open] .radio-menu'))toast('Radio stopped. Try a different station.');
  }});
  function paint(s=radio.getState()){
    const station=stations.find(item=>item.id===s.station);
    const playing=active(s);
    const header=document.querySelector('.radio-controls');
    if(header){
      header.classList.toggle('on-air',playing);
      header.querySelector('.radio-stop').hidden=!playing;
      const btn=header.querySelector('.radio-button');
      btn.title=playing?station.name+' · Radio controls':'Nature radio';
      btn.querySelector('span').textContent=playing?station.name:'Radio';
    }
    const menu=document.querySelector('dialog[open] .radio-menu');
    if(!menu)return;
    for(const choice of menu.querySelectorAll('[data-live]')){
      choice.setAttribute('aria-pressed',String(choice.dataset.live===String(s.live)));
    }
    for(const row of menu.querySelectorAll('[data-station]')){
      const item=stations.find(x=>x.id===row.dataset.station);
      row.hidden=s.live&&!item.url;
      if(row.hidden)continue;
      row.querySelector('small').textContent=s.live?item.source:item.description;
      const selected=item===station&&playing;
      const kind=selected?s.status:'idle';
      if(row.dataset.status===kind)continue;
      row.dataset.status=kind;
      row.setAttribute('aria-label',(selected?'Stop ':'Play ')+item.name);
      row.querySelector('.station-toggle').innerHTML=icon(selected?'stop':'play',16);
    }
    menu.querySelector('#radio-volume').value=Math.round(s.volume*100);
    menu.querySelector('#radio-level').value=Math.round(s.volume*100)+'%';
    menu.querySelector('#radio-timer').value=s.minutes;
    const status=menu.querySelector('.radio-status');
    status.classList.toggle('failed',s.status==='error');
    let msg=s.live?'If a station is offline, its built-in sound will play instead.':'Sounds loop until you stop them or the timer ends.';
    if(s.status==='error')msg=station.name+' is unavailable. Retry or choose another station.';
    if(s.status==='loading')msg='Connecting to '+station.name+'…';
    if(s.status==='playing')msg=station.name+(s.volume?' is playing':' is muted')+(s.stopAt?' until '+new Date(s.stopAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'')+'.';
    if(s.fallback&&s.status==='playing')msg='Live feed unavailable. '+msg+' Using the built-in recording.';
    if(status.textContent!==msg)status.textContent=msg;
  }
  function open(){
    const panel=openDialog(radioMenu());
    panel.querySelectorAll('[data-live]').forEach(button=>button.onclick=()=>radio.setLive(button.dataset.live==='true'));
    panel.querySelectorAll('[data-station]').forEach(row=>row.onclick=()=>{
      const s=radio.getState();
      if(active(s)&&row.dataset.station===s.station)radio.stop();
      else radio.play(row.dataset.station);
    });
    panel.querySelector('#radio-volume').oninput=e=>radio.setVolume(e.target.valueAsNumber/100);
    panel.querySelector('#radio-timer').onchange=e=>radio.setTimer(Number(e.target.value));
    paint();
  }
  window.addEventListener('pagehide',radio.stop);
  document.addEventListener('visibilitychange',()=>{
    const {stopAt}=radio.getState();
    if(stopAt&&Date.now()>=stopAt)radio.stop();
  });
  return {open,paint,stop:radio.stop};
}
