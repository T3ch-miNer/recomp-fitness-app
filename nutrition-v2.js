import {searchFoods,findFood,nutrientsForGrams,FOOD_ITEMS} from './food-db.js';
import {openMealCamera,cameraSupported} from './meal-camera.js';
import {DEFAULT_PHOTO_AI_ENDPOINT,savePhotoAiEndpoint,getPhotoAiEndpoint,getPhotoAiSessionToken,getPhotoAiSavedAccessToken,rememberPhotoAiSessionToken,savePhotoAiDeviceToken,forgetPhotoAiDeviceToken,scanPhotoWithWorker,checkPhotoAiConnection,explainPhotoAiFailure,buildAiDishDiaryEntry} from './photo-ai.js';

// One focused food-logging flow for Recomp. Local-only photos, free offline recipes,
// optional browser-side recognition, community barcode lookups. Save is always explicit.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nutrients=['calories','protein','carbs','fat','fibre'];
const meals=['Breakfast','Lunch','Dinner','Snack'];
const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export function mealForHour(hour=new Date().getHours()) {return hour>=5&&hour<11?'Breakfast':hour>=11&&hour<16?'Lunch':hour>=16&&hour<22?'Dinner':'Snack';}
const glyphs={
 search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 5 5"/>',
 photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8" r="1.5"/><path d="m4 18 5-5 4 3 3-4 5 6"/>',
 barcode:'<path d="M3 5v14M6 5v14M9 5v14M13 5v14M16 5v14M21 5v14"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>'
};
const ico=name=>`<svg class="nf-svg" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]||''}</svg>`;
const amount=(food,grams)=>nutrientsForGrams(food,Number(grams));
const fmt=(value)=>Math.round(Number(value)||0).toLocaleString('en-GB');
const mealOptions=current=>meals.map(m=>`<option ${current===m?'selected':''} value="${m}">${m}</option>`).join('');

