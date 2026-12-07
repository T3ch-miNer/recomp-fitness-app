import {FOOD_ITEMS as ALL_FOOD_ITEMS,nutrientsForGrams} from './food-db.js';
// Basics have no ingredient list, so they can't become editable recipes.
const FOOD_ITEMS=ALL_FOOD_ITEMS.filter(food=>Array.isArray(food.ingredients)&&food.ingredients.length);
import {estimateBatchNutrition} from './recipe-estimates.js';
import {confirmStandalone,showCopyPanel} from './confirmation-dialog.js';
import {recipeCollection,filterCollection,recipeFromCollection,COLLECTION_TAGS,COLLECTION_REGIONS,FEATURED_CUISINES,MEALS} from './recipe-collection.js';
import {MEAL_PLANS,buildMealPlan,planDailyAverage} from './meal-plans.js';
const COLLECTION_PAGE=30;
// Recomp recipe book and weekly batch-cooking planner.
// Data lives in the existing app state, so device backups and cloud snapshots include it.
const defaultExclusions = 'tomato, citrus, coffee, tofu, soya';
const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id = () => crypto.randomUUID?.() || 'recipe-' + Date.now() + '-' + Math.random().toString(36).slice(2);
const localISO = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const dateAt = value => new Date(value + 'T12:00:00');
export function monday(value) { const d = typeof value === 'string' ? dateAt(value) : new Date(value); d.setHours(12,0,0,0); d.setDate(d.getDate() - ((d.getDay()+6)%7)); return localISO(d); }
export function addDays(value,count) { const d=dateAt(value);d.setDate(d.getDate()+count);return localISO(d); }
const shortDate = value => dateAt(value).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const SEEDS = [
 {name:'Chicken vegetable pulao',base:'Rice',mins:35,ingredients:'700 g chicken breast\n260 g dry rice\n350 g carrots\n300 g courgette\n15 g cooking oil\n10 g ginger',steps:'Rinse rice. Gently fry grated ginger and cumin in oil, then add chicken and chopped vegetables. Add rice and water, cover and simmer until the rice and chicken are cooked. Portion into four containers and cool lunch servings promptly.',kcal:2100,protein:187,carbs:260,fat:40,fibre:17},
 {name:'Chicken vegetable pasta',base:'Pasta',mins:30,ingredients:'700 g chicken breast\n260 g dry pasta\n400 g carrots\n300 g courgette\n15 g cooking oil\n10 g ginger',steps:'Boil pasta separately. Cook the chicken through with ginger and a little oil. Simmer carrot and courgette until soft, then blend part with cooking water to make a tomato-free sauce. Combine and portion into four servings.',kcal:2090,protein:191,carbs:260,fat:42,fibre:25},
 {name:'Moong dal palak, eggs and chapati',base:'Chapati',mins:35,ingredients:'220 g dry yellow moong dal\n8 pcs eggs\n400 g spinach\n8 pcs whole-wheat tortillas\n15 g cooking oil\n10 g ginger',steps:'Simmer moong dal until very soft, then add spinach, ginger and cumin. Boil the eggs until fully cooked and heat the chapatis. Divide dal and eggs with chapatis into dinner and next-day lunch portions.',kcal:2540,protein:141,carbs:330,fat:86,fibre:34},
 {name:'Mild coconut fish curry and rice',base:'Rice',mins:30,ingredients:'700 g white fish\n260 g dry rice\n50 g grated coconut\n350 g courgette\n250 g carrots\n15 g cooking oil\n10 g ginger',steps:'Cook rice. Simmer finely chopped vegetables with ginger, cumin, water and grated coconut. Add fish and cook through until opaque and flaky. Serve with rice, refrigerating lunch portions promptly.',kcal:1900,protein:152,carbs:260,fat:52,fibre:16},
 {name:'Tomato-free palak paneer and chapati',base:'Chapati',mins:30,ingredients:'500 g paneer\n450 g spinach\n8 pcs whole-wheat tortillas\n15 g cooking oil\n10 g ginger',steps:'Wilt spinach with ginger, cumin and a little water, then blend for a smooth tomato-free sauce. Stir in cubed paneer and warm through. Serve with heated chapatis.',kcal:2590,protein:132,carbs:235,fat:160,fibre:27},
 {name:'Air-fryer chicken and chapati',base:'Chapati',mins:40,ingredients:'700 g chicken breast\n8 pcs whole-wheat tortillas\n600 g frozen wok vegetables\n15 g cooking oil\n10 g ginger',steps:'Coat chicken lightly with oil, ginger and mild spices. Air-fry in batches until its centre reaches 74°C. Cook frozen vegetables thoroughly in a pan and warm the chapatis. Check the vegetable pack for onion or any other personal trigger.',kcal:2070,protein:195,carbs:250,fat:66,fibre:26},
 {name:'Masoor dal rice with eggs',base:'Rice',mins:35,ingredients:'200 g dry masoor dal\n220 g dry rice\n8 pcs eggs\n350 g carrots\n250 g courgette\n15 g cooking oil',steps:'Cook rice and red lentils with chopped vegetables, cumin and turmeric until very soft. Boil eggs until cooked. Divide between dinner and next-day lunch, cooling the rice quickly.',kcal:2100,protein:128,carbs:350,fat:55,fibre:32}
];
const units=['g','kg','ml','l','pcs','tbsp','tsp'];

/*
 * The Indian food catalogue remains read-only. Importing a food explicitly
 * adds an editable personal copy without replacing saved recipes or logs.
 */
const ingredientLabels={
 atta:'whole-wheat flour (atta)',riceCooked:'cooked rice',brownRiceCooked:'cooked brown rice',
 toorDalCooked:'cooked toor dal',moongDalCooked:'cooked moong dal',masoorDalCooked:'cooked masoor dal',
 chanaDalCooked:'cooked chana dal',chanaCooked:'cooked chickpeas',blackChanaCooked:'cooked black chickpeas',
 rajmaCooked:'cooked kidney beans',uradDalCooked:'cooked urad dal',wholeMoongCooked:'cooked whole moong',
 cowpeasCooked:'cooked cowpeas',greenMoongSprouted:'sprouted green moong',
 soyChunksHydrated:'rehydrated soya chunks',chickenCooked:'cooked chicken',fishCooked:'cooked fish',
 prawnsCooked:'cooked prawns',potatoCooked:'cooked potato',sweetPotatoCooked:'cooked sweet potato',
 riceFlour:'rice flour',gramFlour:'gram flour (besan)',jowarFlour:'jowar flour',
 bajraFlour:'bajra flour',ragiFlour:'ragi flour',coconutWater:'coconut water',
 idliBatter:'idli batter',dosaBatter:'dosa batter',eggWhite:'egg white',
 wheatBread:'whole-wheat bread',roastedGram:'roasted gram',puffedRice:'puffed rice',
 sweetCorn:'sweetcorn',bottleGourd:'bottle gourd',rawMango:'unripe mango',
 spices:'mixed spices',oil:'cooking oil'
};
const ingredientDisplay=name=>ingredientLabels[name]||String(name)
 .replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
