// The You dashboard keeps wellbeing events device-local. It is deliberately not part
// of Recomp's cloud-backed fitness state, so phone usage is never uploaded by backup.
import {phoneCard,screenWeek} from './you-insights.js';
import {streakBadge} from './rewards.js';
const KEY='recomp-you-local-v1';
const DEFAULT_HABITS=[
 {id:'rest',label:'Make time to unwind'},
 {id:'focus',label:'Take a screen-free break'},
 {id:'sleep',label:'Keep a regular sleep routine'}
];
export const isNativeWellbeingAvailable=()=>Boolean(globalThis.Capacitor?.isNativePlatform?.()&&
 typeof globalThis.Capacitor?.Plugins?.RecompWellbeing?.readDay==='function');
export function getYouData(){
 try {
  const data=JSON.parse(localStorage.getItem(KEY)||'{}');
  return {
   habits:Array.isArray(data.habits)?data.habits.filter(h=>h&&typeof h.id==='string'&&typeof h.label==='string').slice(0,12):DEFAULT_HABITS,
   checks:data.checks&&typeof data.checks==='object'?data.checks:{},
   device:data.device&&typeof data.device==='object'?data.device:{}
  };
 }catch{return {habits:DEFAULT_HABITS,checks:{},device:{}};}
}
const store=data=>localStorage.setItem(KEY,JSON.stringify(data));
export function setYouHabit(id,date,checked){
 const d=getYouData();
 if(!d.habits.some(h=>h.id===id))return;
 d.checks[date]??={};
 d.checks[date][id]=Boolean(checked);
 store(d);
}
export function addYouHabit(label){
 const cleaned=String(label||'').trim().slice(0,70);
 if(!cleaned)throw Error('Enter a habit name.');
 const d=getYouData();
 if(d.habits.length>=12)throw Error('Maximum 12 habits.');
 d.habits.push({id:'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),label:cleaned});
 store(d);
}
export function removeYouHabit(id){
 const d=getYouData();
 d.habits=d.habits.filter(h=>h.id!==id);
 store(d);
}
export function todayHabitStats(data,date){
 const list=data.habits||[];
 const completed=list.filter(h=>data.checks?.[date]?.[h.id]===true).length;
 return {completed,total:list.length,all:list.length>0&&completed===list.length};
}
export function habitStreak(data,date){
 // An unfinished current day does not immediately reset yesterday's streak.
 let cursor=new Date(date+'T12:00:00');
 let days=0;
 if(!todayHabitStats(data,date).all)cursor.setDate(cursor.getDate()-1);
 for(let i=0;i<365;i++){
  const key=cursor.getFullYear()+'-'+String(cursor.getMonth()+1).padStart(2,'0')+'-'+String(cursor.getDate()).padStart(2,'0');
  if(!todayHabitStats(data,key).all)break;
  days++;cursor.setDate(cursor.getDate()-1);
 }
 return days;
}
export function validateDeviceDay(payload,date){
 if(!payload||payload.date!==date)throw Error('Unexpected date returned by Android.');
 const minutes=Number(payload.screenMinutes),unlocks=Number(payload.unlocks);
 if(!Number.isFinite(minutes)||minutes<0||minutes>1440||!Number.isInteger(unlocks)||unlocks<0||unlocks>3000)throw Error('Invalid wellbeing statistics.');
 return {date,screenMinutes:Math.round(minutes),unlocks,recordedAt:new Date().toISOString()};
}
export async function readAndroidWellbeingDay(date){
 if(!isNativeWellbeingAvailable())throw Error('Automatic phone usage is only available in the Android app.');
 return validateDeviceDay(await globalThis.Capacitor.Plugins.RecompWellbeing.readDay({date}),date);
}
export async function openUsageSettings(){
 if(!isNativeWellbeingAvailable())throw Error('Install the Recomp Android app to access Android Usage Access settings.');
 await globalThis.Capacitor.Plugins.RecompWellbeing.openUsageSettings();
}
export function rememberDeviceDay(data){
 const d=getYouData();d.device[data.date]=validateDeviceDay(data,data.date);
 const cutoff=Date.now()-31*86400000;
 for(const key of Object.keys(d.device))if(Date.parse(key+'T12:00:00')<cutoff)delete d.device[key];
 store(d);
}
// Backups: the raw habits and phone-use data, and a way to put it back.
export function getYouRaw(){try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch{return null;}}
export function replaceYouData(data){if(data&&typeof data==='object')store(data);}
export function clearDeviceDays(){const d=getYouData();d.device={};store(d);}
// Friendly feedback on screen-on time. Totals include work and messaging, so
// the bands are generous and the tone suggests rather than scolds.
const hm=min=>Math.floor(min/60)+'h '+String(min%60).padStart(2,'0')+'m';
export function screenTimeFeedback({minutes,unlocks=null,recent=[],partial=false}={}){
 if(!Number.isFinite(minutes))return null;
 const so=partial?' so far':'';
 let level,title,message,tip;
 if(minutes<=120){level='good';title='Nicely balanced';message=`${hm(minutes)} of screen time${so}. That leaves plenty of room for training, rest and people.`;}
 else if(minutes<=240){level='okay';title='A reasonable day';message=`${hm(minutes)} of screen time${so}.`;tip='Build in one screen-free break, like a walk after lunch.';}
 else if(minutes<=360){level='high';title='On the high side';message=`${hm(minutes)} of screen time${so}.`;tip='Pick a wind-down time and put the phone away 30 minutes before bed, or swap 20 minutes of scrolling for a walk.';}
 else{level='heavy';title='A heavy screen day';message=`${hm(minutes)} of screen time${so}.`;tip='Try an app timer in Android\'s Digital Wellbeing settings, and charge your phone outside the bedroom tonight.';}
 const history=recent.filter(Number.isFinite);
 let trend='';
 if(history.length>=3&&!partial){
  const avg=Math.round(history.reduce((a,b)=>a+b,0)/history.length),diff=minutes-avg;
  if(diff>=30)trend=`That's ${hm(diff)} more than your recent average of ${hm(avg)}.`;
  else if(diff<=-30)trend=`That's ${hm(-diff)} less than your recent average of ${hm(avg)}. Nice work.`;
  else trend=`Close to your recent average of ${hm(avg)}.`;
 }
 const checks=Number.isFinite(unlocks)&&unlocks>100?`You unlocked your phone ${unlocks} times. Turning off non-essential notifications cuts the urge to check.`:'';
 return {level,title,message,tip:tip||'',trend,checks};
}
export function recentScreenMinutes(device,date,days=7){
 const out=[];const d=new Date(date+'T12:00:00');
 for(let i=1;i<=days;i++){
  d.setDate(d.getDate()-1);
  const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  if(device?.[key])out.push(Number(device[key].screenMinutes));
 }
 return out;
}
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prettyMinutes=value=>value==null?'Not connected':Math.floor(value/60)+'h '+String(value%60).padStart(2,'0')+'m';
// v3.20 You page widgets: reorder, hide and add back. Calmer defaults.
export const YOU_WIDGETS=Object.freeze([
 ['calendar','Calendar','Your days at a glance'],
 ['insight','Weekly insight','One line about your week'],
 ['checkin','Weekly check-in','Weight and measurements trend'],
 ['habits','Habits','Daily habits and streak'],
 ['training','Training weeks','Workouts per week'],
 ['sleep','Sleep','Plan tonight and see last nights'],
 ['recap','Monthly recap','Your month in numbers'],
 ['heatmap','Year heatmap','Training days this year'],
 ['mood','Mood','How you have been feeling'],
 ['phone','Phone use','Screen time and unlocks']
]);
export const YOU_DEFAULT_HIDDEN=Object.freeze(['mood','heatmap','phone','insight']);
export function youLayoutOrder(layout){
 const ids=YOU_WIDGETS.map(w=>w[0]),saved=(layout?.order||[]).filter(id=>ids.includes(id));
 return [...saved,...ids.filter(id=>!saved.includes(id))];
}
export function moveYouWidget(layout,id,delta){
 const order=youLayoutOrder(layout),i=order.indexOf(id),j=i+delta;
 if(i<0||j<0||j>=order.length)return {...layout,order};
 [order[i],order[j]]=[order[j],order[i]];
 return {...layout,order,hidden:[...(layout?.hidden||YOU_DEFAULT_HIDDEN)]};
}
export function toggleYouWidget(layout,id){
 const hidden=new Set(layout?.hidden||YOU_DEFAULT_HIDDEN);
 hidden.has(id)?hidden.delete(id):hidden.add(id);
 return {...layout,order:youLayoutOrder(layout),hidden:[...hidden]};
}
function youLayoutEditor(order,hidden){
 const info=Object.fromEntries(YOU_WIDGETS.map(([id,title,desc])=>[id,{title,desc}]));
 return `<section class="you-card you-layout-editor" aria-label="Customise the You page"><h3>Your page</h3><p class="you-caption">Show only what helps. Use the arrows to reorder.</p><ol>${order.map((id,i)=>`<li class="${hidden.has(id)?'is-hidden':''}"><div><b>${esc(info[id].title)}</b><span>${esc(info[id].desc)}</span></div><div class="you-layout-controls"><button type="button" class="you-move" data-action="you-widget-move" data-widget="${id}" data-delta="-1" aria-label="Move ${esc(info[id].title)} up" ${i===0?'disabled':''}>↑</button><button type="button" class="you-move" data-action="you-widget-move" data-widget="${id}" data-delta="1" aria-label="Move ${esc(info[id].title)} down" ${i===order.length-1?'disabled':''}>↓</button><button type="button" class="you-toggle ${hidden.has(id)?'':'is-on'}" role="switch" aria-checked="${hidden.has(id)?'false':'true'}" data-action="you-widget-toggle" data-widget="${id}" aria-label="Show ${esc(info[id].title)}"><span></span></button></div></li>`).join('')}</ol><button type="button" class="btn ghost small-btn" data-action="you-widget-reset">Reset to default</button></section>`;
}
export function renderYouPage({date,dailyTasksDone=0,dailyTasksTotal=0,calendarHtml='',headerHtml='',insightsHtml={},hour=new Date().getHours(),layout=null,editing=false}){
 const data=getYouData(),habit=todayHabitStats(data,date),streak=habitStreak(data,date);
 const device=data.device[date],native=isNativeWellbeingAvailable();
 const fb=device?screenTimeFeedback({minutes:Number(device.screenMinutes),unlocks:Number(device.unlocks),recent:recentScreenMinutes(data.device,date),partial:hour<21}):null;
 const feedbackHtml=fb?`<div class="you-screen-feedback ${fb.level}" aria-live="polite"><span class="you-feedback-mark" aria-hidden="true"></span><div><strong>${esc(fb.title)}</strong><p>${esc(fb.message)}${fb.trend?' '+esc(fb.trend):''}</p>${fb.tip?`<p class="you-feedback-tip">${esc(fb.tip)}</p>`:''}${fb.checks?`<p class="you-feedback-tip">${esc(fb.checks)}</p>`:''}</div></div>`:'';
 const phoneOpts={feedbackHtml,unlocks:device?Number(device.unlocks):null,native,hasToday:Boolean(device)};
 const phone=typeof insightsHtml.phone==='function'?insightsHtml.phone(phoneOpts):phoneCard(screenWeek(data.device,date),phoneOpts);
 const blocks={
  calendar:calendarHtml,
  insight:insightsHtml.insight?`<section class="you-insight" aria-label="Weekly insight"><span class="you-insight-mark" aria-hidden="true">✦</span><p>${esc(insightsHtml.insight)}</p></section>`:'',
  checkin:insightsHtml.checkin||'',
  mood:insightsHtml.mood||'',
  recap:insightsHtml.recap||'',
  heatmap:insightsHtml.heatmap||'',
  training:insightsHtml.training||'',
  sleep:insightsHtml.sleep||'',
  phone:`${phone}
 ${native?`<div class="you-actions you-usage-actions"><button class="btn" data-action="you-usage-settings">Usage Access settings</button><button class="btn primary" data-action="you-refresh-device">Refresh usage</button>${device?'<button class="btn ghost" data-action="you-clear-device" data-hold="1500">Hold to clear usage history</button>':''}</div>`:''}`,
  habits:` <div class="you-section-title"><h2>Habits</h2><span>${streak} day streak · ${habit.completed} of ${habit.total} today</span></div>
 ${streakBadge(streak)}
 <section class="you-card you-habit-list" aria-label="Daily habits">
  <div class="you-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${habit.total}" aria-valuenow="${habit.completed}" aria-label="Habits completed today"><span style="width:${habit.total?Math.round(100*habit.completed/habit.total):0}%"></span></div>
  ${data.habits.length?data.habits.map(h=>`<div class="you-habit"><label><input type="checkbox" data-you-habit="${esc(h.id)}" ${data.checks?.[date]?.[h.id]?'checked':''}/><span>${esc(h.label)}</span></label><button class="you-remove-habit" data-action="you-remove-habit" data-id="${esc(h.id)}" data-hold="1200" title="Hold to remove" aria-label="Hold to remove ${esc(h.label)}">×</button></div>`).join(''):'<p class="you-caption">Add a habit that helps you switch off, like a screen-free walk.</p>'}
  <form id="you-add-habit-form" class="you-add-form"><input class="input" name="habit" type="text" maxlength="70" placeholder="Add your own habit" required aria-label="New wellbeing habit"/><button type="submit" class="btn primary">Add</button></form>
  <p class="you-caption">${dailyTasksDone} of ${dailyTasksTotal} Recomp tasks done today. Habits and phone use stay on this phone, not in cloud backup.</p>
 </section>`
 };
 const order=youLayoutOrder(layout),hidden=new Set(layout?.hidden||YOU_DEFAULT_HIDDEN);
 const header=`${headerHtml||'<header class="you-header"><span class="eyebrow">Your wellbeing</span><h1 class="page-title">You.</h1><p class="subhead">Small daily wins, without the pressure.</p></header>'}`;
 const customise=`<div class="you-customise-bar"><button type="button" class="btn ghost you-customise-btn" data-action="you-customise" aria-expanded="${editing?'true':'false'}">${editing?'Done':'Customise page'}</button></div>`;
 const editor=editing?youLayoutEditor(order,hidden):'';
 const body=order.filter(id=>!hidden.has(id)&&blocks[id]).map(id=>`<div class="you-block" data-you-block="${id}">${blocks[id]}</div>`).join('\n');
 return `${header}${customise}${editor}${body||'<p class="you-empty">Everything is hidden. Tap Customise page to add widgets back.</p>'}`;
}
