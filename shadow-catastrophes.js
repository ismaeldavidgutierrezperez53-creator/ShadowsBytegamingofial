/* Shadow Universe 6.0 — Cosmic catastrophes */
window.SBCatastrophes=(()=>{
'use strict';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const btn=(t,f)=>{const b=el('button',t);b.type='button';b.className='outline-btn mini';b.onclick=f;return b};
const check=r=>{if(r.error)throw r.error;return r.data};
const today=()=>new Date().toISOString().slice(0,10);
const labels={defense:'🛡️ Activar escudos planetarios',technology:'🔬 Estabilizar la energía',habitat:'🚀 Evacuar colonias'};
const errors={'Empire required':'Funda un imperio primero.','Bank required':'Abre tu cuenta galáctica primero.','Account restricted':'Tu cuenta no puede participar.','Start operation first':'Activa primero la operación.','Active alliance required':'Necesitas una alianza activa y diplomacia abierta.','Ally not participating':'El aliado no tiene una operación activa.','Rescue limit':'El aliado ya recibió dos rescates.','Operation unavailable':'Operación no disponible.'};
async function mount(host,user){
if(!host?.isConnected)return;
host.replaceChildren(el('h2','☄️ Catástrofes cósmicas · Shadow Universe 6.0'),el('p','Una alerta galáctica diferente cada semana, de lunes a lunes UTC. Participación voluntaria, sin pérdida de planetas, habitantes ni recursos. Las tres respuestas son gratuitas; puedes realizar una al día. Completa el objetivo para recibir automáticamente la recompensa.'));
const status=el('p','Cargando alerta…'),body=el('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');host.append(status,body);
let loading=false,busy=false;
function section(name){const c=el('section');c.style.cssText='padding:14px;border:1px solid #a855f777;border-radius:12px;margin:10px 0;overflow-wrap:anywhere';c.append(el('h3',name));body.append(c);return c}
function meter(value,max){const p=el('progress');p.value=value;p.max=max;p.style.cssText='width:100%;accent-color:#a855f7';p.setAttribute('aria-label','Progreso de respuesta cósmica');return p}
function report(e){status.textContent=errors[e.message]||e.message||'Error de conexión'}
async function act(action,target_alliance=null){if(busy||loading)return;busy=true;try{const r=check(await sb.rpc('sb_catastrophe_manage',{action,target_alliance}));await load(r.applied===false?'Operación ya realizada.':r.progress?.status==='won'?'¡Catástrofe superada! Recompensa abonada.':action==='rescue'?'Rescate enviado: +'+r.points+' puntos al aliado.':'Operación actualizada.');host.dispatchEvent(new CustomEvent('sb-catastrophe-changed',{bubbles:true}));}catch(e){report(e)}finally{busy=false}}
async function load(message){if(loading||!host.isConnected)return;loading=true;try{
const current=check(await sb.rpc('sb_catastrophe_current'));if(!current?.event)throw Error('No hay alerta disponible');
const wk=current.week_start,c=current.event;
const [empire,bank,progress,acted,rescues,allies,history,catalog]=(await Promise.all([sb.from('sb_empires').select('*').eq('user_id',user.id).maybeSingle(),sb.from('sb_galactic_accounts').select('user_id').eq('user_id',user.id).maybeSingle(),sb.from('sb_catastrophe_progress').select('*').eq('user_id',user.id).eq('week_start',wk).maybeSingle(),sb.from('sb_catastrophe_actions').select('*').eq('user_id',user.id).eq('day',today()).maybeSingle(),sb.from('sb_catastrophe_rescues').select('*').or('helper_id.eq.'+user.id+',recipient_id.eq.'+user.id).eq('week_start',wk),sb.rpc('sb_catastrophe_allies'),sb.from('sb_catastrophe_progress').select('*').eq('user_id',user.id).order('week_start',{ascending:false}).limit(100),sb.from('sb_catastrophe_catalog').select('*').order('cycle_no')])).map(check);
if(!host.isConnected)return;body.replaceChildren();status.textContent=message||'';
const alert=section('🚨 Alerta semanal: '+c.name);alert.style.cssText+=';background:linear-gradient(145deg,#321c3a,#211633);color:white;border-color:#fb7185';
const icon=el('div',c.symbol);icon.style.cssText='font-size:52px;text-align:center';alert.append(icon,el('p',c.description),el('p','Finaliza: '+new Date(current.ends_at).toLocaleString('es-ES')),el('p','Objetivo: '+c.goal+' puntos · Respuesta recomendada: '+labels[c.focus]),el('p','🎁 '+c.xp+' XP · '+c.dust+' polvo cósmico · '+c.credits+' créditos galácticos'));
if(!empire||!bank){alert.append(el('p',!empire?'Funda un imperio para participar.':'Abre tu cuenta galáctica para recibir los premios.'),btn(!empire?'Ir al imperio':'Ir al banco',()=>document.getElementById(!empire?'sb-shadow-empires':'sb-shadow-galactic-economy')?.scrollIntoView({behavior:'smooth'})));return}
const op=section('🛡️ Centro de operaciones');const points=progress?.points||0;op.append(el('p',points+'/'+c.goal+' puntos de respuesta'),meter(points,c.goal));
if(!progress){op.append(btn('Activar operación gratuita',()=>act('start')))}
else if(progress.status==='won'){op.append(el('h4','🏆 Catástrofe superada'),el('p','Recompensas abonadas: '+progress.xp+' XP · '+progress.dust+' polvo · '+progress.credits+' créditos'))}
else{op.append(el('p',acted?'✓ Respuesta diaria realizada. Regresa mañana UTC.':'Elige una respuesta. La infraestructura determina sus puntos.'));
for(const [id,label] of Object.entries(labels)){const value=Math.min(c.goal-points,18+4*empire[id]+(c.focus===id?8:0));const b=btn(label+' · +'+value+' pts',()=>act(id));b.disabled=!!acted;op.append(b)}}
const rescue=section('🤝 Rescate entre imperios');const sent=rescues.some(r=>r.helper_id===user.id),received=rescues.filter(r=>r.recipient_id===user.id);
rescue.append(el('p','Un rescate gratuito por ayudante y semana. Cada imperio puede recibir hasta dos rescates de hasta 15 puntos.'),el('p','Recibidos: '+received.length+'/2 · '+(sent?'✓ Rescate enviado':'Rescate disponible')));
for(const a of allies){const p=el('p',a.empire_name+' · '+a.points+'/'+a.goal+' puntos'),b=btn('Enviar rescate · +'+Math.min(15,a.goal-a.points)+' pts',()=>act('rescue',a.alliance_id));b.disabled=sent||Number(a.rescues)>=2;rescue.append(p,b)}
if(!allies.length)rescue.append(el('p','No hay aliados disponibles con operación activa y diplomacia abierta.'));
const record=section('🏆 Historial de supervivencia');const wins=history.filter(h=>h.status==='won'),types=new Set(wins.map(h=>h.event_id));record.append(el('p',wins.length+' operaciones superadas (últimas 100) · '+types.size+'/4 tipos de amenaza'));
if(wins.length)record.append(el('p','🎖️ Superviviente cósmico'));if(types.size===4)record.append(el('p','👑 Protector del multiverso'));
const detail=el('details');detail.append(el('summary','Ver historial'));for(const h of history){const type=catalog.find(t=>t.id===h.event_id);detail.append(el('p',h.week_start+' · '+(type?.name||h.event_id)+' · '+h.points+'/'+(type?.goal||'?')+' · '+(h.status==='won'?'Superada':h.week_start===wk?'Activa':'Finalizada sin premio')))}record.append(detail);
const rotation=section('🌌 Rotación de amenazas');for(const t of catalog)rotation.append(el('p',t.symbol+' '+t.name+' · '+t.goal+' puntos'+(t.id===c.id?' · Actual':'')));
}catch(e){report(e)}finally{loading=false}}
host.append(btn('↻ Actualizar alerta',()=>load()));host.parentElement?.addEventListener('sb-empire-changed',()=>{if(host.isConnected)load()});host.parentElement?.addEventListener('sb-galactic-changed',()=>{if(host.isConnected)load()});await load();
}
return {mount};
})();