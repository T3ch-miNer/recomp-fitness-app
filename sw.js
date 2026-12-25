// Recomp v3.6 (2026-11-04): Body graph and photo compare, step-by-step measuring, fan-out quick add, You insights, reminders prompt.
// v3.8.2: precache the six-stage Advanced journey (personal-journey.js/.css).
// v3.8.3: journey feedback (multi-select, injuries, tape intro) and Import AI plan in Settings.
// v3.8.4: journey and Settings polish pass.
// v3.8.5: Health Connect no longer adds two step-counting apps together.
const CACHE='recomp-shell-v3.31.1';
const CORE=['./','./index.html','./android-safe-area.css','./styles.css','./recomp-boot.css','./app.js','./personal-journey.js','./personal-journey.css','./daily-task-prompt.js','./daily-task-prompt.css','./daily-targets-onboarding.js','./daily-targets-onboarding.css','./workout-recovery.js','./data-controls.css','./scroll-chrome.js','./scroll-chrome.css','./history-view.js','./history-shortcuts.css','./warmup.js','./warmup.css','./muscle-focus.js','./workout-focus-flow.css','./fts-workouts.js','./fts-workouts-5-15.js','./fts-workouts-16-41.js','./exercise-videos.js','./exercise-guides.js','./exercise-demonstration.js','./exercise-picture.js','./wear-bridge.js','./exercise-art.js','./training-insights.js','./workout-import.js','./equipment.js','./basic-foods.js','./food-shortcuts.js','./auto-backup.js','./native-setup.js','./native-setup.css','./onboarding-help.js','./workout-list.js','./workout-list.css','./workout-screen.css','./meal-camera.js','./exercise-demonstration.css','./workout-back.js','./page-history.js','./back-navigation.js','./confirmation-dialog.js','./workout-polish.css','./giant-sets.js','./custom-giant-sets.js','./giant-set-view.js','./giant-sets.css','./food-db.js','./recipe-variations.js','./online-catalogue.js','./online-catalogue.css','./fitness-mode.js','./basic-programmes.js','./basic-onboarding.js','./basic-onboarding.css','./motion-bridge.js','./recomp-motion.js','./anime.esm.min.js','./motion-effects.css','./personal-plan.js','./personalisation.css','./popular-foods.js','./nutrition-v2.js','./nutrition-v2.css','./photo-ai.js','./meal-planner.js','./recipe-collection.js','./recipes-indian.js','./recipes-asian.js','./recipes-mediterranean.js','./recipes-global.js','./recipes-breakfast.js','./recipes-snacks.js','./recipes-four-cuisines.js','./meal-plans.js','./meal-planner.css','./settings-layout.css','./goal-draft.js','./recipe-estimates.js','./health-connect.js','./you-page.js','./you-calendar.js','./you-insights.js','./body-progress.js','./body-progress.css','./reminders.js','./premium-touches.js','./premium-touches.css','./themes.css','./palettes.js','./palette-boot.js','./weekly-checkin.js','./rewards.js','./progression.js','./rest-alert.js','./rest-sounds.js','./bodyweight.js','./home-layout.js','./weekly-muscles.js','./sleep-card.js','./backup.js','./you-page.css','./first-run.js','./first-run.css','./premium.css','./db.js','./cloud.js','./clerk-auth.js'];
const FONT_CACHE='recomp-fonts-v1';
const OPTIONAL=['./icon.svg','./icon-192.png','./icon-512.png','./manifest.webmanifest','./food-recognition-worker.js'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(CORE);
 await Promise.allSettled(OPTIONAL.map(x=>cache.add(x)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(name=>name.startsWith('recomp-shell-')&&name!==CACHE).map(name=>caches.delete(name)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 // Google Fonts: cache after first load so the type stays premium offline.
 if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
  event.respondWith((async()=>{
   const cache=await caches.open(FONT_CACHE);
   const hit=await cache.match(request);
   const network=fetch(request).then(r=>{if(r.ok||r.type==='opaque')cache.put(request,r.clone()).catch(()=>{});return r;}).catch(()=>null);
   return hit||(await network)||Response.error();
  })());return;
 }
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone()).catch(()=>{});}return response;}
   catch{return (await caches.match(request))||(await caches.match('./index.html'))||Response.error();}
  })());return;
 }
 event.respondWith((async()=>{
  const exact=await caches.match(request);
  if(exact)return exact;
  try{const response=await fetch(request);if(response.ok){const cache=await caches.open(CACHE);cache.put(request,response.clone()).catch(()=>{});}return response;}
  catch{return (await caches.match(request,{ignoreSearch:true}))||Response.error();}
 })());
});