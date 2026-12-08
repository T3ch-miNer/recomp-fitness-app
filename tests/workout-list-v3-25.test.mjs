import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planMethod,planFocusIds,matchesPlan,lastDoneText,renderWorkoutList} from '../workout-list.js';
import {FTS_WORKOUTS} from '../fts-workouts.js';

const item=(name,group='',notes='')=>['id-'+name,name,3,10,0,0,[],[],notes,'','reps','',group];
const plan=(id,name,subtitle,items)=>({id,name,subtitle,items});

test('the method comes from the A/B/C groups first, then the notes',()=>{
 assert.equal(planMethod(plan(1,'x','',[item('a','A'),item('b','A'),item('c','A','finish with a circuit')])),'Giant sets');
 assert.equal(planMethod(plan(1,'x','',[item('a','A'),item('b','A')])),'Supersets');
 assert.equal(planMethod(plan(1,'x','',[item('a','','4 rounds as a circuit')])),'Circuit');
 assert.equal(planMethod(plan(1,'x','',[item('a','','do these as chain sets')])),'Chain sets');
 assert.equal(planMethod(plan(1,'x','',[item('a'),item('b')])),'Straight sets');
 const leg=FTS_WORKOUTS.find(p=>/Leg Day/.test(p.name));
 assert.equal(planMethod(leg),'Giant sets','Leg Day is a giant-set day even though a note mentions a circuit');
});

test('search matches plan names, exercises and method; filters use the body part',()=>{
 const p=plan('2','Workout 2 · C+B','FTS · Chest and back',[item('Bench Press','A'),item('Cable Rows','A')]);
 assert.ok(matchesPlan(p,{query:'bench'}));
 assert.ok(matchesPlan(p,{query:'c+b supersets'}));
 assert.ok(!matchesPlan(p,{query:'squat'}));
 assert.deepEqual(planFocusIds(p),['chest-back']);
 assert.ok(matchesPlan(p,{filter:'chest-back'}));assert.ok(!matchesPlan(p,{filter:'legs'}));
});

test('last done reads naturally',()=>{
 const p={id:'7',name:'P'};const now=new Date(2026,11,8,12).getTime();
 assert.equal(lastDoneText(p,[],now),'Not done yet');
 assert.equal(lastDoneText(p,[{templateId:'7',date:'2026-12-08'}],now),'Done today');
 assert.equal(lastDoneText(p,[{templateId:'7',date:'2026-12-07'}],now),'Last done yesterday');
 assert.equal(lastDoneText(p,[{templateId:'7',date:'2026-12-03'}],now),'Last done 5 days ago');
});

test('Up next shows the due plan, or the one in progress, and every row shows its method',()=>{
 const plans=[plan('a','Workout 1 · Leg Day','FTS · Legs',[item('Leg Press','A'),item('RDL','A'),item('Wall Sit','A')]),plan('b','Workout 2 · Push','FTS · Chest',[item('Bench')])];
 const html=renderWorkoutList({plans});
 assert.match(html,/Up next<\/span>\s*<h2 class="wl-next-title">Workout 1 · Leg Day/);
 assert.equal((html.match(/class="wl-method/g)||[]).length,2);
 assert.match(html,/Giant sets/);assert.match(html,/Straight sets/);
 const live=renderWorkoutList({plans,session:{templateId:'b'}});
 assert.match(live,/In progress<\/span>\s*<h2 class="wl-next-title">Workout 2 · Push/);
 assert.match(live,/data-action="resume-workout"/);
 const open=renderWorkoutList({plans,expandedId:'b'});
 assert.match(open,/aria-expanded="true"/);assert.match(open,/Edit plan/);
 const filtered=renderWorkoutList({plans,query:'zzz'});
 assert.match(filtered,/<p class="wl-none small muted" >/,'the no-match line shows');
});

test('the app keeps the bottom nav and floating + Workout, and wires search, filter and expand',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/renderWorkoutList\(\{plans:/);
 assert.match(app,/case 'plan-expand'/);assert.match(app,/case 'plan-filter'/);
 assert.match(app,/\[data-plan-search\]/);
 assert.match(app,/plan-fab-cluster history-action-cluster/);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/workout-list\.js/);
});
