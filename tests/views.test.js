import {test} from 'node:test';
import assert from 'node:assert/strict';
import {home} from '../public/home.js';
import {practice,activeSession} from '../public/practice.js';
import {journalView} from '../public/journal.js';
import {moods,face,icon} from '../public/ui.js';
import {radioMenu} from '../public/radio.js';
import {dayKey,defaults,esc,prompts} from '../public/data.js';

const state=defaults('A & B');
const ctx={state,dayKey,esc,prompts,icon,moods,face};
test('all five pages render without fabricated activity',()=>{
  assert.match(home(ctx),/A &amp; B/);
  assert.match(home(ctx),/0 of 3 completed/);
  assert.match(practice('breathe',ctx),/4-7-8 breathing/);
  assert.match(practice('focus',ctx),/25:00/);
  assert.match(journalView('journal',ctx),/Your first page/);
  assert.match(journalView('insights',ctx),/Getting started/);
});
test('one saved entry counts toward the weekly summary',()=>{
  state.journal.push({id:'a',body:'<script>',t:Date.now(),mood:0});
  assert.match(home(ctx),/1 of 3 completed/);
  assert.match(journalView('journal',ctx),/&lt;script&gt;/);
  assert.match(journalView('insights',ctx),/1<\/strong>Entry/);
});
test('paused session has an exact countdown',()=>{
  state.timer={mode:'focus',route:'focus',left:81000,end:null};
  assert.deepEqual(activeSession(ctx),{label:'Focus paused',route:'focus',time:'01:21'});
});
test('radio offers in-app controls without navigation or preloading audio',()=>{
  const menu=radioMenu();
  assert.deepEqual([...menu.matchAll(/data-station="([^"]+)"/g)].map(match=>match[1]),['mix','rain','ocean','birds']);
  assert.match(menu,/id="radio-volume"/);
  assert.match(menu,/id="radio-timer"/);
  assert.doesNotMatch(menu,/href=|src=|<iframe|<script|<form/i);
});
