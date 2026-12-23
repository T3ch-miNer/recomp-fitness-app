// v3.30 rest-over sounds. Each sound is synthesised from the note lists below,
// so the app (Web Audio) and the Android alert (WAV files rendered from this
// same code by scripts/render-rest-sounds.mjs) sound identical.
// No audio files are downloaded and nothing leaves the device.

const C5=523.25,E5=659.25,G5=783.99,C6=1046.5,E6=1318.5,G4=392,B4=493.88,D5=587.33,G5b=783.99;
const SQUARE=[[1,1],[3,.33],[5,.2],[7,.14]];
const TRIANGLE=[[1,1],[3,.11],[5,.04]];
const BELL=[[1,1],[2.76,.55],[5.4,.3],[8.93,.16]];
const MARIMBA=[[1,1],[4,.28],[10,.06]];
const SINE=[[1,1]];

// [startSeconds, frequencyHz, lengthSeconds, volume, partials, decayRate]
export const REST_SOUNDS=Object.freeze({
 levelup:{label:'Level up',blurb:'Quick arcade run up to a bright top note',notes:[
  [0,C5,.11,.5,SQUARE,14],[.09,E5,.11,.5,SQUARE,14],[.18,G5,.11,.5,SQUARE,14],[.27,C6,.55,.55,SQUARE,5],[.27,E6,.5,.22,TRIANGLE,6]]},
 bell:{label:'Boxing bell',blurb:'Ding ding. Back in the ring',notes:[
  [0,830,1.1,.6,BELL,3.6],[.32,830,1.3,.65,BELL,3]]},
 beeps:{label:'Gym beeps',blurb:'Three short beeps and a long one',notes:[
  [0,880,.12,.45,TRIANGLE,2],[.3,880,.12,.45,TRIANGLE,2],[.6,880,.12,.45,TRIANGLE,2],[.9,1320,.55,.5,TRIANGLE,1.5]]},
 marimba:{label:'Marimba',blurb:'Soft and warm, still easy to hear',notes:[
  [0,G4,.4,.6,MARIMBA,9],[.13,B4,.4,.6,MARIMBA,9],[.26,D5,.4,.6,MARIMBA,9],[.39,G5b,.8,.7,MARIMBA,5]]},
 chime:{label:'Classic chime',blurb:'The original three notes',notes:[
  [0,660,.2,.5,SINE,8],[.16,880,.2,.5,SINE,8],[.32,1046,.35,.5,SINE,6]]}
});
export const DEFAULT_REST_SOUND='levelup';
export const restSoundIds=()=>Object.keys(REST_SOUNDS);
export const validRestSound=id=>Object.prototype.hasOwnProperty.call(REST_SOUNDS,id)?id:DEFAULT_REST_SOUND;

// A soft tick for the last three seconds of rest.
const TICK={notes:[[0,1500,.05,.35,TRIANGLE,40]]};

function render(sound,sampleRate){
 const end=Math.max(...sound.notes.map(([t,,len])=>t+len))+.05;
 const out=new Float32Array(Math.ceil(end*sampleRate));
 for(const [start,freq,len,vol,partials,decay] of sound.notes){
  const s0=Math.floor(start*sampleRate),count=Math.floor(len*sampleRate),attack=Math.floor(.006*sampleRate),release=Math.floor(.02*sampleRate);
  for(let i=0;i<count&&s0+i<out.length;i++){
   const t=i/sampleRate;
   let env=Math.exp(-decay*t);
   if(i<attack)env*=i/attack;
   if(i>count-release)env*=(count-i)/release;
   let v=0;
   for(const [ratio,amp] of partials){if(freq*ratio<sampleRate/2)v+=amp*Math.sin(2*Math.PI*freq*ratio*t);}
   out[s0+i]+=v*vol*env;
  }
 }
 let peak=0;for(const v of out)peak=Math.max(peak,Math.abs(v));
 if(peak>.92)for(let i=0;i<out.length;i++)out[i]*=.92/peak;
 return out;
}
export function renderRestSound(id,sampleRate=44100){return render(REST_SOUNDS[validRestSound(id)],sampleRate);}
export function renderTick(sampleRate=44100){return render(TICK,sampleRate);}

let ctx=null;const cache=new Map();
function audio(){
 const API=globalThis.AudioContext||globalThis.webkitAudioContext;if(!API)return null;
 ctx=ctx||new API();if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;
}
function playSamples(key,make,volume=1){
 try{
  const c=audio();if(!c)return false;
  let buffer=cache.get(key+c.sampleRate);
  if(!buffer){const data=make(c.sampleRate);buffer=c.createBuffer(1,data.length,c.sampleRate);buffer.copyToChannel(data,0);cache.set(key+c.sampleRate,buffer);}
  const src=c.createBufferSource(),gain=c.createGain();gain.gain.value=volume;src.buffer=buffer;src.connect(gain).connect(c.destination);src.start(c.currentTime+.01);return true;
 }catch(err){console.warn('Rest sound unavailable',err);return false;}
}
export function playRestSound(id){return playSamples('rest-'+validRestSound(id),rate=>renderRestSound(id,rate));}
export function playTick(){return playSamples('tick',renderTick,.8);}
