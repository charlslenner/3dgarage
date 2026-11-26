import {catalog,partNotes} from './mechanics.js';
import {GarageView} from './view.js';

const $=id=>document.getElementById(id), namespace='http://www.w3.org/2000/svg';
const icons=(name)=>`<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const ui={pins:{},pinLayer:$('hotspots')}, thumbs={},cards={};let view=null;
const lines=document.createElementNS(namespace,'svg');lines.setAttribute('class','hot-lines');lines.setAttribute('aria-hidden','true');ui.pinLayer.append(lines);
for(const [key,c] of Object.entries(catalog)){
  const card=document.createElement('button');card.className='card';card.dataset.group=key;card.setAttribute('aria-label',`${c.no} ${c.title} untersuchen`);
  card.innerHTML=`<span class="thumb">${icons(key)}<canvas aria-hidden="true"></canvas><small>${c.no}</small></span><span><span class="card-name">${c.title}</span><span class="card-cat">${c.family}</span></span>${icons('chevron')}`;
  card.onclick=()=>view?.select(key);$('catalog').append(card);thumbs[key]=card.querySelector('canvas');cards[key]=card;
  const button=document.createElement('button');button.className='marker';button.title=c.title;button.setAttribute('aria-label',`${c.no} ${c.title} am Fahrzeug`);button.innerHTML=`<span>${c.no}</span>`;button.onclick=()=>view?.select(key);
  const line=document.createElementNS(namespace,'path'),dot=document.createElementNS(namespace,'circle');dot.setAttribute('r','2.8');lines.append(line,dot);ui.pinLayer.append(button);ui.pins[key]={button,line,dot};
}
ui.pinLayer.hidden=true;
let lastKey=null;
ui.selection=key=>{
  const data=catalog[key];$('overview').hidden=!!key;$('inspection').hidden=!key;$('rotate').hidden=!!key;$('return-car').hidden=!key;
  $('markers').hidden=!!key;$('markers').nextElementSibling.hidden=!!key;document.querySelector('.inspector').scrollTop=0;
  $('stage-title').textContent=key?data.title:'Ford Mustang';$('view-label').textContent=key?`Baugruppe ${data.no}`:'Fahrzeugansicht';
  $('stage-sub').innerHTML=key?`<strong>${data.family}</strong><i></i>${data.spec}`:'<strong>1989</strong><i></i>Foxbody 5.0 V8';
  if(key){lastKey=key;$('detail-category').textContent=data.family;$('detail-title').textContent=data.title;$('detail-info').textContent=data.info;
    $('part-list').replaceChildren();for(const [id,name] of Object.entries(data.parts)){const button=document.createElement('button');button.textContent=name;button.dataset.part=id;button.setAttribute('aria-pressed','false');button.onclick=()=>view.selectPart(id);$('part-list').append(button);}
    ui.explosion(false);if(document.activeElement?.matches(':focus-visible'))$('explode').focus({preventScroll:true});
  }else if(lastKey&&document.activeElement?.matches(':focus-visible'))cards[lastKey].focus({preventScroll:true});
};
ui.part=id=>{
  for(const b of $('part-list').children)b.setAttribute('aria-pressed',String(b.dataset.part===id));
  const info=$('detail-info'),data=catalog[lastKey];
  if(!id){info.textContent=data.info;return;}
  const name=document.createElement('strong');name.textContent=data.parts[id];info.replaceChildren(name,document.createTextNode(' · '+partNotes[lastKey][id]));
};
ui.explosion=on=>{const b=$('explode');b.setAttribute('aria-pressed',String(on));b.querySelector('use').setAttribute('href',`#i-${on?'join':'layers'}`);b.querySelector('span').textContent=on?'Zusammenfügen':'Explosionsansicht';};
ui.spin=on=>{const b=$('rotate');b.setAttribute('aria-pressed',String(on));b.querySelector('use').setAttribute('href',`#i-${on?'pause':'rotate'}`);b.querySelector('span').textContent=on?'Anhalten':'Drehteller';};
ui.markers=on=>{const b=$('markers');b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',b.title=on?'Markierungen ausblenden':'Markierungen einblenden');};
ui.error=message=>{$('loading').hidden=true;$('scene-error').hidden=false;$('error-description').textContent=message;document.querySelector('.stage-controls').hidden=true;ui.pinLayer.hidden=true;for(const card of Object.values(cards))card.disabled=true;};
$('explode').onclick=()=>view?.toggleExplosion();$('all-groups').onclick=$('return-car').onclick=()=>view?.select(null);
$('rotate').onclick=()=>view?.setSpin(!view.spin);$('markers').onclick=()=>view?.toggleMarkers();$('zoom-in').onclick=()=>view?.setZoom(.84);$('zoom-out').onclick=()=>view?.setZoom(1/.84);$('reset').onclick=()=>view?.resetCamera();$('reload').onclick=()=>location.reload();
const help=$('help');$('help-open').onclick=()=>help.showModal();$('help-close').onclick=()=>help.close();help.addEventListener('click',e=>{const r=help.getBoundingClientRect();if(e.target===help&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))help.close();});
if(matchMedia('(max-width:760px) and (orientation:portrait), (max-height:510px) and (orientation:landscape)').matches)document.querySelector('.vehicle-specs').open=false;
function offlineStatus(text,ready=false){const e=$('offline-state');e.classList.toggle('ready',ready);e.lastElementChild.textContent=text;}
async function enableOffline(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext){offlineStatus('Nur online');return;}
  offlineStatus('Offline wird vorbereitet');
  try{const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    const watch=worker=>{if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!registration.active)offlineStatus('Offline nicht bereit');});};
    watch(registration.installing);registration.addEventListener('updatefound',()=>watch(registration.installing));
    await navigator.serviceWorker.ready;offlineStatus('Offline bereit',true);
  }catch{offlineStatus('Offline nicht bereit');}
}
enableOffline();
requestAnimationFrame(()=>{try{view=new GarageView($('scene'),$('stage'),ui);$('loading').hidden=true;
  const thumbsWhenIdle=()=>{if(!view.lost){try{view.thumbnails(thumbs);}catch(err){console.warn('Komponentenvorschau',err);}}};
  if('requestIdleCallback' in window)window.requestIdleCallback(thumbsWhenIdle,{timeout:650});else setTimeout(thumbsWhenIdle,110);
}catch(err){console.error(err);ui.error('Die Werkstatt benötigt WebGL. Öffne sie in Safari oder Chrome mit aktivierter Grafikbeschleunigung.');}});
