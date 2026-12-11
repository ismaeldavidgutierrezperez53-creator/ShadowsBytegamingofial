/* Shadow Evolution — read-only staff command center. Authorization remains server-side. */
(()=>{
'use strict';
const app=document.getElementById('app');if(!app)return;
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(t!=null)n.textContent=t;if(cls)n.className=cls;return n};
const button=(t,fn)=>{const b=el('button',t);b.type='button';b.onclick=fn;return b};
const link=(t,p)=>{const a=el('a',t,'evo-tile');a.href='#'+p;return a};
const route=()=> (location.hash.slice(1)||'/').split('?')[0];
const date=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('es-ES'):'—';
const check=r=>{if(r.error)throw r.error;return r.data};
async function authorize(){
 const user=check(await sb.auth.getUser())?.user;if(!user||user.app_metadata?.role!=='admin')return null;
 const role=check(await sb.from('site_staff_roles').select('role').eq('user_id',user.id).maybeSingle());
 return ['owner','admin'].includes(role?.role)?user.id:null;
}
const anchors=[['Sanciones','sb-sanction-panel'],['Apelaciones','sb-appeals-staff'],['Cargos del equipo','sb-staff-panel'],['Visibilidad de secciones','sb-visibility-panel'],['Denuncias','admin-reports-list'],['Historial de denuncias','admin-report-audit']];
const auditData=d=>[
 ...(Array.isArray(d.role_audit)?d.role_audit:[]).slice(0,50).map(x=>({date:x.changed_at,type:'Cargos',action:(x.old_role||'—')+' → '+(x.new_role||'—')})),
 ...(Array.isArray(d.report_audit)?d.report_audit:[]).slice(0,50).map(x=>({date:x.changed_at,type:'Denuncias',action:(x.old_status||'—')+' → '+(x.new_status||'—')})),
 ...(Array.isArray(d.audit)?d.audit:[]).slice(0,50).map(x=>({date:x.created_at,type:'Moderación / visibilidad',action:String(x.category||'')+' · '+String(x.operation||'')}))
].sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0));
function mount(){
 if(route()!=='/admin')return;
 const dashboard=app.querySelector('#admin-root .admin-dashboard');if(!dashboard||dashboard.querySelector('.sb-evo-security'))return;
 const root=el('section',null,'sb-evo sb-evo-security');root.hidden=true;dashboard.prepend(root);
 const status=el('p');status.setAttribute('role','status');
 const controls=el('div',null,'sb-evo-grid'),body=el('div');let generation=0,uid=null;
 const live=()=>root.isConnected&&route()==='/admin';
 function clear(){generation++;root.hidden=true;body.replaceChildren();}
 root.append(el('p','SHADOW EVOLUTION · SECURITY','evo-kicker'),el('h2','🛡️ Shadow Control Center'),el('p','Resumen administrativo de solo lectura. Las acciones de moderación y los permisos siguen en sus paneles originales.'),controls,status,body);
 for(const [label,id] of anchors)controls.append(button(label,()=>{const t=document.getElementById(id);if(!t||!dashboard.contains(t)||t.closest('[hidden],[data-sb-visibility-hidden]')){status.textContent='Apartado no disponible para esta sesión.';return;}t.setAttribute('tabindex','-1');t.focus({preventScroll:true});t.scrollIntoView({block:'start'});}));
 controls.append(link('Shadow Sentinel','/shadow-sentinel'));
 async function load(){
 const token=++generation;body.replaceChildren();status.textContent='Comprobando permisos…';
 try{
 const who=await authorize();if(!live()||token!==generation)return;if(!who||uid&&uid!==who){clear();return;}uid=who;root.hidden=false;
 const [result,quota]=await Promise.allSettled([sb.rpc('sb_sentinel_dashboard'),sb.rpc('sb_evo_friend_rate_summary')]);
 if(!live()||token!==generation)return;
 const verified=await authorize();if(!live()||token!==generation)return;if(verified!==uid){clear();return;}
 const data=result.status==='fulfilled'?check(result.value):null;
 if(!data?.admin){status.textContent='Auditoría no disponible o acceso no autorizado.';return;}
 const events=auditData(data);const summary=el('div',null,'sb-evo-grid');
 for(const [label,n] of [['Cambios recientes de cargos',Array.isArray(data.role_audit)?data.role_audit.length:null],['Cambios de denuncias',Array.isArray(data.report_audit)?data.report_audit.length:null],['Moderación y visibilidad',Array.isArray(data.audit)?data.audit.length:null]]){const card=el('article',null,'evo-tile');card.append(el('strong',n===null?'No disponible':String(n)),el('span',label));summary.append(card);}
 body.append(summary,el('h3','Actividad administrativa reciente'));
 const filter=el('select');filter.setAttribute('aria-label','Filtrar actividad');for(const v of ['Todas','Cargos','Denuncias','Moderación / visibilidad']){const o=el('option',v);o.value=v;filter.append(o);}const list=el('div');body.append(filter,list);
 const draw=()=>{list.replaceChildren();const rows=events.filter(x=>filter.value==='Todas'||x.type===filter.value);if(!rows.length)list.append(el('p','Sin registros disponibles.'));for(const x of rows){const row=el('article',null,'evo-tile');row.append(el('strong',x.type+' · '+x.action),el('span',date(x.date)));list.append(row);}};filter.onchange=draw;draw();
 body.append(el('h3','Protección antispam'));
 for(const x of (Array.isArray(data.rate_summary)?data.rate_summary:[])){body.append(el('p',String(x.category)+' · '+Number(x.requests||0)+' solicitudes · '+Number(x.at_limit||0)+' cuentas al límite'));}
 const q=quota.status==='fulfilled'&&!quota.value.error?quota.value.data:null;
 body.append(el('p',q?'Amistades hoy (UTC): '+Number(q.requests||0)+' solicitudes · '+Number(q.at_limit||0)+' cuentas al límite.':'Amistades: métricas no disponibles hasta activar la migración.'));
 body.append(el('p','Alcanzar un límite no implica abuso. No se imponen sanciones automáticas.'));
 body.append(el('h3','Copias de seguridad'),el('p','El respaldo de PostgreSQL, almacenamiento y restauración debe verificarse desde el proyecto Supabase. Este panel no realiza ni certifica una copia.'),el('h3','Revisión de seguridad'),el('p','Esta vista no verifica todas las políticas RLS, los permisos de funciones ni los buckets. Utiliza el guion SQL de auditoría del repositorio en el entorno de pruebas.'));
 status.textContent='Última consulta: '+date(data.server_time)+' · registros recientes, no totales históricos.';
 }catch(e){if(live()&&token===generation){body.replaceChildren();root.hidden=true;status.textContent='No se pudo consultar el centro de seguridad.';}}
 }
 controls.append(button('Actualizar diagnóstico',load));
 load();
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});};
new MutationObserver(schedule).observe(app,{childList:true,subtree:true});
window.addEventListener('hashchange',schedule);
let lastUser;sb.auth.onAuthStateChange((event,session)=>{const identity=(session?.user?.id||'')+':'+(session?.user?.app_metadata?.role||'');const changed=lastUser!==undefined&&lastUser!==identity;lastUser=identity;if(changed||['SIGNED_OUT','USER_UPDATED','TOKEN_REFRESHED'].includes(event)){const panel=app.querySelector('.sb-evo-security');if(panel){panel.remove();schedule();}}});
schedule();
})();
