// Static regression checks. Run from repository root: node shadow-evolution-checks.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const paths=['shadow-evolution.js','shadow-evolution-social.js','shadow-evolution-gaming.js','shadow-evolution-security.js','shadow-universe.js','release-calendar.js','polls.js','community-tournaments-v9.js'];
const html=fs.readFileSync('index.html','utf8');
let passed=0;
function test(name,fn){try{fn();passed++;console.log('PASS '+name);}catch(e){console.error('FAIL '+name+': '+e.message);process.exitCode=1;}}
for(const p of paths){test('syntax '+p,()=>new vm.Script(fs.readFileSync(p,'utf8'),{filename:p}));test('HTML reference '+p,()=>assert.ok(html.includes(p+'?')));}
test('CSS reference',()=>{assert.ok(html.includes('shadow-evolution.css?'));assert.ok(fs.existsSync('shadow-evolution.css'));});
const rpg=fs.readFileSync('shadow-universe.js','utf8');
const groups=vm.runInNewContext(rpg.slice(rpg.indexOf('const rpgSections='),rpg.indexOf('function rpgIndex('))+'rpgSections;');
const keys=groups.flatMap(g=>g[1].map(x=>x[1]));
for(const key of keys)test('RPG target '+key,()=>assert.ok(rpg.includes("id='sb-shadow-"+key+"'")));
test('Unique RPG targets',()=>assert.equal(new Set(keys).size,keys.length));
const sql=fs.readFileSync('shadow-evolution-friendships.sql','utf8');
test('RLS declarations',()=>{for(const t of ['sb_evo_friendships','sb_evo_friend_daily'])assert.ok(sql.includes('alter table public.'+t+' enable row level security'));});
const audit=fs.readFileSync('shadow-evolution-security-audit.sql','utf8');
test('Read-only audit',()=>assert.ok(audit.includes('begin read only;')));
test('Audit rollback',()=>assert.ok(audit.includes('rollback;')));
console.log(passed+' static checks passed. No browser or database tests performed.');
