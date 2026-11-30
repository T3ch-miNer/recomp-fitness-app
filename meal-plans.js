// Ready-made weekly meal plans. Each plan picks 7 breakfasts, 7 dinners and
// 7 snacks from the Recomp recipe collection by its own rules, varies cuisine
// and protein across the week, and skips anything the household avoids.
// Dinners make four servings (dinner tonight, lunch tomorrow), so a planned
// day is breakfast + dinner + lunch (yesterday's dinner) + snack.
import {recipeCollection} from './recipe-collection.js';

const per=(r,k)=>r[k]/(r.servings||4);
const has=tag=>r=>r.tags.includes(tag);
const notMeat=r=>r.diet!=='meat';

export const MEAL_PLANS=Object.freeze([
 {id:'high-protein',name:'High-protein week',desc:'The most protein-dense recipes in every slot.',
  dinner:has('high-protein'),breakfast:has('high-protein'),snack:has('high-protein'),sort:r=>-per(r,'protein')},
 {id:'vegetarian',name:'Vegetarian week',desc:'No meat or fish. Paneer, eggs, dairy, lentils and beans.',
  all:has('vegetarian'),sort:r=>-per(r,'protein')},
 {id:'vegan',name:'Vegan week',desc:'Plant-based: seitan, chickpeas, lentils and peanuts. A few breakfasts repeat.',
  all:has('vegan'),sort:r=>-per(r,'protein')},
 {id:'pescatarian',name:'Pescatarian week',desc:'Fish and prawns four nights, vegetarian the rest.',
  dinner:r=>r.tags.includes('fish')||r.tags.includes('vegetarian'),breakfast:notMeat,snack:notMeat,
  pattern:{dinner:['fish','vegetarian','fish','vegetarian','fish','vegetarian','fish']},sort:r=>-per(r,'protein')},
 {id:'quick',name:'Quick 30-minute week',desc:'Every recipe takes 30 minutes or less.',
  all:has('quick'),sort:r=>r.mins-per(r,'protein')/10},
 {id:'indian',name:'Indian home-style week',desc:'Regional Indian cooking from Goa to Kashmir.',
  all:r=>r.region==='indian',sort:r=>-per(r,'protein')},
 {id:'mediterranean',name:'Mediterranean week',desc:'Greek, Italian, Levantine, Turkish and Spanish flavours.',
  all:r=>r.region==='mediterranean',fallback:{breakfast:has('vegetarian'),snack:has('vegetarian')},sort:r=>-per(r,'protein')},
 {id:'lean',name:'Fat-loss week',desc:'Lighter portions that keep protein high, for a calorie deficit.',
  dinner:r=>per(r,'kcal')<=560&&per(r,'protein')>=32,breakfast:r=>per(r,'kcal')<=430&&per(r,'protein')>=22,snack:r=>per(r,'kcal')<=230&&per(r,'protein')>=14,
  sort:r=>per(r,'kcal')/Math.max(1,per(r,'protein'))},
 {id:'muscle',name:'Muscle-gain week',desc:'Bigger, protein-rich portions for a calorie surplus.',
  dinner:r=>per(r,'kcal')>=600&&per(r,'protein')>=35,breakfast:r=>per(r,'kcal')>=450&&per(r,'protein')>=24,snack:r=>per(r,'kcal')>=250&&per(r,'protein')>=12,
  sort:r=>-(per(r,'protein')+per(r,'kcal')/40)},
 {id:'world',name:'World tour week',desc:'A different part of the world every night.',
  dinner:()=>true,breakfast:()=>true,snack:()=>true,pattern:{region:['indian','asian','mediterranean','americas','europe-africa','asian','mediterranean']},sort:r=>-per(r,'protein')}
]);

// The main protein, read from the ingredients, so variety isn't fooled by
// broad tags (seitan, lentils and chickpeas are all "beans" otherwise).
const FAMILIES=[['seitan',/wheat gluten/],['prawns',/prawn/],['salmon',/salmon/],['tuna',/tuna/],['mackerel',/mackerel/],['white fish',/white fish/],
 ['chicken',/chicken/],['lamb',/lamb/],['beef',/beef/],['turkey',/turkey/],['paneer',/paneer/],['halloumi',/halloumi/],['eggs',/\beggs?\b|egg white/],
 ['chickpeas',/chickpea|chana/],['lentils',/dal\b|lentil|moong/],['beans',/beans|cowpea/],['dairy',/yoghurt|cottage cheese|curd/]];
export function proteinFamily(r){
 const names=r.ingredients.map(i=>i.name.toLowerCase());
 for(const [family,pattern] of FAMILIES)if(names.some(n=>pattern.test(n)))return family;
 return 'other';
}

// Pick n recipes: best first by the plan's sort, no repeats while there is
// choice, no cuisine twice in a row, and at most two of one main protein.
function pick(candidates,n,{sort,pattern,region}={}){
 const pool=[...candidates].sort((a,b)=>sort(a)-sort(b)||a.id.localeCompare(b.id));
 const out=[];
 for(let day=0;day<n;day++){
  const used=new Set(out.map(r=>r.id)),last=out.at(-1);
  const familyCount=f=>out.filter(r=>proteinFamily(r)===f).length;
  const wantTag=pattern?.[day],wantRegion=region?.[day];
  const ok=(r,strict)=>!used.has(r.id)&&(!wantTag||r.tags.includes(wantTag))&&(!wantRegion||r.region===wantRegion)
   &&(!strict||(!last||r.cuisine!==last.cuisine)&&familyCount(proteinFamily(r))<2);
  const choice=pool.find(r=>ok(r,true))||pool.find(r=>ok(r,false))||pool.find(r=>!used.has(r.id))||pool[day%Math.max(1,pool.length)];
  if(choice)out.push(choice);
 }
 return out;
}

export function buildMealPlan(planId,{allowed=()=>true,collection=recipeCollection()}={}){
 const plan=MEAL_PLANS.find(p=>p.id===planId);
 if(!plan)throw Error('Unknown meal plan');
 const result={};
 for(const meal of ['breakfast','dinner','snack']){
  const rule=plan[meal]||plan.all||(()=>true);
  let candidates=collection.filter(r=>r.meal===meal&&allowed(r)&&rule(r));
  if(candidates.length<7&&plan.fallback?.[meal])candidates=[...candidates,...collection.filter(r=>r.meal===meal&&allowed(r)&&plan.fallback[meal](r)&&!candidates.includes(r))];
  if(!candidates.length)candidates=collection.filter(r=>r.meal===meal&&allowed(r));
  result[meal]=pick(candidates,7,{sort:plan.sort,pattern:meal==='dinner'?plan.pattern?.dinner:null,region:meal==='dinner'?plan.pattern?.region:null});
 }
 return result;
}

// Average per person per day, for an equal share: breakfast + dinner + the
// next day's lunch (the same dinner) + snack.
export function planDailyAverage(built){
 const sum=k=>['breakfast','dinner','snack'].reduce((t,meal)=>t+built[meal].reduce((s,r)=>s+per(r,k)*(meal==='dinner'?2:1),0),0);
 return {kcal:Math.round(sum('kcal')/7),protein:Math.round(sum('protein')/7)};
}
