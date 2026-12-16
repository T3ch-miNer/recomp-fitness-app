// Copy the static Recomp PWA into Capacitor's webDir without bundling private
// worker code, archived source or secrets. Run from repository root.
import {mkdir,readdir,copyFile,rm,stat} from 'node:fs/promises';
import {join,extname} from 'node:path';
const root=process.cwd(),output=join(root,'www');
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
const allowed=new Set(['.html','.js','.css','.webmanifest','.svg','.png','.jpg','.jpeg','.webp','.ico']);
let files=0;
for(const file of await readdir(root)){
 if(!allowed.has(extname(file).toLowerCase()))continue;
 if(!(await stat(join(root,file))).isFile())continue;
 await copyFile(join(root,file),join(output,file));
 files++;
}
// Folders the app loads at runtime. v3.29: the exercise drawings live in
// exercise-art/ and were missing from the APK, so pictures never showed there.
for(const dir of ['exercise-art']){
 const src=join(root,dir),dest=join(output,dir);
 await mkdir(dest,{recursive:true});
 for(const file of await readdir(src)){
  if(!['.json','.md','.svg','.webp','.png'].includes(extname(file).toLowerCase()))continue;
  await copyFile(join(src,file),join(dest,file));files++;
 }
}
const art=(await readdir(join(output,'exercise-art'))).filter(f=>f.endsWith('.json')).length;
if(art<50)throw Error('Exercise drawings missing from the Android bundle: only '+art+' found');
if(files<25)throw Error('The Android asset bundle is unexpectedly small: '+files+' files');
console.log('Prepared '+files+' Recomp web assets for offline Android app, including the local Anime.js motion files.');

