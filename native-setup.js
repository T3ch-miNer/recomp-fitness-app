// Recomp v3.23 native setup for the APK:
//  - the pinned workout notification (what to show, kept in sync)
//  - the first-launch permission walkthrough, one permission per screen
//  - shared status for Settings > Permissions and Connected apps
// In a browser there are no native plugins, so everything here stays idle.
import {currentStep} from './wear-bridge.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const plugins=()=>globalThis.Capacitor?.isNativePlatform?.()?globalThis.Capacitor?.Plugins||{}:{};
export const SETUP_KEY='recomp-permission-setup-v1';

// ---------- Workout notification ----------
const unit=(e,v)=>e?.unit==='seconds'?`${v} s`:e?.unit==='minutes'?`${v} min`:`${v} reps`;
const kg=v=>num(v)>0?`${Math.round(num(v)*10)/10} kg`:'';
function setLine(e,s){return [num(s?.reps)>0?unit(e,num(s.reps)):e?.targetReps?unit(e,e.targetReps):'',kg(s?.kg)].filter(Boolean).join(' × ');}

export function workoutNotificationSpec(session,now=Date.now()){
 if(!session||session.finishedAt)return null;
 const sets=(session.exercises||[]).flatMap(e=>e.sets||[]);
 const done=sets.filter(s=>s.done).length;
 const step=currentStep(session);
 const name=String(session.name||'Workout').split(' · ')[0];
 if(!step)return {title:name,text:`All ${sets.length} sets done. Open Recomp to finish.`,nextText:'',restEndsAt:0};
 const e=session.exercises[step.ex],s=e.sets[step.set];
 const line=setLine(e,s);
 const current=`${e.name} · ${step.progress}${line?` · ${line}`:''}`;
 const r=session.rest;
 const resting=r&&!r.paused&&num(r.endsAt)>now;
 return {
  title:resting?`Next: ${e.name}`:e.name,
  text:resting?`Up next: ${step.progress}${line?` · ${line}`:''} · ${done} of ${sets.length} sets done`:`${step.progress}${line?` · ${line}`:''} · ${done} of ${sets.length} sets done`,
  nextText:`Rest over. ${current}`,
  restEndsAt:resting?Math.round(num(r.endsAt)):0,
  // v3.30: Set done on the notification and the live widget when not resting.
  canCompleteSet:!resting,
  exercise:e.name,
  doneSets:done,totalSets:sets.length
 };
}

export function createWorkoutNotifier({plugin=plugins().RecompSystem,onAction=()=>{}}={}){
 let last='',shown=false;
 if(plugin?.addListener){try{plugin.addListener('workoutAction',m=>{if(m?.action&&m.action!=='dismissed')onAction(m.action);});}catch{}}
 return {
  available:Boolean(plugin?.showWorkout),
  sync(session){
   if(!plugin?.showWorkout)return;
   const spec=workoutNotificationSpec(session);
   if(!spec){if(shown){shown=false;last='';Promise.resolve(plugin.clearWorkout?.()).catch(()=>{});}return;}
   const key=JSON.stringify(spec);if(key===last)return;
   last=key;shown=true;
   Promise.resolve(plugin.showWorkout(spec)).catch(()=>{last='';});
  }
 };
}

// ---------- Permission status ----------
export async function readPermissionStatus(p=plugins()){
 const out={native:Boolean(p.RecompSystem),notifications:false,exactAlarms:false,usageAccess:false,camera:false,photos:false,health:{available:false,connected:false,granted:[]},watch:{connected:false,count:0,names:[]}};
 try{Object.assign(out,await p.RecompSystem?.status?.()||{});}catch{}
 try{const h=await p.RecompHealth?.status?.();if(h)out.health={available:Boolean(h.available),needsUpdate:Boolean(h.needsUpdate),connected:Boolean(h.connected),granted:Array.isArray(h.granted)?h.granted:[]};}catch{}
 try{const w=await p.RecompWear?.status?.();if(w)out.watch={connected:Boolean(w.connected),count:num(w.count),names:Array.isArray(w.names)?w.names:[]};}catch{}
 return out;
}

