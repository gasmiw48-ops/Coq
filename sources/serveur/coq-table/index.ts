// @ts-nocheck
import {servirCoq} from "./moteur.js";
/* ---------- la fonction Supabase : base de données, messages, horloge ---------- */
const SUPA=Deno.env.get('SUPABASE_URL')!, SECRET=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TETES={apikey:SECRET,Authorization:'Bearer '+SECRET,'Content-Type':'application/json'};
const CORS={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Max-Age':'86400'};
const base=(chemin:string,o:RequestInit&{prefer?:string}={})=>fetch(SUPA+'/rest/v1/'+chemin,{...o,headers:{...TETES,...(o.prefer?{Prefer:o.prefer}:{})}});
/* le même code sert au vrai jeu (coq-table) et à la version de test (coq-table-essai). Les tables de test
   sont rangées sous un nom qui commence par I, une lettre que le vrai jeu ne tire jamais : elles ne se croisent pas. */
let essai=false; const ici=(code:string)=>essai?'I'+code.slice(1):code;
const S={
  maintenant:()=>Date.now(),
  empreinte:async(t:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('coq:'+t)))).map(b=>b.toString(16).padStart(2,'0')).join(''),
  lire:async(code:string)=>{ const r=await base('coq_parties?code=eq.'+ici(code)+'&select=etat,cles,version'); if(!r.ok) throw new Error('lire '+r.status); return (await r.json())[0]||null; },
  creer:async(code:string,etat:unknown,cles:unknown)=>{
    base('coq_parties?maj=lt.'+new Date(Date.now()-3*864e5).toISOString(),{method:'DELETE',prefer:'return=minimal'}).catch(()=>{}); /* une table vit 3 jours */
    const r=await base('coq_parties',{method:'POST',body:JSON.stringify({code:ici(code),etat,cles}),prefer:'return=minimal'}); if(r.status===409) return false; if(!r.ok) throw new Error('creer '+r.status); return true; },
  ecrire:async(code:string,version:number,etat:unknown,cles:unknown)=>{
    const r=await base('coq_parties?code=eq.'+ici(code)+'&version=eq.'+version+'&select=version',{method:'PATCH',body:JSON.stringify({etat,cles,version:version+1,maj:new Date().toISOString()}),prefer:'return=representation'}); if(!r.ok) throw new Error('ecrire '+r.status); const l=await r.json(); return l.length?version+1:null; },
  prevenir:async(messages:unknown[])=>{ try{ await fetch(SUPA+'/realtime/v1/api/broadcast',{method:'POST',headers:TETES,body:JSON.stringify({messages})}); }catch(_){ /* sans message, les téléphones relisent d'eux-mêmes */ } },
};
Deno.serve(async(req:Request)=>{
  essai=/coq-table-essai/.test(req.url);
  if(req.method==='OPTIONS') return new Response('ok',{headers:CORS});
  const dire=(o:unknown,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,'Content-Type':'application/json'}});
  if(req.method!=='POST') return dire({err:'POST seulement.'},405);
  try{ const t=await req.text(); if(t.length>20000) return dire({err:'Demande trop longue.'},413); return dire(await servirCoq(JSON.parse(t),S)); }
  catch(e){ console.error(String(e)); return dire({err:'Le serveur du jeu a eu un problème, réessaie.'},500); }
});
