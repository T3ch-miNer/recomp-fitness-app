// Import workout history from Hevy and Strong CSV exports (v3.19).
// Both apps export one row per set. Rows are grouped back into workouts and
// turned into Recomp history entries. Nothing leaves the phone.

const num=v=>{const x=Number(String(v??'').replace(',','.'));return Number.isFinite(x)?x:0;};
const LB=0.45359237;
const MONTHS={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};

export function parseCsv(text){
 const src=String(text||'').replace(/^\uFEFF/,'');
 const firstLine=src.split(/\r?\n/,1)[0]||'';
 const delim=(firstLine.match(/;/g)||[]).length>(firstLine.match(/,/g)||[]).length?';':',';
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<src.length;i++){
  const c=src[i];
  if(quoted){if(c==='"'){if(src[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=c;continue;}
  if(c==='"')quoted=true;
  else if(c===delim){row.push(field);field='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&src[i+1]==='\n')i++;row.push(field);field='';if(row.some(x=>x!==''))rows.push(row);row=[];}
  else field+=c;
 }
 row.push(field);if(row.some(x=>x!==''))rows.push(row);
 if(!rows.length)return [];
 const head=rows[0].map(h=>h.trim().toLowerCase());
 return rows.slice(1).map(r=>Object.fromEntries(head.map((h,i)=>[h,(r[i]??'').trim()])));
}

// "2024-12-28 18:02:00", "2024-12-28T18:02:00Z" or Hevy's "28 Dec 2024, 18:02".
export function parseWhen(value){
 const v=String(value||'').trim();if(!v)return null;
 const hevy=v.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/);
 if(hevy&&MONTHS[hevy[2].toLowerCase()]!=null)return new Date(Number(hevy[3]),MONTHS[hevy[2].toLowerCase()],Number(hevy[1]),Number(hevy[4]),Number(hevy[5])).getTime();
 const isoish=v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
 if(isoish&&!/[zZ]|[+-]\d{2}:?\d{2}$/.test(v))return new Date(Number(isoish[1]),Number(isoish[2])-1,Number(isoish[3]),Number(isoish[4]||12),Number(isoish[5]||0),Number(isoish[6]||0)).getTime();
 const t=Date.parse(v);return Number.isFinite(t)?t:null;
}
const localDate=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};

// Strong's duration is seconds in newer exports and "1h 5m" in older ones.
export function parseDurationMin(value){
 const v=String(value||'').trim();if(!v)return 0;
 if(/^\d+(\.\d+)?$/.test(v))return Math.round(Number(v)/60);
 const h=v.match(/(\d+)\s*h/),m=v.match(/(\d+)\s*m/);
 return (h?Number(h[1])*60:0)+(m?Number(m[1]):0);
}

export function detectFormat(rows){
 const k=Object.keys(rows[0]||{});
 if(k.includes('exercise_title')&&k.includes('start_time'))return 'hevy';
 if(k.includes('exercise name')&&(k.includes('set order')||k.includes('workout name')))return 'strong';
 return null;
}

function setRows(rows,format){
 const out=[];
 for(const r of rows){
  if(format==='hevy'){
   const start=parseWhen(r.start_time);if(start==null||!r.exercise_title)continue;
   const end=parseWhen(r.end_time);
   const kg=r.weight_kg!==undefined&&r.weight_kg!==''?num(r.weight_kg):num(r.weight_lbs)*LB;
   out.push({key:`${r.title}|${r.start_time}`,start,end,name:r.title||'Imported workout',exercise:r.exercise_title,
    kg:Math.round(kg*100)/100,reps:num(r.reps),seconds:num(r.duration_seconds),warmup:/warm/i.test(r.set_type||''),order:num(r.set_index)});
  }else{
   const start=parseWhen(r.date);const ex=r['exercise name'];
   if(start==null||!ex||/rest timer/i.test(r['set order']||''))continue;
   const weightKey=Object.keys(r).find(k=>/^weight/.test(k));
   const lbs=/lb/.test(weightKey||'');
   const kg=num(r[weightKey])*(lbs?LB:1);
   const dur=r['duration (sec)']??r['duration'];
   const mins=parseDurationMin(r['duration (sec)']!==undefined?r['duration (sec)']:dur);
   out.push({key:`${r['workout name']}|${r.date}`,start,end:mins?start+mins*60000:null,name:r['workout name']||'Imported workout',exercise:ex,
    kg:Math.round(kg*100)/100,reps:num(r.reps),seconds:num(r.seconds),warmup:/^w$/i.test(r['set order']||''),order:num(r['set order'])});
  }
 }
 return out;
}

const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);};

export function importWorkouts(text,{existing=[]}={}){
 const rows=parseCsv(text);
 const format=detectFormat(rows);
 if(!format)throw new Error('This file does not look like a Hevy or Strong export. Export a CSV from Hevy (Settings › Export data) or Strong (Settings › Export data) and try again.');
 const groups=new Map();
 for(const s of setRows(rows,format)){if(!groups.has(s.key))groups.set(s.key,[]);groups.get(s.key).push(s);}
 const known=new Set(existing.map(w=>w?.id));
 const workouts=[];let skipped=0;
 for(const [key,sets] of groups){
  const id=`import-${format}-${hash(key)}`;
  if(known.has(id)){skipped++;continue;}
  const exercises=[];
  for(const s of sets){
   let e=exercises.find(x=>x.name===s.exercise);
   if(!e){e={id:`${id}-${exercises.length}`,name:s.exercise,unit:s.seconds&&!s.reps?'seconds':'reps',sets:[]};exercises.push(e);}
   e.sets.push({reps:s.seconds&&!s.reps?s.seconds:s.reps,kg:s.kg,done:true,...(s.warmup?{warmup:true}:{})});
  }
  const first=sets[0],start=first.start,end=first.end||null;
  const work=sets.filter(s=>!s.warmup);
  workouts.push({id,source:format,date:localDate(start),name:first.name,startedAt:start,endedAt:end||start,
   durationMin:end?Math.max(1,Math.round((end-start)/60000)):0,sets:work.length,
   volume:Math.round(work.reduce((v,s)=>v+s.kg*s.reps,0)),exercises});
 }
 workouts.sort((a,b)=>a.startedAt-b.startedAt);
 return {format,workouts,skipped,sets:workouts.reduce((n,w)=>n+w.exercises.reduce((m,e)=>m+e.sets.length,0),0)};
}
