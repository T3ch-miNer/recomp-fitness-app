import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {holdSecondsFor,holdRemainingMs} from '../giant-set-view.js';

test('timed exercises take their timer length from the Seconds or Minutes box',()=>{
 assert.equal(holdSecondsFor({unit:'seconds'},{reps:20}),20);
 assert.equal(holdSecondsFor({unit:'minutes'},{reps:2}),120);
 assert.equal(holdSecondsFor({unit:'reps'},{reps:12}),0);
 assert.equal(holdSecondsFor({unit:'seconds'},{reps:''}),0);
});

test('a paused hold keeps its remaining time and a running one counts down',()=>{
 assert.equal(holdRemainingMs({paused:true,remainingMs:7000,endsAt:0},99999),7000);
 assert.equal(holdRemainingMs({paused:false,endsAt:15000},10000),5000);
 assert.equal(holdRemainingMs({paused:false,endsAt:1000},5000),0);
});

test('the app completes the set when the hold timer ends and shows a repeat prompt',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const view=readFileSync(new URL('../giant-set-view.js',import.meta.url),'utf8');
 assert.match(app,/case 'hold-start'/);assert.match(app,/left<=0\)\{s\.hold=null;[^}]*tickSet\(h\.ex,h\.set\)/);
 assert.match(view,/Repeat the circuit from/);assert.match(view,/complete<\/b>/);
});

test('v3.15 rounds show their rest countdown and the last set finishes the workout',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const view=readFileSync(new URL('../giant-set-view.js',import.meta.url),'utf8');
 assert.match(app,/function floatingRest\(s\)/);
 assert.match(app,/function syncRestFloat\(workoutOnScreen\)/);
 assert.match(app,/syncRestFloat\(active\);/);
 assert.match(app,/document\.body\.appendChild\(root\)/);
 assert.match(app,/finishWorkout\(\{confirmed:true,auto:true\}\)/);
 assert.match(app,/saved automatically/);
});
