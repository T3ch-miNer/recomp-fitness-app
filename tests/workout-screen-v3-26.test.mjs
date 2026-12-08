import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderGiantSetView} from '../giant-set-view.js';

const ex=(name,ref,notes='',done=false)=>({name,ref,group:'A',notes,targetLabel:'3 × 10–15 reps',unit:'reps',sets:[0,1,2].map(()=>({kg:10,reps:12,done}))});
const session=()=>({exercises:[ex('Leg Press','A1','Back to back, 5 s breather'),ex('RDL','A2'),ex('Wall Sit','A3')]});

test('the exercise you are on comes first, with weight, reps and Complete before the picture',()=>{
 const html=renderGiantSetView(session(),{picture:()=>'<figure class="pic"></figure>',hint:()=>'<span class="last-time">Last time: 10 kg × 12</span>'});
 const now=html.indexOf('wk-now'),inputs=html.indexOf('data-setfield="kg"'),done=html.indexOf('giant-complete'),pic=html.indexOf('class="pic"'),next=html.indexOf('Up next in this');
 assert.ok(now>0&&now<inputs&&inputs<done&&done<pic&&pic<next,'now card → inputs → Complete → picture → up next');
 assert.match(html,/Now · A1/);assert.match(html,/Round 1 of 3/);
 assert.match(html,/Last time: 10 kg × 12/);
});

test('coach notes sit behind an ⓘ button after "Now · A1", with the workout notes too',()=>{
 const html=renderGiantSetView(session(),{workoutNotes:'Cooldown: hold each stretch'});
 assert.match(html,/Now · A1<\/span><details class="wk-info"><summary aria-label="Coach note for Leg Press"/);
 assert.match(html,/<b>Coach note<\/b><p>Back to back, 5 s breather<\/p>/);
 assert.match(html,/<b>Workout notes<\/b><p>Cooldown: hold each stretch<\/p>/);
 assert.doesNotMatch(html,/giant-coach-cue/,'no separate note box in the card');
 const quiet=renderGiantSetView({exercises:[ex('A','A1'),ex('B','A2'),ex('C','A3')]});
 assert.doesNotMatch(quiet,/wk-info/,'no ⓘ when there is nothing to show');
});

test('the round setup stays: groups, rounds and the Rounds / Detailed switch',()=>{
 const html=renderGiantSetView(session());
 assert.match(html,/data-action="giant-group"/);assert.match(html,/data-action="giant-round"/);
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/data-action="giant-view" data-mode="rounds"[^>]*>Rounds</);
 assert.match(app,/data-action="giant-view" data-mode="detailed"[^>]*>Detailed</);
 assert.match(app,/<details class="wk-menu">[\s\S]{0,600}data-action="discard-workout"/,'Discard lives in the ⋯ menu');
 assert.doesNotMatch(app,/Session saved<\/span><span class="workout-header-progress"/);
 assert.match(readFileSync(new URL('../index.html',import.meta.url),'utf8'),/workout-screen\.css/);
});
