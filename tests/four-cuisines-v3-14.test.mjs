import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recipeCollection,filterCollection,regionOf,FEATURED_CUISINES} from '../recipe-collection.js';
import {FOUR_CUISINE_DINNERS,FOUR_CUISINE_BREAKFASTS,FOUR_CUISINE_SNACKS} from '../recipes-four-cuisines.js';

const FOUR=['Italian','Japanese','Lebanese','Korean'];
const all=recipeCollection();
const added=new Set([...FOUR_CUISINE_DINNERS,...FOUR_CUISINE_BREAKFASTS,...FOUR_CUISINE_SNACKS].map(r=>'collection-'+r[0]));
const mine=all.filter(r=>added.has(r.id));

test('v3.14 adds 15 recipes for each of Italian, Japanese, Lebanese and Korean',()=>{
 assert.equal(mine.length,60);
 for(const c of FOUR){
  const of=mine.filter(r=>r.cuisine===c);
  assert.equal(of.length,15,c);
  assert.equal(of.filter(r=>r.meal==='dinner').length,11,c);
  assert.equal(of.filter(r=>r.meal==='breakfast').length,2,c);
  assert.equal(of.filter(r=>r.meal==='snack').length,2,c);
 }
});

test('new recipes keep the household rules and portion ranges',()=>{
 const banned=/\b(tomato|tomatoes|lemon|lime|orange|citrus|coffee|tofu|soya|soy|miso|gochujang)\b/i;
 for(const r of mine){
  assert.ok(!r.ingredients.some(i=>banned.test(i.name)),r.name);
  const k=r.kcal/r.servings,p=r.protein/r.servings;
  const [lo,hi,minP]=r.meal==='snack'?[150,400,10]:r.meal==='breakfast'?[300,650,20]:[350,800,18];
  assert.ok(k>=lo&&k<=hi,r.name+' '+k);assert.ok(p>=minP,r.name+' '+p);
  if(r.tags.includes('vegetarian'))assert.ok(!r.ingredients.some(i=>/chicken|beef|lamb|turkey|prawn|fish|salmon|tuna|fish sauce/i.test(i.name)),r.name);
 }
});

test('the four cuisines sit in the right regions and filter on their own',()=>{
 assert.equal(regionOf('Lebanese'),'mediterranean');assert.equal(regionOf('Italian'),'mediterranean');
 assert.equal(regionOf('Korean'),'asian');assert.equal(regionOf('Japanese'),'asian');
 for(const c of FOUR){
  assert.ok(FEATURED_CUISINES.includes(c));
  const got=filterCollection(all,{region:'c:'+c,meal:'any'});
  assert.ok(got.length>=15&&got.every(r=>r.cuisine===c),c);
 }
});

test('the planner offers single cuisines and the service worker caches the file',()=>{
 assert.match(readFileSync(new URL('../meal-planner.js',import.meta.url),'utf8'),/Single cuisine/);
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("'./recipes-four-cuisines.js'"));
});
