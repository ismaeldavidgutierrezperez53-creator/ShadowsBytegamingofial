/* SB V3 — Shadow Festival */
window.SBShadowFestival=(()=>{
'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const ok=r=>{if(r.error)throw r.error;return r.data;};
const btn=(text,fn)=>{const b=el('button',text,'gradient-btn mini');b.type='button';b.onclick=fn;return b;};
const date=s=>new Date(s).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'});
const box=()=>{const n=el('section');n.style.cssText='padding:16px;border:1px solid #a855f777;border-radius:16px;margin:12px 0;overflow-wrap:anywhere';return n;};
async function mount(){
 const root=document.getElementById('sb-shadow-festival');if(!root)return;
 root.replaceChildren();const status=el('p','Cargando festivales…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
 const body=el('div');root.append(body);
 try{
 const user=ok(await sb.auth.getSession()).session?.user;if(!root.isConnected)return;
 if(!user){status.textContent='Inicia sesión para participar en los festivales.';const a=el('a','Iniciar sesión','gradient-btn');a.href='#/auth';body.append(a);return;}
 let busy=false,loading=false,selected=null;
 async function act(action,id,pavilion=null){if(busy||loading)return;busy=true;for(const b of body.querySelectorAll('button,select'))b.disabled=true;status.textContent='Guardando pasaporte…';
 try{const data=ok(await sb.rpc('sb_festival_action',{p_action:action,p_festival:id,p_pavilion:pavilion}));await load();if(root.isConnected)status.textContent=action==='ticket'?'🎟️ Entrada digital conseguida.':action==='stamp'?'✅ Sello registrado: '+data.stamps+'/'+data.total:'🏅 Coleccionable conseguido.';}
 catch(e){await load();if(root.isConnected)status.textContent='No se pudo completar: '+e.message;}finally{busy=false;}}
 async function load(){if(loading||!root.isConnected)return;loading=true;
 try{
 const [n,f,p,t,s,c]=await Promise.all([sb.rpc('sb_festival_now'),sb.from('sb_festivals').select('*').order('starts_at'),sb.from('sb_festival_pavilions').select('*').order('sort_order'),sb.from('sb_festival_tickets').select('festival_id,ticket_id,issued_at').eq('user_id',user.id),sb.from('sb_festival_stamps').select('festival_id,pavilion_id,stamped_at').eq('user_id',user.id),sb.from('sb_festival_collectibles').select('festival_id,claimed_at').eq('user_id',user.id)]);
 const now=Date.parse(ok(n)),festivals=ok(f)||[],pavilions=ok(p)||[],tickets=ok(t)||[],stamps=ok(s)||[],collectibles=ok(c)||[];if(!root.isConnected)return;
 const phase=f=>now<Date.parse(f.starts_at)?'Próximamente':now>=Date.parse(f.ends_at)?'Finalizado':'Activo';
 if(!festivals.some(f=>f.id===selected))selected=(festivals.find(f=>phase(f)==='Activo')||festivals[0])?.id;
 body.replaceChildren();
 const hero=box();hero.style.background='linear-gradient(145deg,#4c245e,#13192e)';hero.style.color='#fff';hero.append(el('h2','🎪 Shadow Festival · La Era Infinita'),el('p','Entradas gratuitas · Pasaportes digitales · Coleccionables exclusivos del festival'),el('p','🎟️ '+tickets.length+' entradas · 🏅 '+collectibles.length+' coleccionables'));
 body.append(hero,el('h2','Calendario de festivales'));
 const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px';
 for(const f of festivals){const card=box();card.append(el('h3',f.symbol+' '+f.title),el('p',f.description),el('strong',phase(f)),el('p','Inicio: '+date(f.starts_at)),el('p','Fin: '+date(f.ends_at)),btn(selected===f.id?'Festival seleccionado':'Ver festival',()=>{selected=f.id;load();}));grid.append(card);}body.append(grid);
 const festival=festivals.find(f=>f.id===selected);
 if(festival){const active=phase(festival)==='Activo',ticket=tickets.find(t=>t.festival_id===festival.id),places=pavilions.filter(p=>p.festival_id===festival.id),collected=new Set(stamps.filter(s=>s.festival_id===festival.id).map(s=>s.pavilion_id)),claimed=collectibles.some(c=>c.festival_id===festival.id);
 const passport=box();passport.append(el('h2',festival.symbol+' '+festival.title),el('p',phase(festival)+' · '+places.length+' pabellones'));
 if(ticket){passport.append(el('h3','🎟️ Mi entrada digital'),el('p','Emitida: '+date(ticket.issued_at)),el('small','ID: '+ticket.ticket_id),btn('Descargar entrada TXT',()=>{const text=['SHADOW FESTIVAL — ENTRADA DIGITAL',festival.title,'Entrada gratuita virtual','ID: '+ticket.ticket_id,'Emitida: '+date(ticket.issued_at),'Fin: '+date(festival.ends_at)].join('\n');const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download='shadow-festival-'+festival.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));}
 else{const b=btn('Conseguir entrada gratuita',()=>act('ticket',festival.id));b.disabled=!active;passport.append(b);}
 passport.append(el('h3','📘 Mi pasaporte: '+collected.size+'/'+places.length+' sellos'));const progress=el('progress');progress.max=Math.max(1,places.length);progress.value=collected.size;progress.style.cssText='width:100%;accent-color:#c084fc';progress.setAttribute('aria-label','Sellos del pasaporte');passport.append(progress);
 body.append(passport,el('h2','Pabellones virtuales'));const hall=el('div');hall.style.cssText=grid.style.cssText;
 for(const p of places){const card=box();card.append(el('h3',p.symbol+' '+p.title),el('p',p.description),el('p','Actividad: '+p.activity));const b=btn(collected.has(p.id)?'✅ Sello conseguido':'Registrar visita y sello',()=>act('stamp',festival.id,p.id));b.disabled=!ticket||!active||collected.has(p.id);card.append(b);hall.append(card);}body.append(hall);
 const award=box();award.append(el('h2',festival.collectible_symbol+' '+festival.collectible),el('p',claimed?'✅ En tu colección':'Completa todos los sellos y reclama tu recuerdo antes del fin del festival.'));const b=btn(claimed?'Coleccionable conseguido':'Reclamar coleccionable',()=>act('claim',festival.id));b.disabled=!active||!ticket||!places.length||collected.size!==places.length||claimed;award.append(b);body.append(award);}
 const museum=box();museum.append(el('h2','🏅 Mi colección de festivales'));if(!collectibles.length)museum.append(el('p','Aún no tienes coleccionables.'));for(const c of collectibles){const f=festivals.find(f=>f.id===c.festival_id);if(f)museum.append(el('p',f.collectible_symbol+' '+f.collectible+' · '+date(c.claimed_at)));}body.append(museum,btn('↻ Actualizar',load));status.textContent='Los sellos son registros de visita, no una evaluación de las actividades.';
 }catch(e){status.textContent='No se pudo cargar Shadow Festival: '+e.message;if(!body.querySelector('button'))body.append(btn('Reintentar',load));}finally{loading=false;}}
 await load();
 }catch(e){status.textContent='No se pudo iniciar Shadow Festival: '+e.message;body.append(btn('Reintentar',mount));}}
return {mount};
})();