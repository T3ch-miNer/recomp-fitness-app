// Native Health Connect bridge for an optional trusted Android Capacitor wrapper.
// An ordinary web PWA cannot access Android Health Connect or Samsung Health directly.
// The bridge is opt-in and never uploads health data.
export const nativeHealthAvailable = () => {
  try{return Boolean(globalThis.Capacitor?.isNativePlatform?.() &&
    typeof globalThis.Capacitor?.Plugins?.RecompHealth?.readDailyActivity === 'function');}
  catch{return false;}
};
export function validateDailyActivity(payload,requestedDate) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)||Number.isNaN(Date.parse(requestedDate+'T12:00:00')))throw new Error('Invalid activity date.');
  if(!payload||payload.date!==requestedDate)throw new Error('Health Connect returned an unexpected date.');
  const combinedSteps=Number(payload.steps),combinedCalories=Number(payload.activeCalories);
  if(!Number.isInteger(combinedSteps)||combinedSteps<0||combinedSteps>250000)throw new Error('Invalid step count from Health Connect.');
  if(!Number.isFinite(combinedCalories)||combinedCalories<0||combinedCalories>30000)throw new Error('Invalid active calories from Health Connect.');
  const round=x=>Math.round(x*10)/10;
  const sources=cleanSources(payload.sources);
  const result={date:requestedDate,steps:combinedSteps,activeCalories:round(combinedCalories),source:'Health Connect'};
  if(!sources.length)return result;
  // Two apps counting the same day (for example Samsung Health and Google Fit)
  // are two measurements of the same steps, not steps to add up. Health
  // Connect's combined total only removes duplicates where records overlap in
  // time, so it can come out near the sum. With several sources, use the
  // largest single app's total for each metric instead.
  const stepSources=sources.filter(s=>s.steps>0),calorieSources=sources.filter(s=>s.activeCalories>0);
  if(stepSources.length>1){
   const best=stepSources.reduce((a,b)=>b.steps>a.steps?b:a);
   result.steps=best.steps;result.stepsFrom=best.name;
  }
  if(calorieSources.length>1)result.activeCalories=round(calorieSources.reduce((a,b)=>b.activeCalories>a.activeCalories?b:a).activeCalories);
  result.sources=sources;result.combinedSteps=combinedSteps;
  return result;
}
const APP_NAMES={'com.sec.android.app.shealth':'Samsung Health','com.google.android.apps.fitness':'Google Fit','com.fitbit.FitbitMobile':'Fitbit','com.garmin.android.apps.connectmobile':'Garmin Connect','android':'This phone'};
export function healthSourceName(app) {
  const id=String(app||'');
  if(APP_NAMES[id])return APP_NAMES[id];
  if(id.startsWith('com.android.healthconnect.phone'))return 'This phone';
  return id.slice(0,80)||'Unknown app';
}
// Per-app totals from the native plugin. Entries that are not well formed are
// dropped: older app builds send no list at all.
function cleanSources(list) {
  if(!Array.isArray(list))return [];
  const out=[];
  for(const item of list.slice(0,20)){
   const steps=Number(item?.steps),activeCalories=Number(item?.activeCalories);
   if(typeof item?.app!=='string'||!item.app||!Number.isInteger(steps)||steps<0||steps>250000)continue;
   if(!Number.isFinite(activeCalories)||activeCalories<0||activeCalories>30000)continue;
   out.push({app:item.app.slice(0,120),name:healthSourceName(item.app),steps,activeCalories:Math.round(activeCalories*10)/10});
  }
  return out;
}
// Short note for the sync message when more than one app reported steps.
export function describeHealthSources(activity) {
  const counted=(activity?.sources||[]).filter(s=>s.steps>0);
  if(counted.length<2)return '';
  return ' Using '+activity.stepsFrom+'. '+counted.filter(s=>s.name!==activity.stepsFrom).map(s=>s.name+' counted '+s.steps.toLocaleString('en-GB')).join(', ')+'.';
}
export async function readHealthConnectDay(date) {
  if(!nativeHealthAvailable())throw new Error('Health Connect requires the native Recomp Android app. It is not accessible directly from this PWA.');
  const plugin=globalThis.Capacitor.Plugins.RecompHealth;
  // The native plugin requests READ_STEPS and READ_ACTIVE_CALORIES_BURNED on demand,
  // after the user taps Sync. No write or background permission is requested.
  const data=await plugin.readDailyActivity({date});
  return validateDailyActivity(data,date);
}
export function mergeDailyActivity(existing,incoming) {
  // Replace a daily aggregate by date, never add overlapping device counts.
  // Preserve any other fields on that day's record and all previous days.
  const data=validateDailyActivity(incoming,incoming?.date);
  const current=Array.isArray(existing)?existing:[];
  const previous=current.find(x=>x?.date===data.date);
  // Drop source details from an earlier sync so they cannot outlive it.
  const kept={...(previous||{})};
  for(const key of ['sources','stepsFrom','combinedSteps'])delete kept[key];
  return [...current.filter(x=>x?.date!==data.date),{...kept,...data}];
}

