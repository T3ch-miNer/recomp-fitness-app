import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recentFoods,sameAsYesterday,copyEntry,suggestFoods,makeSavedMeal,savedMealTotals,previousDay,MEAL_DEFAULTS} from '../food-shortcuts.js';
import {findFood} from '../food-db.js';
import {suggestNext,setsToChange} from '../progression.js';

const row=(foodId,name,date,meal,extra={})=>({id:Math.random().toString(36),foodId,name,date,meal,calories:100,protein:10,...extra});

test('every default suggestion is a real catalogue food',()=>{
 for(const [meal,ids] of Object.entries(MEAL_DEFAULTS))for(const id of ids)assert.ok(findFood(id),`${meal}: ${id}`);
});

test('suggestions follow your habits at that meal, then the defaults',()=>{
 const diary=[row('poha','Poha','2026-12-06','Breakfast'),row('poha','Poha','2026-12-07','Breakfast'),row('rajma','Rajma','2026-12-07','Dinner')];
 const s=suggestFoods({diary,meal:'Breakfast',today:'2026-12-08',findFood});
 assert.equal(s[0].id,'poha');
 assert.ok(!s.some(f=>f.id==='rajma'),'dinner habits stay at dinner');
 assert.ok(s.length>=6);
 const snack=suggestFoods({diary:[],meal:'Snack',today:'2026-12-08',findFood,proteinLeft:60});
 assert.ok(snack.slice(0,3).some(f=>f.per100.protein*4/f.per100.calories>=0.25),'protein-dense snacks rise when protein is short');
});

test('recent foods are newest first and unique',()=>{
 const diary=[row('a','Apple','2026-12-01','Snack'),row('b','Bread','2026-12-02','Breakfast'),row('a','Apple','2026-12-03','Snack')];
 assert.deepEqual(recentFoods(diary).map(r=>r.name),['Apple','Bread']);
});

test('same as yesterday copies a meal to a new day without the old id',()=>{
 assert.equal(previousDay('2026-03-01'),'2026-02-28');
 const diary=[row('a','Eggs','2026-12-07','Breakfast'),row('b','Toast','2026-12-07','Breakfast'),row('c','Dal','2026-12-07','Dinner')];
 const rows=sameAsYesterday(diary,'Breakfast','2026-12-08');
 assert.deepEqual(rows.map(r=>r.name),['Eggs','Toast']);
 const copy=copyEntry(rows[0],{date:'2026-12-08',meal:'Snack'});
 assert.equal(copy.id,undefined);assert.equal(copy.date,'2026-12-08');assert.equal(copy.meal,'Snack');assert.equal(copy.calories,100);
});

test('saved meals keep the foods, drop the dates, and total up',()=>{
 const m=makeSavedMeal([row('a','Eggs','2026-12-07','Breakfast'),row('b','Toast','2026-12-07','Breakfast',{calories:80,protein:3})],{id:'m1'});
 assert.equal(m.name,'Eggs + Toast');assert.equal(m.items[0].date,undefined);assert.equal(m.items[0].id,undefined);
 assert.deepEqual(savedMealTotals(m),{calories:180,protein:13});
 assert.throws(()=>makeSavedMeal([],{id:'x'}));
});

test('bodyweight and timed suggestions fill reps, not weight',()=>{
 const s=suggestNext([{done:true,kg:0,reps:12},{done:true,kg:0,reps:12}],{target:12});
 assert.equal(s.kind,'more');
 assert.deepEqual(setsToChange({sets:[{done:false,reps:12},{done:true,reps:12},{done:false,reps:13}]},s),[0]);
});

test('the app wires the shortcuts into search, diary and Quick add',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const nf=readFileSync(new URL('../nutrition-v2.js',import.meta.url),'utf8');
 for(const a of ['food-same-yesterday','food-save-meal','log-saved-meal','delete-saved-meal'])assert.match(app,new RegExp(`case '${a}'`));
 assert.match(app,/shortcuts:\{/);
 assert.match(nf,/data-nf="log-yesterday"/);assert.match(nf,/Suggested for/);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/food-shortcuts\.js/);
});