export function catalogueRecipeFromFood(food) {
 if(!food||!food.id||!Array.isArray(food.ingredients)||!Number.isFinite(food.yieldGrams)||food.yieldGrams<=0)throw new Error('Invalid catalogue food.');
 const servingGrams=Math.min(1250,Math.max(1,Number(food.defaultGrams)||150));
 const batchGrams=servingGrams*4,scale=batchGrams/food.yieldGrams;
 const ingredients=food.ingredients.filter(item=>item.name!=='water').map(item=>({
  name:ingredientDisplay(item.name),unit:'g',amount:Math.round(item.grams*scale*10)/10
 }));
 if(!ingredients.length||ingredients.some(item=>!Number.isFinite(item.amount)||item.amount<=0))throw new Error('Invalid catalogue ingredients.');
 const values=nutrientsForGrams(food,batchGrams);
 const base=food.category==='Rice'?'Rice':food.category==='Breads'?'Chapati':'Other';
 return {
  id:'catalogue-'+food.id,name:food.name,base,mins:30,ingredients,
  steps:'Planning estimate imported from the Indian food catalogue, not a verified cooking method. Follow your household recipe and edit the ingredients, cooking time and method before cooking. Check cooked versus dry weights, oil and finished yield.',
  kcal:values.calories,protein:values.protein,carbs:values.carbs,fat:values.fat,fibre:values.fibre,
  sourceFoodId:food.id,batchGrams
 };
}

