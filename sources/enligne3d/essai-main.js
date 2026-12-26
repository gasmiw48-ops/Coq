// voir la main seule, sous plusieurs poses
const ouvrir=require('/home/claude/tests/ouvrir.js'), fs=require('fs');
(async()=>{ const {nav,page}=await ouvrir('/home/claude/coq/index.html',{trois:true,w:1200,h:420,ls:{'coq:menu3d':'0'}}); page.ev=s=>page.evaluate(x=>window.__ev(x),s);
 await page.addScriptTag({path:'/home/claude/coq/vendor/three.min.js'}); const glb=fs.readFileSync('/home/claude/enligne3d/main-droite.glb').toString('base64');
 await page.evaluate(async([src,b])=>{ const s=document.createElement('script'); s.textContent=src; document.head.appendChild(s); const bin=Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer; main3Lire(bin);
  document.body.innerHTML=''; const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setSize(1200,420); document.body.appendChild(r.domElement); const S=new THREE.Scene(); S.background=new THREE.Color('#39406a'); const C=new THREE.PerspectiveCamera(30,1200/420,.1,50); C.position.set(0,2.6,6.6); C.lookAt(0,.1,-.4); S.add(new THREE.HemisphereLight('#fff','#334',1.4)); const l=new THREE.DirectionalLight('#fff',2); l.position.set(-3,5,4); S.add(l);
  const mat=new THREE.MeshStandardMaterial({color:'#e7a27c',roughness:.55}); const P=[{},{index:.35,majeur:.42,annulaire:.5,auriculaire:.55,pouce:.25,rentre:.35,oppose:.2},{index:1,majeur:1,annulaire:1,auriculaire:1,pouce:.8,rentre:.5,oppose:.5},{index:.1,majeur:.12,annulaire:.15,auriculaire:.18,ecart:.2},{index:0,majeur:1,annulaire:1,auriculaire:1,pouce:.7,rentre:.4}];
  P.forEach((p,i)=>{ const m=main3(mat,i===3?-1:1), g=new THREE.Group(); m.pose(p); g.add(m); g.scale.setScalar(10); g.position.set((i-2)*1.75,0,.9); S.add(g); });
  r.render(S,C); },[fs.readFileSync('mains3d.js','utf8'),glb]);
 await page.waitForTimeout(300); await page.screenshot({path:'/home/claude/sh/mains.png'}); console.log(page.err); await nav.close(); })().catch(e=>{ console.log('ECHEC',e.message.slice(0,600)); process.exit(1); });
