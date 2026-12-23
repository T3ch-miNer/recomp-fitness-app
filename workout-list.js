// Recomp v3.25 Workouts list: an "Up next" card for the plan that's due,
// then a compact, searchable list. Each row shows the training method
// (giant sets, supersets, circuit...) so plans stay easy to tell apart.
// Pure functions: app.js passes in plans, history and the current UI state.

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const itemName=i=>Array.isArray(i)?i[1]:i?.name;
const itemNotes=i=>Array.isArray(i)?`${i[8]||''} ${i[9]||''}`:`${i?.notes||''} ${i?.targetLabel||''}`;
const itemGroup=i=>String(Array.isArray(i)?i[12]||'':i?.group||'').trim().toUpperCase();

// The way the plan is trained, read from the coach notes and the A/B/C groups.
export function planMethod(plan){
 const items=plan?.items||[];
 const text=items.map(itemNotes).join(' ').toLowerCase()+' '+String(plan?.subtitle||'').toLowerCase();
 // The A/B/C groups say most reliably how a plan is run. Notes only fill in
 // when there are no groups (a "circuit finisher" note shouldn't relabel a giant-set day).
 if(/\bchain[- ]?sets?/.test(text))return 'Chain sets';
 const groups=new Map();
 for(const i of items){const g=itemGroup(i);if(/^[A-Z]$/.test(g))groups.set(g,(groups.get(g)||0)+1);}
 const sizes=[...groups.values()];
 if(sizes.some(n=>n>=3))return 'Giant sets';
 if(sizes.some(n=>n===2))return 'Supersets';
 if(/giant[- ]?sets?/.test(text))return 'Giant sets';
 if(/super[- ]?sets?/.test(text))return 'Supersets';
 if(/\bcircuit/.test(text))return 'Circuit';
 return 'Straight sets';
}

// Body-part filters, read from the plan's title and subtitle.
export const PLAN_FILTERS=Object.freeze([
 {id:'legs',label:'Legs',test:/\bleg|glute|quad|hamstring|posterior|booty|lower/},
 {id:'chest-back',label:'Chest & back',test:/chest|\bback\b|c\+b|\bpull|\bpush/},
 {id:'upper',label:'Upper',test:/upper|shoulder|\barm|bicep|tricep|s\+b\+t/},
 {id:'full',label:'Full body',test:/full[- ]?body|total/},
 {id:'cardio',label:'Cardio & core',test:/cardio|conditioning|\babs\b|core|hiit|recovery/}
]);
export function planFocusIds(plan){
 const text=`${plan?.name||''} ${plan?.subtitle||''}`.toLowerCase();
 return PLAN_FILTERS.filter(f=>f.test.test(text)).map(f=>f.id);
}
export function planSearchText(plan){
 return [plan?.name,plan?.subtitle,planMethod(plan),...(plan?.items||[]).map(itemName)].filter(Boolean).join(' ').toLowerCase();
}
export function matchesPlan(plan,{query='',filter='all'}={}){
 if(filter&&filter!=='all'&&!planFocusIds(plan).includes(filter))return false;
 const q=String(query||'').trim().toLowerCase();
 if(!q)return true;
 const hay=planSearchText(plan);
 return q.split(/\s+/).every(word=>hay.includes(word));
}