// ---------- v3.30: weight, heart rate and other apps' workouts ----------
// Exercise types Health Connect uses most often, in plain words.
const EXERCISE_NAMES={2:'Badminton',4:'Baseball',5:'Basketball',8:'Cycling',9:'Indoor cycling',10:'Boot camp',11:'Boxing',13:'Calisthenics',14:'Cricket',16:'Dancing',25:'Elliptical',26:'Exercise class',27:'Fencing',28:'American football',29:'Australian football',31:'Frisbee',32:'Golf',33:'Guided breathing',34:'Gymnastics',35:'Handball',36:'HIIT',37:'Hiking',38:'Ice hockey',39:'Ice skating',44:'Martial arts',46:'Paddling',47:'Paragliding',48:'Pilates',50:'Racquetball',51:'Rock climbing',52:'Roller hockey',53:'Rowing',54:'Rowing machine',55:'Rugby',56:'Running',57:'Treadmill run',58:'Sailing',59:'Scuba diving',60:'Skating',61:'Skiing',62:'Snowboarding',63:'Snowshoeing',64:'Football',65:'Softball',66:'Squash',68:'Stair climbing',69:'Stair machine',70:'Strength training',71:'Stretching',72:'Surfing',73:'Swimming',74:'Pool swim',75:'Table tennis',76:'Tennis',78:'Volleyball',79:'Walking',80:'Water polo',81:'Weightlifting',82:'Wheelchair',83:'Yoga',0:'Workout'};
export function exerciseTypeName(type){return EXERCISE_NAMES[Number(type)]||'Workout';}
const isDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||''));

export function validateHealthExtras(payload){
 const out={weights:[],heartRate:null,workouts:[],sleep:[]};
 if(!payload||typeof payload!=='object')return out;
 for(const w of Array.isArray(payload.weights)?payload.weights.slice(0,200):[]){
  const kg=Number(w?.kg);if(!isDate(w?.date)||!Number.isFinite(kg)||kg<20||kg>400)continue;
  out.weights.push({date:w.date,time:Number(w.time)||0,kg:Math.round(kg*10)/10,from:healthSourceName(w.app)});
 }
 const hr=payload.heartRate;
 if(hr&&typeof hr==='object'){
  const ok=v=>Number.isFinite(Number(v))&&Number(v)>=25&&Number(v)<=250?Math.round(Number(v)):null;
  const clean={avg:ok(hr.avg),min:ok(hr.min),max:ok(hr.max),resting:ok(hr.resting)};
  if(Object.values(clean).some(v=>v!=null))out.heartRate=clean;
 }
 for(const w of Array.isArray(payload.workouts)?payload.workouts.slice(0,100):[]){
  const start=Number(w?.start),end=Number(w?.end);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>24*3600e3)continue;
  const title=String(w?.title||'').trim().slice(0,80);
  out.workouts.push({id:String(w?.id||start).slice(0,80),start,end,minutes:Math.max(1,Math.round((end-start)/60000)),name:title||exerciseTypeName(w?.type),type:Number(w?.type)||0,from:healthSourceName(w?.app)});
 }
 for(const n of Array.isArray(payload.sleep)?payload.sleep.slice(0,100):[]){
  const start=Number(n?.start),end=Number(n?.end);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end-start>20*3600e3||end-start<20*60e3)continue;
  out.sleep.push({start,end,minutes:Math.round((end-start)/60000),from:healthSourceName(n?.app)});
 }
 return out;
}
// v3.31: one night per wake-up day, the longest session (naps don't replace it).
// Nights typed in by hand are kept unless Health Connect has the same day.
export function mergeSleepNights(existing,incoming){
 const day=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 const byDay=new Map((Array.isArray(existing)?existing:[]).filter(x=>x?.date).map(x=>[x.date,x]));
 const fresh=new Map();
 for(const s of incoming||[]){const date=day(s.end),prev=fresh.get(date);if(!prev||s.minutes>prev.minutes)fresh.set(date,{date,start:s.start,end:s.end,minutes:s.minutes,source:'Health Connect',from:s.from});}
 for(const [date,n] of fresh)byDay.set(date,n);
 return [...byDay.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-60);
}
export async function readHealthExtras(days=14){
 const p=globalThis.Capacitor?.Plugins?.RecompHealth;
 if(!nativeHealthAvailable()||typeof p?.readExtras!=='function')return null;
 return validateHealthExtras(await p.readExtras({days}));
}
// Add Health Connect weigh-ins for days that have no weight yet. Never
// overwrites what the person typed. Keeps the latest reading per day.
export function mergeHealthWeights(existing,incoming){
 const list=Array.isArray(existing)?[...existing]:[];
 const byDay=new Map();
 for(const w of incoming||[]){const prev=byDay.get(w.date);if(!prev||w.time>prev.time)byDay.set(w.date,w);}
 let added=0;
 for(const [date,w] of byDay){
  const i=list.findIndex(x=>x?.date===date);
  if(i>=0){if(list[i].source==='Health Connect'&&list[i].kg!==w.kg){list[i]={...list[i],kg:w.kg};}continue;}
  list.push({id:'hc-w-'+date,date,kg:w.kg,source:'Health Connect',from:w.from});added++;
 }
 return {weights:list,added};
}
