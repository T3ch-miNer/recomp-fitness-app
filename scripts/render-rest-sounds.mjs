// Renders the rest-over sounds to WAV for Android notification channels.
// Run: node scripts/render-rest-sounds.mjs  (output is committed)
import {writeFileSync,mkdirSync} from 'node:fs';
import {restSoundIds,renderRestSound} from '../rest-sounds.js';
const rate=22050,dir=new URL('../android-widget/res/raw/',import.meta.url);
mkdirSync(dir,{recursive:true});
for(const id of restSoundIds()){
 const s=renderRestSound(id,rate),pcm=Buffer.alloc(s.length*2);
 s.forEach((v,i)=>pcm.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(v*32767))),i*2));
 const h=Buffer.alloc(44);
 h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
 h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);
 writeFileSync(new URL(`rest_${id}.wav`,dir),Buffer.concat([h,pcm]));
 console.log(id,(s.length/rate).toFixed(2)+'s',Math.round((44+pcm.length)/1024)+'KB');
}
