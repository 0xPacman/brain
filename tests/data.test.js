import test from 'node:test';
import assert from 'node:assert/strict';
import {week,dayKey,daily,defaults,esc,readBackup,snapshot} from '../public/data.js';
test('weeks roll over a year boundary in local time',()=>{
 const keys=week(defaults(''),new Date(2027,0,1)).map(d=>d.key);
 assert.equal(keys.length,7);
 assert.equal(keys[0],'2026-12-28');
 assert.equal(keys.at(-1),'2027-01-03');
});
test('an untouched day has no mood; a rough check-in has value zero',()=>{
 const state=defaults('');
 assert.equal(daily(state).latest,undefined);
 const t=Date.now(),d=dayKey(t);
 state.mood.push({v:0,d,t},{v:4,d,t:t-100});
 state.focus.push({d,t,mins:15},{d,t,mins:30});
 state.breathe.push({d,t,cycles:2,pattern:'box'});
 state.journal.push({id:'a',body:'A thought',t,mood:0});
 const now=daily(state);
 assert.equal(now.latest.v,0);
 assert.equal(now.count,3);
 assert.equal(now.mins,45);
 assert.deepEqual(readBackup(snapshot(state)),state);
});
test('reject partial backups and invalid values before writing storage',()=>{
 assert.throws(()=>readBackup({}));
 const data=defaults('');
 data.tasks=[{text:[],done:false,id:0}];
 assert.throws(()=>readBackup(snapshot(data)));
 assert.equal(esc('<b>&"'),'&lt;b&gt;&amp;&quot;');
});
test('restoring a snapshot never starts an old timer',()=>{
 const state=defaults('Akira');
 state.timer={end:Date.now()+60000};
 assert.equal(readBackup(snapshot(state)).timer,null);
});
test('backups keep current preferences and omit retired feature data',()=>{
 const state=defaults('Alex');
 state.settings.theme='dark';
 state.settings.reduce=true;
 state.journal.push({id:'a',body:'My journal entry',t:Date.now()});
 const olderSettings={...state.settings,obsoleteLinks:['example']};
 const exported=snapshot({...state,settings:olderSettings});
 assert.deepEqual(exported.data,state);
 exported.data.settings=olderSettings;
 assert.deepEqual(readBackup(exported),state);
});
