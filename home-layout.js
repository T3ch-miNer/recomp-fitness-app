// v3.31 Customise Home: show, hide and reorder the Home tiles and sections.
// Same look as the You page editor, plus a drag handle on each row.
// Tiles that end up next to each other share one two-column grid.

export const HOME_WIDGETS=Object.freeze([
 ['checkin','Weekly check-in','Monday weigh-in','section'],
 ['rings','Today’s rings','Calories, protein, water','section'],
 ['protein','Protein','Tile · grams today','tile'],
 ['steps','Steps','Tile · tap for your week','tile'],
 ['burnt','Calories burnt','Tile · active kcal','tile'],
 ['water','Water','Tile · tap to add','tile'],
 ['heart','Heart rate','From Health Connect','section'],
 ['tasks','Today’s tasks','Your daily checklist','section'],
 ['hydration','Water bottle','Tap to drink','section']
]);
export const HOME_DEFAULT_HIDDEN=Object.freeze([]);
const IDS=HOME_WIDGETS.map(w=>w[0]);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function homeLayoutOrder(layout){
 const saved=(Array.isArray(layout?.order)?layout.order:[]).filter((id,i,a)=>IDS.includes(id)&&a.indexOf(id)===i);
 return [...saved,...IDS.filter(id=>!saved.includes(id))];
}
export function homeHidden(layout){return new Set((Array.isArray(layout?.hidden)?layout.hidden:HOME_DEFAULT_HIDDEN).filter(id=>IDS.includes(id)));}
export function moveHomeWidget(layout,id,delta){
 const order=homeLayoutOrder(layout),i=order.indexOf(id),j=i+delta;
 if(i<0||j<0||j>=order.length)return {...layout,order};
 [order[i],order[j]]=[order[j],order[i]];
 return {...layout,order,hidden:[...homeHidden(layout)]};
}
export function setHomeOrder(layout,order){
 const clean=homeLayoutOrder({order});
 return {...layout,order:clean,hidden:[...homeHidden(layout)]};
}
export function toggleHomeWidget(layout,id){
 const hidden=homeHidden(layout);
 hidden.has(id)?hidden.delete(id):hidden.add(id);
 return {...layout,order:homeLayoutOrder(layout),hidden:[...hidden]};
}

// blocks: {id: html}. Consecutive tiles are wrapped in one metric grid.
export function renderHomeBlocks(blocks,layout){
 const order=homeLayoutOrder(layout),hidden=homeHidden(layout),kind=Object.fromEntries(HOME_WIDGETS.map(w=>[w[0],w[3]]));
 const out=[];let tiles=[];
 const flush=()=>{if(tiles.length){out.push(`<div class="metric-grid">${tiles.join('')}</div>`);tiles=[];}};
 for(const id of order){
  if(hidden.has(id)||!blocks[id])continue;
  if(kind[id]==='tile')tiles.push(blocks[id]);
  else{flush();out.push(blocks[id]);}
 }
 flush();
 return out.join('\n');
}

export function homeLayoutEditor(layout){
 const order=homeLayoutOrder(layout),hidden=homeHidden(layout),info=Object.fromEntries(HOME_WIDGETS.map(([id,title,desc])=>[id,{title,desc}]));
 return `<section class="you-card you-layout-editor home-layout-editor" aria-label="Customise Home"><h3>Your Home</h3><p class="you-caption">Switch off what you don't need. Drag the handle or use the arrows to reorder.</p><ol id="home-layout-list">${order.map((id,i)=>`<li class="${hidden.has(id)?'is-hidden':''}" data-home-item="${id}"><span class="home-drag" aria-hidden="true">⋮⋮</span><div><b>${esc(info[id].title)}</b><span>${esc(info[id].desc)}</span></div><div class="you-layout-controls"><button type="button" class="you-move" data-action="home-widget-move" data-widget="${id}" data-delta="-1" aria-label="Move ${esc(info[id].title)} up" ${i===0?'disabled':''}>↑</button><button type="button" class="you-move" data-action="home-widget-move" data-widget="${id}" data-delta="1" aria-label="Move ${esc(info[id].title)} down" ${i===order.length-1?'disabled':''}>↓</button><button type="button" class="you-toggle ${hidden.has(id)?'':'is-on'}" role="switch" aria-checked="${hidden.has(id)?'false':'true'}" data-action="home-widget-toggle" data-widget="${id}" aria-label="Show ${esc(info[id].title)}"><span></span></button></div></li>`).join('')}</ol><div class="row"><button type="button" class="btn ghost small-btn" data-action="home-widget-reset">Reset to default</button><button type="button" class="btn primary small-btn" data-action="home-customise">Done</button></div></section>`;
}

// Drag a row by its handle; onDrop gets the new order of ids.
export function enableHomeDrag(onDrop,doc=globalThis.document){
 let drag=null;
 doc.addEventListener('pointerdown',e=>{
  const handle=e.target.closest?.('.home-drag');if(!handle)return;
  const li=handle.closest('li'),list=li?.parentElement;if(!li||!list)return;
  e.preventDefault();
  drag={li,list,startY:e.clientY};li.classList.add('is-dragging');
  try{handle.setPointerCapture?.(e.pointerId);}catch{}
 });
 doc.addEventListener('pointermove',e=>{
  if(!drag)return;
  const {li,list}=drag;
  const siblings=[...list.children].filter(x=>x!==li);
  const after=siblings.find(x=>{const r=x.getBoundingClientRect();return e.clientY<r.top+r.height/2;});
  if(after){if(after!==li.nextSibling)list.insertBefore(li,after);}
  else if(list.lastElementChild!==li)list.append(li);
 });
 const end=()=>{
  if(!drag)return;const {li,list}=drag;drag=null;li.classList.remove('is-dragging');
  onDrop([...list.children].map(x=>x.dataset.homeItem).filter(Boolean));
 };
 doc.addEventListener('pointerup',end);doc.addEventListener('pointercancel',end);
}
