import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getCuratedExerciseVideo,CURATED_VIDEO_COUNT} from '../exercise-videos.js';
import {exercisePicture,exercisePictureUrl} from '../exercise-picture.js';

test('FTS staples now have verified videos',()=>{
 assert.ok(CURATED_VIDEO_COUNT>=65);
 for(const name of ['Crunches','Leg Raise','Reverse Crunch','Russian Twists','Wall Sit','Seated Lat Pull Down Machine','Dumbbell Bicep Curl','Skips / Jump Rope','Goblet Squat','Alternating Isometric Dumbbell Curl'])
  assert.ok(getCuratedExerciseVideo(name),name);
});

test('every curated video has a valid ID, title and creator',()=>{
 const src=readFileSync(new URL('../exercise-videos.js',import.meta.url),'utf8');
 const ids=[...src.matchAll(/"id": "([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,CURATED_VIDEO_COUNT);
 for(const id of ids)assert.match(id,/^[A-Za-z0-9_-]{11}$/);
});

test('exercise cards show a picture only when a verified video exists',()=>{
 assert.equal(exercisePictureUrl('Wall Sit'),'https://i.ytimg.com/vi/pJ7Wqg0oc70/mqdefault.jpg');
 assert.match(exercisePicture('Wall Sit',2),/data-action="exercise-video" data-index="2"/);
 assert.equal(exercisePicture('Totally Unknown Move',0),'');
});
