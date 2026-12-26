// banc hors navigateur : sons réels (LibreOffice) et synthétiques
const fs=require('fs'); const src=fs.readFileSync('/home/claude/ecoute.js','utf8');
const cut=src.indexOf('/* ---------- 3.'); eval((cut>0?src.slice(0,cut):src)+';globalThis.X={orDetecteur,orEmpreinte,orApprendre,orReconnu,orSec,orEcart,orTimbre,orPareil,orTon,orApprendreTon,orReconnuTon};'); const X=globalThis.X;
function wav(p){ const b=fs.readFileSync(p); let o=12,f=null,d=null; while(o<b.length-8){ const id=b.toString('latin1',o,o+4), l=b.readUInt32LE(o+4); if(id==='fmt ') f={fmt:b.readUInt16LE(o+8),ch:b.readUInt16LE(o+10),sr:b.readUInt32LE(o+12),bits:b.readUInt16LE(o+22)}; if(id==='data'){ d=b.subarray(o+8,Math.min(b.length,o+8+l)); break; } o+=8+l+(l&1); }
  const n=Math.floor(d.length/(f.bits/8)/f.ch), x=new Float32Array(n); for(let i=0;i<n;i++) x[i]=f.bits===16?d.readInt16LE(i*2*f.ch)/32768:(d[i*f.ch]-128)/128; return {x,sr:f.sr,bits:f.bits,ch:f.ch}; }
function re(x,sr,SR){ const n=Math.floor(x.length*SR/sr), y=new Float32Array(n); for(let i=0;i<n;i++){ const p=i*sr/SR, k=Math.floor(p), f=p-k; y[i]=(x[k]||0)*(1-f)+(x[k+1]||0)*f; } return y; }
function sons(x,sr){ const D=X.orDetecteur(sr,1800,.23), l=[]; for(let i=0;i+128<=x.length;i+=128){ const s=D.bloc(x.subarray(i,i+128)); if(s){ const e=X.orTimbre(s,sr); if(e) l.push({t:i/sr-.23,e}); } } return l; }
function chocs(x,sr){ const D=X.orDetecteur(sr), l=[]; for(let i=0;i+128<=x.length;i+=128){ const s=D.bloc(x.subarray(i,i+128)); if(s) l.push({t:i/sr-.075,e:X.orEmpreinte(s,sr)}); } return l; }
module.exports={wav,re,chocs,sons,X};
if(require.main===module){ const d='/usr/lib/libreoffice/share/gallery/sounds/';
 for(const n of ['applause','kongas','glasses','horse','romans','roll','cow','train','drama','kling','pluck','nature1','ups','falling','explos']){ const w=wav(d+n+'.wav'); let x=re(w.x,w.sr,44100); const p=new Float32Array(44100*.5+x.length); for(let i=0;i<p.length;i++) p[i]=(Math.random()-.5)*.0012; for(let i=0;i<x.length;i++) p[i+22050]+=x[i]*.6;
  const c=chocs(p,44100); console.log(n.padEnd(9),w.sr,w.bits+'b',(x.length/44100).toFixed(1)+' s','chocs',c.length,'secs',c.filter(k=>X.orSec(k.e)).length,'| '+c.slice(0,3).map(k=>k.t.toFixed(2)+'s n'+k.e.n+' a'+k.e.a+' v'+k.e.v+' d'+k.e.d+' m'+k.e.m+' f'+k.e.f.toFixed(3)).join(' ; ')); } }
