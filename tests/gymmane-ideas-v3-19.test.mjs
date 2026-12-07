import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {artSlugFor,artFrameCount,exerciseArt,artSvg,ART_COUNT,ART_CREDIT} from '../exercise-art.js';
import {heatmapWeeks,heatmapStats,heatLevel,renderHeatmap,monthRecap,recapHeadline,renderMonthRecap,shiftMonthKey} from '../training-insights.js';
import {parseCsv,parseWhen,parseDurationMin,importWorkouts} from '../workout-import.js';
import {requiredKit,fitsKit,missingKit,kitAlternatives,defaultPlaces,activeKit} from '../equipment.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('illustrations cover the common FTS exercises and every mapped file exists',()=>{
 for(const n of ['Crunches','Wall Sit','Bench Press','Russian Twists','Goblet Squat','Lat Pull Down','Dumbbell Bicep Curl','Skips / Jump Rope','Leg Raise','Plank Hold'])assert.ok(artSlugFor(n),n);
 assert.equal(artSlugFor('Dumbbell Scoop'),null);
 const files=readdirSync(new URL('../exercise-art/',import.meta.url)).filter(f=>f.endsWith('.json'));
 assert.equal(files.length,ART_COUNT);
 const d=JSON.parse(read('exercise-art/wall-sit.json'));assert.equal(d.frames.length,artFrameCount('wall-sit'));
 assert.match(artSvg(d),/fill-rule="evenodd"/);
 assert.match(exerciseArt('Wall Sit',3),/data-art="wall-sit"[^>]*data-action="exercise-video" data-index="3"/);
 assert.match(ART_CREDIT,/CC BY-SA 4\.0/);assert.match(read('exercise-art.js'),/Everkinetic/);
 assert.match(read('app.js'),/escapeHtml\(ART_CREDIT\)/);
});

test('heatmap levels, weeks and streaks',()=>{
 assert.deepEqual([0,1,9,17,27].map(heatLevel),[0,1,2,3,4]);
 const h=[{date:'2026-12-04',sets:10},{date:'2026-12-05',sets:30},{date:'2026-11-01',sets:5}];
 const weeks=heatmapWeeks(h,'2026-12-06');assert.equal(weeks.length,53);assert.equal(weeks.at(-1).length,7);
 assert.equal(weeks.flat().find(d=>d.date==='2026-12-05').level,4);
 assert.deepEqual(heatmapStats(h,'2026-12-06'),{activeDays:3,bestStreak:2,currentStreak:2});
 assert.match(renderHeatmap(h,'2026-12-06'),/3 training days/);
});

test('monthly recap counts sessions, new bests and compares with last month',()=>{
 const w=(date,kg)=>({date,durationMin:40,exercises:[{name:'Squat',sets:[{kg,reps:5,done:true},{kg:kg-10,reps:5,done:true}]}]});
 const r=monthRecap([w('2026-11-10',100),w('2026-12-02',105),w('2026-12-09',110)],'2026-12');
 assert.equal(r.sessions,2);assert.equal(r.sets,4);assert.equal(r.minutes,80);
 assert.deepEqual(r.records.map(x=>x.kg),[110]);assert.equal(r.topExercise.name,'Squat');
 assert.equal(recapHeadline(r),'1 more session than last month.');
 assert.equal(shiftMonthKey('2026-01',-1),'2025-12');
 assert.match(renderMonthRecap(r),/Share my month/);
});

test('Hevy and Strong CSV exports import as workouts without duplicates',()=>{
 assert.equal(parseCsv('a;b\n"x;1";2')[0].a,'x;1');
 assert.equal(new Date(parseWhen('28 Dec 2024, 18:02')).getHours(),18);
 assert.equal(parseDurationMin('1h 5m'),65);assert.equal(parseDurationMin('3600'),60);
 const hevy='title,start_time,end_time,exercise_title,set_index,set_type,weight_kg,reps,duration_seconds\nPush,"28 Dec 2024, 18:02","28 Dec 2024, 19:02",Bench Press (Barbell),0,warmup,40,10,\nPush,"28 Dec 2024, 18:02","28 Dec 2024, 19:02",Bench Press (Barbell),1,normal,80,8,';
 const a=importWorkouts(hevy);
 assert.equal(a.format,'hevy');assert.equal(a.workouts[0].durationMin,60);assert.equal(a.workouts[0].volume,640);
 assert.equal(a.workouts[0].exercises[0].sets[0].warmup,true);
 assert.equal(importWorkouts(hevy,{existing:a.workouts}).workouts.length,0);
 const strong='Workout #,Date,Workout Name,Duration (sec),Exercise Name,Set Order,Weight (lbs),Reps\n1,2024-03-01 07:00:00,AM,3600,Deadlift (Barbell),1,100,5\n1,2024-03-01 07:00:00,AM,3600,Deadlift (Barbell),Rest Timer,0,0';
 const b=importWorkouts(strong);assert.equal(b.format,'strong');assert.equal(b.workouts[0].exercises[0].sets.length,1);
 assert.equal(b.workouts[0].exercises[0].sets[0].kg,45.36);
 assert.throws(()=>importWorkouts('foo,bar\n1,2'),/Hevy or Strong/);
});

