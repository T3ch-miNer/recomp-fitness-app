import {hidesWeight} from './bodyweight.js';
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
// v3.29: between groups. Rest has already started; list everything in the
// next group so the person can set up the kit in one go.
function groupBreakHtml(session,selected){
 const b=session.groupBreak;
 if(!b||b.to!==selected.id)return '';
 if(selected.items.some(({exercise})=>exercise.sets.some(x=>x.done)))return '';
 const kind=selected.kind==='single'?'Single exercise':selected.rounds===1?'One round':`${selected.rounds} rounds`;
 const rows=selected.items.map(({exercise:e},k)=>{
  const kg=Number(e.sets?.[0]?.kg)>0?` · ${safe(e.sets[0].kg)} kg`:'';
  return `<li><span class="giant-break-ref">${safe(e.ref||selected.id+(k+1))}</span><span><b>${safe(e.name)}</b><small>${safe(e.targetLabel||'')}${kg}</small></span></li>`;
 }).join('');
 return `<section class="giant-break" role="status" aria-live="polite">
  <span class="giant-break-kicker">Group ${safe(b.from)} done · Resting</span>
  <h3>Great work. Get ready for Group ${safe(selected.id)}</h3>
  <p>${selected.items.length} exercise${selected.items.length===1?'':'s'} · ${kind}. Set up what you need while the rest timer runs.</p>
  <ol class="giant-break-list">${rows}</ol>
  <button type="button" class="btn primary block" data-action="giant-start-group">I'm ready, start Group ${safe(selected.id)}</button>
 </section>`;
}
// v3.29.1: the same break card for Detailed view.
export function groupBreakCard(session){
 const b=session?.groupBreak;if(!b)return '';
 const selected=getGiantGroups(session).find(g=>g.id===b.to);
 return selected?`<div class="giant-break-detailed">${groupBreakHtml(session,selected)}</div>`:'';
}
export function renderGiantSetView(session,{picture=()=>'',hint=()=>'',workoutNotes=''}={}){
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
  // v3.26: the exercise you're on comes first and is compact. Name, then the
  // weight/reps boxes and Complete, then the picture. Coach notes sit behind ⓘ.
  if(active){
   const note=String(e.notes||'').trim(),extra=String(workoutNotes||'').trim();
   const info=note||extra?`<details class="wk-info"><summary aria-label="Coach note for ${safe(e.name)}" title="Coach note">i</summary><div class="wk-info-pop" role="note">${note?`<b>Coach note</b><p>${safe(note)}</p>`:''}${extra?`<b>Workout notes</b><p>${safe(extra)}</p>`:''}</div></details>`:'';
   return `<article class="giant-exercise is-active wk-now ${done?'is-done':''}" aria-current="step">
    <div class="wk-now-top"><span class="wk-now-label">Now · ${ref}</span>${info}<span class="wk-now-set">${phase} ${round+1} of ${selected.rounds}</span></div>
    <h3 class="wk-now-name">${safe(e.name)}</h3>
    <p class="wk-now-target">${alternateOf!=null?'Optional choice instead of '+safe(primary)+' · ':''}${target}</p>
    ${hint(e,i)?`<div class="wk-now-hint">${hint(e,i)}</div>`:''}
    <div class="giant-active-fields">
     <div class="giant-input-pair">
      ${hidesWeight(e)?`<div class="giant-bw"><span>Bodyweight</span><button type="button" class="giant-bw-btn" data-action="show-weight" aria-label="Bodyweight. Add a weight" data-ex="${i}"><u>+ Add kg</u></button></div>`:`<label><span>Weight (kg)</span><input class="input set-input" data-setfield="kg" data-ex="${i}" data-set="${round}" aria-label="Weight for ${safe(e.name)} round ${round+1}" type="number" inputmode="decimal" min="0" step="0.5" value="${Number(set.kg)>0?value:''}" placeholder="—"/></label>`}
      <label><span>${unit==='sec'?'Seconds':unit==='min'?'Minutes':'Reps'}</span><input class="input set-input" data-setfield="reps" data-ex="${i}" data-set="${round}" aria-label="${unit} for ${safe(e.name)} round ${round+1}" type="number" inputmode="numeric" min="0" step="1" value="${reps}"/></label>
     </div>
     ${holdControls(session,e,i,round,set)}
     <button type="button" class="btn ${done?'giant-undo':holdSecondsFor(e,set)?'ghost':'primary'} block giant-complete" data-action="tick-set" data-ex="${i}" data-set="${round}">${done?'Undo completed set':'✓ Complete & next exercise'}</button>
    </div>
    ${picture(e.name,i)}
    <div class="giant-quick-actions">
     <button class="btn ghost" data-action="exercise-video" data-index="${i}">Demonstration</button>
     <button class="btn ghost" data-action="exercise-notes" data-index="${i}">My notes</button>
    </div>
   </article>`;
  }
  return `<article class="giant-exercise ${done?'is-done':''}">
   <button type="button" class="giant-exercise-top" data-action="giant-exercise" data-ex="${i}" aria-current="false">
    <span class="giant-exercise-number">${done?'✓':safe(ref)}</span>
    <span class="giant-exercise-info"><b>${safe(e.name)}</b><small>${alternateOf!=null?'Optional choice instead of '+safe(primary)+' · ':done?'Completed · ':''}${target}</small></span>
    <span class="giant-exercise-status">${done?'Done':alternateOf!=null?'Option':'›'}</span>
   </button>
  </article>`;
 });
 const activeAt=available.findIndex(({index})=>index===cursor.index);
 const nowHtml=activeAt>=0?steps[activeAt]:'';
 const restHtml=steps.filter((_,k)=>k!==activeAt).join('');
 return `<section class="giant-tracker" aria-label="Exercise group tracker">
  <div class="giant-tracker-top wk-track">
   <span><b>Group ${safe(selected.id)}</b> · ${type}</span><span>${phase} ${round+1} of ${selected.rounds} · ${roundDone}/${required.length} done</span>
  </div>
  ${groupBreakHtml(session,selected)}
  <div class="giant-group-tabs" role="group" aria-label="Choose exercise group">${groups.map(g=>`<button type="button" data-action="giant-group" data-group="${safe(g.id)}" aria-pressed="${g.id===selected.id}" class="${g.id===selected.id?'selected':''}">Group ${safe(g.id)}${Array.from({length:g.rounds},(_,r)=>isRoundDone(g,r)).every(Boolean)?' ✓':''}</button>`).join('')}</div>
  <div class="giant-round-tabs" role="group" aria-label="Choose ${phase.toLowerCase()}">${Array.from({length:selected.rounds},(_,r)=>`<button type="button" data-action="giant-round" data-round="${r}" aria-pressed="${r===round}" class="${r===round?'selected':''} ${isRoundDone(selected,r)?'done':''}">${phase} ${r+1}${isRoundDone(selected,r)?' ✓':''}</button>`).join('')}</div>
  ${completeRounds===selected.rounds?`<div class="giant-round-done is-final" role="status"><b>✓ Group ${safe(selected.id)} complete</b><span>All ${selected.rounds} ${phase.toLowerCase()}${selected.rounds!==1?'s':''} done. Move on to the next group.</span></div>`:round>0&&isRoundDone(selected,round-1)&&roundDone===0?`<div class="giant-round-done" role="status"><b>✓ ${phase} ${round} of ${selected.rounds} complete</b><span>${selected.kind==='single'?'Rest, then do set '+(round+1)+'.':'Repeat the circuit from '+safe(available[0]?.exercise.ref||selected.id+'1')+' for '+phase.toLowerCase()+' '+(round+1)+'.'}</span></div>`:''}
  <div class="giant-exercises">${nowHtml}${restHtml?`<p class="wk-next-label">Up next in this ${phase.toLowerCase()}</p>${restHtml}`:''}</div>
  ${isRoundDone(selected,round)?`<p class="giant-other-note">${phase} completed. Rest as needed before continuing.</p>`:''}
  ${selected.kind==='mixed'?'<p class="giant-other-note">Different numbers of sets are recorded. Later stages show only exercises with a corresponding set. Some movements may be alternatives, so check your coach notes.</p>':''}
  ${selected.kind==='sequence'?'<p class="giant-other-note">Each stage follows the original rep sequence. These are not extra rounds.</p>':''}
  ${selected.notes?`<p class="giant-other-note">${safe(selected.notes)}</p>`:''}
  ${other.length?`<p class="giant-other-note">${other.length} additional exercise${other.length===1?'':'s'} (including any special set sequences) can be edited in Detailed View.</p>`:''}
 </section>`;
}
