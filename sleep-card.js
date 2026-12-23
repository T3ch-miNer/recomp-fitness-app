// v3.31 Sleep card for the You page: drag the moon (bedtime) and the sun
// (wake-up) to plan tonight, and see your last 7 nights from Health Connect
// or nights you logged yourself.

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// The dial runs from 20:00 on the left to 10:00 on the right, over the top.
export const DIAL_START=20*60,DIAL_SPAN=14*60;
const CX=150,CY=150,R=112,A0=200,A1=-20;
export const DEFAULT_PLAN=Object.freeze({bed:23*60,wake:7*60});

export const hm=mins=>`${Math.floor(mins/60)}h ${String(Math.round(mins%60)).padStart(2,'0')}m`;
export const clock=mins=>{const m=((Math.round(mins)%1440)+1440)%1440;return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;};
// Minutes after 20:00 (0..840) for a time of day.
export const toDial=mins=>(((mins-DIAL_START)%1440)+1440)%1440;
export const fromDial=d=>(DIAL_START+d)%1440;
const angleOf=d=>(A0+(A1-A0)*(d/DIAL_SPAN))*Math.PI/180;
export function pointAt(d){const a=angleOf(d);return {x:+(CX+R*Math.cos(a)).toFixed(1),y:+(CY-R*Math.sin(a)).toFixed(1)};}
function arc(d0,d1){const p=pointAt(d0),q=pointAt(d1),large=Math.abs((A1-A0)*(d1-d0)/DIAL_SPAN)>180?1:0;return `M${p.x} ${p.y} A${R} ${R} 0 ${large} 1 ${q.x} ${q.y}`;}
// Snap a point on the dial (in viewBox units) to 15-minute steps.
export function dialFromPoint(x,y){
 let deg=Math.atan2(CY-y,x-CX)*180/Math.PI;
 if(deg<-90)deg+=360;
 const t=Math.max(0,Math.min(1,(A0-deg)/(A0-A1)));
 return Math.round(t*DIAL_SPAN/15)*15;
}
export function cleanPlan(plan){
 let bed=toDial(Number.isFinite(plan?.bed)?plan.bed:DEFAULT_PLAN.bed),wake=toDial(Number.isFinite(plan?.wake)?plan.wake:DEFAULT_PLAN.wake);
 if(bed>DIAL_SPAN)bed=toDial(DEFAULT_PLAN.bed);if(wake>DIAL_SPAN)wake=toDial(DEFAULT_PLAN.wake);
 if(wake-bed<180)wake=Math.min(DIAL_SPAN,bed+180),bed=Math.min(bed,wake-180);
 return {bed:fromDial(bed),wake:fromDial(wake)};
}
const verdict=m=>m<6*60?['Short night','warn']:m<7*60?['A bit short','warn']:m<=9*60?['On target','good']:['Long night','warn'];

