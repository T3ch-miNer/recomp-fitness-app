import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {helpIntroItems,helpIntroHtml} from '../onboarding-help.js';

test('the help screen is built from their answers',()=>{
 const basic={fitnessMode:'basic',basicProfile:{goal:'lose-fat'},basicProgramme:{days:3,title:'Lose body fat',daysOfWeek:['Monday','Wednesday','Friday']},goals:{calories:2000,protein:140}};
 const b=helpIntroItems(basic,{native:false});
 assert.equal(b.goal,'lose body fat');
 assert.match(b.items[0].title,/3-day programme/);assert.match(b.items[0].text,/Monday, Wednesday, Friday/);
 assert.match(b.items.find(i=>i.icon==='food').text,/2,000 kcal and 140 g protein/);
 assert.ok(!b.items.some(i=>i.icon==='watch'),'no watch item on the website');
 assert.doesNotMatch(b.items[1].text,/lock screen/,'website copy does not promise the lock-screen countdown');
 const adv={fitnessMode:'advanced',fitnessProfile:{goal:'body-recomposition'},templates:[{name:'Workout 1 · Leg Day'},{name:'Workout 2'}],goals:{calories:2200,protein:150}};
 const a=helpIntroItems(adv,{native:true,watch:true});
 assert.equal(a.goal,'lose fat and build muscle');
 assert.match(a.items[0].text,/Up next is Workout 1 · Leg Day/);
 assert.match(a.items[1].text,/lock screen/);
 assert.match(a.items.at(-1).title,/Galaxy Watch is connected/);
 assert.match(helpIntroHtml(adv,{native:true}),/Here’s how Recomp will help you lose fat and build muscle/);
 assert.match(helpIntroHtml(adv,{native:true}),/data-action="help-intro-done"/);
});

test('APK fresh installs ask for permissions before the welcome and questions',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/if\(freshInstall&&isNativeApp\(\)&&!permissionSetupDone\(\)\)openPermissionSetup\(\{onDone:\(\)=>\{refreshNativeStatus\(\);startFirstRun\(\);\}\}\);\s*else startFirstRun\(\);/);
 assert.ok(app.indexOf('const startFirstRun=()=>{')<app.indexOf('showFirstRunWelcome({'),'the welcome only starts inside startFirstRun');
 assert.match(app,/if\(permissionSetupDone\(\)\)\{window\.clearInterval\(t\);return;\}/,'the later check never opens setup twice');
});

test('the help screen comes once, at the end of setup, before reminders',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const fn=app.slice(app.indexOf('function maybeShowReminderPrompt(){'),app.indexOf('function trainingDaysForReminders('));
 assert.ok(fn.indexOf("state.helpIntroSeen!==true")<fn.indexOf("modal={type:'reminder-prompt'}"));
 assert.match(app,/case 'help-intro-done':state\.helpIntroSeen=true;/);
 assert.match(fn,/state\.reminderPromptSeen===true/,'people who already finished setup never see it');
});
