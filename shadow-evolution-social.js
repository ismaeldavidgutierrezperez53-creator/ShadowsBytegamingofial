/* Shadow Evolution social hub. Existing stories, posts, groups and profiles remain authoritative. */
(()=>{
'use strict';
const app=document.getElementById('app');if(!app)return;
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const path=()=> (location.hash.slice(1)||'/').split('?')[0];
const visible=p=>{const a=document.querySelector('.menu-links-grid a[href="#'+p+'"]');return a&&!a.hidden&&!a.hasAttribute('data-sb-visibility-hidden')&&(!window.SBVisibility||window.SBVisibility.allowed(p));};
const link=(t,p,desc)=>{const a=el('a',t,'evo-tile');a.href='#'+p;if(desc)a.append(el('span',desc));return a};
const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
const uuid=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||'');
const check=r=>{if(r.error)throw r.error;return r.data};
const name=p=>p.display_name||p.username||'Perfil privado';
function jump(id,status){const n=document.getElementById(id);if(!n||!app.contains(n)){status.textContent='El apartado todavía no está disponible.';return;}n.setAttribute('tabindex','-1');n.focus({preventScroll:true});n.scrollIntoView({block:'start'});}
function mount(){
 const p=path();if(!['/comunidad','/cuenta','/miembros','/mensajes'].includes(p)||app.querySelector('.sb-evo-social'))return;
 const hero=app.querySelector('.page-hero');if(!hero)return;
 const hub=el('section',null,'sb-evo sb-evo-social');hub.append(el('p','SHADOW EVOLUTION · SOCIAL','evo-kicker'),el('h2','👥 Shadow Social'));
 const grid=el('div',null,'sb-evo-grid'),status=el('p');status.setAttribute('role','status');
 const shortcuts=[['Historias de 24 horas','/comunidad','sb-community-stories'],['Reels y vídeos','/comunidad','sb-community-reels'],['Publicaciones multimedia','/comunidad','community-feed'],['Grupos privados','/mensajes','group-chat-list'],['Personalización e insignias','/cuenta','account-profile'],['Seguidores y mutuos','/cuenta','account-follows'],['Shadow Alliance RPG','/shadow-universe',null]];
 for(const [label,dest,id] of shortcuts){if(!visible(dest))continue;if(p===dest&&id)grid.append(button(label,()=>jump(id,status)));else grid.append(link(label,dest==='/shadow-universe'?dest+'?module=empires':dest));}
 hub.append(grid,status);hero.after(hub);
 if(p==='/cuenta'||p==='/miembros')friends(hub);
}
async function friends(hub){
 const section=el('section');section.append(el('h3','🤝 Amistades'));section.append(el('p','Una amistad requiere aceptación de ambas personas. No modifica tus seguimientos.'));
 const status=el('p','Comprobando sesión…');status.setAttribute('role','status');section.append(status);hub.append(section);
 let uid=null,busy=false,epoch=0,rows=[];
 const alive=()=>hub.isConnected&&['/cuenta','/miembros'].includes(path());
 const body=el('div'),form=el('form'),input=el('input');input.type='search';input.placeholder='Nombre o usuario público';input.maxLength=60;input.minLength=2;input.required=true;input.setAttribute('aria-label','Buscar persona para amistad');
 const submit=el('button','Buscar personas');submit.type='submit';form.append(input,submit);
 const matches=el('div',null,'sb-evo-grid'),list=el('div',null,'sb-evo-grid');
 const refresh=button('Actualizar amistades',()=>{if(!busy)load();});
 async function session(){const {data,error}=await sb.auth.getUser();if(error||!data?.user)return null;return data.user.id;}
 async function valid(){const id=await session();if(!alive()||id!==uid){rows=[];matches.replaceChildren();list.replaceChildren();body.hidden=true;return false;}return true;}
 function card(person,actions){const card=el('article',null,'evo-friend-card');card.append(el('h3',name(person)));if(person.username)card.append(el('p','@'+person.username));const id=person.friend_id||person.id;if(person.is_public&&uuid(id))card.append(link('Ver perfil','/perfil?id='+encodeURIComponent(id)));for(const [label,action] of actions)card.append(button(label,()=>act(id,action)));return card;}
 function draw(){list.replaceChildren();for(const [label,test,actions] of [['Amistades aceptadas',r=>r.status==='accepted',[['Eliminar amistad','remove']]],['Solicitudes recibidas',r=>r.status==='pending'&&r.direction==='incoming',[['Aceptar','accept'],['Rechazar','reject']]],['Solicitudes enviadas',r=>r.status==='pending'&&r.direction==='outgoing',[['Cancelar','cancel']]]]){
 const group=el('section');group.append(el('h3',label));const items=rows.filter(test);if(!items.length)group.append(el('p','Sin resultados.'));for(const r of items)group.append(card(r,actions));list.append(group);}
 }
 async function load(){const n=++epoch;matches.replaceChildren();try{if(!await valid())return;const [result,quota]=await Promise.all([sb.rpc('sb_evo_friend_list'),sb.rpc('sb_evo_friend_quota')]);const data=check(result);if(!await valid()||n!==epoch)return false;rows=data||[];draw();status.textContent='Hasta 200 relaciones mostradas.'+(quota.error?'':' Solicitudes de hoy (UTC): '+Number(quota.data||0)+'/20.');body.hidden=false;return true;}catch(e){if(!alive()||n!==epoch)return;body.hidden=true;rows=[];list.replaceChildren();status.textContent='Amistades no disponibles. Puede faltar la migración de Supabase; tus seguimientos siguen funcionando.';}}
 async function act(id,action){if(busy||!uuid(id))return;busy=true;const controls=Array.from(section.querySelectorAll('button'));controls.forEach(b=>b.disabled=true);try{if(!await valid())return;check(await sb.rpc('sb_evo_friend_action',{target:id,action}));const loaded=await load();if(alive()&&loaded)status.textContent='Relación actualizada. '+status.textContent;}catch(e){if(alive())status.textContent='No se pudo completar la acción. Revisa la relación, privacidad o límite diario.';}finally{busy=false;controls.forEach(b=>b.disabled=false);}}
 form.onsubmit=async e=>{e.preventDefault();if(busy||input.value.trim().length<2)return;busy=true;submit.disabled=true;matches.replaceChildren();try{if(!await valid())return;const term='%'+input.value.trim().replace(/[\\%_]/g,c=>'\\'+c)+'%';const res=await Promise.all(['display_name','username'].map(col=>sb.from('profiles').select('id,display_name,username,is_public').eq('is_public',true).neq('id',uid).ilike(col,term).limit(15)));if(!await valid())return;const people=[...new Map(res.flatMap(r=>check(r)||[]).map(r=>[r.id,r])).values()];const existing=new Set(rows.map(r=>r.friend_id));const available=people.filter(p=>!existing.has(p.id));for(const p of available)matches.append(card(p,[['Solicitar amistad','request']]));status.textContent=available.length?available.length+' perfiles públicos encontrados.':'No se encontraron perfiles disponibles.';}catch(e){if(alive())status.textContent='No se pudo buscar.';}finally{busy=false;submit.disabled=false;}};
 try{uid=await session();if(!alive())return;if(!uid){status.textContent='Inicia sesión para gestionar tus amistades.';section.append(link('Entrar','/auth'));return;}body.hidden=true;body.append(form,matches,list);section.append(refresh,body);await load();}catch(e){if(alive())status.textContent='No se pudo comprobar la sesión.';}
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});};
new MutationObserver(schedule).observe(app,{childList:true});
window.addEventListener('hashchange',schedule);
let lastUser;sb.auth.onAuthStateChange((event,session)=>{const id=session?.user?.id||null;if(lastUser===undefined){lastUser=id;return;}if(id!==lastUser||event==='SIGNED_OUT'){lastUser=id;app.querySelector('.sb-evo-social')?.remove();schedule();}});schedule();
})();
