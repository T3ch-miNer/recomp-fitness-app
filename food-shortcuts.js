// Recomp food shortcuts (v3.21): suggestions for the meal you're logging,
// recent foods, "same as yesterday" and saved meals. Pure functions, so the
// rules can be tested without the app. app.js passes in the diary rows.

export const MEALS=Object.freeze(['Breakfast','Lunch','Dinner','Snack']);

// Sensible starting points before the diary knows your habits. Basics first,
// then Indian home staples. Household rule: no tomato, citrus, coffee, tofu or soya.
export const MEAL_DEFAULTS=Object.freeze({
 Breakfast:['basic-two-boiled-eggs','basic-plain-omelette','basic-porridge-milk','basic-pb-banana-toast','basic-avocado-egg-toast','basic-greek-yoghurt','poha','upma','idli','basic-tea-milk'],
 Lunch:['roti','dal-tadka','plain-rice','basic-chicken-rice','rajma','chole','curd-rice','basic-chicken-salad','basic-tuna-sandwich','raita'],
 Dinner:['roti','dal-tadka','chicken-curry','paneer-bhurji','khichdi','basic-salmon-fillet','basic-chicken-breast','basic-broccoli','plain-rice','vegetable-soup'],
 Snack:['basic-apple','basic-banana-smoothie','basic-almonds','basic-protein-bar','basic-greek-yoghurt','roasted-chana','sprouts-chaat','basic-protein-shake-milk','basic-rice-cakes','basic-dark-chocolate']
});

const dayMs=86400000;
const keyOf=row=>row?.foodId||('name:'+String(row?.name||'').toLowerCase());
const iso=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;};
export function previousDay(date){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-1);return iso(d);}

// Newest first, one row per food.
export function recentFoods(diary=[],{limit=8,meal=null}={}){
 const seen=new Set(),out=[];
 for(let i=diary.length-1;i>=0&&out.length<limit;i--){
  const row=diary[i];
  if(!row?.name||(meal&&row.meal!==meal))continue;
  const k=keyOf(row);if(seen.has(k))continue;
  seen.add(k);out.push(row);
 }
 return out;
}

// What you ate for this meal yesterday, ready to copy to a new date.
export function sameAsYesterday(diary=[],meal,date){
 const day=previousDay(date);
 return diary.filter(row=>row?.date===day&&row.meal===meal);
}

// A diary row copied for a new date and meal, without its old identity.
export function copyEntry(row,{date,meal}){
 const {id,createdAt,updatedAt,...rest}=row||{};
 return {...rest,date,meal};
}

// Suggestions for one meal. Your own habits at this meal come first (more
// often and more recently = higher). Defaults fill the rest. When protein is
// still well short, protein-dense foods get a gentle push.
export function suggestFoods({diary=[],meal='Breakfast',today=iso(Date.now()),findFood=()=>null,proteinLeft=0,limit=8}={}){
 const now=new Date(today+'T12:00:00').getTime();
 const scores=new Map();
 for(const row of diary){
  if(!row?.foodId||row.meal!==meal||!row.date)continue;
  const age=Math.max(0,(now-new Date(row.date+'T12:00:00').getTime())/dayMs);
  if(age>60)continue;
  scores.set(row.foodId,(scores.get(row.foodId)||0)+1+Math.max(0,(30-age)/30));
 }
 (MEAL_DEFAULTS[meal]||[]).forEach((id,i)=>{if(!scores.has(id))scores.set(id,0.5-i*0.02);});
 const protein=Number(proteinLeft)>=30;
 const ranked=[...scores.entries()].map(([id,score])=>{
  const food=findFood(id);if(!food)return null;
  const p=Number(food.per100?.protein)||0,kcal=Number(food.per100?.calories)||1;
  const density=p*4/kcal; // share of calories from protein
  return {food,score:score+(protein&&density>=0.25?0.6:0)};
 }).filter(Boolean).sort((a,b)=>b.score-a.score);
 return ranked.slice(0,limit).map(x=>x.food);
}

// Saved meals: a named group of diary rows logged together in one tap.
export function makeSavedMeal(rows,{name,id}){
 const items=(rows||[]).filter(r=>r?.name).map(r=>{const {id:_i,date:_d,meal:_m,createdAt:_c,updatedAt:_u,...rest}=r;return rest;});
 if(!items.length)throw Error('A saved meal needs at least one food.');
 const clean=String(name||'').trim().slice(0,60)||items.map(i=>i.name).slice(0,3).join(' + ');
 return {id,name:clean,items};
}
export function savedMealTotals(meal){
 const t={calories:0,protein:0};
 for(const i of meal?.items||[]){t.calories+=Number(i.calories)||0;t.protein+=Number(i.protein)||0;}
 return {calories:Math.round(t.calories),protein:Math.round(t.protein*10)/10};
}
