// Recomp v3.27: the last step of first-time setup. After the permissions and
// the questions, show in plain words what Recomp will actually do for this
// person, built from their own answers. Shown once.

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const GOALS={
 'body-recomposition':'lose fat and build muscle','recomposition':'lose fat and build muscle',
 'lose-fat':'lose body fat','build-muscle':'build muscle','maintain':'stay active and keep your progress',
 'improve-fitness':'improve your fitness'
};
const fmt=n=>Number(n||0).toLocaleString('en-GB');

export function helpIntroItems(state={},{native=false,watch=false}={}){
 const basic=state.fitnessMode==='basic';
 const goalKey=(basic?state.basicProfile?.goal:state.fitnessProfile?.goal)||state.fitnessProfile?.goal||'';
 const goal=GOALS[goalKey]||'';
 const items=[];
 // 1. The plan
 if(basic&&state.basicProgramme){
  const p=state.basicProgramme;
  const days=(p.daysOfWeek||[]).join(', ');
  items.push({icon:'calendar',title:`Your ${p.days}-day programme`,text:`${p.title}${days?`, suggested for ${days}`:''}. Move days around whenever you like.`});
 }else{
  const n=(state.templates||[]).length;
  const first=(state.templates||[])[0]?.name;
  items.push({icon:'calendar',title:n?`${n} workout plans ready`:'Your workout plans',text:first?`Up next is ${first}. Search any other plan in Workouts and start it in one tap.`:'Build a plan in Workouts, or import one from your coach.'});
 }
 // 2. During the workout
 items.push({icon:'timer',title:'Guided through every set',text:native
  ?'The set you’re on is always at the top. Rest counts down in your notification bar and on the lock screen, with Skip and +30s.'
  :'The set you’re on is always at the top, with a floating rest timer that tells you when to go again.'});
 // 3. Progress
 items.push({icon:'chart',title:'A small step up each time',text:'Recomp remembers what you lifted and suggests the next step: a little more weight, one more rep or a few more seconds.'});
 // 4. Food
 const g=state.goals||{};
 items.push({icon:'food',title:'Food that fits your targets',text:`${g.calories?`${fmt(g.calories)} kcal and ${fmt(g.protein)} g protein a day. `:''}Log by search, photo or barcode, and repeat yesterday’s meals in one tap.`});
 // 5. Watch (APK only)
 if(native)items.push({icon:'watch',title:watch?'Your Galaxy Watch is connected':'Galaxy Watch',text:watch?'Rest countdown, next set and heart rate on your wrist.':'Install the Recomp watch app to see the rest countdown and next set on your wrist.'});
 return {goal,items};
}

const ICONS={
 calendar:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
 timer:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 2.5h4"/>',
 chart:'<path d="M4 19h16M7 16v-4M12 16V8M17 16v-7"/><path d="m6 8 5-4 6 3"/>',
 food:'<path d="M7 3v18M4 3v6a3 3 0 0 0 6 0V3M17 3v18M17 3c-2 2-3 5-3 8h3"/>',
 watch:'<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7V3h6v4M9 17v4h6v-4M12 10v2l1.5 1"/>'
};
const icon=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]||''}</svg>`;

export function helpIntroHtml(state,opts){
 const {goal,items}=helpIntroItems(state,opts);
 return `<div class="help-intro" role="document">
  <span class="help-kicker">You’re all set</span>
  <h2 class="help-title">Here’s how Recomp will help${goal?` you ${esc(goal)}`:''}</h2>
  <ul class="help-list">${items.map(i=>`<li><span class="help-icon">${icon(i.icon)}</span><div><b>${esc(i.title)}</b><p>${esc(i.text)}</p></div></li>`).join('')}</ul>
  <button type="button" class="btn primary block help-go" data-action="help-intro-done">Let’s go</button>
 </div>`;
}
