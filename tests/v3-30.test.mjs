import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {REST_SOUNDS,restSoundIds,renderRestSound,renderTick,validRestSound,DEFAULT_REST_SOUND} from '../rest-sounds.js';
import {hidesWeight,isBodyweightName} from '../bodyweight.js';
import {validateHealthExtras,mergeHealthWeights,exerciseTypeName} from '../health-connect.js';
import {restChannelFor} from '../rest-alert.js';
import {workoutNotificationSpec} from '../native-setup.js';

const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');

test('v3.30: five rest sounds, each renders to a short, unclipped clip', ()=>{
 assert.deepEqual(restSoundIds(),['levelup','bell','beeps','marimba','chime']);
 assert.equal(DEFAULT_REST_SOUND,'levelup');
 assert.equal(validRestSound('nope'),'levelup');
 for(const id of restSoundIds()){
  const s=renderRestSound(id,8000);
  const secs=s.length/8000,peak=Math.max(...s.map(Math.abs));
  assert.ok(secs>0.5&&secs<2.5,id+' length');
  assert.ok(peak>0.3&&peak<=0.93,id+' loudness');
  assert.ok(REST_SOUNDS[id].label&&REST_SOUNDS[id].blurb);
 }
 assert.ok(renderTick(8000).length<1000);
});

test('v3.30: Android gets the same sounds as WAV files and one channel per sound', async()=>{
 const {readdir}=await import('node:fs/promises');
 const files=await readdir(new URL('../android-widget/res/raw/',import.meta.url));
 for(const id of restSoundIds())assert.ok(files.includes(`rest_${id}.wav`),id);
 assert.equal(restChannelFor('bell'),'recomp-rest-bell');
 assert.equal(restChannelFor('nope'),'recomp-rest-levelup');
 assert.equal(restChannelFor('bell',true),'recomp-rest-silent');
 const integrate=await read('scripts/integrate-android-native.py');
 assert.match(integrate,/for sub_dir in \('layout','xml','drawable','raw'\):/);
});

test('v3.30: rest sound picker lives in Settings with preview buttons', async()=>{
 const app=await read('app.js');
 assert.match(app,/function restSoundSettingsHtml\(\)/);
 assert.match(app,/data-action="preview-rest-sound" data-sound="\$\{id\}"/);
 assert.match(app,/id="enable-rest-ticks"/);
 assert.match(app,/playRestSound\(validRestSound\(state\?\.preferences\?\.restSound\)\)/);
});

test('v3.30: Weight box is hidden for bodyweight and timed moves only', ()=>{
 assert.ok(isBodyweightName('Push-ups'));
 assert.ok(isBodyweightName('Plank'));
 assert.ok(!isBodyweightName('Dumbbell lunges'));
 assert.ok(hidesWeight({name:'Pull-up',sets:[{kg:0}]}));
 assert.ok(!hidesWeight({name:'Pull-up',sets:[{kg:10}]}),'a logged weight keeps the box');
 assert.ok(!hidesWeight({name:'Pull-up',showWeight:true,sets:[]}),'Add kg keeps the box');
 assert.ok(!hidesWeight({name:'Leg Press',sets:[{kg:0}]}));
 assert.ok(hidesWeight({name:'Dead hang',unit:'seconds',sets:[]}));
 assert.ok(!hidesWeight({name:'Weighted plank',unit:'seconds',sets:[]}));
});

test('v3.30: Health Connect extras are validated before use', ()=>{
 const x=validateHealthExtras({
  weights:[{date:'2026-12-20',time:1,kg:82.34,app:'com.sec.android.app.shealth'},{date:'bad',kg:80},{date:'2026-12-21',kg:900}],
  heartRate:{avg:72.4,min:51,max:300,resting:58},
  workouts:[{id:'a',start:1000,end:1000+1800e3,type:56,title:'',app:'com.google.android.apps.fitness'},{id:'b',start:5,end:4}]
 });
 assert.deepEqual(x.weights,[{date:'2026-12-20',time:1,kg:82.3,from:'Samsung Health'}]);
 assert.deepEqual(x.heartRate,{avg:72,min:51,max:null,resting:58});
 assert.equal(x.workouts.length,1);
 assert.equal(x.workouts[0].name,'Running');
 assert.equal(x.workouts[0].minutes,30);
 assert.equal(exerciseTypeName(999),'Workout');
});

test('v3.30: Health Connect weigh-ins never overwrite typed ones', ()=>{
 const mine=[{id:'1',date:'2026-12-20',kg:81}];
 const r=mergeHealthWeights(mine,[{date:'2026-12-20',time:1,kg:82},{date:'2026-12-21',time:1,kg:82.5},{date:'2026-12-21',time:9,kg:82.2}]);
 assert.equal(r.added,1);
 assert.equal(r.weights.find(w=>w.date==='2026-12-20').kg,81);
 assert.equal(r.weights.find(w=>w.date==='2026-12-21').kg,82.2,'latest reading of the day');
});

test('v3.30: notification spec offers Set done only when not resting', ()=>{
 const session={name:'Legs',exercises:[{name:'Squat',sets:[{reps:5,kg:100,done:false}]}],rest:null};
 assert.equal(workoutNotificationSpec(session).canCompleteSet,true);
 const resting={...session,rest:{endsAt:Date.now()+60000,paused:false}};
 assert.equal(workoutNotificationSpec(resting).canCompleteSet,false);
});

test('v3.30: four more widgets are registered with their layouts', async()=>{
 const integrate=await read('scripts/integrate-android-native.py');
 const kt=await read('android-health-connect/RecompWidget.kt');
 for(const [cls,key] of [['RecompCaloriesWidget','calories'],['RecompNextWidget','next'],['RecompQuickWidget','quick'],['RecompLiveWidget','live']]){
  assert.match(integrate,new RegExp(`com\\.recomp\\.health\\.${cls}`));
  assert.match(integrate,new RegExp(`@xml/recomp_widget_${key}_info`));
  assert.match(kt,new RegExp(`class ${cls} : AppWidgetProvider`));
  await read(`android-widget/res/layout/recomp_widget_${key}.xml`);
 }
 const app=await read('app.js');
 assert.match(app,/if\(action==='photo-meal'\)\{launchNutrition\('photo',mealForHour\(\)\);return;\}/);
 assert.match(app,/else if\(action==='set-done'\)/);
});

test('v3.30: food rows, toasts and empty states', async()=>{
 const app=await read('app.js'),nut=await read('nutrition-v2.js');
 assert.match(app,/data-action="swipe-delete-food"/);
 assert.match(app,/function notify\(message,\{undo=null,undoLabel='Undo'\}=\{\}\)/);
 assert.ok(!app.includes("' · estimate'"),'no "estimate" tag on every row');
 assert.match(app,/function foodAmountLabel\(f\)/);
 assert.match(nut,/function rememberUnit\(id\)/);
 assert.match(nut,/1 serving · \$\{fmt\(food\.defaultGrams\)\} g/);
 assert.match(app,/function lastTimeCompare\(m\)/);
});
