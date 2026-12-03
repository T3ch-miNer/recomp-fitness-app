import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {buildWearState,currentStep,addHeartRate,heartRateSummary,liveHeartRate,createWearSync} from '../wear-bridge.js';

const session=()=>({name:'Workout 29',startedAt:1000,exercises:[
 {name:'Bench Press',ref:'A1',group:'A',unit:'reps',restSeconds:60,sets:[{reps:12,kg:7.5,done:true},{reps:12,kg:7.5,done:false}]},
 {name:'Wall Sit',ref:'A2',group:'A',unit:'seconds',sets:[{reps:40,done:false},{reps:40,done:false}]},
 {name:'Crunches',unit:'reps',sets:[{reps:20,done:false}]}]});

test('the watch gets the next set, its detail and timed length',()=>{
 const st=buildWearState(session(),{steps:4200,stepsGoal:10000,kcal:1500,kcalGoal:2200,protein:90,proteinGoal:150},{now:5000});
 assert.equal(st.workout.done,1);assert.equal(st.workout.total,5);
 assert.equal(st.workout.current.name,'Wall Sit');assert.equal(st.workout.current.timedSeconds,40);
 assert.equal(st.workout.current.progress,'Round 1 of 2');assert.equal(st.workout.current.detail,'40 s');
 assert.deepEqual(st.today,{steps:4200,stepsGoal:10000,kcal:1500,kcalGoal:2200,protein:90,proteinGoal:150});
});

test('ungrouped workouts use the first set not yet done',()=>{
 const s={exercises:[{name:'Row',sets:[{reps:10,kg:20,done:true},{reps:10,kg:20,done:false}]}]};
 assert.deepEqual(currentStep(s),{ex:0,set:1,progress:'Set 2 of 2',ref:''});
 assert.equal(buildWearState(s).workout.current.detail,'10 reps · 20 kg');
});

test('rest and hold timers are sent as absolute end times',()=>{
 const s=session();s.rest={endsAt:65000,paused:false,remainingMs:60000,totalSeconds:60};
 s.hold={ex:1,set:0,endsAt:45000,paused:false,remainingMs:40000,totalSeconds:40};
 const w=buildWearState(s,{}, {now:5000}).workout;
 assert.deepEqual(w.rest,{endsAt:65000,paused:false,remainingSec:60,totalSec:60});
 assert.equal(w.hold.totalSec,40);assert.equal(w.hold.remainingSec,40);
 assert.equal(buildWearState(null).workout,null);
});

test('heart rate is sampled every 5 s and summarised on save',()=>{
 const s=session();
 assert.equal(addHeartRate(s,10,0),false);
 for(let i=0;i<10;i++)addHeartRate(s,120+i,i*2500);
 assert.equal(s.heartRate.samples.length,5);
 const sum=heartRateSummary(s);assert.equal(sum.max,128);assert.equal(sum.samples,5);
 assert.equal(liveHeartRate(s,22500+1000),129);assert.equal(liveHeartRate(s,22500+30000),0);
});

test('sync is silent without the native plugin and skips unchanged snapshots',async()=>{
 assert.equal(createWearSync({plugin:null}).available,false);
 const sent=[];const sync=createWearSync({plugin:{publishState:x=>{sent.push(x);return Promise.resolve();},addListener(){}}});
 sync.publish(()=>({a:1}));await new Promise(r=>setTimeout(r,350));
 sync.publish(()=>({a:1}));await new Promise(r=>setTimeout(r,350));
 assert.equal(sent.length,1);assert.match(sent[0].json,/"a":1/);
});

test('app handles watch actions and native code is wired into the build',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 for(const t of ["case 'complete-set'","case 'hold-start'","case 'hold-stop'","case 'rest-plus'","case 'rest-skip'","m.path==='/recomp/hr'"])assert.ok(app.includes(t),t);
 assert.match(app,/heartRate:heartRateSummary\(s\)/);
 const main=readFileSync(new URL('../android-src/MainActivity.java',import.meta.url),'utf8');
 assert.match(main,/registerPlugin\(RecompWearPlugin\.class\)/);
 const script=readFileSync(new URL('../scripts/integrate-android-native.py',import.meta.url),'utf8');
 assert.match(script,/RecompWearPlugin\.kt/);assert.match(script,/include ':wear'/);assert.match(script,/play-services-wearable/);
 const wf=readFileSync(new URL('../.github/workflows/android-debug-apk.yml',import.meta.url),'utf8');
 assert.match(wf,/:wear:assembleDebug/);assert.match(wf,/recomp-wear-os-beta-debug-apk/);
 const g=readFileSync(new URL('../android-wear/build.gradle',import.meta.url),'utf8');
 assert.match(g,/applicationId 'com\.t3chminer\.recomp'/);assert.match(g,/applicationIdSuffix '\.beta'/);
 for(const f of ['MainActivity','WearState','RecompDataService','HeartRateMonitor','RecompTileService'])
  assert.ok(existsSync(new URL(`../android-wear/src/main/java/com/t3chminer/recomp/wear/${f}.kt`,import.meta.url)),f);
});

test('v3.17.1 page swipes reach You and leave sideways chip rows alone',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/const swipeTabs=\['home','workouts','nutrition','body','you'\]/);
 assert.match(app,/\.part-chips,\.mw-tabs/);
 assert.match(app,/if\(insideHorizontalScroller\(target\)\)return;/);
});
