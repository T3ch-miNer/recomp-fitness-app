// Next-weight suggestions (double progression). Hit the target reps on every
// set last time, so add a small jump. Fell short, so stay and beat the reps.
// Pure functions: app.js passes in last session's sets and the plan's target.

const num=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const round=(v,step)=>Math.round(v/step)*step;
const trim=v=>String(+num(v).toFixed(2));

// Smaller jumps for light weights, so a 6 kg dumbbell doesn't leap to 8.5 kg.
export function weightStep(kg){
 const k=num(kg);
 if(k<10)return 0.5;
 if(k<20)return 1;
 return 2.5;
}

// lastSets: completed sets from the last session of this exercise.
// target: the plan's goal per set. unit: 'reps', 'seconds' or 'minutes'.
// Weighted moves add a small jump. Bodyweight moves add a rep, timed holds add time.
export function suggestNext(lastSets,{target=0,unit='reps'}={}){
 const timed=unit==='seconds'||unit==='minutes';
 const done=(lastSets||[]).filter(s=>s?.done!==false&&num(s.reps)>0);
 if(!done.length)return null;
 const weighted=done.filter(s=>num(s.kg)>0);
 if(!timed&&weighted.length){
  const sets=weighted;
  const top=Math.max(...sets.map(s=>num(s.kg)));
  const working=sets.filter(s=>num(s.kg)===top);
  const goal=num(target)>0?num(target):Math.max(...working.map(s=>num(s.reps)));
  const reps=working.map(s=>num(s.reps));
  const lowest=Math.min(...reps);
  if(lowest>=goal&&working.length>=Math.min(2,sets.length)){
   const step=weightStep(top);
   const kg=round(top+step,step);
   return {kind:'add',kg,reps:goal,from:top,text:`Try ${trim(kg)} kg × ${goal}`,why:`You hit ${goal} reps on every set at ${trim(top)} kg last time. Or stay at ${trim(top)} kg and go for ${goal+1}.`};
  }
  const short=reps.filter(r=>r<goal).length;
  return {kind:'stay',kg:top,reps:goal,from:top,text:`Stay at ${trim(top)} kg`,why:`Aim for ${goal} reps on ${short===1?'the set you missed':`the ${short} sets you missed`} before adding weight.`};
 }
 // Bodyweight reps or a timed hold: progress the count itself.
 const label=unit==='seconds'?' s':unit==='minutes'?' min':' reps';
 const values=done.map(s=>num(s.reps));
 const best=Math.max(...values);
 const goal=num(target)>0?num(target):best;
 const lowest=Math.min(...values);
 if(lowest>=goal){
  const reached=Math.max(goal,lowest);
  const step=unit==='seconds'?(reached>=60?10:5):1;
  const next=reached+step;
  return {kind:'more',kg:0,reps:next,unit,from:goal,text:`Try ${trim(next)}${label}`,why:`Every set reached ${trim(reached)}${label} last time.`};
 }
 const short=values.filter(v=>v<goal).length;
 return {kind:'stay',kg:0,reps:goal,unit,from:goal,text:`Stay at ${trim(goal)}${label}`,why:`Reach ${trim(goal)}${label} on ${short===1?'the set that fell short':`the ${short} sets that fell short`} first.`};
}

// The undone sets an apply would change, so the button can hide when there's nothing to do.
export function setsToChange(exercise,suggestion){
 if(!suggestion)return [];
 const field=suggestion.kind==='more'?'reps':'kg',value=suggestion.kind==='more'?suggestion.reps:suggestion.kg;
 if(suggestion.kind==='stay'&&!num(suggestion.kg))return [];
 return (exercise?.sets||[]).map((s,i)=>({s,i})).filter(({s})=>!s.done&&num(s[field])!==value).map(({i})=>i);
}
