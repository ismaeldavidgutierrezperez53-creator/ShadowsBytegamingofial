/* SB V3 — Shadow Sentinel */
window.SBShadowSentinel=(()=>{
'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const ok=r=>{if(r.error)throw r.error;return r.data;};
const btn=(text,fn)=>{const b=el('button',text,'outline-btn mini');b.type='button';b.onclick=fn;return b;};
const box=()=>{const n=el('section');n.style.cssText='padding:16px;border:1px solid #a855f766;border-radius:16px;margin:12px 0;overflow-wrap:anywhere';return n;};
const date=s=>s?new Date(s).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'}):'—';
const href=(label,path)=>{const a=el('a',label,'outline-btn mini');a.href='#'+path;return a;};
const limits={cinema_invite:'Invitaciones de Shadow Cinema',creator_request:'Solicitudes de Shadow Creators',chronicle_request:'Solicitudes de Shadow Chronicles'};
function line(parent,label,value){const p=el('p');p.append(el('strong',label+': '),document.createTextNode(String(value??'—')));parent.append(p);}
function table(parent,headers,rows){if(!rows.length){parent.append(el('p','Sin registros disponibles.'));return;}const wrap=el('div');wrap.style.overflowX='auto';const t=el('table');t.style.cssText='width:100%;text-align:left;border-collapse:collapse;min-width:500px';const head=el('thead'),hr=el('tr');for(const h of headers){const th=el('th',h);th.style.padding='8px';hr.append(th);}head.append(hr);t.append(head);const tbody=el('tbody');for(const row of rows){const tr=el('tr');for(const v of row){const td=el('td',String(v??'—'));td.style.cssText='padding:8px;border-top:1px solid #8884;vertical-align:top;white-space:pre-wrap';tr.append(td);}tbody.append(tr);}t.append(tbody);wrap.append(t);parent.append(wrap);}
async function mount(){
 const root=document.getElementById('sb-shadow-sentinel');if(!root)return;
 root.replaceChildren();const status=el('p','Comprobando seguridad…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const body=el('div');root.append(status,body);
 try{
 const session=ok(await sb.auth.getSession()).session;if(!root.isConnected)return;if(!session){status.textContent='Inicia sesión para acceder a tu centro de seguridad.';body.append(href('Iniciar sesión','/auth'));return;}
 let busy=false,tab='account',auditTab='changes';
 async function load(){if(busy||!root.isConnected)return;busy=true;status.textContent='Comprobando conexión…';
 try{
 const start=performance.now();const [result,auth]=await Promise.all([sb.rpc('sb_sentinel_dashboard'),sb.auth.getUser()]);const elapsed=Math.round(performance.now()-start);const data=ok(result);if(!root.isConnected)return;
 body.replaceChildren();const hero=box();hero.style.background='linear-gradient(145deg,#29304e,#122a37)';hero.style.color='#fff';hero.append(el('h2','🛡️ Shadow Sentinel · Centro de seguridad'),el('p','Controla tu privacidad, revisa sesiones y consulta los controles de seguridad de SB.'),el('p',auth.error?'⚠️ No se pudo validar la sesión':'✅ Sesión validada con Supabase'));body.append(hero);
 const nav=el('div');nav.style.cssText='display:flex;flex-wrap:wrap;gap:8px';const tabs=[['account','🔐 Privacidad'],['sessions','💻 Sesiones'],['limits','🛡️ Protección antispam'],['diagnostic','🩺 Diagnóstico']];if(data.admin)tabs.push(['audit','📋 Auditoría administrativa']);if(!tabs.some(t=>t[0]===tab))tab='account';
 for(const [id,title] of tabs){const b=btn(title,()=>{tab=id;load();});b.disabled=tab===id;nav.append(b);}body.append(nav);
 const panel=box();
 if(tab==='account'){
 panel.append(el('h3','Tu centro de privacidad'));line(panel,'Perfil público',data.profile_public===true?'Sí':data.profile_public===false?'No':'No configurado');line(panel,'Miembros bloqueados',data.blocked_count);line(panel,'Dispositivos registrados para avisos push',data.push_devices);panel.append(el('p','Los dispositivos push no equivalen a sesiones de inicio de sesión.'),href('Mi cuenta y privacidad','/cuenta'),href('Notificaciones','/notificaciones'),el('h4','Recomendaciones'),el('p','Usa una contraseña única. Revisa las sesiones que no reconozcas. No compartas contraseñas ni claves API.'));
 }else if(tab==='sessions'){
 panel.append(el('h3','Sesiones de tu cuenta'),el('p','Hasta 30 sesiones registradas por Supabase, no necesariamente dispositivos conectados en este momento. No se muestran direcciones IP ni tokens.'));
 for(const s of data.sessions||[]){const c=box();c.append(el('h4',s.current_session?'✅ Sesión actual':'Otra sesión registrada'));line(c,'Inicio',date(s.created_at));line(c,'Última actividad registrada',date(s.last_activity));line(c,'Navegador o dispositivo',s.device);panel.append(c);}if(!data.sessions?.length)panel.append(el('p','No hay sesiones registradas disponibles.'));
 panel.append(btn('Cerrar todas las demás sesiones',async()=>{if(busy||!confirm('¿Cerrar las otras sesiones conservando la sesión actual?'))return;busy=true;try{ok(await sb.auth.signOut({scope:'others'}));status.textContent='Otras sesiones cerradas. Los tokens ya emitidos pueden seguir válidos hasta caducar.';}catch(e){status.textContent='No se pudieron cerrar las sesiones: '+e.message;}finally{busy=false;}}),el('p','Cerrar otras sesiones revoca sus tokens de renovación; los tokens de acceso ya emitidos pueden seguir activos hasta caducar. No elimina cuentas ni dispositivos push.'));
 }else if(tab==='limits'){
 panel.append(el('h3','Protección antispam'),el('p','Límites de 20 solicitudes o invitaciones de cada tipo por día UTC. Las acciones válidas se contabilizan en el servidor aunque después se borre la solicitud.'));
 for(const [id,title] of Object.entries(limits)){const n=Number(data.limits?.[id]||0),c=box(),progress=el('progress');progress.max=20;progress.value=n;progress.style.width='100%';progress.setAttribute('aria-label',title);c.append(el('h4',title),el('p',n+'/20 · '+(n>=20?'Límite alcanzado':'Disponible')),progress);panel.append(c);}panel.append(el('p','La protección se aplica a estos tres sistemas de V3; no es un detector general de intrusiones ni cambia los límites de V2.'));
 }else if(tab==='diagnostic'){
 panel.append(el('h3','Diagnóstico de esta conexión'));line(panel,'Base de datos','Respuesta recibida');line(panel,'Autenticación',auth.error?'No validada':'Validada');line(panel,'Tiempo de respuesta (dos consultas en paralelo)',elapsed+' ms');line(panel,'Hora del servidor',date(data.server_time));line(panel,'Conexión indicada por el navegador',navigator.onLine?'En línea':'Sin conexión');line(panel,'Soporte de Service Worker','serviceWorker' in navigator?'Disponible':'No disponible');line(panel,'Permiso de notificaciones',typeof Notification==='undefined'?'No disponible':Notification.permission);panel.append(el('p','Esta comprobación no monitoriza todos los servicios ni prueba la entrega de notificaciones, el correo o las videollamadas.'));
 }else if(tab==='audit'&&data.admin){
 panel.append(el('h3','Auditoría administrativa'),el('p','Registros recientes, solo para administradores autorizados. No se muestran mensajes privados, contraseñas, motivos de denuncias ni tokens.'));
 const filters=el('div');for(const [id,label] of [['changes','Moderación y visibilidad'],['roles','Roles'],['reports','Denuncias'],['rate','Indicadores antispam']]){const b=btn(label,()=>{auditTab=id;load();});b.disabled=auditTab===id;filters.append(b);}panel.append(filters);
 if(auditTab==='changes')table(panel,['Fecha','Categoría','Actor / objetivo','Cambio'],(data.audit||[]).map(x=>[date(x.created_at),x.category+' · '+x.operation,(x.actor_id||'Sistema')+' / '+x.target,JSON.stringify(x.detail,null,2)]));
 else if(auditTab==='roles')table(panel,['Fecha','Actor','Miembro','Cambio'],(data.role_audit||[]).map(x=>[date(x.changed_at),x.actor_id||'Sistema',x.target_id,(x.old_role||'—')+' → '+(x.new_role||'—')+(x.automatic?' (automático)':'')]));
 else if(auditTab==='reports')table(panel,['Fecha','Actor','Denuncia','Cambio'],(data.report_audit||[]).map(x=>[date(x.changed_at),x.actor_id||'Sistema',x.report_id,(x.old_status||'—')+' → '+(x.new_status||'—')]));
 else{table(panel,['Control','Cuentas','Solicitudes','Cuentas al límite'],(data.rate_summary||[]).map(x=>[limits[x.category]||x.category,x.accounts,x.requests,x.at_limit]));panel.append(el('p','Alcanzar un límite es una señal de volumen, no una prueba de abuso. No se imponen sanciones automáticas.'));}
 panel.append(el('p','Hasta 50 cambios recientes de cada tipo. Los registros nuevos de moderación y visibilidad empiezan con esta actualización.'));
 }
 body.append(panel,btn('↻ Actualizar comprobación',load));status.textContent='Última comprobación: '+date(data.server_time);
 }catch(e){if(root.isConnected){status.textContent='No se pudo completar el diagnóstico: '+e.message;body.replaceChildren(btn('Reintentar',load));}}finally{busy=false;}}
 await load();
 }catch(e){status.textContent='No se pudo iniciar Shadow Sentinel: '+e.message;body.append(btn('Reintentar',mount));}}
return {mount};
})();