export function lastNights(nights=[],day,count=7){
 const out=[];const d=new Date(day+'T12:00:00');
 for(let i=count-1;i>=0;i--){const x=new Date(d);x.setDate(d.getDate()-i);const key=`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;out.push({date:key,label:x.toLocaleDateString('en-GB',{weekday:'narrow'}),night:(nights||[]).find(n=>n.date===key)||null});}
 return out;
}

export function sleepCardHtml({plan,nights=[],day,native=false}){
 const p=cleanPlan(plan),bed=toDial(p.bed),wake=toDial(p.wake),dur=wake-bed,[label,tone]=verdict(dur);
 const ticks=[20,22,0,2,4,6,8,10].map(h=>{const d=toDial(h*60),a=angleOf(d),x=CX+(R-26)*Math.cos(a),y=CY-(R-26)*Math.sin(a);return `<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle" class="sd-tick">${String(h).padStart(2,'0')}</text>`;}).join('');
 const mp=pointAt(bed),sp=pointAt(wake);
 const week=lastNights(nights,day);
 const got=week.filter(w=>w.night),avg=got.length?Math.round(got.reduce((t,w)=>t+w.night.minutes,0)/got.length):0,good=got.filter(w=>w.night.minutes>=420&&w.night.minutes<=540).length;
 const last=week.at(-1).night;
 const max=Math.max(600,...got.map(w=>w.night.minutes));
 return `<section class="you-card sleep-card" aria-labelledby="sleep-title">
 <div class="you-card-top"><h2 id="sleep-title">Sleep</h2><span class="you-muted">${last?`Last night ${hm(last.minutes)}`:'Drag to plan tonight'}</span></div>
 <svg class="sleep-dial" viewBox="0 0 300 172" data-sleep-dial data-bed="${bed}" data-wake="${wake}" role="group" aria-label="Sleep plan: bed ${clock(p.bed)}, wake ${clock(p.wake)}">
  <path d="${arc(0,DIAL_SPAN)}" class="sd-track"/>
  <path d="${arc(bed,wake)}" class="sd-range" data-sd-range/>
  ${ticks}
  <text x="150" y="118" text-anchor="middle" class="sd-dur" data-sd-dur>${hm(dur)}</text>
  <text x="150" y="140" text-anchor="middle" class="sd-times" data-sd-times>${clock(p.bed)} → ${clock(p.wake)}</text>
  <g class="sd-handle sd-moon" data-sd-handle="bed" transform="translate(${mp.x} ${mp.y})" tabindex="0" role="slider" aria-label="Bedtime" aria-valuetext="${clock(p.bed)}"><circle r="17"/><path d="M4 -8a9 9 0 1 0 5 15a7 7 0 1 1 -5 -15z"/></g>
  <g class="sd-handle sd-sun" data-sd-handle="wake" transform="translate(${sp.x} ${sp.y})" tabindex="0" role="slider" aria-label="Wake-up time" aria-valuetext="${clock(p.wake)}"><circle r="17"/><circle r="6" class="sd-sun-core"/></g>
 </svg>
 <div class="sleep-chips"><span class="sc-bed" data-sd-bed>☾ Bed ${clock(p.bed)}</span><span class="sc-wake" data-sd-wake>☀ Wake ${clock(p.wake)}</span><span class="sc-verdict ${tone}" data-sd-verdict>${label}</span></div>
 <div class="sleep-week">
  <div class="sw-top"><span>Last 7 nights</span><span>${got.length?`avg ${hm(avg)} · ${good} good`:'No nights yet'}</span></div>
  <div class="sw-bars">${week.map(w=>`<span class="swb"><span class="swb-bar ${w.night?(w.night.minutes>=420&&w.night.minutes<=540?'good':'short'):''}" style="height:${w.night?Math.max(6,w.night.minutes/max*100).toFixed(1):0}%" title="${w.night?esc(hm(w.night.minutes)):'No data'}"></span><small>${esc(w.label)}</small></span>`).join('')}</div>
  ${got.length?'':`<p class="you-caption">${native?'Allow Sleep in Settings → Connected apps, or log a night yourself.':'Log a night yourself, or use the phone app to bring in sleep from Health Connect.'}</p>`}
 </div>
 <div class="you-actions"><button type="button" class="btn ghost" data-action="sleep-log">Log last night</button></div>
</section>`;
}

// Live dragging; onChange({bed,wake}) gets clock minutes when the drag ends.
export function enableSleepDial(onChange,doc=globalThis.document){
 let drag=null;
 const update=(svg,which,d)=>{
  let bed=Number(svg.dataset.bed),wake=Number(svg.dataset.wake);
  if(which==='bed')bed=Math.max(0,Math.min(d,wake-180));else wake=Math.min(DIAL_SPAN,Math.max(d,bed+180));
  svg.dataset.bed=bed;svg.dataset.wake=wake;
  const mp=pointAt(bed),sp=pointAt(wake),dur=wake-bed,[label,tone]=verdict(dur);
  svg.querySelector('[data-sd-handle="bed"]').setAttribute('transform',`translate(${mp.x} ${mp.y})`);
  svg.querySelector('[data-sd-handle="wake"]').setAttribute('transform',`translate(${sp.x} ${sp.y})`);
  svg.querySelector('[data-sd-range]').setAttribute('d',arc(bed,wake));
  svg.querySelector('[data-sd-dur]').textContent=hm(dur);
  svg.querySelector('[data-sd-times]').textContent=`${clock(fromDial(bed))} → ${clock(fromDial(wake))}`;
  const card=svg.closest('.sleep-card');
  card.querySelector('[data-sd-bed]').textContent=`☾ Bed ${clock(fromDial(bed))}`;
  card.querySelector('[data-sd-wake]').textContent=`☀ Wake ${clock(fromDial(wake))}`;
  const v=card.querySelector('[data-sd-verdict]');v.textContent=label;v.className=`sc-verdict ${tone}`;
 };
 const pointIn=(svg,e)=>{const r=svg.getBoundingClientRect();return {x:(e.clientX-r.left)*300/r.width,y:(e.clientY-r.top)*172/r.height};};
 doc.addEventListener('pointerdown',e=>{
  const h=e.target.closest?.('[data-sd-handle]');if(!h)return;
  const svg=h.closest('[data-sleep-dial]');e.preventDefault();
  drag={svg,which:h.dataset.sdHandle};try{h.setPointerCapture?.(e.pointerId);}catch{}
 });
 doc.addEventListener('pointermove',e=>{if(!drag)return;const pt=pointIn(drag.svg,e);update(drag.svg,drag.which,dialFromPoint(pt.x,pt.y));});
 const end=()=>{if(!drag)return;const {svg}=drag;drag=null;onChange({bed:fromDial(Number(svg.dataset.bed)),wake:fromDial(Number(svg.dataset.wake))});};
 doc.addEventListener('pointerup',end);doc.addEventListener('pointercancel',end);
 // Keyboard: arrows move the focused handle by 15 minutes.
 doc.addEventListener('keydown',e=>{
  const h=e.target.closest?.('[data-sd-handle]');if(!h||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const svg=h.closest('[data-sleep-dial]'),which=h.dataset.sdHandle,cur=Number(svg.dataset[which]);
  update(svg,which,cur+(['ArrowRight','ArrowUp'].includes(e.key)?15:-15));
  onChange({bed:fromDial(Number(svg.dataset.bed)),wake:fromDial(Number(svg.dataset.wake))});
 });
}
