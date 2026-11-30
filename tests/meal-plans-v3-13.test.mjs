import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recipeCollection,filterCollection,recipeFromCollection} from '../recipe-collection.js';
import {MEAL_PLANS,buildMealPlan,planDailyAverage,proteinFamily} from '../meal-plans.js';

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const list=recipeCollection();

test('the collection has 58 breakfasts and 48 snacks, two servings each',()=>{
 const b=filterCollection(list,{meal:'breakfast'}),s=filterCollection(list,{meal:'snack'});
 assert.equal(b.length,58);assert.equal(s.length,48);
 assert.ok([...b,...s].every(r=>r.servings===2));
 assert.ok(filterCollection(list,{meal:'dinner'}).every(r=>r.servings===4));
 assert.ok(filterCollection(list,{meal:'breakfast',tag:'vegan'}).length>=4);
 assert.ok(filterCollection(list,{meal:'snack',tag:'high-protein'}).length>=8);
});

test('copies keep their meal and serving count',()=>{
 const r=filterCollection(list,{meal:'snack'})[0],copy=recipeFromCollection(r);
 assert.equal(copy.meal,'snack');assert.equal(copy.servings,2);
});

test('there are ten plans, each with 7 breakfasts, dinners and snacks',()=>{
 assert.equal(MEAL_PLANS.length,10);
 for(const plan of MEAL_PLANS){
  const built=buildMealPlan(plan.id);
  for(const meal of ['breakfast','dinner','snack']){
   assert.equal(built[meal].length,7,plan.id+' '+meal);
   assert.ok(built[meal].every(r=>r.meal===meal),plan.id+' '+meal+' are the right meal');
  }
  assert.equal(new Set(built.dinner.map(r=>r.id)).size,7,plan.id+' dinners never repeat');
 }
});

test('plans keep their promises',()=>{
 const veg=buildMealPlan('vegetarian'),vegan=buildMealPlan('vegan'),quick=buildMealPlan('quick'),indian=buildMealPlan('indian');
 for(const m of ['breakfast','dinner','snack']){
  assert.ok(veg[m].every(r=>r.tags.includes('vegetarian')),'vegetarian '+m);
  assert.ok(vegan[m].every(r=>r.tags.includes('vegan')),'vegan '+m);
  assert.ok(quick[m].every(r=>r.mins<=30),'quick '+m);
  assert.ok(indian[m].every(r=>r.region==='indian'),'indian '+m);
 }
 const pesc=buildMealPlan('pescatarian');
 assert.equal(pesc.dinner.filter(r=>r.tags.includes('fish')).length,4);
 assert.ok([...pesc.breakfast,...pesc.snack,...pesc.dinner].every(r=>r.diet!=='meat'));
 const world=buildMealPlan('world');
 assert.deepEqual(world.dinner.slice(0,5).map(r=>r.region),['indian','asian','mediterranean','americas','europe-africa']);
});

test('fat-loss is lighter than muscle-gain, and high-protein beats vegan on protein',()=>{
 const avg=id=>planDailyAverage(buildMealPlan(id));
 assert.ok(avg('lean').kcal+400<avg('muscle').kcal);
 assert.ok(avg('high-protein').protein>avg('vegan').protein);
 for(const plan of MEAL_PLANS){const a=avg(plan.id);assert.ok(a.kcal>1200&&a.kcal<2600,plan.id+' '+a.kcal);assert.ok(a.protein>=90,plan.id+' '+a.protein);}
});

test('no main protein appears more than twice in a week of dinners',()=>{
 for(const plan of MEAL_PLANS){
  const counts={};for(const r of buildMealPlan(plan.id).dinner){const f=proteinFamily(r);counts[f]=(counts[f]||0)+1;}
  assert.ok(Object.values(counts).every(n=>n<=2),plan.id+' '+JSON.stringify(counts));
 }
});

test('plans skip anything the household avoids',()=>{
 const noPeanut=r=>!r.ingredients.some(i=>/peanut/i.test(i.name));
 for(const plan of MEAL_PLANS){const built=buildMealPlan(plan.id,{allowed:noPeanut});for(const m of ['breakfast','dinner','snack'])assert.ok(built[m].every(noPeanut),plan.id+' '+m);}
});

test('planner shows three slots a day, logs each, and applies plans',()=>{
 const planner=read('meal-planner.js');
 assert.match(planner,/slotRow\('breakfast',i\)\+slotRow\('dinner',i\)/);
 assert.match(planner,/slotRow\('snack',i\)/);
 assert.match(planner,/kind==='apply-plan'/);
 assert.match(planner,/kind==='log-meal'/);
 assert.match(planner,/\[\['week','Week'\],\['plans','Plans'\]/);
 assert.match(planner,/const meals=servingsOf\(r\)\/2;/);
 for(const f of ['recipes-breakfast.js','recipes-snacks.js','meal-plans.js'])assert.ok(read('sw.js').includes("'./"+f+"'"),f);
});