// One permission per screen. `settings` steps are for permissions Android
// only lets people switch on in its own settings.
export const PERMISSION_STEPS=Object.freeze([
 {id:'notifications',title:'Notifications',icon:'bell',
  why:'Recomp uses notifications for your rest timer, the workout notification with Skip rest and +30s, and the reminders you choose.',
  never:'No adverts or marketing, ever.',
  done:s=>s.notifications,action:'Allow notifications'},
 {id:'exactAlarms',title:'Alarms and reminders',icon:'clock',
  why:'Lets your rest alarm and workout reminders go off on the dot, even when the phone is asleep. Without it Android may delay them by several minutes.',
  never:'Recomp never wakes your phone for anything else.',
  settings:['Tap Open settings below.','Turn on Allow setting alarms and reminders.','Come back to Recomp. This screen ticks itself off.'],
  done:s=>s.exactAlarms,action:'Open settings'},
 {id:'health',title:'Health Connect',icon:'heart',
  why:'Reads your daily steps and active calories from Health Connect, which also carries Samsung Health and Google Fit data. You can also let it read your weight, heart rate, sleep and workouts from other apps. Nothing is written back.',
  never:'Read-only. Recomp never writes to Health Connect or shares your health data.',
  done:s=>s.health?.connected,action:'Connect Health Connect',available:s=>s.health?.available||s.health?.needsUpdate},
 {id:'usageAccess',title:'Screen time',icon:'phone',
  why:'Shows your daily screen time and phone unlocks on the You page, so you can see how phone use lines up with sleep and training.',
  never:'Only daily totals. Recomp never sees what you do inside apps, your messages or your browsing.',
  settings:['Tap Open settings below.','Find Recomp Beta in the list and tap it.','Turn on Permit usage access, then come back.'],
  done:s=>s.usageAccess,action:'Open settings'},
 {id:'camera',title:'Camera',icon:'camera',
  why:'Used when you scan a barcode or take a photo of a meal, and only while that screen is open.',
  never:'Photos stay on your phone unless you choose AI meal recognition.',
  done:s=>s.camera,action:'Allow camera'},
 {id:'watch',title:'Galaxy Watch',icon:'watch',
  why:'Puts your workout, rest countdown and heart rate on your wrist, so you can leave the phone in your bag.',
  never:'Only Recomp’s own workout data moves between your phone and watch.',
  settings:['Install the Recomp watch app on your Galaxy Watch (see the install guide).','Keep the watch paired in the Galaxy Wearable app.','Tap Check again.'],
  done:s=>s.watch?.connected,action:'Check again',optional:true}
]);

export function stepsFor(status){return PERMISSION_STEPS.filter(s=>!s.available||s.available(status));}

// Ask for one permission. Returns nothing; read the status again afterwards.
export async function requestPermission(id,p=plugins()){
 if(id==='notifications'){
  if(p.RecompSystem?.requestNotifications)return p.RecompSystem.requestNotifications();
  return p.LocalNotifications?.requestPermissions?.();
 }
 if(id==='camera')return p.RecompSystem?.requestCamera?.();
 if(id==='photos')return p.RecompSystem?.requestPhotos?.();
 if(id==='health')return p.RecompHealth?.connect?.();
 if(id==='exactAlarms')return p.RecompSystem?.openSettings?.({kind:'exactAlarms'});
 if(id==='usageAccess')return p.RecompSystem?.openSettings?.({kind:'usageAccess'})??p.RecompWellbeing?.openUsageSettings?.();
 return null;
}

