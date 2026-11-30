/* SB V4 — Shadow Codex */
window.SBShadowCodex=(()=>{
'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const ok=r=>{if(r.error)throw r.error;return r.data;};
const button=(text,fn)=>{const b=el('button',text,'outline-btn mini');b.type='button';b.onclick=fn;return b;};
const box=()=>{const n=el('section');n.style.cssText='padding:16px;border:1px solid #a855f766;border-radius:16px;margin:12px 0;overflow-wrap:anywhere';return n;};
const field=(label,c)=>{const l=el('label',label);l.style.cssText='display:grid;gap:4px;margin:8px 0';l.append(c);return l;};
const input=(max,value='')=>{const n=el('input');n.required=true;n.maxLength=max;n.value=value;return n;};
const area=(max,value='',required=false)=>{const n=el('textarea');n.maxLength=max;n.rows=max>5000?12:4;n.value=value;n.required=required;return n;};
const select=(items,value)=>{const n=el('select');for(const [id,title] of items){const o=el('option',title);o.value=id;n.append(o);}if(value!=null)n.value=value;return n;};
const submit=text=>{const b=el('button',text,'gradient-btn mini');b.type='submit';return b;};
const para=s=>{const n=el('p',s);n.style.whiteSpace='pre-wrap';return n;};
const date=s=>s?new Date(s).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short'}):'—';
const cats={anime:'🌸 Anime',manga:'📚 Manga',gaming:'🎮 Gaming',rpg:'⚔️ Shadow Universe',community:'🤝 Comunidad',tutorial:'🛠️ Tutoriales'};
const states={draft:'Borrador',pending:'Pendiente',approved:'Aprobada',rejected:'Rechazada',withdrawn:'Retirada'};
function sources(parent,value){parent.append(el('h4','Fuentes y referencias'));if(!value){parent.append(el('p','Sin referencias añadidas.'));return;}for(const line of value.split('\n').filter(Boolean)){const p=el('p');try{const u=new URL(line.trim());if(u.protocol!=='https:'||u.username||u.password)throw Error();const a=el('a',line.trim());a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';p.append(a);}catch{p.textContent=line;}parent.append(p);}}
async function mount(){
 const root=document.getElementById('sb-shadow-codex');if(!root)return;
 root.replaceChildren();const status=el('p','Cargando enciclopedia…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');const body=el('div');root.append(status,body);
 try{
 const user=ok(await sb.auth.getSession()).session?.user;if(!root.isConnected)return;if(!user){status.textContent='Inicia sesión para consultar y colaborar en Shadow Codex.';const a=el('a','Iniciar sesión','gradient-btn');a.href='#/auth';body.append(a);return;}
 let busy=false,loading=false,tab='index',selected=null,create=false,editing=null,proposing=false,filter='all',search='';
 async function act(action,data){if(busy||loading)return;busy=true;status.textContent='Guardando…';
 try{const res=ok(await sb.rpc('sb_codex_action',{p_action:action,p_data:data}));if(action==='create'){selected=res.id;tab='mine';create=false;}editing=null;proposing=false;await load();if(root.isConnected)status.textContent='✅ Cambios guardados.';}catch(e){status.textContent='No se pudo completar: '+e.message;}finally{busy=false;}}
 function editor(parent,a=null,rev=null,base=null){
 const form=el('form'),title=input(120),cat=select(Object.entries(cats)),text=area(18000,rev?.body||base?.body||'',true),refs=area(3000,rev?.sources||base?.sources||''),summary=input(300,rev?.summary||'');
 if(!a)form.append(field('Título del artículo',title),field('Categoría',cat));
 form.append(field('Contenido (mínimo 20 caracteres)',text),field('Fuentes y referencias (una por línea; enlaces HTTPS)',refs),field('Resumen de la aportación',summary),el('p','Escribe contenido propio, verifica los datos y cita las fuentes. No incluyas información privada.'),submit(rev?'Guardar borrador':a?'Crear propuesta':'Crear artículo en borrador'));
 if(rev&&rev.base_revision!==a.current_revision)form.prepend(el('p','⚠️ Existe una versión más reciente. Compara los textos y actualiza tu aportación antes de guardar.'));
 form.onsubmit=e=>{e.preventDefault();act(rev?'edit':a?'propose':'create',{...(a?{article_id:a.id}:{title:title.value.trim(),category:cat.value}),...(rev?{revision_id:rev.id}:{}),body:text.value,sources:refs.value,summary:summary.value.trim()});};parent.append(form);}
 async function load(){if(loading||!root.isConnected)return;loading=true;
 try{
 const [lib,mine,revs,staffResult]=await Promise.all([sb.from('sb_codex_articles').select('*').not('current_revision','is',null).eq('hidden',false).order('updated_at',{ascending:false}).limit(150),sb.from('sb_codex_articles').select('*').eq('creator_id',user.id).order('updated_at',{ascending:false}),sb.from('sb_codex_revisions').select('id,article_id,status,summary,created_at').eq('author_id',user.id).order('created_at',{ascending:false}).limit(100),sb.rpc('sb_codex_is_staff')]);
 const articles=ok(lib)||[],own=ok(mine)||[],myRevs=ok(revs)||[],staff=ok(staffResult)===true;
 if(!root.isConnected)return;body.replaceChildren();
 const hero=box();hero.style.background='linear-gradient(145deg,#4c305d,#142637)';hero.style.color='#fff';hero.append(el('h2','📜 Shadow Codex · La enciclopedia divina'),el('p','Conocimiento compartido, fuentes verificables y revisiones editoriales.'),el('p',articles.length+' artículos visibles · '+myRevs.filter(r=>r.status==='pending').length+' propuestas pendientes'));body.append(hero);
 const nav=el('div');nav.style.cssText='display:flex;flex-wrap:wrap;gap:8px';const tabs=[['index','📚 Enciclopedia'],['mine','✍️ Mis aportaciones']];if(staff)tabs.push(['review','🛡️ Mesa editorial']);if(!tabs.some(t=>t[0]===tab))tab='index';
 for(const [id,label] of tabs){const b=button(label,()=>{tab=id;selected=null;editing=null;proposing=false;create=false;load();});b.disabled=tab===id;nav.append(b);}body.append(nav);
 if(tab==='mine'){body.append(button(create?'Cerrar formulario':'➕ Nuevo artículo',()=>{create=!create;load();}));if(create){const card=box();editor(card);body.append(card);}
 const contributions=box();contributions.append(el('h3','Mis revisiones'));for(const r of myRevs){const a=[...articles,...own].find(a=>a.id===r.article_id);const row=el('div');row.append(el('p',(a?.title||'Artículo')+' · '+states[r.status]+' · '+r.summary),button('Ver artículo',()=>{selected=r.article_id;load();}));contributions.append(row);}if(!myRevs.length)contributions.append(el('p','Todavía no tienes aportaciones.'));body.append(contributions);}
 if(tab==='review'&&staff){const [pending,hidden]=await Promise.all([sb.from('sb_codex_revisions').select('id,article_id,summary,created_at').eq('status','pending').order('created_at').limit(100),sb.from('sb_codex_articles').select('id,title').eq('hidden',true).limit(100)]);const panel=box();panel.append(el('h3','Propuestas pendientes'));for(const r of ok(pending)||[]){const row=box();row.append(el('p',r.summary+' · '+date(r.created_at)),button('Revisar artículo',()=>{selected=r.article_id;load();}));panel.append(row);}if(!pending.data?.length)panel.append(el('p','Sin propuestas pendientes.'));panel.append(el('h3','Artículos retirados'));for(const a of ok(hidden)||[])panel.append(button(a.title,()=>{selected=a.id;load();}));body.append(panel);}
 else{const list=tab==='mine'?own:articles,sel=select([['all','Todas las categorías'],...Object.entries(cats)],filter),find=el('input'),grid=el('div');sel.setAttribute('aria-label','Filtrar categoría');find.type='search';find.placeholder='Buscar artículos';find.value=search;find.setAttribute('aria-label','Buscar artículos');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px';body.append(sel,find,grid);
 function draw(){grid.replaceChildren();for(const a of list.filter(x=>(filter==='all'||x.category===filter)&&x.title.toLowerCase().includes(search.toLowerCase()))){const card=box();card.append(el('h3',a.title),el('p',cats[a.category]),el('p',a.hidden?'Retirado':a.current_revision?'Publicado · '+date(a.updated_at):'Sin publicar'),button('Abrir artículo',()=>{selected=a.id;proposing=false;editing=null;load();}));grid.append(card);}if(!grid.children.length)grid.append(el('p','No hay artículos disponibles.'));}sel.onchange=()=>{filter=sel.value;draw();};find.oninput=()=>{search=find.value;draw();};draw();}
 if(selected){const a=ok(await sb.from('sb_codex_articles').select('*').eq('id',selected).maybeSingle());if(!root.isConnected)return;if(!a){body.append(el('p','Artículo no disponible.'));selected=null;}else{
 const result=await sb.from('sb_codex_revisions').select('*').eq('article_id',a.id).order('created_at',{ascending:false}).limit(100),history=ok(result)||[],current=history.find(r=>r.id===a.current_revision);if(!root.isConnected)return;
 const detail=box();detail.append(el('h2',a.title),el('p',cats[a.category]));if(a.hidden)detail.append(el('p','⚠️ Retirado de la enciclopedia.'));if(current){detail.append(para(current.body));sources(detail,current.sources);}else detail.append(el('p','Todavía no existe una versión aprobada visible.'));
 if(!a.hidden&&(a.current_revision||a.creator_id===user.id)&&!history.some(r=>r.author_id===user.id&&['draft','pending'].includes(r.status))){detail.append(button(proposing?'Cerrar propuesta':'Proponer mejora',()=>{proposing=!proposing;editing=null;load();}));if(proposing)editor(detail,a,null,current);}
 if(staff&&(a.current_revision||a.hidden))detail.append(button(a.hidden?'Restaurar artículo':'Retirar artículo',()=>{if(confirm('¿Cambiar visibilidad del artículo?'))act(a.hidden?'restore':'hide',{article_id:a.id});}));
 const revisions=box();revisions.append(el('h3','Historial y revisiones'));
 for(const r of history){const row=box();row.append(el('h4',states[r.status]+' · '+r.summary),el('p',date(r.created_at)+(r.id===a.current_revision?' · Versión actual':'')));if(r.review_note)row.append(para('Nota editorial: '+r.review_note));const preview=el('details');preview.append(el('summary','Consultar texto y fuentes'),para(r.body));sources(preview,r.sources);row.append(preview);
 if(r.author_id===user.id&&!a.hidden){if(r.status==='draft'){row.append(button(editing===r.id?'Cerrar editor':'Editar borrador',()=>{editing=editing===r.id?null:r.id;proposing=false;load();}),button('Enviar a revisión',()=>act('submit',{article_id:a.id,revision_id:r.id})));if(editing===r.id)editor(row,a,r,current);}if(['draft','pending'].includes(r.status))row.append(button('Retirar propuesta',()=>{if(confirm('¿Retirar esta propuesta?'))act('withdraw',{article_id:a.id,revision_id:r.id});}));}
 if(staff&&r.status==='pending'&&!a.hidden){const note=area(500);row.append(field('Nota editorial (opcional, visible si se aprueba)',note));const approve=button('Aprobar y publicar',()=>{if(confirm('¿Publicar esta versión como la actual?'))act('approve',{article_id:a.id,revision_id:r.id,note:note.value});});approve.disabled=r.base_revision!==a.current_revision;row.append(approve,button('Rechazar propuesta',()=>{if(confirm('¿Rechazar esta propuesta?'))act('reject',{article_id:a.id,revision_id:r.id,note:note.value});}));if(approve.disabled)row.append(el('p','La propuesta está desactualizada. Solicita otra versión.'));}
 revisions.append(row);}detail.append(revisions,button('Cerrar artículo',()=>{selected=null;editing=null;proposing=false;load();}));body.append(detail);}}
 body.append(button('↻ Actualizar',load));status.textContent='Las aportaciones solo se publican tras una revisión editorial.';
 }catch(e){status.textContent='No se pudo cargar Shadow Codex: '+e.message;body.append(button('Reintentar',load));}finally{loading=false;}}
 await load();
 }catch(e){status.textContent='No se pudo iniciar Shadow Codex: '+e.message;body.append(button('Reintentar',mount));}}
return {mount};
})();