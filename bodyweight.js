// v3.30: bodyweight and timed moves don't need a Weight box. It is hidden
// until the person taps "Add kg", or as soon as any set already has a weight.
const BODYWEIGHT=/\b(push[- ]?ups?|press[- ]?ups?|pull[- ]?ups?|chin[- ]?ups?|planks?|dips?|burpees?|mountain climbers?|jumping jacks?|crunch(es)?|sit[- ]?ups?|leg raises?|knee raises?|knee tucks?|glute bridges?|air squats?|bodyweight|bird[- ]?dogs?|dead[- ]?bugs?|superman|hollow (hold|body)|flutter kicks?|bicycle crunch(es)?|v[- ]?ups?|inchworms?|bear crawls?|high knees|skaters?|wall sits?|lunges?|step[- ]?ups?|squat jumps?|jump squats?|calf raises?|jump(ing)? rope|skipping|star jumps?|russian twists?|scissor kicks?|toe touches|pike push[- ]?ups?|inverted rows?)\b/i;
const LOADED=/\b(dumbbells?|db|barbell|bb|kettlebells?|kb|weighted|machine|cable|smith|bands?|banded|plates?|landmine|ez|trap bar|sled|leg press|loaded|goblet|vest)\b/i;
const num=v=>{const x=Number(v);return Number.isFinite(x)?x:0;};

export function isBodyweightName(name=''){const s=String(name);return BODYWEIGHT.test(s)&&!LOADED.test(s);}

export function hidesWeight(exercise){
 if(!exercise||exercise.showWeight)return false;
 if((exercise.sets||[]).some(s=>num(s?.kg)>0))return false;
 const name=String(exercise.name||'');
 if(LOADED.test(name))return false;
 return isBodyweightName(name)||exercise.unit==='seconds'||exercise.unit==='minutes';
}
