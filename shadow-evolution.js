/* Shadow Evolution: additive navigation, no new privileges or writes. */
(() => {
'use strict';
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const nav=document.getElementById('nav'), app=document.getElementById('app');
if(!nav||!app||!nav.querySelector('.menu-links-grid'))return;
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const route=()=> (location.hash.slice(1)||'/').split('?')[0];
const links=()=>Array.from(nav.querySelectorAll('.menu-links-grid a[href^="#/"]')).filter(a=>!a.hidden&&!a.hasAttribute('data-sb-visibility-hidden')&&getComputedStyle(a).display!=='none'&&(!window.SBVisibility||window.SBVisibility.allowed(a.getAttribute('href').slice(1).split('?')[0])));
const permitted=p=>links().some(a=>a.getAttribute('href')==='#'+p.split('?')[0]);
const groups=[
 ['⚔️ Universo RPG',[['Shadow Kingdom','/shadow-universe?module=guilds','Gremios, clanes y reinos'],['Shadow Dungeon','/shadow-universe?module=dungeons','Mazmorras y aventuras'],['Jefes mundiales','/shadow-universe?module=bosses','Combates RPG'],['Shadow Pets','/shadow-universe?module=pets','Mascotas y compañeros'],['Shadow Cards','/shadow-universe?module=cards','Cartas coleccionables'],['Shadow Market','/shadow-universe?module=market','Intercambios de materiales'],['Economía multiversal','/shadow-universe?module=galactic-economy','Créditos virtuales existentes'],['Shadow Missions','/shadow-universe?module=legendary','Misiones legendarias'],['Rangos y niveles','/shadow-universe?module=ranks','Experiencia de cazador'],['Shadow Arcade','/shadow-universe?module=arcade','Minijuegos y quiz'],['Shadow Alliance','/shadow-universe?module=empires','Imperios y alianzas RPG']]],
 ['👥 Comunidad',[['Historias y publicaciones','/comunidad','Muro, historias y reels'],['Amistades y miembros','/miembros','Encuentra perfiles'],['Grupos y mensajes','/mensajes','Conversaciones privadas'],['Mi perfil e insignias','/cuenta','Personaliza tu cuenta']]],
 ['🎮 Anime y gaming',[['Shadow Play y Shadow TV','/anime-gaming','Minijuegos, quiz y directos'],['Batallas de personajes','/encuestas?category=personajes','Votaciones de personajes'],['Torneos competitivos','/tienda?section=tournaments','Clasificaciones y torneos'],['Academia y quiz','/shadow-academy','Aprendizaje y exámenes'],['Arena competitiva','/shadow-arena','Competiciones'],['Reclutamiento','/shadow-recruitment','Encuentra compañeros'],['Calendario de estrenos','/calendario','Anime y gaming'],['Votaciones','/encuestas','Participa en la comunidad']]],
 ['🛡️ Mi espacio',[['Centro de seguridad','/shadow-sentinel','Sesiones y seguridad'],['Notificaciones','/notificaciones','Tu actividad'],['Administración','/admin','Solo si está habilitada para tu cuenta']]]
];
const tile=(label,p,description)=>{const a=node('a',label,'evo-tile');a.href='#'+p;if(description)a.append(node('span',description));return a};
function tiles(root,items){const grid=node('div',null,'sb-evo-grid');for(const [label,p,desc] of items)if(permitted(p))grid.append(tile(label,p,desc));if(grid.children.length)root.append(grid);return grid.children.length;}
const panel=node('section',null,'sb-evo sb-evo-search');
panel.setAttribute('aria-label','Buscador de secciones');
panel.append(node('h3','🔎 Explorar Shadows Byte'));
const form=node('form'),input=node('input');input.type='search';input.maxLength=80;input.placeholder='Buscar: gremios, anime, mascotas…';input.setAttribute('aria-label','Buscar secciones de Shadows Byte');
const submit=node('button','Buscar');submit.type='submit';form.append(input,submit);panel.append(form);
const status=node('p','Escribe para encontrar una sección.');status.setAttribute('role','status');
const results=node('div',null,'sb-evo-results');panel.append(status,results);
nav.querySelector('.menu-links-grid')?.before(panel);
function search(){const q=normalize(input.value);results.replaceChildren();if(!q){status.textContent='Escribe para encontrar una sección.';return;}
 const list=[];for(const a of links()){const p=a.getAttribute('href').slice(1),title=a.querySelector('.sb-menu-label')?.textContent||a.textContent;list.push([title,p,'Sección']);}
 for(const [,items] of groups)for(const item of items)if(permitted(item[1]))list.push(item);
 const found=list.filter(x=>normalize(x.join(' ')).includes(q)).filter((x,i,arr)=>arr.findIndex(y=>y[0]===x[0]&&y[1]===x[1])===i);
 status.textContent=found.length?found.length+' coincidencias en las secciones disponibles.':'No se encontraron secciones.';
 for(const [title,p,desc] of found.slice(0,30)){const a=tile(title,p,desc);a.classList.add('evo-result');a.addEventListener('click',()=>{document.querySelector('.topbar')?.classList.remove('open');document.body.classList.remove('sb-menu-open');document.documentElement.classList.remove('sb-menu-open');document.getElementById('menuToggle')?.setAttribute('aria-expanded','false');});results.append(a);}
}
form.addEventListener('submit',e=>{e.preventDefault();search();});input.addEventListener('input',search);
function mount(){const p=route();if(p!=='/'&&p!=='/cuenta')return;if(!app.firstElementChild||app.querySelector('.sb-evo-home'))return;
 const hero=app.querySelector(p==='/'?'.hero':'.page-hero');if(!hero)return;
 const hub=node('section',null,'sb-evo sb-evo-home');hub.append(node('p','SHADOW EVOLUTION','evo-kicker'),node('h2',p==='/'?'Tu universo empieza aquí':'Tu centro de control'),node('p','Accede a las funciones de Shadows Byte desde un único lugar.'));
 const content=node('div');hub.append(content);
 function refresh(){content.replaceChildren();for(const [name,items] of (p==='/'?groups:[groups[1],groups[3],groups[0]])){const section=node('section');section.append(node('h3',name));if(tiles(section,items))content.append(section);}}
 refresh();hub.addEventListener('sb-evolution-refresh',refresh);
 if(p==='/'){const tv=node('section',null,'evo-tv');tv.append(node('h3','🔴 Shadow TV'),node('p','Sigue los canales oficiales. El estado del directo se consulta en cada plataforma.'));
 const grid=node('div',null,'sb-evo-grid');for(const [label,url,desc] of [['🟣 Twitch','https://www.twitch.tv/shadowsbytegaming','Directos y clips'],['🟢 Kick','https://kick.com/shadowsbytegaming','Emisiones y comunidad']]){const a=node('a',label,'evo-tile');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.append(node('span',desc));grid.append(a);}tv.append(grid);hub.append(tv);}
 hero.after(hub);
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});};
new MutationObserver(schedule).observe(app,{childList:true});
new MutationObserver(()=>{search();app.querySelector('.sb-evo-home')?.dispatchEvent(new Event('sb-evolution-refresh'));}).observe(nav.querySelector('.menu-links-grid'),{subtree:true,attributes:true,attributeFilter:['hidden','data-sb-visibility-hidden']});
window.addEventListener('hashchange',schedule);schedule();
})();
