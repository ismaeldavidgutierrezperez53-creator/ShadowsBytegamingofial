/* Shadow Universe V2 — guild directory and existing community XP. */
window.SBShadowUniverse=(()=>{
'use strict';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,action)=>{const n=el('button',text,'gradient-btn mini');n.type='button';n.onclick=action;return n};
const rankRules=[[0,'E'],[100,'D'],[400,'C'],[900,'B'],[1600,'A'],[2500,'S'],[4900,'Monarca de las Sombras']];
const panel=()=>{const n=el('section',undefined,'profile-panel');n.style.cssText='padding:18px;margin:16px 0;border:1px solid #a855f777;border-radius:16px;overflow-wrap:anywhere';return n};
const checked=r=>{if(r.error)throw r.error;return r.data};
const ranks={member:'Miembro',veteran:'Veterano',captain:'Capitán'};
async function names(ids){if(!ids.length)return {};const r=await sb.from('profiles').select('id,display_name,username').in('id',[...new Set(ids)]);return Object.fromEntries((r.data||[]).map(p=>[p.id,p.display_name||p.username||'Miembro']));}
function addMember(card,g,user){
 const area=panel();card.append(area);area.append(el('h4','➕ Añadir miembro al clan'),el('p','Busca un perfil público por nombre o usuario. El nuevo miembro podrá abandonar el clan cuando quiera.'));
 const form=el('form');const input=el('input');input.type='search';input.required=true;input.minLength=2;input.maxLength=60;input.placeholder='Nombre o usuario';input.setAttribute('aria-label','Buscar miembro');input.style.cssText='width:100%;margin:8px 0';const search=el('button','Buscar','gradient-btn mini');search.type='submit';form.append(input,search);
 const status=el('p');status.setAttribute('role','status');const results=el('div');area.append(form,status,results);input.focus();
 let busy=false;
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;const term=input.value.trim();if(term.length<2){status.textContent='Escribe al menos dos caracteres.';return;}busy=true;search.disabled=true;results.replaceChildren();status.textContent='Buscando…';
 try{
  const pattern='%'+term.replace(/[\\%_]/g,c=>'\\'+c)+'%';
  const found=await Promise.all(['display_name','username'].map(col=>sb.from('profiles').select('id,display_name,username').eq('is_public',true).neq('id',user.id).ilike(col,pattern).limit(30)));
  const profiles=[...new Map(found.flatMap(r=>checked(r)||[]).map(p=>[p.id,p])).values()];
  if(!area.isConnected)return;
  const existing=profiles.length?checked(await sb.from('sb_shadow_guild_members').select('user_id').eq('guild_id',g.id).in('user_id',profiles.map(p=>p.id))):[];
  const joined=new Set((existing||[]).map(m=>m.user_id));const available=profiles.filter(p=>!joined.has(p.id));
  status.textContent=available.length?'Selecciona a quien quieras añadir.':'No hay usuarios disponibles que coincidan.';
  for(const p of available){
   const row=el('div');row.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:8px 0;border-bottom:1px solid #ffffff22';const label=p.display_name||p.username||'Miembro';row.append(el('span',label+(p.username&&p.username!==label?' (@'+p.username+')':'')));
   const add=button('➕ Añadir',async()=>{if(busy||!confirm('¿Añadir a '+label+' al clan '+g.name+'?'))return;busy=true;search.disabled=true;add.disabled=true;status.textContent='Añadiendo miembro…';
    try{checked(await sb.from('sb_shadow_guild_members').insert({guild_id:g.id,user_id:p.id}).select('user_id').single());row.remove();status.textContent=label+' se ha añadido al clan.';card.dispatchEvent(new Event('sb-clan-members-changed'));}
    catch(err){status.textContent=err.code==='23505'?'Este usuario ya pertenece al clan.':(err.message||'No se pudo añadir al miembro.');if(err.code==='23505')row.remove();else add.disabled=false;}
    finally{busy=false;search.disabled=false;}
   });row.append(add);results.append(row);
  }
 }catch(err){status.textContent=err.message||'No se pudo buscar miembros.';}finally{busy=false;search.disabled=false;}
 };
}
async function manage(card,g,user){
 const area=panel();card.append(area);area.append(el('h4','👥 Gestionar miembros'));
 const status=el('p');status.setAttribute('role','status');const list=el('div');area.append(status,list);
 async function load(){try{status.textContent='Cargando…';const members=checked(await sb.from('sb_shadow_guild_members').select('user_id,guild_rank').eq('guild_id',g.id).limit(100))||[];const labels=await names(members.map(m=>m.user_id));if(!area.isConnected)return;list.replaceChildren();status.textContent=members.length+' miembros (máximo 100 visibles).';for(const m of members){const row=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';const label=el('span',labels[m.user_id]||'Miembro '+m.user_id.slice(0,8));const select=el('select');select.setAttribute('aria-label','Rango de '+label.textContent);for(const [key,title] of Object.entries(ranks)){const opt=el('option',title);opt.value=key;select.append(opt)}select.value=m.guild_rank;select.onchange=async()=>{select.disabled=true;try{checked(await sb.from('sb_shadow_guild_members').update({guild_rank:select.value}).eq('guild_id',g.id).eq('user_id',m.user_id).select('user_id').single());status.textContent='Rango actualizado.'}catch(e){status.textContent=e.message;select.value=m.guild_rank}finally{select.disabled=false}};const remove=button('Expulsar',async()=>{if(!confirm('¿Expulsar a este miembro? Podrá volver a solicitar acceso uniéndose de nuevo.'))return;remove.disabled=true;try{checked(await sb.from('sb_shadow_guild_members').delete().eq('guild_id',g.id).eq('user_id',m.user_id).select('user_id').single());await load()}catch(e){status.textContent=e.message;remove.disabled=false}});row.append(label,select,remove);list.append(row)}}catch(e){status.textContent=e.message}}
 card.addEventListener('sb-clan-members-changed',load); area.append(button('Actualizar miembros',load));await load();
}
function chat(card,g,user){
 const area=panel();card.append(area);area.append(el('h4','💬 Chat privado de gremio'));
 const list=el('div');list.style.cssText='max-height:300px;overflow:auto';const status=el('p');status.setAttribute('role','status');
 const form=el('form');const input=el('textarea');input.required=true;input.maxLength=1000;input.rows=2;input.placeholder='Escribe un mensaje';input.setAttribute('aria-label','Mensaje de gremio');input.style.width='100%';const send=el('button','Enviar','gradient-btn mini');send.type='submit';form.append(input,send);
 async function load(){try{status.textContent='Cargando mensajes…';const messages=checked(await sb.from('sb_shadow_guild_messages').select('id,author_id,body,created_at').eq('guild_id',g.id).order('created_at',{ascending:false}).limit(50))||[];const labels=await names(messages.map(m=>m.author_id));if(!area.isConnected)return;list.replaceChildren();for(const m of messages.reverse()){const row=el('div');row.style.cssText='border-bottom:1px solid #ffffff22;padding:8px';row.append(el('strong',labels[m.author_id]||'Miembro'),el('small',' · '+new Date(m.created_at).toLocaleString('es-ES')),el('p',m.body));if(m.author_id===user.id||g.owner_id===user.id)row.append(button('Eliminar',async()=>{if(!confirm('¿Eliminar mensaje?'))return;try{checked(await sb.from('sb_shadow_guild_messages').delete().eq('id',m.id).select('id').single());await load()}catch(e){status.textContent=e.message}}));list.append(row)}if(!messages.length)list.append(el('p','Aún no hay mensajes.'));status.textContent='Últimos 50 mensajes. Pulsa Actualizar para recibir nuevos.';list.scrollTop=list.scrollHeight}catch(e){status.textContent=e.message}}
 form.onsubmit=async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;send.disabled=true;try{checked(await sb.from('sb_shadow_guild_messages').insert({guild_id:g.id,body}));input.value='';await load()}catch(e){status.textContent=e.message}finally{send.disabled=false}};
 area.append(button('Actualizar chat',load),list,form,status);load();
}
// Shadow Evolution: an index of the existing RPG modules (no currency or XP changes).
const rpgSections=[
 ['👑 Reino y gremios',[['Rangos de cazadores','ranks'],['Gremios y clanes','guilds'],['Mi gremio','guild-editor'],['Guerras de gremios','wars'],['Territorios','territories'],['Castillos','castle'],['Imperios y alianzas','empires'],['Guerra de monarcas','monarch-war']]],
 ['⚔️ Aventuras y combates',[['Mazmorras','dungeons'],['Mazmorras cooperativas','coop'],['Jefes mundiales','bosses'],['Arena PvP','pvp'],['Torre infinita','tower'],['Mundo abierto','open-world'],['Mapa del mundo','world-map'],['Modo historia','story'],['Invasiones','invasions'],['Dimensiones','dimensions'],['Torneo interdimensional','interdimensional']]],
 ['🐺 Colecciones y evolución',[['Mascotas','pets'],['Cartas','cards'],['Monturas','mounts'],['Dragones','dragons'],['Criaturas cósmicas','cosmic-creatures'],['Ejército de sombras','army'],['Equipamiento','gear'],['Habilidades','skills'],['Clases RPG','classes'],['Talentos','talents'],['Fusión','fusion'],['Ascensión','ascension'],['Genética','genetics'],['Despertar','awakening'],['Trascendencia','transcendence']]],
 ['💎 Economía y misiones',[['Mercado de jugadores','market'],['Economía multiversal','galactic-economy'],['Profesiones','professions'],['Fabricación','crafting'],['Forja celestial','divine'],['Misiones legendarias','legendary'],['Reliquias','relics'],['Shadow Arcade y quiz','arcade']]],
 ['♾️ Multiverso',[['Oráculo','oracle'],['Constelaciones','constellations'],['Órdenes de creación','creation-orders'],['Leyes universales','universal-laws'],['Realidades','realities'],['Trono','throne'],['Catástrofes','catastrophes'],['Multiverso','multiverse'],['Panteón','pantheon'],['Portales temporales','temporal']]]
];
function rpgIndex(root){
 const index=el('section',undefined,'sb-evo sb-evo-rpg');index.id='sb-shadow-index';
 index.append(el('p','SHADOW EVOLUTION · RPG','evo-kicker'),el('h2','🧭 Centro de aventuras'),el('p','Encuentra un módulo sin recorrer toda la página. Tus rangos y recompensas no cambian.'));
 const input=el('input');input.type='search';input.maxLength=80;input.placeholder='Buscar mazmorras, cartas, gremios…';input.setAttribute('aria-label','Buscar módulos RPG');
 const list=el('div'),status=el('p');status.setAttribute('role','status');index.append(input,status,list);
 const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function jump(key){const target=document.getElementById('sb-shadow-'+key);if(!target||!root.contains(target)){status.textContent='El módulo no está disponible todavía. Espera a que termine de cargar.';return;}target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
 function draw(){list.replaceChildren();let total=0;const term=norm(input.value);for(const [title,entries] of rpgSections){const group=el('section');group.append(el('h3',title));const grid=el('div',undefined,'sb-evo-grid');for(const [name,key] of entries){if(term&&!norm(title+' '+name).includes(term))continue;const b=button(name,()=>jump(key));b.className='evo-tile';grid.append(b);total++;}if(grid.children.length){group.append(grid);list.append(group);}}status.textContent=total+' módulos';}
 input.addEventListener('input',draw);draw();root.append(index);
 const requested=new URLSearchParams(location.hash.split('?')[1]||'').get('module');
 if(requested&&rpgSections.some(([,entries])=>entries.some(([,key])=>key===requested))){
  let observer;const tryJump=()=>{if(!index.isConnected){observer?.disconnect();return;}if(document.getElementById('sb-shadow-'+requested)&&root.contains(document.getElementById('sb-shadow-'+requested))){observer?.disconnect();requestAnimationFrame(()=>{if(index.isConnected&&root.contains(index)&&new URLSearchParams(location.hash.split('?')[1]||'').get('module')===requested&&location.hash.split('?')[0]==='#/shadow-universe')jump(requested);});}};
  observer=new MutationObserver(tryJump);observer.observe(root,{childList:true});tryJump();setTimeout(()=>observer.disconnect(),15000);
 }
}
function rankLadder(stats,xp){
 const details=el('details');details.append(el('summary','🏅 Escala de rangos de cazador'));
 const list=el('ol');for(const [threshold,rank] of rankRules){const li=el('li',rank+' — '+threshold.toLocaleString('es-ES')+' XP'+(xp>=threshold?' · alcanzado':''));list.append(li);}details.append(list);stats.append(details);
}

async function mount(){
 const root=document.getElementById('sb-shadow-universe');if(!root)return;
 root.replaceChildren(el('p','Cargando Shadow Universe…'));
 try{
  const {data,error}=await sb.auth.getSession();if(error)throw error;if(!root.isConnected)return;
  const user=data.session?.user;
  if(!user){const a=el('a','Iniciar sesión','gradient-btn mini');a.href='#/auth';root.replaceChildren(el('p','Inicia sesión para acceder a tu rango y a los gremios.'),a);return}
  const [xpResult,guildResult,memberResult]=await Promise.all([
    sb.rpc('community_member_xp',{target_member:user.id}),
    sb.from('sb_shadow_guilds').select('id,owner_id,name,description,shield').order('name').limit(100),
    sb.from('sb_shadow_guild_members').select('guild_id,user_id,guild_rank').eq('user_id',user.id)
  ]);
  if(!root.isConnected)return;
  const guilds=checked(guildResult)||[], memberships=checked(memberResult)||[],joined=new Set(memberships.map(x=>x.guild_id));
  root.replaceChildren();
  const stats=panel();stats.append(el('h2','⚔️ Mi rango RPG'));
  if(xpResult.error||xpResult.data===null||!Number.isFinite(Number(xpResult.data))){stats.append(el('p','No se pudo consultar tu XP.'))}
  else{const xp=Math.max(0,Number(xpResult.data));const i=rankRules.reduce((idx,r,j)=>xp>=r[0]?j:idx,0);const next=rankRules[i+1];stats.append(el('h3','Rango '+rankRules[i][1]),el('p','Nivel '+(Math.floor(Math.sqrt(xp/100))+1)+' · '+xp+' XP de comunidad'));if(next){const bar=el('progress');bar.max=next[0]-rankRules[i][0];bar.value=xp-rankRules[i][0];bar.style.width='100%';stats.append(bar,el('p','Próximo rango: '+next[1]+' · faltan '+(next[0]-xp)+' XP'));}}
  const mission=el('a','📜 Misiones, recompensas y niveles','outline-btn mini');mission.href='#/logros';stats.id='sb-shadow-ranks';stats.append(mission);root.append(stats);
  if(!xpResult.error&&xpResult.data!==null&&Number.isFinite(Number(xpResult.data)))rankLadder(stats,Math.max(0,Number(xpResult.data)));
  rpgIndex(root);
  const oracle=panel();oracle.id='sb-shadow-oracle';root.append(oracle);if(window.SBOracle){window.SBOracle.mount(oracle,user)}else{oracle.append(el('p','Actualiza la aplicación para acceder al Oráculo del destino.'))}
  const constellations=panel();constellations.id='sb-shadow-constellations';root.append(constellations);if(window.SBConstellations){window.SBConstellations.mount(constellations,user)}else{constellations.append(el('p','Actualiza la aplicación para acceder a la forja estelar.'))}
  const creationOrders=panel();creationOrders.id='sb-shadow-creation-orders';root.append(creationOrders);if(window.SBCreationOrders){window.SBCreationOrders.mount(creationOrders,user)}else{creationOrders.append(el('p','Actualiza la aplicación para acceder a las órdenes universales.'))}
  const genetics=panel();genetics.id='sb-shadow-genetics';root.append(genetics);if(window.SBGenetics){window.SBGenetics.mount(genetics,user)}else{genetics.append(el('p','Actualiza la aplicación para acceder al laboratorio genético.'))}
  const universalLaws=panel();universalLaws.id='sb-shadow-universal-laws';root.append(universalLaws);if(window.SBUniversalLaws){window.SBUniversalLaws.mount(universalLaws,user)}else{universalLaws.append(el('p','Actualiza la aplicación para acceder a las leyes universales.'))}
  const realities=panel();realities.id='sb-shadow-realities';root.append(realities);if(window.SBRealities){window.SBRealities.mount(realities,user)}else{realities.append(el('p','Actualiza la aplicación para acceder al taller de realidades.'))}
  const throne=panel();throne.id='sb-shadow-throne';root.append(throne);if(window.SBThrone){window.SBThrone.mount(throne,user)}else{throne.append(el('p','Actualiza la aplicación para acceder al Trono del Multiverso.'))}
  const transcendence=panel();transcendence.id='sb-shadow-transcendence';root.append(transcendence);if(window.SBTranscendence){window.SBTranscendence.mount(transcendence,user)}else{transcendence.append(el('p','Actualiza la aplicación para acceder a la evolución trascendental.'))}
  const catastrophes=panel();catastrophes.id='sb-shadow-catastrophes';root.append(catastrophes);if(window.SBCatastrophes){window.SBCatastrophes.mount(catastrophes,user)}else{catastrophes.append(el('p','Actualiza la aplicación para acceder a las alertas cósmicas.'))}
  const galacticEconomy=panel();galacticEconomy.id='sb-shadow-galactic-economy';root.append(galacticEconomy);if(window.SBGalacticEconomy){window.SBGalacticEconomy.mount(galacticEconomy,user)}else{galacticEconomy.append(el('p','Actualiza la aplicación para acceder a la economía multiversal.'))}
  const empires=panel();empires.id='sb-shadow-empires';root.append(empires);if(window.SBEmpires){window.SBEmpires.mount(empires,user)}else{empires.append(el('p','Actualiza la aplicación para acceder a los imperios.'))}
  const interdimensional=panel();interdimensional.id='sb-shadow-interdimensional';root.append(interdimensional);if(window.SBInterdimensional){window.SBInterdimensional.mount(interdimensional,user)}else{interdimensional.append(el('p','Actualiza la aplicación para acceder al torneo interdimensional.'))}
  const awakening=panel();awakening.id='sb-shadow-awakening';root.append(awakening);if(window.SBAwakening){window.SBAwakening.mount(awakening,user)}else{awakening.append(el('p','Actualiza la aplicación para acceder al despertar del multiverso.'))}
  const cosmicCreatures=panel();cosmicCreatures.id='sb-shadow-cosmic-creatures';root.append(cosmicCreatures);if(window.SBCosmicCreatures){window.SBCosmicCreatures.mount(cosmicCreatures,user)}else{cosmicCreatures.append(el('p','Actualiza la aplicación para acceder al santuario cósmico.'))}
  const multiverse=panel();multiverse.id='sb-shadow-multiverse';root.append(multiverse);if(window.SBMultiverse){window.SBMultiverse.mount(multiverse,user)}else{multiverse.append(el('p','Actualiza la aplicación para acceder a tu universo.'))}
  const pantheon=panel();pantheon.id='sb-shadow-pantheon';root.append(pantheon);if(window.SBPantheon){window.SBPantheon.mount(pantheon,user)}else{pantheon.append(el('p','Actualiza la aplicación para acceder al panteón.'))}
  const temporal=panel();temporal.id='sb-shadow-temporal';root.append(temporal);if(window.SBTemporal){window.SBTemporal.mount(temporal,user)}else{temporal.append(el('p','Actualiza la aplicación para acceder a los portales temporales.'))}
  const legendary=panel();legendary.id='sb-shadow-legendary';root.append(legendary);if(window.SBLegendaryMissions){window.SBLegendaryMissions.mount(legendary,user)}else{legendary.append(el('p','Actualiza la aplicación para acceder a las misiones legendarias.'))}
  const relics=panel();relics.id='sb-shadow-relics';root.append(relics);if(window.SBRelics){window.SBRelics.mount(relics,user)}else{relics.append(el('p','Actualiza la aplicación para acceder al museo ancestral.'))}
  const tower=panel();tower.id='sb-shadow-tower';root.append(tower);if(window.SBTower){window.SBTower.mount(tower,user)}else{tower.append(el('p','Actualiza la aplicación para acceder a la Torre Infinita.'))}
  const professions=panel();professions.id='sb-shadow-professions';root.append(professions);if(window.SBProfessions){window.SBProfessions.mount(professions,user)}else{professions.append(el('p','Actualiza la aplicación para acceder al gremio de profesiones.'))}
  const playerMarket=panel();playerMarket.id='sb-shadow-market';root.append(playerMarket);if(window.SBPlayerMarket){window.SBPlayerMarket.mount(playerMarket,user)}else{playerMarket.append(el('p','Actualiza la aplicación para acceder al mercado.'))}
  const frontier=panel();frontier.id='sb-shadow-open-world';root.append(frontier);if(window.SBOpenWorld){window.SBOpenWorld.mount(frontier,user)}else{frontier.append(el('p','Actualiza la aplicación para acceder a mundos abiertos.'))}
  const monarchWar=panel();monarchWar.id='sb-shadow-monarch-war';root.append(monarchWar);if(window.SBMonarchWar){window.SBMonarchWar.mount(monarchWar,user)}else{monarchWar.append(el('p','Actualiza la aplicación para acceder a la guerra de los monarcas.'))}
  const talents=panel();talents.id='sb-shadow-talents';root.append(talents);if(window.SBTalents){window.SBTalents.mount(talents,user)}else{talents.append(el('p','Actualiza la aplicación para acceder al árbol de talentos.'))}
  const fusion=panel();fusion.id='sb-shadow-fusion';root.append(fusion);if(window.SBFusion){window.SBFusion.mount(fusion,user)}else{fusion.append(el('p','Actualiza la aplicación para acceder al laboratorio de fusión.'))}
  const castle=panel();castle.id='sb-shadow-castle';root.append(castle);if(window.SBCastles){window.SBCastles.mount(castle,user)}else{castle.append(el('p','Actualiza la aplicación para acceder a tu castillo.'))}
  const divine=panel();divine.id='sb-shadow-divine';root.append(divine);if(window.SBDivineForge){window.SBDivineForge.mount(divine,user)}else{divine.append(el('p','Actualiza la aplicación para acceder a la Forja Celestial.'))}
  const invasions=panel();invasions.id='sb-shadow-invasions';root.append(invasions);if(window.SBInvasions){window.SBInvasions.mount(invasions,user)}else{invasions.append(el('p','Actualiza la aplicación para acceder a las invasiones demoníacas.'))}
  const dragons=panel();dragons.id='sb-shadow-dragons';root.append(dragons);if(window.SBAncestralDragons){window.SBAncestralDragons.mount(dragons,user)}else{dragons.append(el('p','Actualiza la aplicación para acceder al santuario de dragones.'))}
  const dimensions=panel();dimensions.id='sb-shadow-dimensions';root.append(dimensions);if(window.SBDimensions){window.SBDimensions.mount(dimensions,user)}else{dimensions.append(el('p','Actualiza la aplicación para acceder a las dimensiones.'))}
  const ascension=panel();ascension.id='sb-shadow-ascension';root.append(ascension);if(window.SBAscension){window.SBAscension.mount(ascension,user)}else{ascension.append(el('p','Actualiza la aplicación para acceder a la ascensión.'))}
  const story=panel();story.id='sb-shadow-story';root.append(story);if(window.SBStory){window.SBStory.mount(story,user)}else{story.append(el('p','Actualiza la aplicación para acceder al modo historia.'))}
  const crafting=panel();crafting.id='sb-shadow-crafting';root.append(crafting);if(window.SBCrafting){window.SBCrafting.mount(crafting,user)}else{crafting.append(el('p','Actualiza la aplicación para acceder al taller.'))}
  const mounts=panel();mounts.id='sb-shadow-mounts';root.append(mounts);if(window.SBMounts){window.SBMounts.mount(mounts,user)}else{mounts.append(el('p','Actualiza la aplicación para acceder a las monturas.'))}
  const territories=panel();territories.id='sb-shadow-territories';root.append(territories);if(window.SBTerritories){window.SBTerritories.mount(territories,user)}else{territories.append(el('p','Actualiza la aplicación para acceder a conquista de territorios.'))}
  const coop=panel();coop.id='sb-shadow-coop';root.append(coop);if(window.SBCoopDungeons){window.SBCoopDungeons.mount(coop,user)}else{coop.append(el('p','Actualiza la aplicación para acceder a las mazmorras multijugador.'))}
  const army=panel();army.id='sb-shadow-army';root.append(army);if(window.SBShadowArmy){window.SBShadowArmy.mount(army,user)}else{army.append(el('p','Actualiza la aplicación para acceder al ejército de sombras.'))}
  const classes=panel();classes.id='sb-shadow-classes';root.append(classes);if(window.SBRPGClasses){window.SBRPGClasses.mount(classes,user)}else{classes.append(el('p','Actualiza la aplicación para acceder a las clases RPG.'))}
  const world=panel();world.id='sb-shadow-world-map';root.append(world);if(window.SBWorldMap){window.SBWorldMap.mount(world,user)}else{world.append(el('p','Actualiza la aplicación para acceder al mapa.'))}
  const pvp=panel();pvp.id='sb-shadow-pvp';root.append(pvp);if(window.SBPvP){window.SBPvP.mount(pvp,user)}else{pvp.append(el('p','Actualiza la aplicación para acceder a la arena PvP.'))}
  const gear=panel();gear.id='sb-shadow-gear';root.append(gear);if(window.SBGear){window.SBGear.mount(gear,user)}else{gear.append(el('p','Actualiza la aplicación para acceder al equipamiento.'))}
  const skills=panel();skills.id='sb-shadow-skills';root.append(skills);if(window.SBSkills){window.SBSkills.mount(skills,user)}else{skills.append(el('p','Actualiza la aplicación para acceder a las habilidades.'))}
  const pets=panel();pets.id='sb-shadow-pets';root.append(pets);if(window.SBPets){window.SBPets.mount(pets,user)}else{pets.append(el('p','Actualiza la aplicación para acceder a las mascotas.'))}
  const wars=panel();wars.id='sb-shadow-wars';root.append(wars);if(window.SBGuildWars){window.SBGuildWars.mount(wars,user)}else{wars.append(el('p','Actualiza la aplicación para acceder a las guerras de gremios.'))}
  const dungeons=panel();dungeons.id='sb-shadow-dungeons';root.append(dungeons);if(window.SBDungeons){window.SBDungeons.mount(dungeons,user)}else{dungeons.append(el('p','Actualiza la aplicación para acceder a las mazmorras.'))}
  const arcade=panel();arcade.id='sb-shadow-arcade';root.append(arcade);if(window.SBArcade){window.SBArcade.mount(arcade,user)}else{arcade.append(el('p','Actualiza la aplicación para acceder a Shadow Arcade.'))}
  const bosses=panel();bosses.id='sb-shadow-bosses';root.append(bosses);if(window.SBWorldBosses){window.SBWorldBosses.mount(bosses,user)}else{bosses.append(el('p','Actualiza la aplicación para acceder a jefes mundiales.'))}
  const cards=panel();cards.id='sb-shadow-cards';root.append(cards);if(window.SBShadowCards){window.SBShadowCards.mount(cards,user)}else{cards.append(el('p','El álbum no se pudo cargar. Actualiza la aplicación.'))}
  const ownResult=await sb.from('sb_shadow_guilds').select('id,owner_id,name,description,shield').eq('owner_id',user.id).maybeSingle();const own=checked(ownResult);if(!root.isConnected)return;
  const editor=panel();editor.id='sb-shadow-guild-editor';editor.append(el('h2',own?'🛡️ Administrar mi gremio':'🛡️ Crear un gremio'));
  const form=el('form');const name=el('input');name.id='sb-shadow-name';name.required=true;name.minLength=3;name.maxLength=40;name.value=own?.name||'';name.placeholder='Nombre del gremio';name.style.cssText='display:block;width:100%;margin:8px 0';
  const nl=el('label','Nombre');nl.htmlFor=name.id;
  const desc=el('textarea');desc.id='sb-shadow-description';desc.maxLength=300;desc.rows=3;desc.value=own?.description||'';desc.style.cssText='display:block;width:100%;margin:8px 0';
  const dl=el('label','Descripción');dl.htmlFor=desc.id;
  const save=el('button',own?'Guardar cambios':'Crear gremio','gradient-btn');save.type='submit';const feedback=el('p');feedback.setAttribute('role','status');
  const sl=el('label','Escudo');sl.htmlFor='sb-shadow-shield';const shield=el('select');shield.id=sl.htmlFor;for(const symbol of ['🛡️','⚔️','🐉','🌙','🔥','💎','👑','🦅']){const option=el('option',symbol);option.value=symbol;shield.append(option)}shield.value=own?.shield||'🛡️';form.append(nl,name,dl,desc,sl,shield,save,feedback);editor.append(form);root.append(editor);
  form.onsubmit=async e=>{e.preventDefault();save.disabled=true;feedback.textContent='Guardando…';try{const payload={name:name.value.trim(),description:desc.value.trim(),shield:shield.value};if(payload.name.length<3)throw new Error('Escribe al menos 3 caracteres.');const r=own?await sb.from('sb_shadow_guilds').update(payload).eq('id',own.id).select('id').single():await sb.from('sb_shadow_guilds').insert(payload).select('id').single();checked(r);await mount()}catch(err){feedback.textContent=err.code==='23505'?'El nombre ya existe o ya tienes un gremio.':(err.message||'No se pudo guardar.');save.disabled=false}};
  const directory=panel();directory.id='sb-shadow-guilds';directory.append(el('h2','🏰 Gremios y clanes'),el('p','Puedes liderar un gremio y participar en otros. Directorio de hasta 100 gremios.'));root.append(directory);
  const filter=el('input');filter.type='search';filter.placeholder='Buscar gremios';filter.setAttribute('aria-label','Buscar gremios');filter.style.cssText='width:100%;margin:8px 0';directory.append(filter);
  const list=el('div');directory.append(list);
  const all=own&&!guilds.some(g=>g.id===own.id)?[own,...guilds]:guilds;
  function draw(){list.replaceChildren();const query=filter.value.trim().toLowerCase();const matches=all.filter(g=>(g.name+' '+g.description).toLowerCase().includes(query));if(!matches.length)list.append(el('p','No hay gremios que coincidan.'));for(const g of matches){const card=panel();const isOwner=g.owner_id===user.id;const isMember=joined.has(g.id);card.append(el('h3',(g.shield||'🛡️')+' '+g.name),el('p',g.description||'Sin descripción'),el('p',isOwner?'👑 Líder':isMember?'✅ '+(ranks[memberships.find(m=>m.guild_id===g.id)?.guild_rank]||'Miembro'):'Gremio abierto'));
    if(!isOwner){const msg=el('p');msg.setAttribute('role','status');const action=button(isMember?'Salir del gremio':'Unirme al gremio',async()=>{action.disabled=true;msg.textContent='Guardando…';try{if(isMember){const r=await sb.from('sb_shadow_guild_members').delete().eq('guild_id',g.id).eq('user_id',user.id).select('guild_id').single();checked(r)}else{checked(await sb.from('sb_shadow_guild_members').insert({guild_id:g.id}).select('guild_id').single())}await mount()}catch(err){msg.textContent=err.message||'No se pudo cambiar la afiliación.';action.disabled=false}});card.append(action,msg)}
    if(isOwner||isMember){const open=button('💬 Abrir chat',()=>{open.disabled=true;chat(card,g,user)});card.append(open)}if(isOwner){const invite=button('➕ Añadir miembro',()=>{invite.disabled=true;addMember(card,g,user)});const open=button('👥 Gestionar miembros',()=>{open.disabled=true;manage(card,g,user)});card.append(invite,open)}
    list.append(card);
  }}filter.oninput=draw;draw();
 }catch(err){if(root.isConnected){root.replaceChildren(el('p','No se pudo cargar Shadow Universe: '+(err.message||'Error de conexión')),button('Reintentar',mount))}}
}
return {mount};
})();