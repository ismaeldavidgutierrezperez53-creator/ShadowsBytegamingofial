/* Shadow Evolution — gaming and anime. Local practice never awards server XP. */
(()=>{
'use strict';
const app=document.getElementById('app');if(!app)return;
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
const link=(t,p,desc)=>{const a=el('a',t,'evo-tile');a.href='#'+p;if(desc)a.append(el('span',desc));return a};
const external=(t,url)=>{const a=el('a',t,'evo-tile');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const allowed=p=>{const base=p.split('?')[0];const a=document.querySelector('.menu-links-grid a[href="#'+base+'"]');return a&&!a.hidden&&!a.hasAttribute('data-sb-visibility-hidden')&&(!window.SBVisibility||window.SBVisibility.allowed(base));};
const route=()=> (location.hash.slice(1)||'/').split('?')[0];
const questions=[
 ['¿Cómo se llama el protagonista de One Piece?',['Monkey D. Luffy','Naruto Uzumaki','Ichigo Kurosaki','Son Goku'],0,'Luffy quiere convertirse en el Rey de los Piratas.'],
 ['¿Qué criatura acompaña a Ash en Pokémon?',['Eevee','Pikachu','Meowth','Psyduck'],1,'Pikachu es su compañero más conocido.'],
 ['¿En qué serie aparecen los hermanos Edward y Alphonse Elric?',['Bleach','Death Note','Fullmetal Alchemist','Haikyuu!!'],2,'Los hermanos buscan recuperar lo que perdieron al usar alquimia.'],
 ['¿Cuál es el deporte principal de Haikyuu!!?',['Fútbol','Baloncesto','Tenis','Voleibol'],3,'Haikyuu!! gira en torno al voleibol.'],
 ['¿Quién es el protagonista de Solo Leveling?',['Sung Jinwoo','Tanjiro Kamado','Eren Jaeger','Izuku Midoriya'],0,'Sung Jinwoo es el cazador protagonista.'],
 ['¿Qué objeto caracteriza a Death Note?',['Una espada','Un cuaderno','Un anillo','Un reloj'],1,'El cuaderno es el objeto central de la historia.'],
 ['¿Cómo se llama el hermano de Nezuko en Demon Slayer?',['Zenitsu','Inosuke','Tanjiro','Giyu'],2,'Tanjiro Kamado es su hermano mayor.'],
 ['¿Qué busca reunir Goku en Dragon Ball?',['Cartas mágicas','Cristales de maná','Monedas','Esferas del dragón'],3,'Las esferas del dragón permiten invocar a Shenlong.']
];
function shuffle(a){const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function quiz(host){
 const q=shuffle(questions).slice(0,5);let i=0,score=0;
 function draw(){host.replaceChildren(el('h3','🌸 Quiz de anime · práctica'));if(i===q.length){host.append(el('p','Resultado: '+score+' / '+q.length),button('Otra partida',()=>quiz(host)));return;}
 const [title,options,correct,explanation]=q[i];host.append(el('p','Pregunta '+(i+1)+' de '+q.length),el('h3',title));const grid=el('div',null,'sb-evo-grid'),status=el('p');status.setAttribute('role','status');let locked=false;
 for(const [text,index] of shuffle(options.map((text,index)=>[text,index]))){grid.append(button(text,()=>{if(locked)return;locked=true;if(index===correct)score++;for(const b of grid.querySelectorAll('button'))b.disabled=true;status.textContent=(index===correct?'Correcto. ':'Respuesta correcta: '+options[correct]+'. ')+explanation;const next=button('Continuar',()=>{i++;draw();});host.append(next);next.focus();}));}
 host.append(grid,status);
 }draw();
}
function memory(host){
 const pairs=shuffle(['🐉','🐉','⚔️','⚔️','🌙','🌙','💎','💎','🦊','🦊','👑','👑']);let open=[],matched=new Set(),moves=0,locked=false;
 host.replaceChildren(el('h3','🧠 Memoria de sombras'));const status=el('p','Encuentra las seis parejas.');status.setAttribute('role','status');const grid=el('div',null,'sb-evo-grid');const cards=[];
 function paint(i,face){const b=cards[i];b.textContent=face?pairs[i]:'?';b.setAttribute('aria-label','Carta '+(i+1)+(face?' '+pairs[i]:' oculta'));b.disabled=matched.has(i);}
 pairs.forEach((v,i)=>{const b=button('?',()=>{if(locked||matched.has(i)||open.includes(i))return;open.push(i);paint(i,true);if(open.length!==2)return;const [a,c]=open;moves++;if(pairs[a]===pairs[c]){matched.add(a);matched.add(c);paint(a,true);paint(c,true);open=[];status.textContent=matched.size===pairs.length?'¡Completado en '+moves+' intentos!':(matched.size/2)+' de 6 parejas · '+moves+' intentos';}else{locked=true;status.textContent='No coinciden · '+moves+' intentos';setTimeout(()=>{if(!grid.isConnected)return;paint(a,false);paint(c,false);open=[];locked=false;},650);}});cards.push(b);grid.append(b);paint(i,false);});host.append(status,grid,button('Reiniciar',()=>memory(host)));
}
function reaction(host){
 host.replaceChildren(el('h3','⚡ Reflejos del cazador'));const status=el('p','Pulsa comenzar y espera a la señal.');status.setAttribute('role','status');
 let phase='idle',timer=0,start=0;const b=button('Comenzar',()=>{
 if(phase==='waiting'){clearTimeout(timer);phase='idle';status.textContent='Demasiado pronto. Inténtalo otra vez.';b.textContent='Reintentar';return;}
 if(phase==='ready'){const ms=Math.round(performance.now()-start);phase='idle';status.textContent='Tiempo de reacción: '+ms+' ms. Resultado de práctica local.';b.textContent='Reintentar';return;}
 phase='waiting';status.textContent='Espera…';b.textContent='Espera la señal';timer=setTimeout(()=>{if(!b.isConnected)return;phase='ready';start=performance.now();b.textContent='¡AHORA!';status.textContent='¡Pulsa ahora!';},1200+Math.random()*2300);
 });host.append(status,b);
}
function tv(root){
 const section=el('section');section.append(el('h3','🔴 Shadow TV'),el('p','Reproductores oficiales. Solo se conectan con Twitch o Kick cuando eliges cargar uno; pueden usar cookies. No se garantiza que el canal esté emitiendo.'));
 const controls=el('div',null,'sb-evo-grid'),frameHost=el('div'),status=el('p');status.setAttribute('role','status');
 const channel='shadowsbytegaming';
 function open(platform){
 frameHost.replaceChildren();
 if(platform==='twitch'&&frameHost.clientWidth<400){status.textContent='Twitch requiere al menos 400 px de ancho. Abre el canal mediante el enlace externo.';return;}
 const f=el('iframe');f.title='Reproductor '+platform;f.allowFullscreen=true;f.setAttribute('allow','fullscreen; autoplay; encrypted-media; picture-in-picture');f.style.cssText='display:block;width:100%;height:clamp(300px,48vw,560px);border:0;margin-top:12px;border-radius:12px';
 f.src=platform==='twitch'?'https://player.twitch.tv/?'+new URLSearchParams({channel,parent:location.hostname,autoplay:'false'}):'https://player.kick.com/'+channel+'?autoplay=false';
 frameHost.append(f);status.textContent='Reproductor solicitado. Si no carga, utiliza el enlace directo.';
 }
 controls.append(button('▶ Cargar Twitch',()=>open('twitch')),button('▶ Cargar Kick',()=>open('kick')),external('Abrir Twitch','https://www.twitch.tv/'+channel),external('Abrir Kick','https://kick.com/'+channel),button('Cerrar reproductor',()=>{frameHost.replaceChildren();status.textContent='Reproductor cerrado.';}));
 section.append(controls,status,frameHost);root.append(section);
}
function mount(){
 if(route()!=='/anime-gaming')return;const base=document.getElementById('sb-anime-gaming-hub');if(!base||!app.contains(base)||app.querySelector('.sb-evo-play'))return;
 const root=el('section',null,'sb-evo sb-evo-play');root.append(el('p','SHADOW EVOLUTION · GAMING & ANIME','evo-kicker'),el('h2','🎮 Shadow Play'));
 const access=el('div',null,'sb-evo-grid');
 for(const [title,p,desc] of [['Shadow Arcade','/shadow-universe?module=arcade','Minijuegos diarios con XP validada'],['Shadow Academy','/shadow-academy','Cursos, exámenes y diplomas'],['Batallas de personajes','/encuestas?category=personajes','Vota en las encuestas publicadas por el staff'],['Shadow Recruitment','/shadow-recruitment','Encuentra compañeros y organiza partidas'],['Shadow Arena','/shadow-arena','Competiciones semanales y clasificaciones'],['Torneos y temporadas','/tienda?section=tournaments','Inscripciones, emparejamientos y recompensas'],['Calendario de estrenos','/calendario','Anime y Steam; añade fechas a tu agenda']])if(allowed(p))access.append(link(title,p,desc));
 root.append(access,el('h3','🕹️ Zona de entrenamiento'),el('p','Juega gratis sin iniciar sesión. Estas partidas no entregan XP, monedas ni premios competitivos.'));
 const games=el('div',null,'sb-evo-grid'),stage=el('section');stage.setAttribute('aria-label','Minijuego de práctica');
 games.append(button('Quiz de anime',()=>quiz(stage)),button('Memoria',()=>memory(stage)),button('Reflejos',()=>reaction(stage)));root.append(games,stage);
 tv(root);base.before(root);
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});};
new MutationObserver(schedule).observe(app,{childList:true});
window.addEventListener('hashchange',schedule);schedule();
})();
