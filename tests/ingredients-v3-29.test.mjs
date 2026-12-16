import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BASIC_FOODS} from '../basic-foods.js';

const byId=id=>BASIC_FOODS.find(f=>f.id==='basic-'+id);

test('v3.29: sandwich ingredients can be logged one by one', ()=>{
 for(const id of ['white-bread','cheese-slice','mayonnaise','light-mayo','butter-pat','lettuce','chicken-slices','egg-raw','plain-omelette'])assert.ok(byId(id),id);
 assert.ok(BASIC_FOODS.length>=160);
});

test('v3.29: countable foods know the weight of one piece', ()=>{
 assert.deepEqual({...byId('two-boiled-eggs').piece},{grams:50,one:'egg',many:'eggs'});
 assert.equal(byId('two-boiled-eggs').name,'Boiled eggs');
 assert.equal(byId('white-bread').piece.grams,30);
 assert.equal(byId('cheese-slice').piece.one,'slice');
 assert.equal(byId('mayonnaise').piece.grams,15);
 for(const f of BASIC_FOODS.filter(f=>f.piece))assert.ok(f.piece.grams>0&&f.piece.grams<=500&&f.piece.one&&f.piece.many,f.id);
});

test('v3.29: portion screen offers grams, milligrams and pieces', async()=>{
 const src=await readFile(new URL('../nutrition-v2.js',import.meta.url),'utf8');
 assert.match(src,/\['g','Grams'\],\['mg','Milligrams'\],\['pc'/);
 assert.match(src,/unit==='mg'\?n\/1000:unit==='pc'\?n\*p\.grams:n/);
 assert.match(src,/pieces:Number\(qty\)/);
});

test('v3.29: manual entry accepts values per 100 g or per gram', async()=>{
 const src=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.match(src,/<option value="100">Per 100 g \/ 100 ml<\/option><option value="1">Per gram<\/option>/);
 assert.match(src,/const factor=basis==='100'\?eaten\/100:basis==='1'\?eaten:1;/);
});

test('v3.29.1: the group break fires in either view once a whole group is done', async()=>{
 const src=await readFile(new URL('../app.js',import.meta.url),'utf8');
 assert.match(src,/if\(ownGroup&&set\.done&&!ownWasDone&&groupFullyDone\(ownGroup\)\)/);
 assert.match(src,/const allGroups=getGiantGroups\(s\)/);
 assert.match(src,/\$\{!roundMode\?groupBreakCard\(s\):''\}/);
});
