import {getExerciseVideoDetails} from './exercise-guides.js';
import {exerciseArt} from './exercise-art.js';

const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Still image for an exercise card, taken from its verified tutorial video.
// Exercises without a verified video show nothing rather than a guess.
export function exercisePictureUrl(name){
 const id=getExerciseVideoDetails(name)?.id;
 return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?`https://i.ytimg.com/vi/${id}/mqdefault.jpg`:null;
}
// v3.19: an animated illustration when one exists, otherwise the video still.
export function exercisePicture(name,index){
 const art=exerciseArt(name,index);if(art)return art;
 const url=exercisePictureUrl(name);
 if(!url)return '';
 const safe=escapeHtml(name);
 return `<button type="button" class="exercise-picture" data-action="exercise-video" data-index="${index}" aria-label="Show how to do ${safe}"><img src="${url}" alt="${safe} demonstration" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('.exercise-picture').hidden=true"/><span class="exercise-picture-label">▶ How to do it</span></button>`;
}
