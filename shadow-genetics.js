/* Shadow Universe 7.0 — fictional cosmic genetics */
window.SBGenetics=(()=>{
'use strict';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const btn=(t,f)=>{const b=el('button',t);b.type='button';b.className='outline-btn mini';b.onclick=f;return b};
const check=r=>{if(r.error)throw r.error;return r.data};
const today=()=>new Date().toISOString().slice(0,10);
const stats={attack:'ataque',defense:'defensa',magic:'magia',heal:'curación'};
const errors={'Creation code required':'Sella primero un Código de la Creación.','Cosmic creature required':'Necesitas una criatura cósmica nacida.','Parent requirements':'Las dos criaturas deben haber nacido y alcanzar la experiencia requerida.','Not enough DNA':'No tienes suficiente ADN cósmico.','Not enough sparks':'No tienes suficientes chispas.','Evolution required':'Necesitas 100 XP del híbrido.','Mutation required':'Desbloquea primero la mutación.','Account restricted':'Tu cuenta no puede participar.'};
const stage=x=>x>=300?3:x>=100?2:1;
async function mount(host,user){
if(!host?.isConnected)return;
host.replaceChildren(el('h2','🧪 Laboratorio de genética cósmica · Shadow Universe 7.0'),el('p','Genética ficticia del juego. Crea cuatro híbridos con ADN cósmico y chispas de creación, sin consumir sus criaturas originales. Equipa un híbrido para potenciar nuevos ascensos de la Torre Infinita y viajes temporales. Las mutaciones cambian el atributo, no acumulan dos bonificaciones.'));
const status=el('p','Cargando laboratorio…'),body=el('div');status.setAttribute('role','status');status.setAttribute('aria-live','polite');host.append(status,body);let busy=false,loading=false,filter='all';
const report=e=>{status.textContent=errors[e.message]||e.message||'Error de conexión'};
async function act(action,id=null,r=null){if(busy||loading)return;busy=true;try{const x=check(await sb.rpc('sb_genetic_manage',{action,target_hybrid:id,expected_revision:r?.revision??0}));await load(x.applied===false?'Operación ya aplicada o estado sincronizado.':action==='sample'?'¡Has obtenido 3 ADN cósmico!':action==='create'?'¡Nuevo híbrido y gen descubierto!':action==='mutate'?'¡Mutación descubierta!':'Laboratorio actualizado.');host.dispatchEvent(new CustomEvent('sb-genetic-changed',{bubbles:true}));}catch(e){report(e)}finally{busy=false}}
function section(t,color='#a855f7'){const s=el('section');s.style.cssText='padding:14px;border:1px solid '+color+';border-radius:14px;margin:10px 0;overflow-wrap:anywhere';s.append(el('h3',t));body.append(s);return s}
async function load(message){if(loading||!host.isConnected)return;loading=true;try{
const [catalog,owned,wallet,creation,samples,codes,parents,species]=(await Promise.all([sb.from('sb_genetic_catalog').select('*').order('dna_cost'),sb.from('sb_member_genetic_hybrids').select('*').eq('user_id',user.id),sb.from('sb_genetic_wallet').select('dna').eq('user_id',user.id).maybeSingle(),sb.from('sb_creation_wallet').select('sparks').eq('user_id',user.id).maybeSingle(),sb.from('sb_genetic_samples').select('*').eq('user_id',user.id).order('day',{ascending:false}).limit(30),sb.from('sb_reality_law_settings').select('code_unlocked_at').eq('user_id',user.id).not('code_unlocked_at','is',null),sb.from('sb_member_cosmic_creatures').select('creature_id,creature_xp,hatched_at').eq('user_id',user.id),sb.from('sb_cosmic_creature_catalog').select('id,name')])).map(check);
if(!host.isConnected)return;body.replaceChildren();status.textContent=message||'';
const dna=wallet?.dna||0,sparks=creation?.sparks||0,unlocked=codes.length>0,claimed=samples.some(s=>s.day===today()),born=parents.filter(p=>p.hatched_at),mutations=owned.filter(p=>p.mutation_unlocked).length,active=owned.find(p=>p.equipped),activeC=catalog.find(c=>c.id===active?.hybrid_id);
const info=section('🧬 Centro de investigación');info.append(el('p','ADN '+dna+' · ✦ '+sparks+' chispas'),el('p',owned.length+'/4 híbridos · '+(owned.length+mutations)+'/8 genes descubiertos'),el('p',unlocked?'✓ Código de la Creación validado':'🔒 Sella un Código de la Creación para abrir el laboratorio.'));
if(activeC)info.append(el('p','Equipado: '+activeC.name+' · +'+(activeC.bonus+stage(active.hybrid_xp)-1)+' '+stats[active.gene_mode==='mutated'?activeC.mutation_stat:activeC.gene_stat]));
if(owned.length)info.append(el('p','🎖️ Investigador cósmico'));if(owned.length===4&&mutations===4&&owned.every(x=>x.hybrid_xp>=300))info.append(el('p','👑 Maestro de la genética'));
const sample=btn(claimed?'✓ Muestra diaria recogida':'Extraer muestra · +3 ADN',()=>act('sample'));sample.disabled=!unlocked||!born.length||claimed;info.append(sample,el('small','Una muestra por jugador y día UTC, sin coste ni daño a las criaturas.'));
const f=el('div');for(const [id,t] of [['all','Todos'],['owned','Descubiertos'],['locked','Por descubrir']]){const b=btn(t,()=>{filter=id;load()});b.disabled=filter===id;f.append(b)}body.append(f);
const parentName=id=>species.find(p=>p.id===id)?.name||id;
for(const c of catalog){const r=owned.find(x=>x.hybrid_id===c.id);if(filter==='owned'&&!r||filter==='locked'&&r)continue;const lv=stage(r?.hybrid_xp||0),s=section(c.symbol+' '+(lv===3?c.evolution_two:lv===2?c.evolution_one:c.name),c.bonus===3?'#fbbf24':'#67e8f9');s.append(el('p',c.description),el('p','Origen: '+parentName(c.parent_a)+' + '+parentName(c.parent_b)),el('p','Gen legendario: '+c.gene_name+' · '+stats[c.gene_stat]),el('p','Mutación: '+c.mutation_name+' · '+stats[c.mutation_stat]),el('small','Evoluciones: '+c.evolution_one+' → '+c.evolution_two));
if(!r){const ready=[c.parent_a,c.parent_b].every(id=>born.some(p=>p.creature_id===id&&p.creature_xp>=c.min_xp));s.append(el('p','Ambos progenitores: '+c.min_xp+' XP · '+c.dna_cost+' ADN / '+c.spark_cost+' chispas'));const b=btn(ready?'Crear híbrido':'🔒 Criaturas requeridas',()=>{if(confirm('¿Crear '+c.name+' por los recursos indicados?'))act('create',c.id)});b.disabled=!unlocked||!ready||dna<c.dna_cost||sparks<c.spark_cost;s.append(b);continue}
const p=el('progress');p.max=400;p.value=r.hybrid_xp;p.style.cssText='width:100%;accent-color:#67e8f9';p.setAttribute('aria-label','XP del híbrido');s.append(el('p','Evolución '+lv+'/3 · '+r.hybrid_xp+'/400 XP'),p,el('p','Gen activo: '+(r.gene_mode==='mutated'?c.mutation_name:c.gene_name)+' · +'+(c.bonus+lv-1)+' '+stats[r.gene_mode==='mutated'?c.mutation_stat:c.gene_stat]));
const train=btn(r.hybrid_xp>=400?'Nivel máximo':r.trained_day===today()?'✓ Entrenado hoy':'Entrenar · +25 XP',()=>act('train',c.id,r));train.disabled=!unlocked||r.hybrid_xp>=400||r.trained_day===today();s.append(train);
if(!r.mutation_unlocked){const b=btn('Descubrir mutación · 3 ADN',()=>{if(confirm('¿Desbloquear esta mutación por 3 ADN?'))act('mutate',c.id,r)});b.disabled=!unlocked||r.hybrid_xp<100||dna<3;s.append(b)}else{s.append(btn(r.gene_mode==='original'?'Activar mutación':'Restaurar gen original',()=>act(r.gene_mode==='original'?'mutated':'original',c.id,r)))}
s.append(btn(r.equipped?'Desequipar':'Equipar híbrido',()=>act(r.equipped?'unequip':'equip',c.id,r)));
}
const h=section('📖 Enciclopedia genética');for(const c of catalog){const r=owned.find(x=>x.hybrid_id===c.id);h.append(el('p',(r?'✓':'🔒')+' '+c.name+' · '+c.gene_name+' · '+(r?.mutation_unlocked?'✓ ':'🔒 ')+c.mutation_name))}
const d=el('details');d.append(el('summary','Últimas 30 muestras'));for(const x of samples)d.append(el('p',x.day+' · +'+x.dna+' ADN'));h.append(d);
}catch(e){report(e)}finally{loading=false}}
host.append(btn('↻ Actualizar laboratorio',()=>load()),btn('📜 Ir a leyes del universo',()=>document.getElementById('sb-shadow-universal-laws')?.scrollIntoView({behavior:'smooth'})));for(const event of ['sb-laws-changed','sb-cosmic-creature-changed','sb-reality-changed'])host.parentElement?.addEventListener(event,()=>{if(host.isConnected)load()});await load();
}
return {mount};
})();