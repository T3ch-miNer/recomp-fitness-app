import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workoutNotificationSpec,createWorkoutNotifier,PERMISSION_STEPS,stepsFor,permissionStepHtml,permissionSummaryHtml,readPermissionStatus} from '../native-setup.js';

const session=(rest=null)=>({name:'Push A · Build muscle',startedAt:1,rest,exercises:[
 {name:'Bench Press',sets:[{done:true,reps:8,kg:60},{done:false,reps:8,kg:60},{done:false,reps:8,kg:60}]},
 {name:'Wall Sit',unit:'seconds',sets:[{done:false,reps:45}]}]});

test('workout notification shows the next set, and a countdown while resting',()=>{
 const now=1_000_000;
 const working=workoutNotificationSpec(session(),now);
 assert.equal(working.title,'Bench Press');
 assert.match(working.text,/Set 2 of 3 · 8 reps × 60 kg · 1 of 4 sets done/);
 assert.equal(working.restEndsAt,0);
 const resting=workoutNotificationSpec(session({endsAt:now+60000,paused:false}),now);
 assert.equal(resting.title,'Next: Bench Press');assert.equal(resting.restEndsAt,now+60000);
 assert.match(resting.nextText,/^Rest over\. Bench Press · Set 2 of 3/);
 assert.equal(workoutNotificationSpec(session({endsAt:now+60000,paused:true}),now).restEndsAt,0,'a paused rest shows no countdown');
 assert.equal(workoutNotificationSpec(null),null);
});

test('the notifier only talks to the phone when something changes, and clears at the end',async()=>{
 const calls=[];let listener=null;
 const plugin={showWorkout:s=>calls.push(['show',s.title]),clearWorkout:()=>calls.push(['clear']),addListener:(n,f)=>{listener=f;}};
 const actions=[];const n=createWorkoutNotifier({plugin,onAction:a=>actions.push(a)});
 n.sync(session());n.sync(session());n.sync(null);n.sync(null);
 assert.deepEqual(calls,[['show','Bench Press'],['clear']]);
 listener({action:'skip-rest'});listener({action:'dismissed'});
 assert.deepEqual(actions,['skip-rest']);
 assert.equal(createWorkoutNotifier({plugin:null}).available,false);
});

test('permission screens explain why, what is never done, and the steps for settings-only ones',()=>{
 const st={notifications:false,exactAlarms:false,usageAccess:true,camera:false,health:{available:true,connected:false},watch:{connected:false}};
 const steps=stepsFor(st);
 assert.deepEqual(steps.map(s=>s.id),['notifications','exactAlarms','health','usageAccess','camera','watch']);
 assert.deepEqual(stepsFor({...st,health:{available:false}}).map(s=>s.id).includes('health'),false,'no Health Connect on the phone, no screen for it');
 for(const s of PERMISSION_STEPS){assert.ok(s.why.length>40,s.id);assert.ok(s.never.length>15,s.id);}
 const alarm=permissionStepHtml(steps[1],st,{index:1,total:6});
 assert.match(alarm,/2 of 6/);assert.match(alarm,/<ol class="perm-steps">/);assert.match(alarm,/Not now/);
 const usage=permissionStepHtml(steps[3],st,{index:3,total:6});
 assert.match(usage,/Allowed/);assert.doesNotMatch(usage,/perm-steps/);
 const summary=permissionSummaryHtml(steps,st);
 assert.match(summary,/Settings → Permissions/);assert.equal((summary.match(/<em>On<\/em>/g)||[]).length,1);
});

test('status reading survives missing plugins',async()=>{
 const s=await readPermissionStatus({});
 assert.equal(s.native,false);assert.equal(s.health.connected,false);assert.equal(s.watch.connected,false);
 const t=await readPermissionStatus({RecompSystem:{status:async()=>({notifications:true,camera:true})},RecompHealth:{status:async()=>({available:true,connected:true,granted:['steps','activeCalories']})},RecompWear:{status:async()=>{throw Error('x');}}});
 assert.equal(t.native,true);assert.equal(t.notifications,true);assert.equal(t.health.connected,true);assert.equal(t.watch.connected,false);
});

test('native code, manifest and app are wired together',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const kt=read('android-health-connect/RecompSystemPlugin.kt');
 for(const m of ['fun status','fun showWorkout','fun clearWorkout','fun recentPhotos','fun photoData','fun openSettings','setChronometerCountDown(true)','"Skip rest"','"+30s"'])assert.ok(kt.includes(m),m);
 const hc=read('android-health-connect/RecompHealthPlugin.kt');
 for(const m of ['fun connect','fun disconnect','revokeAllPermissions','fun openSettings'])assert.ok(hc.includes(m),m);
 const script=read('scripts/integrate-android-native.py');
 for(const m of ['RecompSystemPlugin.kt','POST_NOTIFICATIONS','android.permission.CAMERA','READ_MEDIA_IMAGES','RecompWorkoutActionReceiver'])assert.ok(script.includes(m),m);
 assert.match(read('android-src/MainActivity.java'),/registerPlugin\(RecompSystemPlugin\.class\)/);
 const app=read('app.js');
 assert.match(app,/workoutNotifier\.sync\(state\?\.session\|\|null\)/);
 for(const a of ['hc-connect','hc-manage','hc-disconnect','perm-ask','perm-manage','perm-setup'])assert.match(app,new RegExp(`case '${a}'`));
 assert.match(app,/id:'connected'/);assert.match(app,/id:'permissions'/);
 const nf=read('nutrition-v2.js');assert.match(nf,/openMealCamera\(/);assert.match(nf,/launchCamera\(\)/);
 const cam=read('meal-camera.js');assert.doesNotMatch(cam,/Video note|mediaRecorder/i);assert.match(cam,/data-mc="gallery"/);assert.match(cam,/data-mc="flip"/);assert.match(cam,/data-mc="flash"/);
 const sw=read('sw.js');for(const f of ['native-setup.js','native-setup.css','meal-camera.js'])assert.ok(sw.includes(f),f);
});

test('the watch buzzes at the end of rest even with its screen off, once, and offers Done',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const alarm=read('android-wear/src/main/java/com/t3chminer/recomp/wear/RestAlarm.kt');
 for(const m of ['setExactAndAllowWhileIdle','fun buzzOnce','class RestOverReceiver','class SetDoneReceiver','"complete-set"','current.endsAt != endsAt'])assert.ok(alarm.includes(m),m);
 assert.match(read('android-wear/src/main/java/com/t3chminer/recomp/wear/WearState.kt'),/RestAlarm\.sync\(context, parsed\)/);
 const main=read('android-wear/src/main/java/com/t3chminer/recomp/wear/MainActivity.kt');
 assert.match(main,/RestAlarm\.buzzOnce\(context, timer\.endsAt\)/);assert.match(main,/"\+30 s" to \{ act\("rest-plus-30"/);
 const manifest=read('android-wear/src/main/AndroidManifest.xml');
 for(const m of ['RestOverReceiver','SetDoneReceiver','USE_EXACT_ALARM','POST_NOTIFICATIONS'])assert.ok(manifest.includes(m),m);
 assert.match(read('app.js'),/case 'rest-plus-30'/);
});