export function openNutrition({mode='home',meal,save,manual,notify,lookupProduct,shortcuts=null}={}) {
 let page=['home','search','photo','barcode'].includes(mode)?mode:'home';
 // Opened straight into one mode (from the quick-add menu): Back from that page closes the sheet.
 const entryPage=page;
 let selectedMeal=meals.includes(meal)?meal:mealForHour();
 let date=localDate(),query='',selected=null,grams=100,priorPage='search',unit='g',qty=100;
 let imageFile=null,imageURL='',photoStep='choose',photoQuery='',photoSearchVisible=false,photoSeparateMode=false,photoFoods=[],suggestions=[],recognising=false;
 let barcode='',barcodeStatus='',looking=false,cameraStream=null,scanInterval=null,scannerControls=null,scannerToken=0,saving=false,notice='';
 let disposed=false,requestNumber=0,recognitionWorker=null,recognitionTimeout=null;
 let aiEndpoint=getPhotoAiEndpoint(),aiAccessToken=getPhotoAiSessionToken(),aiMeal=null,aiModel='',aiScanning=false,aiAbort=null,aiRequestId=0;
 let aiStatus='idle',aiMessage='',aiIssue='';
 let lastRenderedPage=null,lastRenderedPhotoStep=null;
 const host=document.createElement('div');host.className='nf-overlay';host.setAttribute('role','presentation');
 document.body.appendChild(host);
 const focusWas=document.activeElement;
 document.body.classList.add('nf-open');
 function stopCamera(){scannerToken++;if(scanInterval)clearInterval(scanInterval);scanInterval=null;try{scannerControls?.stop();}catch{}scannerControls=null;if(cameraStream){cameraStream.getTracks().forEach(t=>t.stop());cameraStream=null;}}
 function stopRecognition(){
  requestNumber++;
  if(recognitionTimeout)clearTimeout(recognitionTimeout);
  recognitionTimeout=null;
  if(recognitionWorker){recognitionWorker.terminate();recognitionWorker=null;}
  recognising=false;
 }
 function stopAiScan(){aiRequestId++;aiAbort?.abort();aiAbort=null;aiScanning=false;}
 function close(){if(disposed)return;disposed=true;stopAiScan();stopRecognition();stopCamera();if(imageURL)URL.revokeObjectURL(imageURL);host.remove();document.body.classList.remove('nf-open');document.removeEventListener('keydown',escapeKey);if(focusWas?.isConnected)focusWas.focus({preventScroll:true});}
 function escapeKey(e){if(e.key==='Escape'){e.preventDefault();close();}}
 document.addEventListener('keydown',escapeKey);
 function title(){return ({home:'Add food',search:'Search foods',portion:'Review food',photo:'Photo meal',barcode:'Scan barcode'})[page]||'Add food';}
 function field(label,id,type='text',value='',attrs=''){return `<label class="nf-field"><span>${label}</span><input id="${id}" type="${type}" value="${esc(value)}" ${attrs}></label>`;}
 function mealDateFields(){return `<div class="nf-detail-fields">${field('Date','nf-date','date',date,'required')}<label class="nf-field"><span>Meal</span><select id="nf-meal">${mealOptions(selectedMeal)}</select></label></div>`;}
 function macros(food,qty){
  if(!food||!(Number(qty)>0))return '';
  let v;try{v=amount(food,qty);}catch{return '';}
  const value=k=>food?.per100?.[k]==null?'—':fmt(v[k])+'g';
  const missing=food.source==='Open Food Facts'?nutrients.filter(k=>food.per100?.[k]==null):[];
  return `<div class="nf-macros"><div class="nf-kcal"><span>${food.source==='Open Food Facts'?'Packaged nutrition':'Estimated nutrition'}</span><strong>${fmt(v.calories)} <small>kcal</small></strong></div><div class="nf-macro-grid"><span><b>${value('protein')}</b><small>Protein</small></span><span><b>${value('carbs')}</b><small>Carbs</small></span><span><b>${value('fat')}</b><small>Fat</small></span><span><b>${value('fibre')}</b><small>Fibre</small></span></div>${missing.length?`<p class="nf-missing-note">Not listed: ${missing.map(esc).join(', ')}. You can fill in these values from the packet. Unfilled values are logged as 0 and labelled incomplete.</p>`:''}</div>`;
 }
 function foodRow(food){return `<button class="nf-food-result" type="button" data-nf="pick" data-id="${esc(food.id)}"><span><b>${esc(food.name)}</b><small>${food.defaultGrams?`${food.portion?esc(food.portion):`1 serving · ${fmt(food.defaultGrams)} g`} · ${fmt(Math.round(food.per100.calories*food.defaultGrams/100))} kcal`:`100 g · ${fmt(food.per100.calories)} kcal`}</small></span><span class="nf-result-arrow" aria-hidden="true">+</span></button>`;}
 function results(q,limit=12){if(!String(q||'').trim()&&shortcuts)return quickPicks();return searchFoods(q,limit).map(foodRow).join('')||'<p class="nf-empty">No matching food. Try another name or enter it manually.</p>';}
 // Empty search: shortcuts for the meal being logged, before any typing.
 function quickPicks(){
  const fmtKcal=rows=>fmt(Math.round(rows.reduce((t,r)=>t+(Number(r.calories)||0),0)));
  const chips=`<div class="nf-meal-chips" role="group" aria-label="Meal">${meals.map(m=>`<button type="button" class="nf-meal-chip ${m===selectedMeal?'active':''}" data-nf="meal-chip" data-meal="${m}" aria-pressed="${m===selectedMeal}">${m}</button>`).join('')}</div>`;
  let yesterday=[],saved=[],suggested=[],recent=[];
  try{yesterday=shortcuts.yesterday?.(selectedMeal,date)||[];saved=shortcuts.savedMeals?.()||[];suggested=shortcuts.suggest?.(selectedMeal)||[];recent=(shortcuts.recent?.()||[]).map(r=>findFood(r.foodId)).filter(Boolean);}catch(err){console.warn('Food shortcuts unavailable:',err);}
  const shown=new Set(suggested.map(f=>f.id));recent=recent.filter(f=>!shown.has(f.id)).slice(0,5);
  const repeat=yesterday.length?`<button type="button" class="nf-repeat" data-nf="log-yesterday"><span class="nf-repeat-icon" aria-hidden="true">↻</span><span><b>Same as yesterday</b><small>${yesterday.length} ${yesterday.length===1?'food':'foods'} · ${fmtKcal(yesterday)} kcal · ${esc(yesterday.map(r=>r.name).slice(0,3).join(', '))}${yesterday.length>3?'…':''}</small></span><span class="nf-result-arrow" aria-hidden="true">+</span></button>`:'';
  const mealsHtml=saved.length?`<h4 class="nf-section">Your meals</h4><div class="nf-saved-meals">${saved.map(m=>`<button type="button" class="nf-saved-meal" data-nf="log-saved" data-id="${esc(m.id)}"><b>${esc(m.name)}</b><small>${m.items.length} ${m.items.length===1?'food':'foods'} · ${fmtKcal(m.items)} kcal</small></button>`).join('')}</div>`:'';
  return `${chips}${repeat}${mealsHtml}${suggested.length?`<h4 class="nf-section">Suggested for ${esc(selectedMeal.toLowerCase())}</h4>${suggested.map(foodRow).join('')}`:''}${recent.length?`<h4 class="nf-section">Recent</h4>${recent.map(foodRow).join('')}`:''}`;
 }
 function home(){return `<p class="nf-intro">How would you like to log your food?</p><div class="nf-choice-list">
 <button class="nf-choice" data-nf="go" data-mode="search"><span class="nf-choice-icon">${ico('search')}</span><span><b>Search food</b><small>Everyday basics and Indian meals · works offline</small></span><span class="nf-chevron">›</span></button>
 <button class="nf-choice" data-nf="go" data-mode="photo"><span class="nf-choice-icon">${ico('photo')}</span><span><b>Photo meal</b><small>Take a photo or choose from your gallery</small></span><span class="nf-chevron">›</span></button>
 <button class="nf-choice" data-nf="go" data-mode="barcode"><span class="nf-choice-icon">${ico('barcode')}</span><span><b>Scan barcode</b><small>Look up packaged foods</small></span><span class="nf-chevron">›</span></button></div><button class="nf-text-action nf-home-manual" data-nf="manual">Enter nutrition manually</button>`;}
 // v3.30: the search intro shows until the first food is logged, then stays out of the way.
 // v3.30: remember how each food was last logged ("2 eggs", "30 g"), on this device.
 function lastUnitFor(id){try{return JSON.parse(localStorage.getItem('recomp-food-units')||'{}')[id]||null;}catch{return null;}}
 function rememberUnit(id){try{const all=JSON.parse(localStorage.getItem('recomp-food-units')||'{}');all[id]={unit,qty:Number(qty)};const keys=Object.keys(all);if(keys.length>400)delete all[keys[0]];localStorage.setItem('recomp-food-units',JSON.stringify(all));}catch{}}
 function introSeen(){try{return localStorage.getItem('recomp-nf-intro-seen')==='1';}catch{return false;}}
 function markIntroSeen(){try{localStorage.setItem('recomp-nf-intro-seen','1');}catch{}}
 function search(){return `${introSeen()?'':`<p class="nf-subtle">${FOOD_ITEMS.length.toLocaleString('en-GB')} foods, from everyday basics like eggs and avocado to Indian home cooking. Find one, then confirm the portion.</p>`}<label class="nf-field nf-search-field"><span class="nf-sr">Find a food</span><input id="nf-search" type="search" value="${esc(query)}" placeholder="Search egg, avocado, roti, dal…" autocomplete="off" spellcheck="false"></label><div id="nf-results" class="nf-food-results">${results(query)}</div><button class="nf-text-action" data-nf="manual">Can't find it? Enter manually</button>`;}
 // v3.29: a portion can be weighed (g or mg) or counted (pieces, slices, servings).
 function pieceOf(food){return food?.piece||{grams:Number(food?.defaultGrams)||100,one:'serving',many:'servings'};}
 function toGrams(){const p=pieceOf(selected),n=Number(qty);if(!Number.isFinite(n))return NaN;return unit==='mg'?n/1000:unit==='pc'?n*p.grams:n;}
 function unitLabel(){const p=pieceOf(selected);return unit==='mg'?'mg':unit==='pc'?(Number(qty)===1?p.one:p.many):'g / ml';}
 function unitHint(){const p=pieceOf(selected);if(unit==='pc')return `1 ${esc(p.one)} ≈ ${fmt(p.grams)} g · ${fmt(toGrams())} g in total`;if(unit==='mg')return `${(toGrams()||0).toLocaleString('en-GB',{maximumFractionDigits:3})} g`;return '';}
 function unitSwitch(){const p=pieceOf(selected);return `<div class="nf-units" role="radiogroup" aria-label="Portion unit">${[['g','Grams'],['mg','Milligrams'],['pc',p.many.charAt(0).toUpperCase()+p.many.slice(1)]].map(([k,l])=>`<button type="button" role="radio" aria-checked="${unit===k}" class="${unit===k?'on':''}" data-nf="unit" data-unit="${k}">${esc(l)}</button>`).join('')}</div>`;}
 function portion(){
  const packaged=selected?.source==='Open Food Facts';
  const edit=packaged?`<div class="nf-product-edit"><h4>Nutrition per 100 g / 100 ml</h4><p>Confirm the German package label or correct incomplete community data.</p><div class="nf-product-fields">${nutrients.map(k=>`<label class="nf-field"><span>${esc({calories:'Energy (kcal)',protein:'Protein (g)',carbs:'Carbohydrates (g)',fat:'Fat (g)',fibre:'Fibre (g)'}[k])}</span><input type="number" min="0" max="100000" step="0.1" inputmode="decimal" data-nf-per100="${k}" value="${selected.per100?.[k]==null?'':esc(selected.per100[k])}" placeholder="Not listed"></label>`).join('')}</div></div>`:'';
  return `<div class="nf-picked"><span class="nf-overline">${packaged?'PACKAGED FOOD · GERMAN LABEL':selected?.type==='basic'?'EVERYDAY FOOD · TYPICAL VALUES':'INDIAN HOME-FOOD ESTIMATE'}</span><h3>${esc(selected?.name)}</h3><p>${packaged?`Open Food Facts · ${esc(selected?.brand||'Community product')} ${selected?.cached?'· Cached':''}${selected?.stores?' · Shops listed: '+esc(selected.stores):''}. Always check the packet.`:selected?.type==='basic'?`${esc(selected.portion||'')}. Brands and recipes vary a little.`:'Ingredients and cooking oil change the values.'}</p></div>
  ${mealDateFields()}<div class="nf-field nf-portion"><label for="nf-grams">Portion eaten</label>${unitSwitch()}<div class="nf-quantity"><input id="nf-grams" type="number" inputmode="decimal" min="${unit==='mg'?1:unit==='pc'?0.25:1}" max="${unit==='mg'?5000000:unit==='pc'?100:5000}" step="${unit==='pc'?0.25:1}" value="${esc(qty)}" required><span id="nf-unit-label">${esc(unitLabel())}</span></div><p class="nf-unit-hint" id="nf-unit-hint">${unitHint()}</p></div>${edit}<div id="nf-macros">${macros(selected,grams)}</div>${notice?`<p class="nf-status" role="status">${esc(notice)}</p>`:''}`;
 }
 function photoChoose(){return `<div class="nf-photo-lead"><span class="nf-photo-illustration" aria-hidden="true">${ico('photo')}</span><h3>Log a meal from a photo</h3><p>Choose a photo and Hugging Face will identify the whole dish automatically. Review the estimate before adding it to your diary.</p></div>
 <div class="nf-photo-pickers"><button type="button" class="nf-photo-pick" data-nf="gallery"><span>${ico('photo')}</span><b>Choose from gallery</b></button><button type="button" class="nf-photo-pick" data-nf="take"><span>${ico('camera')}</span><b>Take photo</b></button></div>
 ${notice?`<p class="nf-status" role="status">${esc(notice)}</p>`:''}<p class="nf-muted-note">If AI scanning is set up, a resized copy goes through your private Worker to Hugging Face. Nothing is logged until you approve it.</p>`;}
 function photoTotals(){let t=Object.fromEntries(nutrients.map(k=>[k,0]));for(const entry of photoFoods){const food=findFood(entry.id);if(!food||!(Number(entry.grams)>0))continue;try{const a=amount(food,entry.grams);nutrients.forEach(k=>t[k]+=a[k]);}catch{}}return `<div class="nf-macros"><div class="nf-kcal"><span>Estimated meal total</span><strong>${fmt(t.calories)} <small>kcal</small></strong></div><div class="nf-macro-grid"><span><b>${fmt(t.protein)}g</b><small>Protein</small></span><span><b>${fmt(t.carbs)}g</b><small>Carbs</small></span><span><b>${fmt(t.fat)}g</b><small>Fat</small></span><span><b>${fmt(t.fibre)}g</b><small>Fibre</small></span></div></div>`;}
 function photoReview(){return `<div class="nf-photo-head"><img class="nf-photo-thumb" src="${esc(imageURL)}" alt="Selected food photograph"><div class="nf-photo-summary"><b>${aiScanning?'Analysing your meal':aiMeal?'Dish recognised':'Photo added'}</b><span>${aiScanning?'Hugging Face is estimating nutrition':aiMeal?'Review your dish below':'Check the scan status below'}</span><button class="nf-inline-link" data-nf="change-photo">Change photo</button></div></div>
 <section class="nf-vision-panel" aria-label="Hugging Face automatic photo recognition">
   <div class="nf-vision-heading"><b>Hugging Face · automatic dish recognition</b><span>Whole dish name, serving and estimated calories/macros</span></div>
   <p class="nf-muted-note">Hugging Face estimates the main foreground plate only, including its sides, not unrelated meals in the background. Check the suggested dish and portions before saving.</p>
   ${!aiAccessToken?`<div class="nf-ai-access-setup">
     <p class="nf-status" role="status">One-time scanner setup is needed before automatic recognition can work.</p>
     <label class="nf-field"><span>Private Worker access code · enter once on this device</span><input id="nf-ai-token" type="password" autocomplete="off" spellcheck="false" placeholder="Your separate Worker access code"></label>
     <label class="nf-ai-remember-option"><input id="nf-ai-remember" type="checkbox" checked><span>Remember scanner access on this device</span></label>
     <p class="nf-muted-note">This is NOT your Hugging Face API token. Remembering access stores the separate Worker code in this browser, so other people using this browser could scan with your paid credits. Don't enable it on shared devices.</p>
   </div>`:''}
   ${aiAccessToken&&!getPhotoAiSavedAccessToken()?`<label class="nf-ai-remember-option"><input id="nf-ai-remember" type="checkbox" checked><span>Remember access after a successful scan</span></label>`:''}
   ${getPhotoAiSavedAccessToken()?`<p class="nf-muted-note">Scanner access is remembered on this device. <button type="button" class="nf-inline-link" data-nf="forget-ai-access">Forget saved access</button></p>`:''}
   ${aiAccessToken?`<button type="button" class="nf-inline-link nf-ai-change-access" data-nf="change-ai-access">Change scanner access code</button>`:''}
   <button type="button" class="nf-primary" data-nf="${aiScanning?'ai-cancel':'ai-scan'}">
     ${aiScanning?'Cancel recognition':!aiAccessToken?'Connect scanner & recognise':aiStatus==='error'?'Retry Hugging Face recognition':'Recognise this dish'}
   </button>
   <button type="button" class="nf-outlined nf-ai-check-connection" data-nf="ai-check-connection" ${aiScanning?'disabled':''}>Check Worker access without sending a photo</button>
   ${aiMessage?`<div id="nf-ai-scan-status" class="nf-ai-scan-status nf-ai-scan-status-${aiStatus}" role="${aiStatus==='error'?'alert':'status'}" aria-live="polite">
      <strong>${aiStatus==='error'?'Recognition failed':aiStatus==='success'?'Dish identified':aiStatus==='working'?'Analysing your dish':'Scanner information'}</strong>
      <span>${esc(aiMessage)}</span>
      ${aiStatus==='error'?`<small>Worker URL in use: ${esc(aiEndpoint)}</small>`:''}
      ${aiStatus==='error'&&aiIssue==='access'?'<button type="button" class="nf-inline-link" data-nf="change-ai-access">Enter a new Worker access code</button>':''}
      ${aiStatus==='error'&&aiIssue==='connection'?'<small>Check your internet connection and Worker URL in Scanner settings, then retry.</small>':''}
    </div>`:''}
   <details class="nf-ai-advanced"><summary>Scanner settings and local fallback</summary>
     <label class="nf-field"><span>Worker URL (public)</span><input id="nf-ai-endpoint" type="url" inputmode="url" autocomplete="url" value="${esc(aiEndpoint)}" placeholder="https://your-worker.workers.dev/scan"></label>
     <button type="button" class="nf-inline-link" data-nf="reset-ai-endpoint">Use default Recomp Worker URL</button>
     <div class="nf-ai-action"><div><b>On-device recognition</b><small>Alternative · local, model download required</small></div><button class="nf-outlined" data-nf="${recognising?'cancel-recognition':'recognise'}">${recognising?'Cancel':'Identify locally'}</button></div>
     ${recognising?`<p class="nf-status" role="status">${esc(notice||'Analysing locally. You can cancel without losing the photo.')}</p>`:''}
   </details>
 ${aiMeal?`<div class="nf-ai-dish">
    <div class="nf-dish-top"><div><span class="nf-section-label">WHOLE DISH · AI ESTIMATE</span><h3>${esc(aiMeal.name)}</h3><small>${aiMeal.uncertain?'Dish identification is uncertain · ':''}${esc(aiModel||'Hugging Face vision')}</small></div></div>
    <p class="nf-muted-note">Review the name, portion and nutritional values. The image can't reveal exact weights, hidden oils or sauces. These are NOT measured values.</p>
    <label class="nf-field"><span>Dish name · editable</span><input data-nf-ai-field="name" value="${esc(aiMeal.name)}" maxlength="100" required></label>
    <label class="nf-field"><span>Serving description · editable</span><input data-nf-ai-field="servingDescription" value="${esc(aiMeal.servingDescription)}" maxlength="110" required></label>
    <label class="nf-field"><span>Approximate serving weight (g) · correct if known</span><input type="number" data-nf-ai-field="estimatedGrams" value="${aiMeal.estimatedGrams}" inputmode="numeric" min="50" max="3000" step="1" required></label>
    <div class="nf-dish-kcal"><span>Estimated energy for the entire pictured meal</span><strong id="nf-ai-calories-total">${fmt(aiMeal.calories)} <small>kcal</small></strong><small id="nf-ai-calorie-range">Approx. range: ${fmt(aiMeal.calorieLow)}–${fmt(aiMeal.calorieHigh)} kcal</small></div>
    <div class="nf-dish-macros">${[['calories','Calories','kcal'],['protein','Protein','g'],['carbs','Carbs','g'],['fat','Fat','g'],['fibre','Fibre','g']].map(([key,title,unit])=>`<label class="nf-field"><span>${title} (${unit})</span><input type="number" data-nf-ai-field="${key}" value="${aiMeal[key]}" inputmode="decimal" min="${key==='calories'?1:0}" max="${key==='calories'?4500:700}" step="1" required></label>`).join('')}</div>
    ${aiMeal.assumptions?`<p class="nf-dish-assumptions"><b>Estimate assumptions:</b> ${esc(aiMeal.assumptions)}</p>`:''}
    <p class="nf-muted-note">One combined dish estimate already includes the visible toppings and sides. Don't log those again as separate ingredients.</p>
   </div>`:''}
   
  </section>

 <button type="button" class="nf-text-action nf-ai-switch" data-nf="toggle-photo-alternative">${photoSeparateMode?(aiMeal?'Back to whole-dish logging':'Back to Hugging Face scanner'):(aiMeal?'Prefer individual ingredients? Switch to catalogue logging':'Log foods manually instead')}</button>
 ${photoSeparateMode?`<div class="nf-catalogue-mode">
 <p class="nf-muted-note">${aiMeal?'Alternative logging method: selecting individual ingredients will replace the whole-dish estimate, not add to it.':''}</p>
${suggestions.length?`<div class="nf-suggestions"><span class="nf-section-label">Possible matches · tap to add</span>${suggestions.map(item=>`<button class="nf-suggestion" data-nf="add-photo" data-id="${esc(item.id)}">+ ${esc(item.name)}</button>`).join('')}</div>`:''}
 <div class="nf-section-head"><h3>Foods in your meal</h3><button class="nf-inline-link" data-nf="toggle-photo-search">+ Add food</button></div>
 ${photoFoods.length?photoFoods.map((item,i)=>{const food=findFood(item.id);return `<div class="nf-meal-line"><div><b>${esc(food?.name||'Food')}</b><small>Cooked weight</small></div><div class="nf-inline-quantity"><input data-nf-grams="${i}" type="number" min="1" max="5000" inputmode="decimal" step="1" value="${esc(item.grams)}" aria-label="Grams of ${esc(food?.name||'food')}"><span>g</span></div><button class="nf-remove" data-nf="remove-photo" data-index="${i}" aria-label="Remove ${esc(food?.name||'food')}">×</button></div>`;}).join(''):'<p class="nf-empty nf-help-compact">No foods selected yet. Add the foods you can see in the photo.</p>'}
 ${photoSearchVisible?`<div class="nf-photo-search"><label class="nf-field"><span>Find a food</span><input id="nf-photo-search" type="search" value="${esc(photoQuery)}" placeholder="Roti, rice, curry…" autocomplete="off"></label><div class="nf-food-results nf-small-results" id="nf-photo-results">${results(photoQuery,7)}</div></div>`:''}

 <div id="nf-photo-total">${photoTotals()}</div>
 </div>`:''}
 ${notice?`<p class="nf-status" role="status">${esc(notice)}</p>`:''}
 ${mealDateFields()}
 <p class="nf-muted-note nf-final-note">${aiMeal&&!photoSeparateMode?'The whole-dish estimate is for the entire meal; confirm the name and macro values before saving. It is not measured from the photo.':'Nutrition for catalogue entries is estimated from the foods and grams you confirm.'}</p>`;}
 function photo(){return photoStep==='choose'?photoChoose():photoReview();}
 function barcodeView(){return `<div class="nf-barcode-visual" aria-hidden="true">${ico('barcode')}</div><p class="nf-subtle">Scan EAN / UPC barcodes from Lidl, Aldi, REWE, EDEKA, Penny, Kaufland and other German supermarkets.</p>
  <button class="nf-secondary-block" data-nf="scan">Start camera scanner</button><p class="nf-status" role="status">${esc(barcodeStatus||'On unsupported Android browsers, a free ZXing scanner will be loaded on first use.')}</p><div id="nf-camera" class="nf-camera"></div><button class="nf-text-action" data-nf="barcode-image">Or select a barcode photograph</button>
  <label class="nf-field"><span>EAN / GTIN barcode number</span><input id="nf-barcode" inputmode="numeric" type="text" pattern="[0-9]*" value="${esc(barcode)}" maxlength="14" placeholder="8–14 digits"></label><button class="nf-primary nf-barcode-submit" data-nf="lookup" ${looking?'disabled':''}>${looking?'Searching…':'Find German supermarket product'}</button>
  <button class="nf-text-action" data-nf="manual">Not found? Enter nutrition manually</button><p class="nf-muted-note">Open Food Facts is a community database and does not contain every Aldi, Lidl, REWE, EDEKA or Kaufland own-brand product. Shops appear only when listed in the product record. German names are preferred. Data may be incomplete; check the package. Photos are decoded on your device.</p>`;}
 function footer(){if(page==='portion')return `<button type="button" class="nf-primary" data-nf="save-portion" ${saving?'disabled':''}>${saving?'Saving…':'Add to food diary'}</button>`;
 if(page==='photo'&&photoStep==='review'){
  if(aiMeal&&!photoSeparateMode)return `<button type="button" class="nf-primary" data-nf="save-ai-meal" ${saving?'disabled':''}>${saving?'Saving…':'Save reviewed dish estimate'}</button>`;
  if(aiMeal&&photoSeparateMode)return `<button type="button" class="nf-primary" data-nf="save-photo" ${saving||!photoFoods.length?'disabled':''}>${saving?'Saving…':`Save ${photoFoods.length} separate catalogue food${photoFoods.length===1?'':'s'}`}</button>`;
  if(!photoSeparateMode)return '';
  return `<button type="button" class="nf-primary" data-nf="save-photo" ${saving||photoFoods.length===0?'disabled':''}>${saving?'Saving…':`Add ${photoFoods.length} ${photoFoods.length===1?'food':'foods'} to diary`}</button>`;
 }
 return '';
 }
 function render(){if(disposed)return;
  // Preserve position through a scan's working, result and error updates. A full
  // overlay rebuild previously jumped to the top whenever Retry was pressed.
  const previousContent=host.querySelector('.nf-content');
  const sameView=Boolean(previousContent&&lastRenderedPage===page&&(page!=='photo'||lastRenderedPhotoStep===photoStep));
  const previousScroll=sameView?previousContent.scrollTop:0;
  const advancedWasOpen=Boolean(sameView&&host.querySelector('.nf-ai-advanced')?.open);
  host.innerHTML=`<div class="nf-sheet" role="dialog" aria-modal="true" aria-label="${title()}" tabindex="-1"><header class="nf-header"><div class="nf-header-side">${page!=='home'?'<button class="nf-icon-button" data-nf="back" aria-label="Go back">‹</button>':'<span class="nf-header-spacer"></span>'}</div><h2>${title()}</h2><button class="nf-icon-button nf-close" data-nf="close" aria-label="Close">×</button></header><div class="nf-content" id="nf-content">${page==='home'?home():page==='search'?search():page==='portion'?portion():page==='photo'?photo():barcodeView()}</div>${footer()?`<footer class="nf-footer">${footer()}</footer>`:''}<input class="nf-sr" id="nf-gallery-input" type="file" accept="image/*" aria-label="Choose a meal photo from gallery"><input class="nf-sr" id="nf-camera-input" type="file" accept="image/*" capture="environment" aria-label="Take meal photo"><input class="nf-sr" id="nf-barcode-image" type="file" accept="image/*" aria-label="Select a barcode photograph"></div>`;
  lastRenderedPage=page;lastRenderedPhotoStep=photoStep;
  if(advancedWasOpen){const settings=host.querySelector('.nf-ai-advanced');if(settings)settings.open=true;}
  if(sameView){const content=host.querySelector('.nf-content');if(content)content.scrollTop=previousScroll;}
 }
 function go(mode){stopAiScan();stopCamera();page=mode;notice='';aiStatus='idle';aiMessage='';aiIssue='';render();if(mode==='photo'&&photoStep==='choose')launchCamera();}
 // v3.23: Photo meal opens straight into the in-app camera. The choice
 // screen stays as the fallback when there's no camera.
 function launchCamera(){
  if(!cameraSupported()||disposed)return;
  const P=globalThis.Capacitor?.isNativePlatform?.()?globalThis.Capacitor?.Plugins?.RecompSystem:null;
  const recent=P?.recentPhotos?{load:()=>P.recentPhotos({limit:24}),get:id=>P.photoData({id}).then(r=>r.dataUrl),request:()=>P.requestPhotos()}:null;
  openMealCamera({
   recent,
   note:'To name the dish, a resized copy goes through your private Worker to Hugging Face if you’ve set that up. Nothing is logged until you approve it.',
   onPhoto:file=>{if(!disposed)setImage(file);},
   onCancel:()=>{if(disposed)return;if(entryPage==='photo')close();else{page='home';render();}},
   onUnavailable:()=>{if(disposed)return;notice='Camera unavailable. Choose a photo from your gallery instead.';render();}
  });
 }
 function back(){stopAiScan();aiStatus='idle';aiMessage='';aiIssue='';if(recognising)stopRecognition();if(page==='home'||(page===entryPage&&!(page==='photo'&&photoStep==='review'))){close();return;}if(page==='portion'){page=priorPage;}else if(page==='photo'&&photoStep==='review'){photoStep='choose';}else page='home';stopCamera();render();}
 function selectFood(item,origin='search'){selected=item;grams=item.defaultGrams||100;if(item.piece){unit='pc';qty=Math.round(grams/item.piece.grams*4)/4||1;grams=qty*item.piece.grams;}else{unit='g';qty=grams;}const used=lastUnitFor(item.id);if(used&&['g','mg','pc'].includes(used.unit)&&Number(used.qty)>0){unit=used.unit;qty=Number(used.qty);grams=toGrams();if(!Number.isFinite(grams)||grams<=0){unit='g';qty=grams=item.defaultGrams||100;}}priorPage=origin;page='portion';render();}
 function addPhotoFood(id){const food=findFood(id);if(!food)return;if(photoFoods.length>=14){notice='Maximum 14 foods per meal.';render();return;}photoFoods.push({id,grams:food.defaultGrams||100});photoSearchVisible=false;photoQuery='';suggestions=suggestions.filter(f=>f.id!==id);render();}
 function setImage(file){if(recognising)stopRecognition();stopAiScan();aiMeal=null;aiModel='';aiIssue='';aiStatus='idle';aiMessage='';photoSeparateMode=false;if(!file)return;if(!file.type.startsWith('image/')){notice='Please choose a photograph.';render();return;}if(file.size>18*1024*1024){notice='Please choose a photo smaller than 18 MB.';render();return;}
  if(imageURL)URL.revokeObjectURL(imageURL);imageFile=file;imageURL=URL.createObjectURL(file);photoStep='review';photoFoods=[];suggestions=[];notice='';render();
  // The explicit photo choice triggers a single scan if scanner access is configured.
  if(aiAccessToken)void scanWithAi();
 }
 async function checkScannerConnection(){
  if(disposed||aiScanning)return;
  if(!aiAccessToken){aiStatus='error';aiIssue='access';aiMessage='Enter your private Worker access code first.';render();return;}
  const rememberAfterCheck=Boolean(host.querySelector('#nf-ai-remember')?.checked);
  const token=++aiRequestId;
  const controller=new AbortController();
  aiAbort=controller;aiScanning=true;aiStatus='working';aiIssue='';
  aiMessage='Checking whether the Worker accepts your code. No photo is being uploaded.';
  render();
  try{
   const result=await checkPhotoAiConnection({endpoint:aiEndpoint,accessToken:aiAccessToken,signal:controller.signal});
   if(disposed||token!==aiRequestId)return;
   aiStatus='ready';aiIssue='';
   let memoryWarning='';
   if(rememberAfterCheck){try{savePhotoAiDeviceToken(aiAccessToken);}catch{memoryWarning=' The code could not be saved on this device.';}}
   aiMessage='Worker access confirmed. Model: '+result.model+'. Now tap Recognise this dish.'+memoryWarning;
  }catch(error){
   if(!disposed&&token===aiRequestId){
    const failure=explainPhotoAiFailure(error);
    aiStatus=failure.issue==='cancelled'?'idle':'error';
    aiIssue=failure.issue;aiMessage=failure.message;
   }
  }finally{
   if(token===aiRequestId){aiScanning=false;aiAbort=null;if(!disposed)render();}
  }
 }
 async function scanWithAi(){
  if(!imageFile||disposed||aiScanning)return;
  if(!aiEndpoint.trim()){aiStatus='error';aiIssue='connection';aiMessage='Enter or reset your Worker URL under Scanner settings.';render();return;}
  if(!aiAccessToken){aiStatus='error';aiIssue='access';aiMessage='Enter your separate private Worker code above to recognise this dish.';render();return;}
  try{rememberPhotoAiSessionToken(aiAccessToken);}catch(error){const failure=explainPhotoAiFailure(error);aiStatus='error';aiIssue=failure.issue;aiMessage=failure.message;render();return;}
  const rememberOnSuccess=Boolean(host.querySelector('#nf-ai-remember')?.checked);
  const token=++aiRequestId;aiAbort=new AbortController();const signal=aiAbort.signal;
  aiScanning=true;aiMeal=null;aiModel='';photoSeparateMode=false;aiStatus='working';aiIssue='';aiMessage='Automatically analysing your dish with Hugging Face…';notice='';render();
  try{
   let bitmap=null,imageSource=null;
   // Some Android gallery formats fail createImageBitmap while an ordinary image still decodes.
   if(typeof createImageBitmap==='function'){
    try{bitmap=await createImageBitmap(imageFile);}catch{ /* Try browser image decoding. */ }
   }
   if(bitmap)imageSource=bitmap;
   else{
    const fallback=new Image();fallback.src=imageURL;
    try{await fallback.decode();}catch{throw Error('Could not decode the selected photo. Try a JPG or PNG image.');}
    imageSource=fallback;
   }
   if(disposed||token!==aiRequestId){bitmap?.close();return;}
   const scale=Math.min(1,1120/Math.max(imageSource.width||imageSource.naturalWidth,imageSource.height||imageSource.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round((imageSource.width||imageSource.naturalWidth)*scale));
   canvas.height=Math.max(1,Math.round((imageSource.height||imageSource.naturalHeight)*scale));
   canvas.getContext('2d').drawImage(imageSource,0,0,canvas.width,canvas.height);bitmap?.close();
   const image=canvas.toDataURL('image/jpeg',.72);
   const result=await scanPhotoWithWorker({endpoint:aiEndpoint,accessToken:aiAccessToken,imageDataUrl:image,signal});
   if(disposed||token!==aiRequestId)return;
   aiMeal=result.meal;aiModel=result.model;
   aiStatus=aiMeal?'success':'error';aiIssue=aiMeal?'':'photo';
   let storageWarning='';
   if(rememberOnSuccess){try{savePhotoAiDeviceToken(aiAccessToken);}catch{storageWarning=' Scanner access could not be remembered on this device.';}}
   aiMessage=(aiMeal?'Hugging Face suggested a dish. Review its name and nutrition before saving.':'No recognisable dish was found. Retry with a clearer photo or log the meal manually.')+storageWarning;
  }catch(error){if(!disposed&&token===aiRequestId){const failure=explainPhotoAiFailure(error);aiStatus=failure.issue==='cancelled'?'idle':'error';aiIssue=failure.issue;aiMessage=failure.message;}}
  finally{if(token===aiRequestId){aiScanning=false;aiAbort=null;if(!disposed)render();}}
 }
 async function recognise(){
  if(!imageFile||recognising||disposed)return;
  if(!('Worker' in window)||!('createImageBitmap' in window)){
   notice='On-device recognition is unavailable in this browser. Add foods using search below.';render();return;
  }
  stopRecognition();const token=requestNumber;
  recognising=true;notice='Preparing the photograph on this phone…';render();
  try{
   // Keep model inference out of the main browser thread, and send one resized frame.
   const bitmap=await createImageBitmap(imageFile);
   if(disposed||token!==requestNumber){bitmap.close();return;}
   const scale=Math.min(1,384/Math.max(bitmap.width,bitmap.height));
   const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
   const frame=canvas.toDataURL('image/jpeg',.68);
   if(disposed||token!==requestNumber)return;
   const worker=new Worker('./food-recognition-worker.js',{type:'module'});
   recognitionWorker=worker;
   const matched=await new Promise((resolve,reject)=>{
    recognitionTimeout=setTimeout(()=>reject(Error('Recognition took too long on this phone. Choose your foods manually.')),90000);
    worker.onmessage=event=>{
     if(disposed||token!==requestNumber)return;
     const data=event.data||{};
     if(data.id!==token)return;
     if(data.type==='status'){
      notice=String(data.message||'Analysing locally…').slice(0,180);
      const status=host.querySelector('.nf-status');if(status)status.textContent=notice;
     }else if(data.type==='result')resolve(data.suggestions||[]);
     else if(data.type==='error')reject(Error(data.message||'Recognition is unavailable.'));
    };
    worker.onerror=()=>reject(Error('Recognition could not run on this phone.'));
    worker.postMessage({type:'recognise',id:token,regions:[frame],labels:FOOD_ITEMS.map(f=>({id:f.id,label:f.name}))});
   });
   if(disposed||token!==requestNumber)return;
   suggestions=matched.map(x=>findFood(x.id)).filter(Boolean).filter(x=>!photoFoods.some(p=>p.id===x.id));
   notice=suggestions.length?'Choose only foods that really appear in your photo.':'No confident match. Search and add the foods yourself.';
  }catch(err){
   if(!disposed&&token===requestNumber)notice='Recognition is unavailable or too demanding on this phone. Search and add foods below.';
  }finally{
   if(token===requestNumber){
    if(recognitionTimeout)clearTimeout(recognitionTimeout);recognitionTimeout=null;
    recognitionWorker?.terminate();recognitionWorker=null;
    recognising=false;
    if(!disposed)render();
   }
  }
 }

 async function lookup(){
  if(looking)return;
  barcode=barcode.trim();
  if(!/^\d{8,14}$/.test(barcode)){barcodeStatus='Enter an 8–14 digit EAN or UPC barcode.';render();return;}
  stopCamera();looking=true;barcodeStatus='Searching German product names in Open Food Facts…';render();
  try{
   if(typeof lookupProduct!=='function')throw Error('Barcode lookup is unavailable. Try manual entry.');
   const product=await lookupProduct(barcode);
   if(disposed)return;
   if(!product?.per100||!Number.isFinite(product.per100.calories))throw Error('No usable calorie data for this product. Enter nutrition manually from the label.');
   selectFood({id:barcode,name:product.name,brand:product.brand,stores:product.stores,quantity:product.quantity,defaultGrams:100,per100:{...product.per100},source:'Open Food Facts',cached:product.cached},'barcode');
  }catch(err){barcodeStatus=String(err?.message||'Could not look up the product.').slice(0,240);}
  finally{looking=false;if(!disposed&&page==='barcode')render();}
 }
 // ZXing is a free MIT-licensed decoder downloaded on demand. Frames stay on the phone.
 async function loadZxing(){return import('https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/+esm');}
 async function startZxing(video,token){
  if(disposed||page!=='barcode'||token!==scannerToken)return;
  barcodeStatus='Loading free ZXing barcode scanner…';
  const status=host.querySelector('.nf-status');if(status)status.textContent=barcodeStatus;
  const {BrowserMultiFormatOneDReader}=await loadZxing();
  if(disposed||page!=='barcode'||token!==scannerToken)return;
  const reader=new BrowserMultiFormatOneDReader();
  scannerControls=await reader.decodeFromVideoElement(video,result=>{
   const code=result?.getText?.()||result?.text;
   if(code)foundBarcode(code);
  });
  if(disposed||page!=='barcode'||token!==scannerToken)stopCamera();
  else{barcodeStatus='ZXing ready. Centre the barcode in the camera view.';if(status)status.textContent=barcodeStatus;}
 }
 function foundBarcode(value){
  const code=String(value||'').trim();
  if(!/^\d{8,14}$/.test(code)||looking||disposed||page!=='barcode')return;
  barcode=code;stopCamera();lookup().catch(err=>{barcodeStatus=String(err.message);render();});
 }
 async function scan(){
  if(!navigator.mediaDevices?.getUserMedia){barcodeStatus='Camera is not available. Enter the EAN digits or choose a photograph.';render();return;}
  stopCamera();barcodeStatus='Opening rear camera…';render();
  const token=scannerToken,video=document.createElement('video');
  video.autoplay=true;video.muted=true;video.playsInline=true;
  host.querySelector('#nf-camera')?.appendChild(video);
  try{
   cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false});
   if(disposed||page!=='barcode'||token!==scannerToken){stopCamera();return;}
   video.srcObject=cameraStream;await video.play();
   barcodeStatus='Hold the barcode steady inside the camera view.';
   const status=host.querySelector('.nf-status');if(status)status.textContent=barcodeStatus;

   if('BarcodeDetector' in window){
    try{
     // Some Android browsers expose BarcodeDetector without working EAN decoding.
     const supported=typeof BarcodeDetector.getSupportedFormats==='function'?await BarcodeDetector.getSupportedFormats():null;
     if(supported&&!supported.some(format=>['ean_13','ean_8','upc_a','upc_e'].includes(format)))throw Error('No supported EAN formats');
     const detector=new BarcodeDetector({formats:['ean_8','ean_13','upc_a','upc_e','code_128']});
     let busy=false,failures=0,switched=false;
     const started=Date.now();
     const useFallback=()=>{
      if(switched)return;switched=true;
      if(scanInterval){clearInterval(scanInterval);scanInterval=null;}
      if(disposed||page!=='barcode'||token!==scannerToken)return;
      startZxing(video,token).catch(()=>{
       stopCamera();barcodeStatus='Scanner unavailable. Enter the EAN digits or choose a barcode photograph.';
       if(!disposed)render();
      });
     };
     scanInterval=setInterval(async()=>{
      if(busy||video.readyState<2||disposed||token!==scannerToken)return;
      busy=true;
      try{
       const found=await detector.detect(video);
       failures=0;
       for(const x of found){if(/^\d{8,14}$/.test(String(x.rawValue))){foundBarcode(x.rawValue);return;}}
      }catch{failures++;}
      finally{busy=false;}
      // Try the alternative decoder after three errors or nine seconds without a scan.
      if(failures>=3||Date.now()-started>9000)useFallback();
     },480);
     return;
    }catch{ /* Unsupported native formats: use ZXing. */ }
   }
   await startZxing(video,token);
  }catch(err){
   stopCamera();
   barcodeStatus=err?.name==='NotAllowedError'?'Camera permission denied. Enable camera access in your Android browser, or type the barcode.':'Scanner unavailable. You can enter digits or use a barcode photograph.';
   if(!disposed)render();
  }
 }
 async function scanBarcodeImage(file){
  if(!file)return;
  if(!file.type.startsWith('image/')||file.size>12*1024*1024){barcodeStatus='Choose a barcode photograph under 12 MB.';render();return;}
  stopCamera();barcodeStatus='Reading barcode from image on this device…';render();
  const url=URL.createObjectURL(file);
  try{
   const {BrowserMultiFormatOneDReader}=await loadZxing();
   if(disposed)return;
   const img=document.createElement('img');img.src=url;await img.decode();
   const result=await new BrowserMultiFormatOneDReader().decodeFromImageElement(img);
   const code=String(result?.getText?.()||result?.text||'').trim();
   if(!/^\d{8,14}$/.test(code))throw Error('Could not recognise EAN / UPC barcode.');
   barcode=code;await lookup();
  }catch{barcodeStatus='Could not read that photograph. Try a sharper image, the live camera, or enter the numbers.';if(!disposed)render();}
  finally{URL.revokeObjectURL(url);}
 }
 function validate(){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T12:00:00')))throw Error('Choose a valid date.');if(!meals.includes(selectedMeal))throw Error('Choose a meal.');}
 async function saveEntries(entries){if(saving||!entries.length)return;saving=true;render();try{await save(entries);markIntroSeen();close();}catch(err){saving=false;notice=err?.message||'Could not save your food.';render();}}
 async function action(e){const target=e.target.closest('[data-nf]');if(!target)return;const a=target.dataset.nf;e.preventDefault();
  if(a==='close'){close();return;}if(a==='back'){back();return;}if(a==='go'){go(target.dataset.mode);return;}if(a==='take'&&cameraSupported()){launchCamera();return;}if(a==='gallery'||a==='take'){host.querySelector(a==='gallery'?'#nf-gallery-input':'#nf-camera-input').click();return;}
  if(a==='manual'){close();manual(selectedMeal);return;}if(a==='barcode-image'){host.querySelector('#nf-barcode-image')?.click();return;}
  if(a==='meal-chip'){if(meals.includes(target.dataset.meal)){selectedMeal=target.dataset.meal;const c=host.querySelector('#nf-results');if(c)c.innerHTML=results(query);}return;}
  if(a==='log-yesterday'||a==='log-saved'){
   if(!shortcuts)return;
   const rows=a==='log-yesterday'?shortcuts.yesterday(selectedMeal,date):(shortcuts.savedMeals().find(m=>m.id===target.dataset.id)?.items||[]);
   if(!rows.length)return;
   await saveEntries(rows.map(r=>shortcuts.copy(r,{date,meal:selectedMeal})));return;
  }
  if(a==='unit'&&page==='portion'){const next=target.dataset.unit;if(!['g','mg','pc'].includes(next)||next===unit)return;const g=Number.isFinite(toGrams())?toGrams():grams;unit=next;const p=pieceOf(selected);qty=unit==='mg'?Math.round(g*1000):unit==='pc'?Math.max(0.25,Math.round(g/p.grams*4)/4):Math.round(g*10)/10;grams=toGrams();render();host.querySelector('#nf-grams')?.focus();return;}
  if(a==='pick'){const food=findFood(target.dataset.id);if(!food)return;if(page==='photo'){addPhotoFood(food.id);return;}selectFood(food,'search');return;}
  if(a==='save-portion'){
    validate();
    grams=toGrams();if(!Number.isFinite(grams)||grams<0.001||grams>5000){notice=unit==='pc'?'Enter how many you had, up to 5 kg in total.':'Enter a portion between 1 mg and 5,000 g.';render();return;}
    const missing=selected.source==='Open Food Facts'?nutrients.filter(k=>selected.per100?.[k]==null):[];
    rememberUnit(selected.id);
    await saveEntries([{...amount(selected,grams),date,meal:selectedMeal,name:selected.name,grams:Math.round(grams*1000)/1000,...(unit==='pc'?{pieces:Number(qty),pieceLabel:Number(qty)===1?pieceOf(selected).one:pieceOf(selected).many}:{}),source:selected.source||'Recomp sample recipe estimate',foodId:selected.id,missingNutrition:missing}]);return;
   }
  if(a==='toggle-photo-alternative'&&page==='photo'){photoSeparateMode=!photoSeparateMode;render();return;}
  if(a==='change-photo'){stopAiScan();aiMeal=null;aiModel='';aiStatus='idle';aiIssue='';aiMessage='';photoSeparateMode=false;photoStep='choose';render();return;}if(a==='toggle-photo-search'){photoSearchVisible=!photoSearchVisible;render();if(photoSearchVisible)host.querySelector('#nf-photo-search')?.focus();return;}
  if(a==='remove-photo'){photoFoods.splice(Number(target.dataset.index),1);render();return;}if(a==='add-photo'){addPhotoFood(target.dataset.id);return;}
  if(a==='forget-ai-access'||a==='change-ai-access'){
    stopAiScan();forgetPhotoAiDeviceToken();aiAccessToken='';aiMeal=null;
    aiStatus='idle';aiIssue='';aiMessage=a==='change-ai-access'?'Enter your private Worker access code to reconnect.':'Saved scanner access was cleared from this device.';
    render();host.querySelector('#nf-ai-token')?.focus();return;
   }
   if(a==='reset-ai-endpoint'){
    aiEndpoint=savePhotoAiEndpoint(DEFAULT_PHOTO_AI_ENDPOINT);
    aiStatus='idle';aiIssue='';aiMessage='The default Recomp Worker URL has been restored. Try recognition again.';
    render();return;
   }
  if(a==='ai-check-connection'){await checkScannerConnection();return;}
  if(a==='ai-scan'){await scanWithAi();return;}
   if(a==='ai-cancel'){stopAiScan();aiStatus='idle';aiIssue='';aiMessage='Recognition cancelled. Nothing was saved.';render();return;}
   if(a==='save-ai-meal'){
    validate();
    const entry=buildAiDishDiaryEntry({meal:aiMeal,date,mealType:selectedMeal,model:aiModel});
    await saveEntries([entry]);return;
   }
   if(a==='recognise'){await recognise();return;}if(a==='cancel-recognition'){stopRecognition();notice='Recognition stopped. Add foods manually below.';render();return;}if(a==='save-photo'){
   validate();const entries=photoFoods.map(item=>{const food=findFood(item.id);if(!food)throw Error('Food no longer available.');if(!(Number(item.grams)>0&&Number(item.grams)<=5000))throw Error('Check the grams for '+food.name+'.');return {...amount(food,item.grams),date,meal:selectedMeal,name:food.name,grams:Number(item.grams),source:'Recomp sample recipe estimate',foodId:food.id};});await saveEntries(entries);return;
  }if(a==='scan'){await scan();return;}if(a==='lookup'){await lookup();return;}
 }
 host.addEventListener('click',e=>{if(e.target===host){close();return;}action(e).catch(err=>{notice=err.message||'Please try again.';render();});});
 host.addEventListener('input',e=>{const el=e.target;
   if(el.hasAttribute('data-nf-ai-field')&&page==='photo'&&aiMeal){
    const key=el.dataset.nfAiField;
    if(key==='name'||key==='servingDescription'){
     aiMeal[key]=el.value;
    }else if(key==='estimatedGrams'){
     // Scale on CHANGE/blur, not per keystroke; otherwise typing 500 -> 600
     // would temporarily become 5 -> 50 and corrupt estimates.
     return;
    }else if(['calories','protein','carbs','fat','fibre'].includes(key)){
     aiMeal[key]=el.value.trim()===''?NaN:Number(el.value);
     if(key==='calories'){
      const total=host.querySelector('#nf-ai-calories-total');
      if(total)total.textContent=el.value+' kcal';
      const range=host.querySelector('#nf-ai-calorie-range');
      if(range){
       const isInRange=Number.isFinite(aiMeal.calories)&&aiMeal.calories>=aiMeal.calorieLow&&aiMeal.calories<=aiMeal.calorieHigh;
       range.textContent=isInRange?'Approx. range: '+aiMeal.calorieLow+'–'+aiMeal.calorieHigh+' kcal':
        'Calories manually adjusted · original AI uncertainty range no longer applies';
      }
     }
    }
    return;
   }
   if(el.id==='nf-ai-endpoint'){aiEndpoint=el.value;return;}
   if(el.id==='nf-ai-token'){aiAccessToken=el.value;return;}
   if(el.id==='nf-search'){query=el.value;const container=host.querySelector('#nf-results');if(container)container.innerHTML=results(query);}
  if(el.id==='nf-photo-search'){photoQuery=el.value;const container=host.querySelector('#nf-photo-results');if(container)container.innerHTML=results(photoQuery,7);}
  if(el.id==='nf-grams'){qty=el.value;grams=toGrams();const c=host.querySelector('#nf-macros');if(c)c.innerHTML=macros(selected,Number.isFinite(grams)?grams:0);const l=host.querySelector('#nf-unit-label');if(l)l.textContent=unitLabel();const h=host.querySelector('#nf-unit-hint');if(h)h.innerHTML=unitHint();}
   if(el.hasAttribute('data-nf-per100')&&selected?.source==='Open Food Facts'){
    const key=el.dataset.nfPer100,value=el.value.trim(),number=Number(value);
    if(nutrients.includes(key))selected.per100[key]=value!==''&&Number.isFinite(number)&&number>=0&&number<=100000?number:null;
    const target=host.querySelector('#nf-macros');if(target)target.innerHTML=macros(selected,grams);
   }
  if(el.id==='nf-barcode')barcode=el.value.replace(/\D/g,'');
  if(el.hasAttribute('data-nf-grams')){const index=Number(el.dataset.nfGrams);if(photoFoods[index])photoFoods[index].grams=Number(el.value);const c=host.querySelector('#nf-photo-total');if(c)c.innerHTML=photoTotals();}
 });
 host.addEventListener('change',e=>{const el=e.target;
 if(el.dataset?.nfAiField==='estimatedGrams'&&aiMeal&&page==='photo'){
  const next=Number(el.value),prev=aiMeal.estimatedGrams;
  if(Number.isFinite(next)&&next>=50&&next<=3000&&Number.isFinite(prev)&&prev>0){
   const ratio=next/prev;aiMeal.estimatedGrams=next;
   for(const key of ['calories','protein','carbs','fat','fibre','calorieLow','calorieHigh'])
    aiMeal[key]=Math.round(aiMeal[key]*ratio);
   for(const key of ['calories','protein','carbs','fat','fibre']){
    const input=host.querySelector('[data-nf-ai-field="'+key+'"]');
    if(input)input.value=aiMeal[key];
   }
   const kcal=host.querySelector('#nf-ai-calories-total');
   if(kcal)kcal.textContent=aiMeal.calories+' kcal';
   const range=host.querySelector('#nf-ai-calorie-range');
   if(range)range.textContent='Approx. range: '+aiMeal.calorieLow+'–'+aiMeal.calorieHigh+' kcal';
  }else{
   aiMeal.estimatedGrams=NaN;
  }
  return;
 }
if(el.id==='nf-date')date=el.value;if(el.id==='nf-meal')selectedMeal=el.value;if(el.id==='nf-gallery-input'||el.id==='nf-camera-input')setImage(el.files?.[0]);if(el.id==='nf-barcode-image')scanBarcodeImage(el.files?.[0]);});
 render();
 if(page==='photo'&&photoStep==='choose')launchCamera();
 return {close};
}
