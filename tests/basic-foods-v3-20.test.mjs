import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BASIC_FOODS} from '../basic-foods.js';
import {searchFoods,nutrientsForGrams,FOOD_ITEMS} from '../food-db.js';

test('everyday basics are in the catalogue and found first',()=>{
 assert.ok(BASIC_FOODS.length>=120);
 assert.ok(FOOD_ITEMS.slice(0,BASIC_FOODS.length).every(f=>f.type==='basic'));
 for(const [q,name] of [['avocado','Avocado'],['peanut butter','Peanut butter'],['pbj','Peanut butter and jam sandwich'],['omelette','Omelette'],['boiled egg','Boiled Egg'],['avocado toast','Avocado toast']])
  assert.equal(searchFoods(q,3)[0].name,name,q);
});

test('basic foods have sane values, portions and no household-excluded ingredients',()=>{
 for(const f of BASIC_FOODS){
  const p=f.per100,kcal=p.protein*4+p.carbs*4+p.fat*9;
  assert.ok(p.calories>=0&&p.calories<=900,f.name);
  if(p.calories>40&&!/beer|wine/i.test(f.name))assert.ok(Math.abs(kcal-p.calories)/p.calories<0.25,`${f.name}: ${kcal} vs ${p.calories}`);
  assert.ok(f.defaultGrams>0&&f.portion,f.name);
  assert.doesNotMatch(f.name+' '+f.aliases,/tomato|orange|lemon|lime|coffee|tofu|soya|\bsoy\b/i,f.name);
 }
 assert.deepEqual(nutrientsForGrams(BASIC_FOODS.find(f=>f.id==='basic-two-boiled-eggs'),100),{calories:155,protein:12.6,carbs:1.1,fat:10.6,fibre:0});
});

test('basic foods never duplicate a catalogue name',()=>{
 const names=FOOD_ITEMS.map(f=>f.name.toLowerCase());
 assert.equal(new Set(names).size,names.length);
});

test('search screens show portions and the wider catalogue',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8'),nv=readFileSync(new URL('../nutrition-v2.js',import.meta.url),'utf8');
 assert.match(app,/item\.portion\?/);assert.match(nv,/food\.portion\?/);assert.match(app,/everyday basics first/);
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("'./basic-foods.js'"));
});