const sameDay=86400000;
function lastDone(plan,history){
 let best=0;
 for(const h of history||[]){
  const hit=h?.templateId!=null?String(h.templateId)===String(plan.id):h?.name===plan.name;
  if(!hit)continue;
  const t=new Date(h.finishedAt||h.date||0).getTime();
  if(t>best)best=t;
 }
 return best;
}
export function lastDoneText(plan,history,now=Date.now()){
 const t=lastDone(plan,history);
 if(!t)return 'Not done yet';
 const days=Math.floor((new Date(now).setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/sameDay);
 return days<=0?'Done today':days===1?'Last done yesterday':`Last done ${days} days ago`;
}
function typicalMinutes(plan,history){
 const mins=(history||[]).filter(h=>(h?.templateId!=null?String(h.templateId)===String(plan.id):h?.name===plan.name)&&Number(h.durationMin)>0).map(h=>Number(h.durationMin));
 if(!mins.length)return 0;
 mins.sort((a,b)=>a-b);return Math.round(mins[Math.floor(mins.length/2)]);
}
const subtitleOf=s=>String(s||'').replace(/\s*·\s*\d+\s+exercises?\s*$/i,'').replace(/^FTS\s*·\s*/i,'').trim();
function shortName(name){const parts=String(name||'').split(' · ');return parts.length>1?{num:parts[0].replace(/^Workout\s*/i,''),title:parts.slice(1).join(' · ')}:{num:'',title:String(name||'')};}

export function renderWorkoutList({plans=[],history=[],session=null,query='',filter='all',expandedId=null,icon=()=>'' ,now=Date.now(),afterNext=''}={}){
 if(!plans.length)return `<div class="card wl-empty"><b>No workout plans yet</b><p class="small muted">Tap + Workout to build your first plan.</p></div>`;
 const activePlan=session?plans.find(p=>String(p.id)===String(session.templateId)):null;
 const next=activePlan||plans[0];
 const nextMeta=[`${next.items.length} exercise${next.items.length===1?'':'s'}`,planMethod(next),typicalMinutes(next,history)?`about ${typicalMinutes(next,history)} min`:'',activePlan?'In progress':lastDoneText(next,history,now)].filter(Boolean).join(' · ');
 const up=`<section class="card wl-next" aria-label="Up next">
  <span class="wl-kicker">${activePlan?'In progress':'Up next'}</span>
  <h2 class="wl-next-title">${esc(next.name)}</h2>
  <p class="wl-next-meta">${esc(nextMeta)}</p>
  <p class="wl-next-moves">${esc(next.items.slice(0,4).map(itemName).join(' · '))}${next.items.length>4?' …':''}</p>
  <div class="wl-next-actions"><button class="btn primary" data-action="${activePlan?'resume-workout':'begin-template'}" data-id="${esc(next.id)}" ${!next.items.length?'disabled':''}>${icon('play')} ${activePlan?'Continue workout':'Start workout'}</button><button class="btn" data-action="edit-template" data-id="${esc(next.id)}">${icon('edit')} Edit</button></div>
 </section>`;
 const present=PLAN_FILTERS.filter(f=>plans.some(p=>planFocusIds(p).includes(f.id)));
 const chips=`<div class="wl-filters" role="group" aria-label="Filter plans"><button type="button" class="wl-chip ${filter==='all'?'on':''}" data-action="plan-filter" data-filter="all" aria-pressed="${filter==='all'}">All</button>${present.map(f=>`<button type="button" class="wl-chip ${filter===f.id?'on':''}" data-action="plan-filter" data-filter="${f.id}" aria-pressed="${filter===f.id}">${esc(f.label)}</button>`).join('')}</div>`;
 const rows=plans.map(p=>{
  const {num,title}=shortName(p.name);
  const open=String(expandedId)===String(p.id);
  const shown=matchesPlan(p,{query,filter});
  const method=planMethod(p);
  return `<div class="wl-row ${open?'open':''}" data-plan-row="${esc(p.id)}" data-search="${esc(planSearchText(p))}" data-focus="${esc(planFocusIds(p).join(' '))}" ${shown?'':'hidden'}>
   <button type="button" class="wl-row-main" data-action="plan-expand" data-id="${esc(p.id)}" aria-expanded="${open}">
    <span class="wl-num">${esc(num||'•')}</span>
    <span class="wl-row-copy"><b>${esc(title)}</b><small>${p.items.length} exercise${p.items.length===1?'':'s'}${subtitleOf(p.subtitle)?` · ${esc(subtitleOf(p.subtitle))}`:''}</small></span>
    <span class="wl-method m-${esc(method.toLowerCase().replace(/[^a-z]+/g,'-'))}">${esc(method)}</span>
    <span class="wl-chev" aria-hidden="true">›</span>
   </button>
   ${open?`<div class="wl-row-detail"><p>${esc(p.items.map(itemName).join(' · '))||'No exercises yet'}</p><p class="small muted">${esc(lastDoneText(p,history,now))}</p><div class="wl-next-actions"><button class="btn primary" data-action="begin-template" data-id="${esc(p.id)}" ${!p.items.length?'disabled title="Add an exercise first"':''}>${icon('play')} ${String(session?.templateId)===String(p.id)?'Continue workout':'Start workout'}</button><button class="btn" data-action="edit-template" data-id="${esc(p.id)}">${icon('edit')} Edit plan</button></div></div>`:''}
  </div>`;
 }).join('');
 const shownCount=plans.filter(p=>matchesPlan(p,{query,filter})).length;
 return `${up}
 ${afterNext}
 <div class="wl-search"><label class="wl-search-field">${icon('search')}<input type="search" data-plan-search placeholder="Search ${plans.length} plans" value="${esc(query)}" aria-label="Search workout plans" autocomplete="off"/></label></div>
 ${chips}
 <div class="card wl-list" aria-live="polite">${rows}<p class="wl-none small muted" ${shownCount?'hidden':''}>No plans match. Try another word or filter.</p></div>`;
}