export function parseIngredients(input) {
 const lines=String(input||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!lines.length || lines.length>60) throw new Error('Add 1–60 ingredient lines.');
 return lines.map((line,i)=>{
  const m=line.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|pcs|tbsp|tsp)\s+(.+)$/i);
  if(!m)throw new Error('Ingredient line '+(i+1)+': use "700 g chicken" or "8 pcs eggs".');
  const amount=Number(m[1].replace(',','.')),unit=m[2].toLowerCase(),name=m[3].trim().slice(0,90);
  if(!Number.isFinite(amount)||amount<=0||amount>100000||!name)throw new Error('Check ingredient line '+(i+1)+'.');
  return {name,amount,unit};
 });
}
const ingredientLines = ingredients => ingredients.map(x=>x.amount+' '+x.unit+' '+x.name).join('\n');
function starter() {
 const recipes=SEEDS.map((s,i)=>({id:'starter-'+(i+1),name:s.name,base:s.base,mins:s.mins,ingredients:parseIngredients(s.ingredients),steps:s.steps,kcal:s.kcal,protein:s.protein,carbs:s.carbs,fat:s.fat,fibre:s.fibre}));
 const now=monday(new Date());
 return {recipes,weeks:{[now]:recipes.map(x=>x.id)},stock:{},exclusions:defaultExclusions,rahulShare:57,diaryPerson:'Rahul'};
}
function ensure(state) {
 if(!state.recipePlanner||typeof state.recipePlanner!=='object')state.recipePlanner=starter();
 const p=state.recipePlanner;
 if(!Array.isArray(p.recipes))p.recipes=[];
 if(!p.weeks||typeof p.weeks!=='object')p.weeks={};
 // v3.13: breakfast and snack plans sit beside the dinner plan, one recipe id per day.
 if(!p.breakfasts||typeof p.breakfasts!=='object')p.breakfasts={};
 if(!p.snacks||typeof p.snacks!=='object')p.snacks={};
 if(!p.stock||typeof p.stock!=='object')p.stock={};
 if(typeof p.exclusions!=='string')p.exclusions=defaultExclusions;
 if(!Number.isFinite(p.rahulShare))p.rahulShare=57;
 if(!['Rahul','Nivedita'].includes(p.diaryPerson))p.diaryPerson='Rahul';
 return p;
}
const normal = text => String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function excludedTokens(text) {
 return text.split(',').map(x=>normal(x)).filter(Boolean).flatMap(x=>x==='citrus'?['citrus','citric','lemon','lime','orange','grapefruit']:
 x==='soya'||x==='soy'?['soy','soya','tofu','soybean']: [x]);
}
export function avoidedIngredients(recipe,exclusions) {
 const tokens=excludedTokens(exclusions);
 return recipe.ingredients.filter(item=>{
  const name=' '+normal(item.name)+' ';
  return tokens.some(token=>name.includes(' '+token+' ')||name.includes(' '+token+'s ')||name.includes(' '+token+'es '));
 }).map(x=>x.name);
}
const recipeById=(p,idValue)=>p.recipes.find(x=>x.id===idValue);
// Which meal a recipe is for. Older and custom recipes are dinners (four servings).
export const mealOf=r=>r?.meal==='breakfast'||r?.meal==='snack'?r.meal:'dinner';
export const servingsOf=r=>Number(r?.servings)>0?Number(r.servings):mealOf(r)==='dinner'?4:2;
export const SLOT_STORE=Object.freeze({breakfast:'breakfasts',dinner:'weeks',snack:'snacks'});
const SLOT_NAME={breakfast:'Breakfast',dinner:'Dinner',snack:'Snack'};
const slotPlan=(p,slot,week)=>p[SLOT_STORE[slot]]?.[week]||[];
export function groceryItems(p,week) {
 const totals=new Map();
 for(const key of [...(p.breakfasts?.[week]||[]),...(p.weeks[week]||[]),...(p.snacks?.[week]||[])]) {
  const recipe=recipeById(p,key);
  if(!recipe)continue;
  for(const item of recipe.ingredients) {
   const unit=item.unit==='kg'?'g':item.unit==='l'?'ml':item.unit;
   const amount=item.amount*(item.unit==='kg'||item.unit==='l'?1000:1);
   const name=normal(item.name), k=name+'|'+unit;
   const prev=totals.get(k);
   if(prev)prev.amount+=amount;else totals.set(k,{name:item.name,unit,amount});
  }
 }
 return [...totals.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
const stockKey=(item)=>normal(item.name)+'|'+item.unit;
const num=v=>Math.round(Number(v)||0).toLocaleString('en-GB');
const amountText = v => Number.isInteger(v)?String(v):v.toFixed(1).replace(/\.0$/,'');
const shoppingText=(p,week)=>{
 const skipped=p.stock[week]||[];
 return 'Recomp groceries · '+shortDate(week)+'–'+shortDate(addDays(week,6))+'\n'+groceryItems(p,week).filter(item=>!skipped.includes(stockKey(item))).map(i=>'☐ '+amountText(i.amount)+' '+i.unit+' '+i.name).join('\n')+'\n\nQuantities cover every planned breakfast, dinner batch and snack. Check what is already at home.';
};
const completeNutrition=r=>['kcal','protein','carbs','fat','fibre'].every(k=>Number.isFinite(r[k])&&r[k]>=0)&&r.kcal>0&&r.protein>0;
const estimate=(r,p,person)=>{
 const share=person==='Rahul'?p.rahulShare/100:(100-p.rahulShare)/100;
 // A dinner batch is two two-person meals (dinner and next-day lunch); breakfasts and snacks are one.
 const meals=servingsOf(r)/2;
 return Object.fromEntries(['kcal','protein','carbs','fat','fibre'].map(k=>{const total=k==='kcal'?Math.round(r[k]/meals):Math.round(r[k]/meals*10)/10;
  const rahul=k==='kcal'?Math.round(total*p.rahulShare/100):Math.round(total*p.rahulShare/10)/10;
  return [k,person==='Rahul'?rahul:Math.round((total-rahul)*10)/10];}));
};
export function openMealPlanner({state,save,log,notify}) {
 const p=ensure(state);
 let week=monday(new Date()),view='week',editing=null,showAvoided=false,query='',catalogueQuery='',message='',collectionTag='all',collectionQuery='',collectionRegion='all',collectionLimit=COLLECTION_PAGE,collectionMeal='dinner';
 const overlay=document.createElement('div');overlay.className='mp-overlay';
 overlay.setAttribute('role','presentation');document.body.appendChild(overlay);
 const focusBefore=document.activeElement;
 function close(){document.removeEventListener('keydown',keys);overlay.remove();focusBefore?.focus?.();}
 function keys(event){if(event.key==='Escape'){event.preventDefault();close();}}
 document.addEventListener('keydown',keys);
 const button=(action,label,props='')=>'<button type="button" '+(props.includes('class=')?props:'class="mp-button" '+props)+' data-mp="'+action+'">'+label+'</button>';
 const activePlan=()=>p.weeks[week]||Array(7).fill('');
 const card=r=>'<article class="mp-card"><div class="mp-between"><div><b>'+e(r.name)+'</b><div class="mp-muted">'+SLOT_NAME[mealOf(r)]+' · '+e(r.base)+' · '+Number(r.mins||30)+' min · '+servingsOf(r)+' servings</div></div><div class="mp-actions">'+button('edit','Edit','data-id="'+e(r.id)+'"')+button('remove','Delete','data-id="'+e(r.id)+'"')+'</div></div><div class="mp-muted">'+r.ingredients.length+' ingredients'+(r.kcal?' · approx. '+r.kcal+' kcal per batch':'')+'</div>'+(avoidedIngredients(r,p.exclusions).length?'<div class="mp-alert">Contains: '+e(avoidedIngredients(r,p.exclusions).join(', '))+'</div>':'')+'</article>';
 const SLOT_LABEL={breakfast:'Breakfast',dinner:'Dinner',snack:'Snack'};
 // One meal slot for one day: choose a recipe, see the portion, log it.
 function slotRow(slot,i){
  const plan=slotPlan(p,slot,week),chosen=recipeById(p,plan[i]);
  const choices=p.recipes.filter(r=>mealOf(r)===slot&&(showAvoided||!avoidedIngredients(r,p.exclusions).length||r.id===plan[i]));
  const options=choices.map(r=>'<option value="'+e(r.id)+'" '+(r.id===plan[i]?'selected':'')+'>'+e(r.name)+(avoidedIngredients(r,p.exclusions).length?' ⚠':'')+'</option>').join('');
  const key=week+'-'+i+'-'+p.diaryPerson+(slot==='dinner'?'':'-'+slot),logged=state.food.some(f=>f.plannerKey===key);
  const portion=chosen&&completeNutrition(chosen)?estimate(chosen,p,p.diaryPerson):null;
  const logLabel=slot==='dinner'?(logged?'Already logged':'Log dinner + tomorrow’s lunch'):(logged?'Already logged':'Log '+SLOT_LABEL[slot].toLowerCase());
  return '<div class="mp-slot mp-slot-'+slot+'">'+
   '<label class="mp-field">'+(slot==='dinner'?'Cook dinner':SLOT_LABEL[slot])+' <select data-mp-select="assign" data-slot="'+slot+'" data-day="'+i+'"><option value="">'+(choices.length?'Choose a recipe':'No '+SLOT_LABEL[slot].toLowerCase()+' recipes yet')+'</option>'+options+'</select></label>'+
   (!choices.length&&slot!=='dinner'?button('open-collection','Browse '+SLOT_LABEL[slot].toLowerCase()+' recipes','data-meal="'+slot+'"'):'')+
   (chosen?'<div class="mp-between"><span class="mp-muted">'+Number(chosen.mins||30)+' min'+(portion?' · ~'+portion.kcal+' kcal / '+portion.protein+' g protein for '+p.diaryPerson:'')+'</span>'+button('details','Recipe','data-id="'+e(chosen.id)+'"')+'</div>':'')+
   (chosen&&avoidedIngredients(chosen,p.exclusions).length?'<p class="mp-alert">Contains avoided ingredient: '+e(avoidedIngredients(chosen,p.exclusions).join(', '))+'</p>':'')+
   (chosen&&portion?button(slot==='dinner'?'log-batch':'log-meal',logLabel,'data-day="'+i+'" data-slot="'+slot+'" '+(logged?'disabled':'')):'')+
   '</div>';
 }
 // What the diary person eats that day: breakfast, dinner, lunch (yesterday's dinner) and snack.
 function dayTotal(i){
  const prev=slotPlan(p,'dinner',addDays(week,-7));
  const meals=[recipeById(p,slotPlan(p,'breakfast',week)[i]),recipeById(p,slotPlan(p,'dinner',week)[i]),recipeById(p,i===0?prev[6]:slotPlan(p,'dinner',week)[i-1]),recipeById(p,slotPlan(p,'snack',week)[i])].filter(r=>r&&completeNutrition(r));
  if(!meals.length)return null;
  const parts=meals.map(r=>estimate(r,p,p.diaryPerson));
  return {kcal:parts.reduce((t,x)=>t+x.kcal,0),protein:Math.round(parts.reduce((t,x)=>t+x.protein,0)),count:meals.length};
 }
 function weekView(){
  const plan=activePlan();
  const previous=p.weeks[addDays(week,-7)]||[];
  return '<div class="mp-between"><div><h2>Meal plan</h2><p class="mp-muted">Week of '+shortDate(week)+' · Breakfast, dinner and a snack each day.</p></div><div class="mp-actions">'+button('previous','← Previous')+button('next','Next →')+'</div></div>'+
  '<p class="mp-note">Dinner tonight becomes lunch tomorrow: each dinner batch makes four servings. Breakfasts and snacks make two, one each for Rahul and Nivedita. Only one person’s meals should be logged to a single food diary.</p>'+
  '<div class="mp-actions">'+button('tab','Use a ready-made plan','data-view="plans" class="mp-button mp-primary"')+button('copy-week','Use previous week')+button('clear-week','Clear this week')+'</div>'+
  days.map((day,i)=>{
   const lunch=recipeById(p,i===0?previous[6]:plan[i-1]);
   const total=dayTotal(i);
   return '<article class="mp-card mp-day"><div class="mp-between"><b>'+day+' · '+shortDate(addDays(week,i))+'</b>'+(total?'<span class="mp-day-total">~'+num(total.kcal)+' kcal · '+total.protein+' g protein</span>':'')+'</div>'+
    slotRow('breakfast',i)+slotRow('dinner',i)+
    '<p class="mp-muted mp-lunch">Lunch: '+(lunch?e(lunch.name):'Not planned (previous dinner missing)')+'</p>'+
    slotRow('snack',i)+
    '</article>';
  }).join('')+
  '<label class="mp-check"><input type="checkbox" id="mp-show-avoided" '+(showAvoided?'checked':'')+'> Show recipes containing avoided ingredients in the choices</label>';
 }
 // Ready-made weekly plans built from the collection.
 function plansView(){
  const allowed=r=>!avoidedIngredients(r,p.exclusions).length;
  const has=['breakfasts','weeks','snacks'].some(k=>(p[k][week]||[]).some(Boolean));
  return '<div class="mp-between"><div><h2>Ready-made weekly plans</h2><p class="mp-muted">Pick one to fill the week of '+shortDate(week)+': seven breakfasts, dinners and snacks.</p></div></div>'+
  '<p class="mp-note">Each plan adds the recipes it uses to your recipe book, so you can still swap any day afterwards. Daily figures are for one person eating an equal share: breakfast, dinner, next-day lunch and a snack.</p>'+
  (has?'<p class="mp-alert">This week already has meals planned. Using a plan replaces them.</p>':'')+
  MEAL_PLANS.map(plan=>{
   const built=buildMealPlan(plan.id,{allowed}),avg=planDailyAverage(built);
   return '<article class="mp-card mp-plan"><div class="mp-between"><div><b>'+e(plan.name)+'</b><div class="mp-muted">'+e(plan.desc)+'</div></div>'+button('apply-plan','Use this plan','data-plan="'+e(plan.id)+'" class="mp-button mp-primary"')+'</div>'+
    '<div class="mp-plan-stats"><span><b>~'+num(avg.kcal)+'</b> kcal a day</span><span><b>'+avg.protein+' g</b> protein a day</span></div>'+
    '<details class="mp-collection-more"><summary>See the week</summary><ol class="mp-plan-days">'+days.map((d,i)=>'<li><b>'+d+'</b><span>'+e(built.breakfast[i]?.name||'—')+'</span><span>'+e(built.dinner[i]?.name||'—')+'</span><span>'+e(built.snack[i]?.name||'—')+'</span></li>').join('')+'</ol></details></article>';
  }).join('');
 }
 function recipesView(){
  const visible=p.recipes.filter(r=>(showAvoided||!avoidedIngredients(r,p.exclusions).length)&&r.name.toLowerCase().includes(query.toLowerCase()));
  return '<div class="mp-between"><div><h2>Recipe book</h2><p class="mp-muted">'+p.recipes.length+' saved recipes. Edit ingredients and step-by-step cooking methods.</p></div>'+button('new','+ Add recipe')+'</div>'+
  '<div class="mp-actions">'+button('open-collection','Browse '+recipeCollection().length+' Recomp recipes','class="mp-button mp-primary"')+button('open-catalogue','Browse '+FOOD_ITEMS.length+' Indian foods')+'</div>'+ 
  '<label class="mp-field">Find a recipe <input type="search" id="mp-search" placeholder="Search chicken, paneer, dal…" value="'+e(query)+'"></label>'+
  '<label class="mp-check"><input type="checkbox" id="mp-show-avoided" '+(showAvoided?'checked':'')+'> Show recipes with avoided ingredients</label>'+
  (visible.length?visible.map(card).join(''):'<div class="mp-card">No matching recipes. Remove a filter or add your own.</div>');
 }

 // Recomp recipe collection: tested batch-cook dinners with full methods.
 function collectionView(){
  const all=recipeCollection(),inBook=new Set(p.recipes.map(r=>r.sourceCollectionId).filter(Boolean));
  const shown=filterCollection(all,{tag:collectionTag,query:collectionQuery,region:collectionRegion,meal:collectionMeal});
  const visible=shown.slice(0,collectionLimit);
  const notYet=shown.filter(r=>!inBook.has(r.id));
  const per=(r,k)=>Math.round(r[k]/servingsOf(r));
  const row=r=>{
   const have=inBook.has(r.id),avoided=avoidedIngredients(r,p.exclusions);
   return '<article class="mp-card mp-collection-card"><div class="mp-between"><div><b>'+e(r.name)+'</b><div class="mp-muted">'+e(r.cuisine)+' · '+r.mins+' min · ~'+per(r,'kcal')+' kcal · '+per(r,'protein')+' g protein per serving</div></div>'+
    button('add-collection',have?'✓ In your book':'Add','data-id="'+e(r.id)+'" '+(have?'disabled':''))+'</div>'+
    (avoided.length?'<p class="mp-alert">Contains avoided ingredient: '+e(avoided.join(', '))+'</p>':'')+
    '<details class="mp-collection-more"><summary>Ingredients and method</summary><h3>Ingredients for '+(servingsOf(r)===2?'two':'four')+' servings</h3><ul>'+r.ingredients.map(i=>'<li>'+amountText(i.amount)+' '+e(i.unit)+' '+e(i.name)+'</li>').join('')+'</ul>'+
    '<h3>Method</h3><p class="mp-method">'+e(r.steps)+'</p>'+
    '<p class="mp-muted">Per serving, estimated: '+per(r,'kcal')+' kcal · '+per(r,'protein')+' g protein · '+per(r,'carbs')+' g carbs · '+per(r,'fat')+' g fat · '+per(r,'fibre')+' g fibre.</p></details></article>';
  };
  return '<div class="mp-actions">'+button('tab','← My recipes','data-view="recipes"')+'</div>'+
   '<h2>Recomp recipe collection</h2><p class="mp-muted">'+all.length+' recipes. Dinners make four servings, for dinner tonight and lunch tomorrow for two; breakfasts and snacks make two. None use tomato, citrus, coffee, tofu or soya.</p>'+
   '<div class="mp-seg" role="group" aria-label="Meal">'+MEALS.map(([key,label])=>button('collection-meal',label+' ('+all.filter(r=>r.meal===key).length+')','data-meal="'+key+'" aria-pressed="'+(key===collectionMeal)+'" class="mp-seg-btn'+(key===collectionMeal?' mp-active':'')+'"')).join('')+'</div>'+
   '<div class="mp-chips" role="group" aria-label="Filter recipes">'+COLLECTION_TAGS.map(([tag,label])=>button('collection-tag',label,'data-tag="'+tag+'" aria-pressed="'+(tag===collectionTag)+'" class="mp-chip'+(tag===collectionTag?' mp-active':'')+'"')).join('')+'</div>'+
   '<label class="mp-field">Cuisine<select id="mp-collection-region">'+COLLECTION_REGIONS.map(([key,label])=>'<option value="'+key+'" '+(key===collectionRegion?'selected':'')+'>'+e(label)+' ('+(key==='all'?all.filter(r=>r.meal===collectionMeal).length:all.filter(r=>r.region===key&&r.meal===collectionMeal).length)+')</option>').join('')+'<optgroup label="Single cuisine">'+FEATURED_CUISINES.map(name=>[name,all.filter(r=>r.cuisine===name&&r.meal===collectionMeal).length]).filter(([name,n])=>n||'c:'+name===collectionRegion).map(([name,n])=>'<option value="c:'+e(name)+'" '+('c:'+name===collectionRegion?'selected':'')+'>'+e(name)+' ('+n+')</option>').join('')+'</optgroup></select></label>'+
   '<label class="mp-field">Search the collection<input type="search" id="mp-collection-search" value="'+e(collectionQuery)+'" placeholder="Try salmon, paneer, noodles, broccoli…" autocomplete="off"></label>'+
   '<div class="mp-between"><p class="mp-muted">'+shown.length+' recipe'+(shown.length===1?'':'s')+(notYet.length<shown.length?' · '+(shown.length-notYet.length)+' already in your book':'')+'</p>'+
   (notYet.length>1?button('add-collection-all','Add all '+notYet.length):'')+'</div>'+
   (shown.length?visible.map(row).join(''):'<div class="mp-card">No recipes match. Try another filter or search.</div>')+
   (shown.length>visible.length?'<div class="mp-actions mp-more">'+button('collection-more','Show '+Math.min(COLLECTION_PAGE,shown.length-visible.length)+' more','class="mp-button mp-primary"')+'<span class="mp-muted">Showing '+visible.length+' of '+shown.length+'</span></div>':'')+
   '<p class="mp-note">Nutrition is estimated from standard ingredient values, not lab-tested. Check labels, oil and cooked yields. Recipes you add become your own copies to edit.</p>';
 }
 function catalogueView(){
  const q=catalogueQuery.trim().toLowerCase();
  const matches=FOOD_ITEMS.filter(food=>(food.name+' '+food.aliases+' '+food.category).toLowerCase().includes(q));
  return '<div class="mp-actions">'+button('tab','← My recipes','data-view="recipes"')+'</div>'+
   '<h2>Indian food catalogue</h2><p class="mp-muted">'+FOOD_ITEMS.length+' locally available recipe estimates. Import individual foods for your weekly plan without overwriting existing recipes.</p>'+
   '<label class="mp-field">Find an Indian dish<input type="search" id="mp-catalogue-search" value="'+e(catalogueQuery)+'" placeholder="Try dal, palak, roti, biryani…" autocomplete="off"></label>'+
   '<p class="mp-muted">Showing '+Math.min(24,matches.length)+' of '+matches.length+' matches. Search to narrow results.</p>'+
   '<div class="mp-catalogue-results">'+matches.slice(0,24).map(food=>{
    const imported=p.recipes.some(r=>r.sourceFoodId===food.id);
    return '<article class="mp-card mp-catalogue-row"><div><b>'+e(food.name)+'</b><p class="mp-muted">'+e(food.category)+' · ~'+Math.round(food.per100.calories)+' kcal/100 g · assumed '+food.defaultGrams+' g per serving</p></div>'+
     button('import-catalogue',imported?'Already imported':'Add to recipe book','data-id="'+e(food.id)+'" '+(imported?'disabled':''))+'</article>';
   }).join('')+'</div>'+
   '<p class="mp-note">Imported dishes are editable estimates for four cooked-weight portions. Ingredient amounts may represent cooked foods rather than raw shopping quantities. Edit method, time and nutrition before cooking or logging.</p>';
 }
 function detailView(r){
  if(!r)return '<div class="mp-card">Recipe not found.</div>';
  return '<div class="mp-actions">'+button('back','← Back')+button('edit','Edit recipe','data-id="'+e(r.id)+'"')+'</div>'+
  '<h2>'+e(r.name)+'</h2><p class="mp-muted">'+e(r.base)+' · '+r.mins+' min · Makes four servings (dinner for two, lunch for two)</p>'+
  (avoidedIngredients(r,p.exclusions).length?'<p class="mp-alert">Avoided ingredients: '+e(avoidedIngredients(r,p.exclusions).join(', '))+'</p>':'')+
  '<div class="mp-card">'+(r.sourceFoodId?'<p class="mp-alert">Imported estimate. Verify dry/cooked ingredient weights, recipe method and oil quantities.</p>':'')+'<h3>Ingredients for '+(servingsOf(r)===2?'two':'four')+' servings</h3><ul>'+r.ingredients.map(i=>'<li>'+amountText(i.amount)+' '+e(i.unit)+' '+e(i.name)+'</li>').join('')+'</ul>'+
  '<h3>Method</h3><p class="mp-method">'+e(r.steps||'No cooking method recorded yet.')+'</p>'+
  '<p class="mp-muted">Illustrative batch estimate: '+(completeNutrition(r)?Math.round(r.kcal)+' kcal, '+Number(r.protein)+' g protein, '+Number(r.carbs)+' g carbs, '+Number(r.fat)+' g fat, '+Number(r.fibre)+' g fibre':'Incomplete / not entered')+'. Check brands, oil and actual cooking yields.</p></div>';
 }
 function editorView(){
  const r=editing?recipeById(p,editing):null;
  const item=r||{name:'',base:'Rice',mins:30,ingredients:[],steps:'',kcal:'',protein:'',carbs:'',fat:'',fibre:''};
  const meal=mealOf(item);
  return '<div class="mp-actions">'+button('back','← Recipes')+'</div><h2>'+(r?'Edit recipe':'New recipe')+'</h2>'+
  '<form id="mp-form" class="mp-card">'+
  '<label class="mp-field">Recipe name<input name="name" required maxlength="90" value="'+e(item.name)+'"></label>'+
  '<label class="mp-field">Meal<select name="meal">'+[['dinner','Dinner · four servings (dinner and next-day lunch for two)'],['breakfast','Breakfast · two servings'],['snack','Snack · two servings']].map(([k,l])=>'<option value="'+k+'" '+(k===meal?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
  '<div class="mp-two"><label class="mp-field">Main carbohydrate<select name="base">'+['Rice','Chapati','Pasta','Other'].map(x=>'<option '+(x===item.base?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
  '<label class="mp-field">Cooking minutes<input name="mins" type="number" min="5" max="240" required value="'+e(item.mins)+'"></label></div>'+
  '<label class="mp-field">Ingredients for the whole recipe<textarea name="ingredients" rows="9" required placeholder="700 g chicken breast&#10;260 g dry rice&#10;300 g carrots">'+e(ingredientLines(item.ingredients))+'</textarea><small>One per line, such as “700 g chicken breast” or “8 pcs eggs”. Units: '+units.join(', ')+'.</small></label>'+
  '<label class="mp-field">Cooking instructions<textarea name="steps" rows="7" required maxlength="4000" placeholder="Describe your steps, air fryer timings and storage advice.">'+e(item.steps)+'</textarea></label>'+
  '<div class="mp-two"><label class="mp-field">Estimated kcal per full batch (optional)<input name="kcal" type="number" min="0" max="25000" step="1" value="'+e(item.kcal)+'"></label>'+
  '<label class="mp-field">Estimated protein per full batch, g (optional)<input name="protein" type="number" min="0" max="1500" step="0.1" value="'+e(item.protein)+'"></label></div>'+
  '<div class="mp-three"><label class="mp-field">Batch carbs (g)<input name="carbs" type="number" min="0" max="5000" step="0.1" value="'+e(item.carbs??'')+'"></label><label class="mp-field">Batch fat (g)<input name="fat" type="number" min="0" max="3000" step="0.1" value="'+e(item.fat??'')+'"></label><label class="mp-field">Batch fibre (g)<input name="fibre" type="number" min="0" max="1000" step="0.1" value="'+e(item.fibre??'')+'"></label></div>'+ '<p class="mp-muted">All nutrition figures are optional, manually estimated totals for the entire four-serving batch. Fill all five fields to enable diary logging.</p>'+
  '<div class="mp-actions"><button class="mp-button" type="button" data-mp="estimate-macros">Estimate macros from ingredients</button><button class="mp-button mp-primary" type="submit">Save recipe</button></div><p class="mp-muted">Only recognised ingredients and supported units can be estimated. The figures are approximate and do not save until you review and tap Save recipe.</p></form>';
 }
 function groceriesView(){
  const items=groceryItems(p,week),skip=p.stock[week]||[];
  return '<div class="mp-between"><div><h2>Grocery list</h2><p class="mp-muted">'+shortDate(week)+'–'+shortDate(addDays(week,6))+' · All planned dinner ingredients summed</p></div>'+button('copy-groceries','Copy list')+'</div>'+
  '<p class="mp-note">Tick ingredients you already have. The copied list excludes ticked items. Imported Indian dishes can list cooked ingredient weights, so adjust dry shopping quantities before buying.</p>'+
  (items.length?items.map(item=>'<label class="mp-grocery"><input type="checkbox" data-mp-stock="'+e(stockKey(item))+'" '+(skip.includes(stockKey(item))?'checked':'')+'><span>'+e(item.name)+'</span><b>'+amountText(item.amount)+' '+e(item.unit)+'</b></label>').join(''):'<div class="mp-card">Plan some dinners to generate your groceries.</div>')+
  '<p class="mp-muted">'+items.filter(i=>!skip.includes(stockKey(i))).length+' items still to buy. Shop twice weekly if your fridge is small.</p>';
 }
 function settingsView(){
  return '<h2>Household preferences</h2><form id="mp-preferences" class="mp-card">'+
  '<label class="mp-field">Ingredients to avoid (comma-separated)<input name="avoid" value="'+e(p.exclusions)+'"></label>'+
  '<p class="mp-muted">“Citrus” also flags lemon, lime and orange. “Soya” also flags soy and tofu. We never automatically assume a recipe is safe for a medical condition.</p>'+
  '<label class="mp-field">Rahul’s share of each two-person dinner, % <input name="share" type="number" min="40" max="70" required value="'+p.rahulShare+'"></label>'+
  '<p class="mp-muted">Nivedita receives the remainder. The same shares are used for next-day lunch, giving four portions from every batch.</p>'+
  '<label class="mp-field">Whose diary is this?<select name="person">'+['Rahul','Nivedita'].map(x=>'<option '+(p.diaryPerson===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+
  '<p class="mp-alert">Recomp has one food diary. Changing this setting does not create a second profile or separate earlier food logs.</p>'+
  '<button class="mp-button mp-primary" type="submit">Save preferences</button></form>';
 }
 function render() {
  const scroll=overlay.querySelector('.mp-body')?.scrollTop||0;
  overlay.innerHTML='<section class="mp-sheet" role="dialog" aria-modal="true" aria-label="Recipe book and weekly meal planner">'+
   '<header class="mp-header"><div><strong>Recipes & weekly plan</strong><small>Recomp · Breakfast, dinner, lunch and snacks</small></div>'+button('close','Close ×')+'</header>'+
   '<nav class="mp-tabs" aria-label="Meal planner sections">'+[['week','Week'],['plans','Plans'],['recipes','Recipes'],['groceries','Groceries'],['settings','Preferences']].map(([key,label])=>button('tab',label,'data-view="'+key+'" class="mp-button '+(view===key?'mp-active':'')+'"')).join('')+'</nav>'+
   '<div class="mp-body">'+(message?'<p role="status" class="mp-message">'+e(message)+'</p>':'')+
   (view==='week'?weekView():view==='plans'?plansView():view==='recipes'?recipesView():view==='collection'?collectionView():view==='catalogue'?catalogueView():view==='groceries'?groceriesView():view==='settings'?settingsView():view==='detail'?detailView(recipeById(p,editing)):editorView())+
   '</div></section>';
  overlay.querySelector('.mp-body').scrollTop=scroll;
 }
 async function persist(messageText='Saved') {await save();message=messageText;render();notify?.(messageText);}
 async function action(element) {
  const kind=element.dataset.mp;
  if(kind==='close'){close();return;}
  if(kind==='tab'){view=element.dataset.view;editing=null;message='';render();return;}
  if(kind==='previous'||kind==='next'){week=addDays(week,kind==='next'?7:-7);message='';render();return;}
  if(kind==='back'){view=view==='detail'?'week':'recipes';editing=null;message='';render();return;}
  if(kind==='new'){view='editor';editing=null;message='';render();return;}
  if(kind==='estimate-macros'){
   const form=overlay.querySelector('#mp-form');
   if(!form)return;
   const old=overlay.querySelector('#mp-estimate-feedback');old?.remove();
   const note=document.createElement('p');note.id='mp-estimate-feedback';note.className='mp-message';note.setAttribute('role','status');
   form.prepend(note);
   try{
    const ingredientLines=new FormData(form).get('ingredients');
    const outcome=estimateBatchNutrition(parseIngredients(ingredientLines));
    if(!outcome.complete){note.textContent='Cannot estimate all ingredients: '+outcome.missing.slice(0,8).join(', ')+'. Enter their macros manually or use recognised names and weights.';return;}
    for(const [k,val] of Object.entries(outcome.totals)){
     const input=form.querySelector('[name="'+k+'"]');if(input)input.value=String(val);
    }
    note.textContent='Estimated all '+outcome.ingredientCount+' ingredients. Please review labels, cooked weights and oil. Nothing saved yet.';
   }catch(err){note.textContent=err.message||'Check ingredient lines first.';}
   return;
  }
  if(kind==='open-catalogue'){view='catalogue';catalogueQuery='';message='';render();return;}
  if(kind==='open-collection'){view='collection';collectionLimit=COLLECTION_PAGE;collectionMeal=element.dataset.meal||collectionMeal;message='';render();return;}
  if(kind==='collection-meal'){collectionMeal=element.dataset.meal||'dinner';collectionLimit=COLLECTION_PAGE;message='';render();return;}
  if(kind==='apply-plan'){
   const plan=MEAL_PLANS.find(x=>x.id===element.dataset.plan);if(!plan)return;
   const has=Object.values(SLOT_STORE).some(k=>(p[k][week]||[]).some(Boolean));
   if(has&&!await confirmStandalone('Replace this week’s planned meals with the '+plan.name+'?',{title:'Use this plan?',approveLabel:'Replace week',danger:false}))return;
   const built=buildMealPlan(plan.id,{allowed:r=>!avoidedIngredients(r,p.exclusions).length});
   // Reuse recipes already in the book; copy the rest in from the collection.
   const bookId=r=>{const existing=p.recipes.find(x=>x.sourceCollectionId===r.id);if(existing)return existing.id;const copy=recipeFromCollection(r);if(p.recipes.some(x=>x.id===copy.id))copy.id=id();p.recipes.push(copy);return copy.id;};
   const before=p.recipes.length;
   for(const slot of ['breakfast','dinner','snack'])p[SLOT_STORE[slot]][week]=built[slot].map(bookId);
   view='week';await persist(plan.name+' planned'+(p.recipes.length>before?' · '+(p.recipes.length-before)+' recipes added to your book':''));
   return;
  }
  if(kind==='log-meal'){
   const i=Number(element.dataset.day),slot=element.dataset.slot==='snack'?'snack':'breakfast',recipe=recipeById(p,slotPlan(p,slot,week)[i]);
   if(!recipe||!completeNutrition(recipe))throw new Error('Enter complete nutrition before logging.');
   const key=week+'-'+i+'-'+p.diaryPerson+'-'+slot;
   if(state.food.some(x=>x.plannerKey===key))throw new Error('Already logged. Delete the existing entry before logging again.');
   const a=estimate(recipe,p,p.diaryPerson);
   await log([{id:id(),name:recipe.name+' ('+p.diaryPerson+' portion)',date:addDays(week,i),meal:slot==='snack'?'Snack':'Breakfast',
    calories:a.kcal,protein:a.protein,carbs:a.carbs,fat:a.fat,fibre:a.fibre,foodSource:'recomp-recipe-estimate',plannerKey:key,plannerPerson:p.diaryPerson}]);
   message=SLOT_LABEL[slot]+' added for '+p.diaryPerson+'.';render();notify?.(message);return;
  }
  if(kind==='collection-tag'){collectionTag=element.dataset.tag||'all';collectionLimit=COLLECTION_PAGE;message='';render();return;}
  if(kind==='collection-more'){collectionLimit+=COLLECTION_PAGE;render();return;}
  if(kind==='add-collection'||kind==='add-collection-all'){
   const inBook=new Set(p.recipes.map(r=>r.sourceCollectionId).filter(Boolean));
   const picks=kind==='add-collection'?recipeCollection().filter(r=>r.id===element.dataset.id):filterCollection(recipeCollection(),{tag:collectionTag,query:collectionQuery,region:collectionRegion,meal:collectionMeal});
   const fresh=picks.filter(r=>!inBook.has(r.id)).map(recipeFromCollection);
   if(!fresh.length){message='Already in your recipe book.';render();return;}
   for(const r of fresh){if(p.recipes.some(x=>x.id===r.id))r.id=id();p.recipes.push(r);}
   await persist(fresh.length===1?'Added “'+fresh[0].name+'” to your recipe book.':'Added '+fresh.length+' recipes to your recipe book.');
   return;
  }
  if(kind==='import-catalogue'){
   const food=FOOD_ITEMS.find(item=>item.id===element.dataset.id);
   if(!food)throw new Error('Food not found in local catalogue.');
   if(p.recipes.some(r=>r.sourceFoodId===food.id)){message='Already in your recipe book.';render();return;}
   const recipe=catalogueRecipeFromFood(food);
   if(p.recipes.some(r=>r.id===recipe.id))recipe.id=id();
   p.recipes.push(recipe);
   view='recipes';query=recipe.name;await persist('Imported an editable recipe estimate. Review before cooking.');
   return;
  }
  if(kind==='edit'){view='editor';editing=element.dataset.id;message='';render();return;}
  if(kind==='details'){view='detail';editing=element.dataset.id;message='';render();return;}
  if(kind==='remove'){
   const rec=recipeById(p,element.dataset.id);
   if(rec&&await confirmStandalone('Delete '+rec.name+'? It will be removed from all planned weeks.',{title:'Delete recipe?',approveLabel:'Delete recipe',danger:true})) {
    p.recipes=p.recipes.filter(x=>x.id!==rec.id);
    for(const k of Object.values(SLOT_STORE))for(const arr of Object.values(p[k]))for(let i=0;i<arr.length;i++)if(arr[i]===rec.id)arr[i]='';
    await persist('Recipe removed');
   }
  }
  if(kind==='clear-week'&&await confirmStandalone('Clear every breakfast, dinner and snack planned for this week?',{title:'Clear week?',approveLabel:'Clear week',danger:true})){for(const k of Object.values(SLOT_STORE))p[k][week]=Array(7).fill('');await persist('Week cleared');}
  if(kind==='copy-week'){const prev=addDays(week,-7);if(!Object.values(SLOT_STORE).some(k=>(p[k][prev]||[]).some(Boolean))){message='No previous week to copy.';render();return;}for(const k of Object.values(SLOT_STORE)){const old=p[k][prev]||[];p[k][week]=Array.from({length:7},(_,i)=>recipeById(p,old[i])?old[i]:'');}await persist('Previous week copied');}
  if(kind==='copy-groceries'){
   const list=shoppingText(p,week);
   try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(list);message='Grocery list copied.';render();}
   catch{showCopyPanel(list);}
  }
  if(kind==='log-batch'){
   const i=Number(element.dataset.day),recipe=recipeById(p,activePlan()[i]);
   if(!recipe||!completeNutrition(recipe))throw new Error('Enter complete batch nutrition before logging.');
   const key=week+'-'+i+'-'+p.diaryPerson;
   if(state.food.some(x=>x.plannerKey===key))throw new Error('Already logged. Delete the existing entries before logging again.');
   const amounts=estimate(recipe,p,p.diaryPerson),date=addDays(week,i);
   const entries=[{date,meal:'Dinner'},{date:addDays(date,1),meal:'Lunch'}].map(x=>({
    id:id(),name:recipe.name+' ('+p.diaryPerson+' portion)',date:x.date,meal:x.meal,
    calories:amounts.kcal,protein:amounts.protein,carbs:amounts.carbs,fat:amounts.fat,fibre:amounts.fibre,
    foodSource:'recomp-recipe-estimate',plannerKey:key,plannerPerson:p.diaryPerson
   }));
   await log(entries);message='Dinner and next-day lunch added for '+p.diaryPerson+'.';render();notify?.(message);
  }
 }
 overlay.addEventListener('click',async event=>{
  if(event.target===overlay){close();return;}
  const btn=event.target.closest('[data-mp]');
  if(!btn)return;
  event.preventDefault();
  try{await action(btn);}catch(err){message=err.message||'Unable to complete the action.';render();}
 });
 overlay.addEventListener('change',async event=>{
  const target=event.target;
  try{
   if(target.id==='mp-show-avoided'){showAvoided=target.checked;render();}
   if(target.id==='mp-collection-region'){collectionRegion=target.value||'all';collectionLimit=COLLECTION_PAGE;render();overlay.querySelector('#mp-collection-region')?.focus();}
   if(target.dataset.mpSelect==='assign'){
    const i=Number(target.dataset.day),rid=target.value,rec=recipeById(p,rid),slot=SLOT_STORE[target.dataset.slot]?target.dataset.slot:'dinner',store=p[SLOT_STORE[slot]];
    if(rec&&avoidedIngredients(rec,p.exclusions).length&&!await confirmStandalone('This recipe contains an avoided ingredient: '+avoidedIngredients(rec,p.exclusions).join(', ')+'. Plan it anyway?',{title:'Check ingredients',approveLabel:'Plan anyway',danger:false})){render();return;}
    if(!store[week])store[week]=Array(7).fill('');
    store[week][i]=rid;await persist(SLOT_LABEL[slot]+' planned');
   }
   if(target.hasAttribute('data-mp-stock')) {
    const k=target.dataset.mpStock,stock=new Set(p.stock[week]||[]);
    if(target.checked)stock.add(k);else stock.delete(k);
    p.stock[week]=[...stock];await persist('Grocery list updated');
   }
  }catch(err){message=err.message;render();}
 });
 overlay.addEventListener('input',event=>{
  if(event.target.id==='mp-search'){query=event.target.value;const pos=event.target.selectionStart;render();const input=overlay.querySelector('#mp-search');input?.focus();input?.setSelectionRange(pos,pos);}
  if(event.target.id==='mp-collection-search'){collectionQuery=event.target.value;collectionLimit=COLLECTION_PAGE;const pos=event.target.selectionStart;render();const input=overlay.querySelector('#mp-collection-search');input?.focus();input?.setSelectionRange(pos,pos);}
  if(event.target.id==='mp-catalogue-search'){catalogueQuery=event.target.value;const pos=event.target.selectionStart;render();const input=overlay.querySelector('#mp-catalogue-search');input?.focus();input?.setSelectionRange(pos,pos);}
 });
 overlay.addEventListener('submit',async event=>{
  if(!['mp-form','mp-preferences'].includes(event.target.id))return;
  event.preventDefault();
  try{
   const form=event.target,d=new FormData(form);
   if(form.id==='mp-form'){
    const name=String(d.get('name')||'').trim().slice(0,90);
    const mins=Number(d.get('mins')),steps=String(d.get('steps')||'').trim().slice(0,4000);
    const macro={};for(const key of ['kcal','protein','carbs','fat','fibre'])macro[key]=d.get(key)===''?null:Number(d.get(key));
    if(!name||!steps||!(mins>=5&&mins<=240)||!Number.isFinite(mins))throw new Error('Check recipe name, cooking time and steps.');
    for(const [key,value] of Object.entries(macro))if(value!==null&&(!Number.isFinite(value)||value<0||value>(key==='kcal'?25000:5000)))throw new Error('Check batch '+key+'.');
    const ingredients=parseIngredients(d.get('ingredients'));
    const r=editing?recipeById(p,editing):null;
    const meal=['breakfast','snack'].includes(d.get('meal'))?String(d.get('meal')):'dinner';
    const values={name,base:String(d.get('base')||'Other'),mins,steps,ingredients,...macro,meal,servings:meal==='dinner'?4:2};
    if(r)Object.assign(r,values);else p.recipes.push({id:id(),...values});
    view='recipes';editing=null;await persist('Recipe saved');
   }else{
    const share=Number(d.get('share'));
    if(!Number.isFinite(share)||share<40||share>70)throw new Error('Rahul’s share must be between 40 and 70%.');
    p.exclusions=String(d.get('avoid')||'').slice(0,350);
    p.rahulShare=share;p.diaryPerson=d.get('person')==='Nivedita'?'Nivedita':'Rahul';
    await persist('Preferences saved');
   }
  }catch(err){message=err.message||'Please check the form.';render();}
 });
 render();
}
