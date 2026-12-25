import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {homeLayoutOrder,moveHomeWidget,toggleHomeWidget,setHomeOrder,renderHomeBlocks,HOME_WIDGETS} from '../home-layout.js';
import {weeklyMuscles,weekStart} from '../weekly-muscles.js';
import {cleanPlan,dialFromPoint,pointAt,toDial,fromDial,clock,lastNights,sleepCardHtml,DIAL_SPAN} from '../sleep-card.js';
import {validateHealthExtras,mergeSleepNights} from '../health-connect.js';

test('v3.31: Home blocks follow the saved order and hidden list', ()=>{
 assert.equal(homeLayoutOrder(null).length,HOME_WIDGETS.length);
 let l=toggleHomeWidget(null,'rings');
 l=moveHomeWidget(l,'hydration',-1);
 const order=homeLayoutOrder(l);
 assert.ok(order.indexOf('hydration')<order.indexOf('tasks'));
 const html=renderHomeBlocks({rings:'R',protein:'P',steps:'S',tasks:'T',hydration:'H'},l);
 assert.ok(!html.includes('R'),'hidden rings');
 assert.match(html,/<div class="metric-grid">PS<\/div>/,'tiles side by side share one grid');
 const dragged=setHomeOrder(l,['tasks','bogus','tasks','rings']);
 assert.equal(homeLayoutOrder(dragged)[0],'tasks');
 assert.ok(!homeLayoutOrder(dragged).includes('bogus'));
});

test('v3.31: Muscles this week counts done sets since Monday', ()=>{
 assert.equal(weekStart('2026-12-24'),'2026-12-21');
 const r=weeklyMuscles([
  {date:'2026-12-22',exercises:[{name:'Leg Press',sets:[{done:true},{done:true}]},{name:'Bench Press',sets:[{done:false}]}]},
  {date:'2026-12-18',exercises:[{name:'Lat Pulldown',sets:[{done:true}]}]}
 ],'2026-12-24');
 const g=Object.fromEntries(r.groups.map(x=>[x.id,x]));
 assert.equal(r.sessions,1);
 assert.equal(g.legs.sets,2);assert.deepEqual(g.legs.days,['Tue']);
 assert.equal(g.chest.sets,0,'unticked sets do not count');
 assert.equal(g.back.sets,0,'last week does not count');
});

test('v3.31: sleep dial maps times and keeps at least 3 hours', ()=>{
 assert.equal(toDial(20*60),0);assert.equal(toDial(10*60),DIAL_SPAN);
 assert.equal(fromDial(toDial(23*60+15)),23*60+15);
 const end=pointAt(DIAL_SPAN),start=pointAt(0);
 assert.equal(dialFromPoint(end.x,end.y),DIAL_SPAN);assert.equal(dialFromPoint(start.x,start.y),0);
 const p=cleanPlan({bed:6*60,wake:7*60});
 assert.ok(toDial(p.wake)-toDial(p.bed)>=180);
 assert.equal(clock(25*60),'01:00');
 const html=sleepCardHtml({plan:null,nights:[{date:'2026-12-24',minutes:435}],day:'2026-12-24'});
 assert.match(html,/Last night 7h 15m/);
 assert.match(html,/23:00 → 07:00/);
 assert.equal(lastNights([],'2026-12-24').length,7);
});

test('v3.31: Health Connect sleep keeps the longest session per wake-up day', ()=>{
 const t=d=>new Date(d).getTime();
 const x=validateHealthExtras({sleep:[{start:t('2026-12-23T23:30:00'),end:t('2026-12-24T07:00:00'),app:'com.sec.android.app.shealth'},{start:t('2026-12-24T14:00:00'),end:t('2026-12-24T14:40:00')},{start:5,end:4}]});
 assert.equal(x.sleep.length,2);
 const nights=mergeSleepNights([{date:'2026-12-24',minutes:300,source:'manual'},{date:'2026-12-20',minutes:400,source:'manual'}],x.sleep);
 assert.equal(nights.find(n=>n.date==='2026-12-24').minutes,450);
 assert.equal(nights.find(n=>n.date==='2026-12-20').minutes,400);
});

test('v3.31: app wiring', async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const kt=await readFile(new URL('../android-health-connect/RecompHealthPlugin.kt',import.meta.url),'utf8');
 const py=await readFile(new URL('../scripts/integrate-android-native.py',import.meta.url),'utf8');
 assert.match(app,/hydration:waterBottleHtml\(w,waterAmount\)/);
 assert.match(app,/\$\{renderHomeBlocks\(blocks,state\.preferences\?\.homeLayout\)\}/);
 assert.match(app,/'open-steps','Tap for your week'/);
 assert.match(app,/afterNext:weeklyMusclesHtml\(state\.workoutHistory,today\(\)\)/);
 assert.match(app,/sleep:sleepCardHtml\(/);
 assert.match(kt,/SleepSessionRecord::class/);
 assert.match(py,/android\.permission\.health\.READ_SLEEP/);
});

test('v3.31.1: quiet Health Connect sync on open and resume, rationale lists every data type', async()=>{
 const app=await readFile(new URL('../app.js',import.meta.url),'utf8');
 const java=await readFile(new URL('../android-src/PermissionsRationaleActivity.java',import.meta.url),'utf8');
 const sw=await readFile(new URL('../sw.js',import.meta.url),'utf8');
 assert.match(app,/async function quietHealthSync\(\)/);
 assert.match(app,/Date\.now\(\)-lastQuietHealthSync<15\*60e3/);
 assert.match(app,/if\(!typed&&!empty\)state\.activity=mergeDailyActivity/,'typed steps are never overwritten quietly');
 assert.match(app,/if\(document\.visibilityState==='visible'\)void quietHealthSync\(\)/);
 for(const word of ['Steps and active calories','Weight','Heart rate','Workouts recorded by other apps','Sleep sessions'])assert.ok(java.includes(word),word);
 assert.match(sw,/'\.\/android-safe-area\.css'/);
});