const ICONS={
 bell:'<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 clock:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 3 2 6M19 3l3 3"/>',
 heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M5 12h4l1.5-2 2 4 1.5-2H19"/>',
 phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
 camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 watch:'<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7V3h6v4M9 17v4h6v-4M12 10v2l1.5 1"/>',
 check:'<path d="M5 12.5 10 17 19 7"/>'
};
export const permissionIcon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.check}</svg>`;

export function permissionStepHtml(step,status,{index,total}){
 const ok=Boolean(step.done(status));
 return `<div class="perm-screen" data-step="${esc(step.id)}">
  <div class="perm-progress" aria-label="Step ${index+1} of ${total}"><span>${index+1} of ${total}</span><div class="perm-dots">${Array.from({length:total},(_,i)=>`<i class="${i<index?'past':i===index?'now':''}"></i>`).join('')}</div></div>
  <div class="perm-art ${ok?'ok':''}">${permissionIcon(ok?'check':step.icon)}</div>
  <h2 class="perm-title">${esc(step.title)}</h2>
  <p class="perm-why">${esc(step.why)}</p>
  <p class="perm-never">${permissionIcon('check')}<span>${esc(step.never)}</span></p>
  ${step.settings&&!ok?`<ol class="perm-steps">${step.settings.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:''}
  <div class="perm-actions">
   ${ok?`<div class="perm-granted">${permissionIcon('check')} Allowed</div><button type="button" class="perm-primary" data-perm="next">Continue</button>`
    :`<button type="button" class="perm-primary" data-perm="ask" data-id="${esc(step.id)}">${esc(step.action)}</button><button type="button" class="perm-quiet" data-perm="next">Not now</button>`}
  </div>
 </div>`;
}

export function permissionSummaryHtml(steps,status){
 return `<div class="perm-screen perm-summary">
  <div class="perm-art ok">${permissionIcon('check')}</div>
  <h2 class="perm-title">You’re set up</h2>
  <p class="perm-why">Here’s what Recomp can use. Change any of it later in Settings → Permissions.</p>
  <ul class="perm-list">${steps.map(s=>{const ok=Boolean(s.done(status));return `<li class="${ok?'on':''}"><span class="perm-list-icon">${permissionIcon(s.icon)}</span><b>${esc(s.title)}</b><em>${ok?'On':'Off'}</em></li>`;}).join('')}</ul>
  <div class="perm-actions"><button type="button" class="perm-primary" data-perm="finish">Start using Recomp</button></div>
 </div>`;
}

// Full-screen walkthrough. Re-reads status when the person comes back from
// Android settings, so a granted step ticks itself off.
export function openPermissionSetup({onDone=()=>{},startAt=0}={}){
 const host=document.createElement('div');
 host.className='perm-overlay';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Set up permissions');
 document.body.appendChild(host);document.documentElement.classList.add('perm-open');
 let status=null,steps=[],index=startAt,closed=false;
 const draw=()=>{if(closed||!status)return;host.innerHTML=`<div class="perm-sheet">${index>=steps.length?permissionSummaryHtml(steps,status):permissionStepHtml(steps[index],status,{index,total:steps.length})}</div>`;host.querySelector('.perm-primary')?.focus({preventScroll:true});};
 const refresh=async()=>{status=await readPermissionStatus();steps=stepsFor(status);draw();};
 const finish=()=>{if(closed)return;closed=true;try{localStorage.setItem(SETUP_KEY,new Date().toISOString());}catch{}document.removeEventListener('visibilitychange',onVisible);host.remove();document.documentElement.classList.remove('perm-open');onDone(status);};
 const onVisible=()=>{if(document.visibilityState==='visible')refresh().catch(()=>{});};
 document.addEventListener('visibilitychange',onVisible);
 host.addEventListener('click',async e=>{
  const b=e.target.closest('[data-perm]');if(!b)return;
  const a=b.dataset.perm;
  if(a==='next'){index++;draw();return;}
  if(a==='finish'){finish();return;}
  if(a==='ask'){
   b.disabled=true;
   try{await requestPermission(b.dataset.id);}catch(err){console.warn('Permission request failed:',err);}
   await refresh();
   const step=steps[index];
   if(step&&step.done(status)&&!step.settings){setTimeout(()=>{if(!closed&&steps[index]===step){index++;draw();}},650);}
  }
 });
 refresh().catch(()=>{status={};steps=[];draw();});
 return {close:finish,refresh};
}
export function permissionSetupDone(){try{return Boolean(localStorage.getItem(SETUP_KEY));}catch{return true;}}
