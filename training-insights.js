// Recomp training insights (v3.19): a year-at-a-glance activity heatmap and a
// monthly recap with a shareable card. Pure functions plus small renderers.

const DAY=86400000;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};
const iso=d=>d.toISOString().slice(0,10);
const at=date=>new Date(date+'T12:00:00Z');
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const SHORT=MONTHS.map(m=>m.slice(0,3));
const WEEKDAYS=['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];

export function doneSets(w){return (w?.exercises||[]).flatMap(e=>(e.sets||[]).filter(s=>s?.done).map(s=>({...s,exercise:s.exerciseName||e.name})));}
function setsOf(w){return Number.isFinite(Number(w?.sets))&&Number(w.sets)>0?Number(w.sets):doneSets(w).length;}

// Sets per day, keyed by YYYY-MM-DD.
export function setsByDay(history=[]){
 const out={};
 for(const w of history){if(!w?.date)continue;out[w.date]=(out[w.date]||0)+Math.max(1,setsOf(w));}
 return out;
}
export function heatLevel(sets){return sets<=0?0:sets<=8?1:sets<=16?2:sets<=26?3:4;}

// Weeks run Monday to Sunday, oldest first, ending with the week that holds today.
export function heatmapWeeks(history=[],today,weeks=53){
 const per=setsByDay(history),t=at(today),dow=(t.getUTCDay()+6)%7;
 const lastMonday=new Date(t.getTime()-dow*DAY),first=new Date(lastMonday.getTime()-(weeks-1)*7*DAY);
 const out=[];
 for(let w=0;w<weeks;w++){
  const days=[];
  for(let d=0;d<7;d++){
   const date=iso(new Date(first.getTime()+(w*7+d)*DAY));
   days.push({date,sets:per[date]||0,level:heatLevel(per[date]||0),future:date>today});
  }
  out.push(days);
 }
 return out;
}

export function heatmapStats(history=[],today){
 const per=setsByDay(history),yearAgo=iso(new Date(at(today).getTime()-364*DAY));
 const days=Object.keys(per).filter(d=>d>=yearAgo&&d<=today).sort();
 let best=0,run=0,prev=null;
 for(const d of days){run=prev&&at(d)-at(prev)===DAY?run+1:1;best=Math.max(best,run);prev=d;}
 // Current streak counts back from today, or from yesterday when today is still open.
 const back=d=>iso(new Date(at(d).getTime()-DAY));
 let current=0,d=per[today]?today:back(today);
 while(per[d]){current++;d=back(d);}
 return {activeDays:days.length,bestStreak:best,currentStreak:current};
}

export function renderHeatmap(history=[],today){
 const weeks=heatmapWeeks(history,today),stats=heatmapStats(history,today);
 const cell=11,gap=3,step=cell+gap,left=0,top=16,width=weeks.length*step,height=top+7*step;
 let months='',cells='',lastMonth=-1;
 weeks.forEach((week,w)=>{
  const m=Number(week[0].date.slice(5,7))-1;
  if(m!==lastMonth&&Number(week[0].date.slice(8,10))<=7){months+=`<text x="${left+w*step}" y="10" class="heat-month">${SHORT[m]}</text>`;lastMonth=m;}
  week.forEach((day,d)=>{if(day.future)return;
   cells+=`<rect x="${left+w*step}" y="${top+d*step}" width="${cell}" height="${cell}" rx="3" class="heat-cell l${day.level}"><title>${esc(day.date)}: ${day.sets?day.sets+' sets':'rest day'}</title></rect>`;});
 });
 return `<section class="you-card heatmap-card" aria-label="Training heatmap for the past year">
 <div class="you-card-top"><div><span class="eyebrow">Your year</span><h3>${stats.activeDays} training day${stats.activeDays===1?'':'s'}</h3></div><div class="heat-streaks"><b>${stats.currentStreak}</b><span>day streak</span><b>${stats.bestStreak}</b><span>best</span></div></div>
 <div class="heatmap-scroll" data-heatmap-scroll><svg class="heatmap" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${stats.activeDays} training days in the past year">${months}${cells}</svg></div>
 <div class="heat-legend" aria-hidden="true"><span>Less</span>${[0,1,2,3,4].map(l=>`<i class="heat-cell l${l}"></i>`).join('')}<span>More</span></div>
</section>`;
}

// ---------- Monthly recap ----------
export function monthKey(date){return String(date).slice(0,7);}
export function shiftMonthKey(key,delta){const [y,m]=key.split('-').map(Number),d=new Date(Date.UTC(y,m-1+delta,1));return d.toISOString().slice(0,7);}
export function monthLabel(key){const [y,m]=key.split('-').map(Number);return `${MONTHS[m-1]} ${y}`;}

export function monthRecap(history=[],key){
 const inMonth=history.filter(w=>String(w?.date||'').startsWith(key));
 const before=history.filter(w=>String(w?.date||'')<key+'-01');
 const prevKey=shiftMonthKey(key,-1),prev=history.filter(w=>String(w?.date||'').startsWith(prevKey));
 const sets=inMonth.flatMap(doneSets);
 const volume=Math.round(inMonth.reduce((v,w)=>v+(num(w.volume)||doneSets(w).reduce((a,s)=>a+num(s.kg)*num(s.reps),0)),0));
 const prevVolume=Math.round(prev.reduce((v,w)=>v+(num(w.volume)||doneSets(w).reduce((a,s)=>a+num(s.kg)*num(s.reps),0)),0));
 const minutes=Math.round(inMonth.reduce((m,w)=>m+num(w.durationMin),0));
 const byExercise={};for(const s of sets)byExercise[s.exercise]=(byExercise[s.exercise]||0)+1;
 const top=Object.entries(byExercise).sort((a,b)=>b[1]-a[1])[0]||null;
 const best={};for(const s of before.flatMap(doneSets))best[s.exercise]=Math.max(best[s.exercise]||0,num(s.kg));
 const prs=[];const seen={...best};
 for(const w of [...inMonth].sort((a,b)=>String(a.date).localeCompare(String(b.date))))for(const s of doneSets(w)){
  const kg=num(s.kg);if(kg>0&&best[s.exercise]>0&&kg>(seen[s.exercise]||0)){prs.push({exercise:s.exercise,kg,date:w.date});}
  if(kg>(seen[s.exercise]||0))seen[s.exercise]=kg;
 }
 const prBest={};for(const p of prs)if(!prBest[p.exercise]||p.kg>prBest[p.exercise].kg)prBest[p.exercise]=p;
 const days=new Set(inMonth.map(w=>w.date));
 const dow={};for(const d of days){const k=at(d).getUTCDay();dow[k]=(dow[k]||0)+1;}
 const fav=Object.entries(dow).sort((a,b)=>b[1]-a[1])[0];
 return {key,label:monthLabel(key),sessions:inMonth.length,days:days.size,minutes,sets:sets.length,volume,
  prevSessions:prev.length,prevVolume,topExercise:top?{name:top[0],sets:top[1]}:null,
  records:Object.values(prBest).sort((a,b)=>b.kg-a.kg),favouriteDay:fav?WEEKDAYS[fav[0]]:null};
}

const fmt=n=>Math.round(n).toLocaleString('en-GB');
export function recapHeadline(r){
 if(!r.sessions)return 'Nothing logged yet this month. One session gets the ball rolling.';
 const diff=r.sessions-r.prevSessions;
 if(r.prevSessions&&diff>0)return `${diff} more session${diff===1?'':'s'} than last month.`;
 if(r.records.length)return `${r.records.length} new personal best${r.records.length===1?'':'s'}.`;
 return `${r.sessions} session${r.sessions===1?'':'s'} in the bank.`;
}

export function renderMonthRecap(r,{canGoForward=false}={}){
 const tiles=[[fmt(r.sessions),'sessions'],[fmt(r.sets),'sets'],[r.volume>=1000?(Math.round(r.volume/100)/10).toLocaleString('en-GB')+' t':fmt(r.volume)+' kg','lifted'],[r.minutes>=60?Math.floor(r.minutes/60)+' h '+(r.minutes%60)+' m':r.minutes+' min','training']];
 return `<section class="you-card recap-card" aria-label="${esc(r.label)} recap">
 <div class="recap-nav"><button type="button" class="recap-arrow" data-action="recap-month" data-delta="-1" aria-label="Previous month">‹</button><div><span class="eyebrow">Your month</span><h3>${esc(r.label)}</h3></div><button type="button" class="recap-arrow" data-action="recap-month" data-delta="1" aria-label="Next month" ${canGoForward?'':'disabled'}>›</button></div>
 <p class="recap-headline">${esc(recapHeadline(r))}</p>
 ${r.sessions?'':`<button type="button" class="btn primary block recap-start" data-action="tab" data-tab="workouts">Pick a workout</button>`}
 ${!r.sessions?'':`<div class="recap-tiles">${tiles.map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`}
 ${r.topExercise?`<p class="recap-line"><span>Most trained</span><b>${esc(r.topExercise.name)}</b><small>${r.topExercise.sets} set${r.topExercise.sets===1?'':'s'}</small></p>`:''}
 ${r.favouriteDay?`<p class="recap-line"><span>Favourite day</span><b>${esc(r.favouriteDay)}</b></p>`:''}
 ${r.records.length?`<div class="recap-records"><span>New bests</span>${r.records.slice(0,4).map(p=>`<p><b>${esc(p.exercise)}</b><small>${esc(String(p.kg))} kg</small></p>`).join('')}</div>`:''}
 ${r.sessions?`<button type="button" class="btn primary block" data-action="share-recap">Share my month</button>`:''}
</section>`;
}

// A 1080 x 1350 share card drawn on a canvas. Returns a PNG data URL.
export function drawRecapCard(r,{accent='#6331FB',highlight='#88F9C0',doc=globalThis.document}={}){
 const c=doc.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
 const bg=g.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#0b0a1a');bg.addColorStop(1,'#141033');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
 const glow=g.createRadialGradient(880,180,20,880,180,620);glow.addColorStop(0,accent+'88');glow.addColorStop(1,'#0000');g.fillStyle=glow;g.fillRect(0,0,1080,1350);
 const font=(w,s)=>`${w} ${s}px Inter, "Segoe UI", Roboto, sans-serif`;
 g.fillStyle=highlight;g.font=font(700,34);g.fillText('RECOMP · YOUR MONTH',90,140);
 g.fillStyle='#ffffff';g.font=font(800,92);g.fillText(r.label,90,250);
 g.fillStyle='rgba(255,255,255,.72)';g.font=font(500,40);g.fillText(recapHeadline(r),90,320);
 const tiles=[[fmt(r.sessions),'sessions'],[fmt(r.sets),'sets'],[r.volume>=1000?(Math.round(r.volume/100)/10)+' t':fmt(r.volume)+' kg','lifted'],[Math.round(r.minutes/60*10)/10+' h','training']];
 tiles.forEach(([v,l],i)=>{const x=90+(i%2)*460,y=410+Math.floor(i/2)*250;
  g.fillStyle='rgba(255,255,255,.06)';roundRect(g,x,y,420,210,36);g.fill();
  g.fillStyle='#ffffff';g.font=font(800,88);g.fillText(v,x+40,y+120);
  g.fillStyle='rgba(255,255,255,.6)';g.font=font(600,34);g.fillText(l,x+40,y+172);});
 let y=990;
 if(r.topExercise){g.fillStyle='rgba(255,255,255,.6)';g.font=font(600,32);g.fillText('Most trained',90,y);g.fillStyle='#fff';g.font=font(700,44);g.fillText(clip(g,r.topExercise.name,900),90,y+56);y+=130;}
 if(r.records.length){g.fillStyle='rgba(255,255,255,.6)';g.font=font(600,32);g.fillText('New bests',90,y);g.fillStyle=highlight;g.font=font(700,40);g.fillText(clip(g,r.records.slice(0,2).map(p=>`${p.exercise} ${p.kg} kg`).join(' · '),900),90,y+56);}
 g.fillStyle=accent;roundRect(g,90,1250,900,8,4);g.fill();
 return c.toDataURL('image/png');
}
function roundRect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function clip(g,text,max){let t=String(text);while(t.length>3&&g.measureText(t).width>max)t=t.slice(0,-2);return t===String(text)?t:t.trimEnd()+'…';}
