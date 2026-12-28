// le serveur des comptes dans Node : le vrai code (serveur/comptes.js) sur une vraie base Postgres en mémoire (PGlite), avec le vrai sql/comptes.sql
// npm i @electric-sql/pglite dans /tmp/pgl
const fs=require('fs'), vm=require('vm'), nodeCrypto=require('crypto'), R=__dirname+'/../', D=fs.existsSync(R+'serveur/comptes.js')?R+'serveur/':R+'sources/serveur/';
module.exports=async function(o){ o=o||{}; const {PGlite}=require('/tmp/pgl/node_modules/@electric-sql/pglite'), db=new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role;"); await db.exec(fs.readFileSync(D+'sql/comptes.sql','utf8'));
  const ctx=vm.createContext({crypto:nodeCrypto.webcrypto,TextEncoder,atob,Uint8Array,Uint32Array,Array,Math,Date,JSON,String,Number,Object,Promise,Error,console}); vm.runInContext(fs.readFileSync(D+'comptes.js','utf8')+'\n;globalThis.__s=servirComptes;globalThis.__o={cle:cptCle,sha:cptSha,siege:cptSiege};',ctx);
  if(o.vite) vm.runInContext('CPT_TOURS=1000',ctx);
  const rpc=async(nom,a)=>{ const k=Object.keys(a||{}), v=k.map(x=>a[x]!==null&&typeof a[x]==='object'?JSON.stringify(a[x]):a[x]); const r=await db.query('select public.'+nom+'('+k.map((x,i)=>x+'=>$'+(i+1)).join(',')+') as r',v); return r.rows[0]?r.rows[0].r===undefined?null:r.rows[0].r:null; };
  const L={db,rpc,photos:{},messages:[],ip:'1',outils:ctx.__o}; L.S={rpc,get ip(){ return L.ip; },poserPhoto:async(n,p)=>{ L.photos[n]=p; return (o.base||'https://photos.test/storage/v1/object/public/coq-photos/')+n; },oterPhoto:async u=>{ delete L.photos[String(u).split('/coq-photos/')[1]]; },prevenir:async m=>{ L.messages.push(...m); if(o.prevenir) o.prevenir(m); }};
  L.servir=q=>ctx.__s(JSON.parse(JSON.stringify(q)),L.S).then(r=>JSON.parse(JSON.stringify(r)));
  /* ce que le serveur des tables demande aux comptes */
  L.table={ compte:async j=>{ if(!/^[0-9a-f]{64}$/.test(j)) return null; const c=await rpc('coq_c_qui',{p_h:await ctx.__o.sha(j),p_ou:null}); return c?{id:c.id,siege:ctx.__o.siege(c.id),nom:c.nom,photo:c.photo,coul:c.coul}:null; }, pris:async n=>{ const c=ctx.__o.cle(n); return c.length>1&&!!await rpc('coq_c_lire',{p_cle:c}); }, resultats:async l=>rpc('coq_c_ranger',{p:l}) };
  return L; };