test('equipment profiles decide what fits and suggest swaps that do',()=>{
 assert.deepEqual(requiredKit('Bench Press'),['barbell','bench']);
 assert.deepEqual(requiredKit('Run'),[]);assert.deepEqual(requiredKit('Crunches'),[]);
 assert.ok(requiredKit('Lat Pull Down').includes('cable'));
 const home=['dumbbell','bench','band'];
 assert.equal(fitsKit('Bench Press',home),false);assert.equal(fitsKit('Hammer Curl',home),true);
 assert.deepEqual(missingKit('Back Squat',[]),['Barbell and plates']);
 const alts=kitAlternatives('Bench Press',{kit:home});assert.equal(alts[0],'Dumbbell Bench Press');assert.ok(alts.every(x=>fitsKit(x,home)));
 const p=defaultPlaces('home');assert.equal(p.active,'home');assert.deepEqual(activeKit({places:p.places,activePlace:'home'}),home);
});

test('screens and native widget are wired in',()=>{
 const app=read('app.js');
 for(const s of ["case 'import-workouts'","case 'recap-month'","case 'share-recap'","case 'set-place'","id==='place-add-form'","function kitNote(","publishWidget();","heatmap:renderHeatmap("])assert.ok(app.includes(s),s);
 assert.match(read('you-page.js'),/insightsHtml\.recap/);
 assert.match(read('android-src/MainActivity.java'),/registerPlugin\(RecompWidgetPlugin\.class\)/);
 const script=read('scripts/integrate-android-native.py');
 assert.match(script,/RecompWidget\.kt/);assert.match(script,/recomp_widget_today_info/);
 for(const f of ['layout/recomp_widget_today.xml','xml/recomp_widget_today_info.xml','drawable/recomp_widget_bg.xml'])assert.ok(existsSync(new URL('../android-widget/res/'+f,import.meta.url)),f);
 const sw=read('sw.js');for(const f of ['exercise-art.js','training-insights.js','workout-import.js','equipment.js'])assert.ok(sw.includes(`'./${f}'`),f);
});

test('v3.19.1 backups carry device settings and a fresh phone can restore from the welcome screen',async()=>{
 const {buildBackup,readBackup,readPortableSettings,writePortableSettings,PORTABLE_SETTINGS}=await import('../backup.js');
 const store=new Map([['recomp-palette','blossom'],['recomp-photo-ai-endpoint-v1','https://x.example/scan'],['recomp-cloud-session','secret']]);
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const settings=readPortableSettings(storage);
 assert.deepEqual(settings,{'recomp-palette':'blossom','recomp-photo-ai-endpoint-v1':'https://x.example/scan'});
 assert.ok(!PORTABLE_SETTINGS.includes('recomp-cloud-session'));
 const b=readBackup(JSON.stringify(buildBackup({goals:{},food:[],templates:[]},{settings})));
 const fresh=new Map(),fs={getItem:k=>fresh.get(k)??null,setItem:(k,v)=>fresh.set(k,v)};
 assert.equal(writePortableSettings(b.settings,fs),2);assert.equal(fresh.get('recomp-palette'),'blossom');
 const app=read('app.js'),fr=read('first-run.js');
 assert.match(app,/settings:readPortableSettings\(\)/);assert.match(app,/writePortableSettings\(backup\.settings\)/);
 assert.match(app,/localStorage\.setItem\(FIRST_RUN_KEY,'restored'\)/);assert.match(app,/onRestore:async file=>/);
 assert.match(fr,/Restore a backup/);assert.match(app,/Moving to a new phone or from the website\?/);
});
