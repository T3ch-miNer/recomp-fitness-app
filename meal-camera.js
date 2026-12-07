// Recomp v3.23 meal camera: a full-screen viewfinder that opens straight from
// Photo meal. Close and flash at the top, recent photos above the shutter,
// gallery / shutter / flip along the bottom. Photo only, no video modes.
// The photo never leaves this function: onPhoto receives a File and the
// existing review step decides what happens next.

const NOTE_KEY='recomp-photo-ai-note-seen';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I={
 close:'<path d="M6 6l12 12M18 6 6 18"/>',
 flashOff:'<path d="M13 2 5 13h6l-1 9 8-11h-6z"/><path d="M3 3l18 18"/>',
 flashOn:'<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>',
 gallery:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
 flip:'<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2"/><path d="M20 4v4h-4M4 20v-4h4"/>'
};
const icon=(n)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

export const cameraSupported=()=>Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);

async function dataUrlToFile(url,name){const blob=await (await fetch(url)).blob();return new File([blob],name,{type:blob.type||'image/jpeg'});}

// recent: optional {load()->{allowed,photos:[{id,thumb}]}, get(id)->dataUrl, request()}
export function openMealCamera({onPhoto,onCancel,onUnavailable,recent=null,note=''}={}){
 const host=document.createElement('div');
 host.className='mc-overlay';host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-label','Meal camera');
 let showNote=false;try{showNote=Boolean(note)&&!localStorage.getItem(NOTE_KEY);}catch{}
 host.innerHTML=`<video class="mc-video" playsinline muted autoplay></video>
 <div class="mc-top"><button type="button" class="mc-round" data-mc="close" aria-label="Close camera">${icon('close')}</button><button type="button" class="mc-round" data-mc="flash" aria-label="Flash off" hidden>${icon('flashOff')}</button></div>
 ${showNote?`<div class="mc-note" role="note"><span>${esc(note)}</span><button type="button" data-mc="note-ok">Got it</button></div>`:''}
 <p class="mc-status" role="status"></p>
 <div class="mc-bottom">
  <div class="mc-strip" aria-label="Recent photos"></div>
  <div class="mc-controls"><button type="button" class="mc-round mc-side" data-mc="gallery" aria-label="Choose from gallery">${icon('gallery')}</button><button type="button" class="mc-shutter" data-mc="shoot" aria-label="Take photo"><span></span></button><button type="button" class="mc-round mc-side" data-mc="flip" aria-label="Switch camera">${icon('flip')}</button></div>
  <p class="mc-label">Photo</p>
 </div>
 <input type="file" accept="image/*" class="mc-file" hidden>`;
 document.body.appendChild(host);document.documentElement.classList.add('mc-open');
 const video=host.querySelector('video'),status=host.querySelector('.mc-status'),strip=host.querySelector('.mc-strip'),flashBtn=host.querySelector('[data-mc="flash"]');
 let stream=null,facing='environment',torch=false,closed=false,busy=false;
 const say=t=>{status.textContent=t||'';status.hidden=!t;};say('');

 const stop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;};
 const done=()=>{if(closed)return;closed=true;stop();document.removeEventListener('keydown',onKey,true);host.remove();document.documentElement.classList.remove('mc-open');};
 const cancel=()=>{done();onCancel?.();};
 const deliver=file=>{if(!file)return;done();onPhoto?.(file);};
 async function start(){
  stop();
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:facing},width:{ideal:1920},height:{ideal:1440}}});
   if(closed){stop();return;}
   video.srcObject=stream;await video.play().catch(()=>{});
   video.classList.toggle('mirror',facing==='user');
   const track=stream.getVideoTracks()[0];
   const caps=track?.getCapabilities?.()||{};
   flashBtn.hidden=!caps.torch;torch=false;flashBtn.innerHTML=icon('flashOff');flashBtn.setAttribute('aria-label','Flash off');
   say('');
  }catch(err){
   console.warn('Camera unavailable:',err);
   if(onUnavailable){done();onUnavailable(err);return;}
   say('Camera unavailable. Choose a photo from your gallery instead.');
  }
 }
 async function shoot(){
  if(busy||!stream||!video.videoWidth)return;busy=true;
  try{
   const scale=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight));
   const c=document.createElement('canvas');c.width=Math.round(video.videoWidth*scale);c.height=Math.round(video.videoHeight*scale);
   const g=c.getContext('2d');if(facing==='user'){g.translate(c.width,0);g.scale(-1,1);}
   g.drawImage(video,0,0,c.width,c.height);
   host.classList.add('mc-flash');
   const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.88));
   if(!blob)throw Error('No image');
   deliver(new File([blob],`meal-${Date.now()}.jpg`,{type:'image/jpeg'}));
  }catch(err){console.warn(err);say('Couldn’t take the photo. Try again.');busy=false;}
 }
 async function loadRecent(){
  if(!recent?.load){strip.hidden=true;return;}
  try{
   const r=await recent.load();
   if(closed)return;
   if(!r?.allowed){strip.innerHTML=`<button type="button" class="mc-allow" data-mc="allow-recent">${icon('gallery')} Show recent photos here</button>`;return;}
   const photos=r.photos||[];
   strip.innerHTML=photos.map(p=>`<button type="button" class="mc-thumb" data-mc="recent" data-id="${esc(p.id)}" aria-label="Use this photo"><img src="${esc(p.thumb)}" alt="" loading="lazy" decoding="async"></button>`).join('');
   strip.hidden=!photos.length;
  }catch(err){console.warn('Recent photos unavailable:',err);strip.hidden=true;}
 }
 function onKey(e){if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}}
 document.addEventListener('keydown',onKey,true);
 host.addEventListener('click',async e=>{
  const b=e.target.closest('[data-mc]');if(!b)return;
  const a=b.dataset.mc;
  if(a==='close')cancel();
  else if(a==='shoot')shoot();
  else if(a==='gallery')host.querySelector('.mc-file').click();
  else if(a==='flip'){facing=facing==='environment'?'user':'environment';start();}
  else if(a==='flash'){const track=stream?.getVideoTracks()[0];if(!track)return;torch=!torch;try{await track.applyConstraints({advanced:[{torch}]});b.innerHTML=icon(torch?'flashOn':'flashOff');b.setAttribute('aria-label',torch?'Flash on':'Flash off');b.classList.toggle('on',torch);}catch{torch=false;}}
  else if(a==='note-ok'){try{localStorage.setItem(NOTE_KEY,'1');}catch{}b.closest('.mc-note')?.remove();}
  else if(a==='allow-recent'){try{await recent.request?.();}catch{}loadRecent();}
  else if(a==='recent'){if(busy)return;busy=true;b.classList.add('loading');try{const url=await recent.get(b.dataset.id);deliver(await dataUrlToFile(url,`meal-${b.dataset.id}.jpg`));}catch(err){console.warn(err);busy=false;b.classList.remove('loading');say('Couldn’t open that photo.');}}
 });
 host.querySelector('.mc-file').addEventListener('change',e=>deliver(e.target.files?.[0]));
 start();loadRecent();
 return {close:cancel};
}
