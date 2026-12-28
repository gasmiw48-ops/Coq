// @ts-nocheck
import {servirComptes} from "./comptes.js";
/* ---------- la fonction Supabase « coq-comptes » : base de données, photos, messages ---------- */
const SUPA=Deno.env.get('SUPABASE_URL')!, SECRET=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TETES={apikey:SECRET,Authorization:'Bearer '+SECRET};
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'86400'};
const PHOTOS=SUPA+'/storage/v1/object/public/coq-photos/';
/* on ne garde pas l'adresse des gens : seulement une empreinte, pour compter les essais */
const empreinteIp=async(req:Request)=>{ const ip=(req.headers.get('x-forwarded-for')||'').split(',')[0].trim()||'?'; const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+SECRET.slice(-24))); return Array.from(new Uint8Array(b)).slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join(''); };
const S0={
  rpc:async(nom:string,args:unknown)=>{ const r=await fetch(SUPA+'/rest/v1/rpc/'+nom,{method:'POST',headers:{...TETES,'Content-Type':'application/json'},body:JSON.stringify(args||{})}); if(!r.ok) throw new Error(nom+' '+r.status+' '+(await r.text()).slice(0,200)); const t=await r.text(); return t?JSON.parse(t):null; },
  poserPhoto:async(nom:string,p:{type:string,octets:Uint8Array})=>{ const r=await fetch(SUPA+'/storage/v1/object/coq-photos/'+nom,{method:'POST',headers:{...TETES,'Content-Type':p.type,'cache-control':'max-age=31536000'},body:p.octets}); if(!r.ok) throw new Error('photo '+r.status+' '+(await r.text()).slice(0,200)); return PHOTOS+nom; },
  oterPhoto:async(url:string)=>{ const n=String(url).split('/coq-photos/')[1]; if(!n||!/^[a-z0-9]+\.(jpg|webp)$/.test(n)) return; try{ await fetch(SUPA+'/storage/v1/object/coq-photos/'+n,{method:'DELETE',headers:TETES}); }catch(_){ /* tant pis : elle n'est plus reliée à personne */ } },
  prevenir:async(messages:unknown[])=>{ try{ await fetch(SUPA+'/realtime/v1/api/broadcast',{method:'POST',headers:{...TETES,'Content-Type':'application/json'},body:JSON.stringify({messages})}); }catch(_){ /* l'invitation ne part pas : le lien WhatsApp reste possible */ } },
};
Deno.serve(async(req:Request)=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers:CORS});
  const dire=(o:unknown,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,'Content-Type':'application/json','Cache-Control':'no-store'}});
  if(req.method!=='POST') return dire({err:'POST seulement.'},405);
  try{ const t=await req.text(); if(t.length>260000) return dire({err:'Cette photo est trop lourde.'},413); return dire(await servirComptes(JSON.parse(t),{...S0,ip:await empreinteIp(req)})); }
  catch(e){ console.error(String(e)); return dire({err:'Le serveur des comptes a eu un problème, réessaie.'},500); }
});
