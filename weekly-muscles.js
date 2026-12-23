// v3.31 "Muscles this week": which muscle groups you trained since Monday,
// coloured on a simple body, from your saved workouts. Read-only.
import {muscleTargets} from './muscle-focus.js';

export const GROUPS=Object.freeze([
 ['legs','Legs',['quads','glutes','hamstrings','calves'],'#34d399'],
 ['chest','Chest',['chest'],'#ff6b8a'],
 ['shoulders','Shoulders',['shoulders','rearDelts','traps'],'#FFC857'],
 ['back','Back',['lats','upperBack'],'#5AB8FF'],
 ['arms','Arms',['biceps','triceps'],'#B49BFF'],
 ['core','Core',['core'],'#F59E7A']
]);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export function weekStart(day){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return iso(d);}

export function weeklyMuscles(history=[],day){
 const from=weekStart(day);
 const sessions=(history||[]).filter(w=>w?.date>=from&&w.date<=day);
 const out=Object.fromEntries(GROUPS.map(([id])=>[id,{sets:0,days:new Set()}]));
 for(const w of sessions){
  const label=new Date(w.date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short'});
  for(const e of w.exercises||[]){
   const done=(e.sets||[]).filter(s=>s?.done).length;if(!done)continue;
   const t=muscleTargets(e.name);if(!t)continue;
   for(const [id,,muscles] of GROUPS){if(t.primary.some(m=>muscles.includes(m))){out[id].sets+=done;out[id].days.add(label);}}
  }
 }
 return {sessions:sessions.length,groups:GROUPS.map(([id,label,,colour])=>({id,label,colour,sets:out[id].sets,days:[...out[id].days]}))};
}

export function weeklyMusclesHtml(history,day){
 const {sessions,groups}=weeklyMuscles(history,day);
 const g=Object.fromEntries(groups.map(x=>[x.id,x]));
 const fill=id=>g[id].sets?g[id].colour:'var(--wm-off)';
 const missing=groups.filter(x=>!x.sets).map(x=>x.label.toLowerCase());
 const sub=!sessions?'No workouts yet this week':`${sessions} workout${sessions===1?'':'s'}${missing.length?` · ${missing.length<=2?missing.join(' and '):missing.length+' groups'} still to do`:' · everything covered'}`;
 const body=`<svg class="wm-body" viewBox="0 0 100 190" aria-hidden="true">
  <circle cx="50" cy="16" r="12" fill="var(--wm-off)"/>
  <rect x="44" y="28" width="12" height="6" rx="3" fill="${fill('back')}"/>
  <circle cx="22" cy="40" r="8.5" fill="${fill('shoulders')}"/><circle cx="78" cy="40" r="8.5" fill="${fill('shoulders')}"/>
  <rect x="30" y="34" width="19" height="19" rx="7" fill="${fill('chest')}"/><rect x="51" y="34" width="19" height="19" rx="7" fill="${fill('chest')}"/>
  <rect x="34" y="56" width="32" height="34" rx="8" fill="${fill('core')}"/>
  <rect x="11" y="50" width="9" height="42" rx="4.5" fill="${fill('arms')}"/><rect x="80" y="50" width="9" height="42" rx="4.5" fill="${fill('arms')}"/>
  <rect x="31" y="95" width="17" height="52" rx="8" fill="${fill('legs')}"/><rect x="52" y="95" width="17" height="52" rx="8" fill="${fill('legs')}"/>
  <rect x="33" y="151" width="13" height="34" rx="6" fill="${fill('legs')}" opacity=".7"/><rect x="54" y="151" width="13" height="34" rx="6" fill="${fill('legs')}" opacity=".7"/>
 </svg>`;
 const done=groups.filter(x=>x.sets),todo=groups.filter(x=>!x.sets);
 return `<section class="card wm-card" aria-label="Muscles trained this week">
 <div class="wm-head"><div><h2 class="section-title">Muscles this week</h2><p class="small muted">${esc(sub)}</p></div></div>
 <div class="wm-body-row">${body}<ul class="wm-legend">
  ${done.map(x=>`<li><i style="background:${x.colour}"></i><span><b>${esc(x.label)}</b> · ${esc(x.days.join(', '))}</span></li>`).join('')}
  ${todo.length?`<li class="wm-todo"><i></i><span>${esc(todo.map(x=>x.label).join(', '))} · not yet</span></li>`:''}
 </ul></div>
</section>`;
}
