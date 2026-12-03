// Recomp Wear OS bridge (v3.17).
// Builds a small snapshot of the running workout and today's numbers for the
// watch, and turns watch actions back into normal app actions. The native side
// is the RecompWear Capacitor plugin (Wearable Data Layer). In a browser or
// PWA there is no plugin, so every call here quietly does nothing.
import {getGiantGroups,pickGiantCursor} from './giant-sets.js';

const num=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const timer=(t,fallbackTotal=60,now=Date.now())=>{
 if(!t)return null;
 const totalSec=Math.max(1,Math.round(num(t.totalSeconds)||fallbackTotal));
 const remainingSec=Math.max(0,Math.ceil((t.paused?num(t.remainingMs):num(t.endsAt)-now)/1000));
 return {endsAt:num(t.endsAt),paused:Boolean(t.paused),remainingSec,totalSec};
};
const fmtKg=kg=>{const v=num(kg);return v>0?(Math.round(v*10)/10)+' kg':'';};
const unitLabel=(e,reps)=>e?.unit==='seconds'?reps+' s':e?.unit==='minutes'?reps+' min':reps+' reps';

// The set the person should do next: the giant-set cursor when the workout is
// grouped, otherwise the first set not yet done, in order.
export function currentStep(session){
 if(!session?.exercises?.length)return null;
 const groups=getGiantGroups(session);
 if(groups.length){
  const c=pickGiantCursor(session,groups);
  const e=session.exercises[c?.index];
  if(e&&e.sets?.[c.round]&&!e.sets[c.round].done){
   const g=groups.find(x=>x.id===c.group);
   const phase=g?.kind==='single'?'Set':'Round';
   return {ex:c.index,set:c.round,progress:g?`${phase} ${c.round+1} of ${g.rounds}`:'',ref:e.ref||''};
  }
 }
 for(let i=0;i<session.exercises.length;i++){
  const e=session.exercises[i];const j=(e.sets||[]).findIndex(s=>!s.done);
  if(j>=0)return {ex:i,set:j,progress:`Set ${j+1} of ${e.sets.length}`,ref:e.ref||''};
 }
 return null;
};

export function holdSeconds(exercise,set){
 const v=num(set?.reps);if(!(v>0))return 0;
 return exercise?.unit==='minutes'?Math.round(v*60):exercise?.unit==='seconds'?Math.round(v):0;
}

export function buildWearState(session,today={},{now=Date.now(),accent=''}={}){
 let workout=null;
 if(session&&!session.finishedAt){
  const sets=(session.exercises||[]).flatMap(e=>e.sets||[]);
  const step=currentStep(session);
  let current=null,nextName='';
  if(step){
   const e=session.exercises[step.ex],s=e.sets[step.set];
   const reps=num(s.reps)||e.targetReps||'';
   current={ex:step.ex,set:step.set,ref:step.ref,name:String(e.name||'Exercise'),
    detail:[reps!==''?unitLabel(e,reps):'',fmtKg(s.kg)].filter(Boolean).join(' · '),
    progress:step.progress,timedSeconds:holdSeconds(e,s)};
   const after=session.exercises.slice(step.ex+1).find(x=>(x.sets||[]).some(y=>!y.done));
   nextName=after?String(after.name||''):'';
  }
  workout={name:String(session.name||'Workout'),startedAt:num(session.startedAt),
   done:sets.filter(s=>s.done).length,total:sets.length,current,nextName,
   rest:timer(session.rest,session.exercises?.[session.rest?.exerciseIndex]?.restSeconds||60,now),
   hold:session.hold?{...timer({...session.hold,totalSeconds:session.hold.totalSeconds},30,now),ex:session.hold.ex,set:session.hold.set}:null};
 }
 const t={steps:Math.round(num(today.steps)),stepsGoal:Math.round(num(today.stepsGoal)),
  kcal:Math.round(num(today.kcal)),kcalGoal:Math.round(num(today.kcalGoal)),
  protein:Math.round(num(today.protein)),proteinGoal:Math.round(num(today.proteinGoal))};
 return {v:1,workout,today:t,accent:String(accent||'')};
}

export function wearPlugin(){return globalThis.Capacitor?.Plugins?.RecompWear||null;}

// Heart-rate samples from the watch, kept on the session and summarised on save.
export function addHeartRate(session,bpm,now=Date.now()){
 const v=Math.round(num(bpm));if(!session||v<30||v>230)return false;
 const hr=session.heartRate||(session.heartRate={samples:[],last:0,lastAt:0});
 hr.last=v;hr.lastAt=now;
 const prev=hr.samples[hr.samples.length-1];
 if(!prev||now-prev.t>=5000){hr.samples.push({t:now,bpm:v});if(hr.samples.length>2000)hr.samples.splice(0,hr.samples.length-2000);}
 return true;
}
export function heartRateSummary(session){
 const s=session?.heartRate?.samples||[];if(!s.length)return null;
 const vals=s.map(x=>x.bpm);
 return {avg:Math.round(vals.reduce((a,b)=>a+b,0)/vals.length),max:Math.max(...vals),samples:vals.length};
}
export function liveHeartRate(session,now=Date.now()){
 const hr=session?.heartRate;return hr&&now-hr.lastAt<20000?hr.last:0;
}

export function createWearSync({plugin=wearPlugin(),onMessage=()=>{}}={}){
 let last='',pending=null;
 if(plugin?.addListener){try{plugin.addListener('watchMessage',m=>{try{onMessage(m||{});}catch(e){console.error(e);}});}catch{}}
 return {
  available:Boolean(plugin),
  publish(build){
   if(!plugin)return;
   clearTimeout(pending);
   pending=setTimeout(()=>{
    let snap;try{snap=build();}catch(e){console.error(e);return;}
    const key=JSON.stringify(snap);if(key===last)return;last=key;
    Promise.resolve(plugin.publishState({json:JSON.stringify({...snap,ts:Date.now()})})).catch(()=>{last='';});
   },300);
  },
  async status(){if(!plugin?.status)return {connected:false,count:0};try{return await plugin.status();}catch{return {connected:false,count:0};}}
 };
}
