import {getGiantGroups,isRoundDone,pickGiantCursor,ungroupedExerciseIndices,availableItemsForStage,requiredItemsForStage,isItemSatisfied} from './giant-sets.js';
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clock=ms=>{const t=Math.max(0,Math.ceil(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
// Seconds a timed exercise should run for, from the value in its Seconds/Minutes box.
export function holdSecondsFor(exercise,set){const v=Number(set?.reps);if(!(v>0))return 0;return Math.round(exercise?.unit==='minutes'?v*60:exercise?.unit==='seconds'?v:0);}
export function holdRemainingMs(hold,now=Date.now()){if(!hold)return 0;return Math.max(0,hold.paused?hold.remainingMs:hold.endsAt-now);}
function holdControls(session,e,i,round,set){
 const seconds=holdSecondsFor(e,set),hold=session.hold;
 if(!seconds||set?.done)return '';
 if(hold&&hold.ex===i&&hold.set===round){
  const left=holdRemainingMs(hold);
  return `<div class="giant-hold is-running" role="timer" aria-live="off"><b class="hold-clock" data-hold-total="${hold.totalSeconds}">${clock(left)}</b><span>${safe(e.name)}</span>
   <div class="giant-hold-buttons"><button type="button" class="btn ghost" data-action="hold-pause">${hold.paused?'Resume':'Pause'}</button><button type="button" class="btn ghost" data-action="hold-stop">Stop</button></div></div>`;
 }
 return `<button type="button" class="btn primary block giant-hold-start" data-action="hold-start" data-ex="${i}" data-set="${round}">▶ Start ${seconds>=60&&seconds%60===0?seconds/60+' min':seconds+' s'} timer</button>`;
}
export function renderGiantSetView(session,{picture=()=>''}={}){
 const groups=getGiantGroups(session);
 if(!groups.length)return '';
 const cursor=pickGiantCursor(session,groups);
 const selected=groups.find(g=>g.id===cursor.group)||groups[0];
 const round=Math.min(Math.max(0,cursor.round),selected.rounds-1);
 const available=availableItemsForStage(selected,round);
 const required=requiredItemsForStage(selected,round);
 const roundDone=required.filter(item=>isItemSatisfied(selected,item,round)).length;
 const phase=selected.kind==='single'?'Set':['sequence','mixed'].includes(selected.kind)?'Stage':'Round';
 const type=selected.kind==='single'?'Individual exercise':selected.kind==='mixed'?'Mixed sets and alternatives':selected.kind==='sequence'?'Rep sequence':selected.custom?'Your giant set':selected.rounds===1?'Single-round finisher':'Giant set';
 const completeRounds=Array.from({length:selected.rounds},(_,r)=>isRoundDone(selected,r)).filter(Boolean).length;
 const other=ungroupedExerciseIndices(session,groups);
 const steps=available.map(({exercise:e,index:i},ordinal)=>{
  const set=e.sets[round],done=Boolean(set?.done),active=i===cursor.index;
  const alternateOf=selected.alternativeOf?.get(i);
  const primary=selected.items.find(item=>item.index===alternateOf)?.exercise.name;
  const target=safe(e.targetLabel||((round+1)+' of '+e.sets.length+' sets'));
  const ref=safe(e.ref||selected.id+(ordinal+1));
  const value=safe(set?.kg),reps=safe(set?.reps);
  const unit=e.unit==='seconds'?'sec':e.unit==='minutes'?'min':'reps';
  return `<article class="giant-exercise ${active?'is-active':''} ${done?'is-done':''}">
   <button type="button" class="giant-exercise-top" data-action="giant-exercise" data-ex="${i}" aria-current="${active?'step':'false'}">
    <span class="giant-exercise-number">${done?'✓':ordinal+1}</span>
    <span class="giant-exercise-info"><b>${ref} · ${safe(e.name)}</b><small>${alternateOf!=null?'Optional choice instead of '+safe(primary)+' · ':done?'Completed · ':active?'Current · ':'Up next · '}${target}</small></span>
    <span class="giant-exercise-status">${done?'Done':alternateOf!=null?'Option':active?'Now':'View'}</span>
   </button>
   ${active?`${picture(e.name,i)}<div class="giant-active-fields">
    <div class="giant-input-pair">
     <label><span>Weight (kg)</span><input class="input set-input" data-setfield="kg" data-ex="${i}" data-set="${round}" aria-label="Weight for ${safe(e.name)} round ${round+1}" type="number" inputmode="decimal" min="0" step="0.5" value="${Number(set.kg)>0?value:''}" placeholder="—"/></label>
     <label><span>${unit==='sec'?'Seconds':unit==='min'?'Minutes':'Reps'}</span><input class="input set-input" data-setfield="reps" data-ex="${i}" data-set="${round}" aria-label="${unit} for ${safe(e.name)} round ${round+1}" type="number" inputmode="numeric" min="0" step="1" value="${reps}"/></label>
    </div>
    ${holdControls(session,e,i,round,set)}
    <button type="button" class="btn ${done?'giant-undo':holdSecondsFor(e,set)?'ghost':'primary'} block giant-complete" data-action="tick-set" data-ex="${i}" data-set="${round}">${done?'Undo completed set':'✓ Complete & next exercise'}</button>
    <div class="giant-quick-actions">
     <button class="btn ghost" data-action="exercise-video" data-index="${i}">Demonstration</button>
     <button class="btn ghost" data-action="exercise-notes" data-index="${i}">Notes</button>
    </div>
    ${e.notes?`<p class="hint giant-coach-cue">${safe(e.notes)}</p>`:''}
   </div>`:''}
  </article>`;
 }).join('');
 return `<section class="giant-tracker" aria-label="Exercise group tracker">
  <div class="giant-tracker-top">
   <div><span class="eyebrow">ROUND-BASED TRACKER</span><h2>Group ${safe(selected.id)} <span class="giant-muted">· ${type}</span></h2><p>${selected.items.length} exercise${selected.items.length!==1?'s':''} · ${selected.rounds} ${phase.toLowerCase()}${selected.rounds!==1?'s':''} · ${completeRounds} complete</p></div>
   <div class="giant-round-count"><b>${round+1}/${selected.rounds}</b><small>Current ${phase.toLowerCase()}</small></div>
  </div>
  <div class="giant-group-tabs" role="group" aria-label="Choose exercise group">${groups.map(g=>`<button type="button" data-action="giant-group" data-group="${safe(g.id)}" aria-pressed="${g.id===selected.id}" class="${g.id===selected.id?'selected':''}">Group ${safe(g.id)}${Array.from({length:g.rounds},(_,r)=>isRoundDone(g,r)).every(Boolean)?' ✓':''}</button>`).join('')}</div>
  <div class="giant-round-tabs" role="group" aria-label="Choose ${phase.toLowerCase()}">${Array.from({length:selected.rounds},(_,r)=>`<button type="button" data-action="giant-round" data-round="${r}" aria-pressed="${r===round}" class="${r===round?'selected':''} ${isRoundDone(selected,r)?'done':''}">${phase} ${r+1}${isRoundDone(selected,r)?' ✓':''}</button>`).join('')}</div>
  <div class="giant-round-progress" role="status">${phase} ${round+1}: ${roundDone} of ${required.length} exercise${required.length!==1?'s':''} completed</div>
  ${completeRounds===selected.rounds?`<div class="giant-round-done is-final" role="status"><b>✓ Group ${safe(selected.id)} complete</b><span>All ${selected.rounds} ${phase.toLowerCase()}${selected.rounds!==1?'s':''} done. Move on to the next group.</span></div>`:round>0&&isRoundDone(selected,round-1)&&roundDone===0?`<div class="giant-round-done" role="status"><b>✓ ${phase} ${round} of ${selected.rounds} complete</b>${session.rest?`<div class="giant-rest"><span class="giant-rest-label">Rest</span><b class="inline-timer">${clock(holdRemainingMs(session.rest))}</b><div class="giant-hold-buttons"><button type="button" class="btn ghost" data-action="timer-plus">+15 s</button><button type="button" class="btn ghost" data-action="timer-skip">Skip rest</button></div></div>`:''}<span>${selected.kind==='single'?'Rest, then do set '+(round+1)+'.':'Repeat the circuit from '+safe(available[0]?.exercise.ref||selected.id+'1')+' for '+phase.toLowerCase()+' '+(round+1)+'.'}</span></div>`:''}
  <div class="giant-exercises">${steps}</div>
  <div class="giant-round-foot"><span>${isRoundDone(selected,round)?phase+' completed. Rest as needed before continuing.':selected.kind==='single'?'Complete the set, then continue to the next one.':'Complete the exercises shown in order.'}</span></div>
  ${selected.kind==='mixed'?'<p class="giant-other-note">Different numbers of sets are recorded. Later stages show only exercises with a corresponding set. Some movements may be alternatives, so check your coach notes.</p>':''}
  ${selected.kind==='sequence'?'<p class="giant-other-note">Each stage follows the original rep sequence. These are not extra rounds.</p>':''}
  ${selected.notes?`<p class="giant-other-note">${safe(selected.notes)}</p>`:''}
  ${other.length?`<p class="giant-other-note">${other.length} additional exercise${other.length===1?'':'s'} (including any special set sequences) can be edited in Detailed View.</p>`:''}
 </section>`;
}
