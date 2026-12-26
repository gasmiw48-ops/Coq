/* ============================================================
   LES MAINS — un petit lecteur de fichier 3D (GLB) et des poses
   Modèle : WebXR generic-hand (licence MIT), 25 articulations.
   Les articulations du fichier sont à plat : on refait la chaîne
   poignet → paume → doigts pour pouvoir plier.
   ============================================================ */
var MAIN3=null, MAIN_CHAINES=[[1,2,3,4],[5,6,7,8,9],[10,11,12,13,14],[15,16,17,18,19],[20,21,22,23,24]];
function main3Lire(buf){
  var dv=new DataView(buf), l=dv.getUint32(12,true), j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,l))), bin=20+l+8;
  function acc(i){ var a=j.accessors[i], v=j.bufferViews[a.bufferView], T={5126:Float32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType], n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type], o=bin+(v.byteOffset||0)+(a.byteOffset||0);
    return {t:new T(buf.slice(o,o+a.count*n*T.BYTES_PER_ELEMENT)),n:n}; }
  var p=j.meshes[0].primitives[0], g=new THREE.BufferGeometry(), at=p.attributes, x;
  x=acc(at.POSITION); g.setAttribute('position',new THREE.BufferAttribute(x.t,3)); x=acc(at.NORMAL); g.setAttribute('normal',new THREE.BufferAttribute(x.t,3));
  x=acc(at.JOINTS_0); g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(x.t),4)); x=acc(at.WEIGHTS_0); g.setAttribute('skinWeight',new THREE.BufferAttribute(x.t,4));
  g.setIndex(new THREE.BufferAttribute(acc(p.indices).t,1));
  var s=j.skins[0], inv=acc(s.inverseBindMatrices).t, os=s.joints.map(function(n){ var o=j.nodes[n]; return {nom:o.name,m:new THREE.Matrix4().compose(new THREE.Vector3().fromArray(o.translation||[0,0,0]),new THREE.Quaternion().fromArray(o.rotation||[0,0,0,1]),new THREE.Vector3(1,1,1))}; });
  return MAIN3={g:g,os:os,inv:s.joints.map(function(n,i){ return new THREE.Matrix4().fromArray(inv,i*16); })};
}
/* une main : k = 1 droite, -1 gauche. main.pose({pouce:.2,index:.4,…,ecart:.1}) */
function main3(mat,k){
  var M=MAIN3, B=M.os.map(function(o){ var b=new THREE.Bone(); b.name=o.nom; return b; }), G=new THREE.Group(), par=[];
  MAIN_CHAINES.forEach(function(c){ c.forEach(function(i,n){ par[i]=n?c[n-1]:0; }); });
  var L=M.os.map(function(o,i){ var m=i?M.os[par[i]].m.clone().invert().multiply(o.m):o.m.clone(), p=new THREE.Vector3(), q=new THREE.Quaternion(), s=new THREE.Vector3(); m.decompose(p,q,s); return {p:p,q:q}; });
  B.forEach(function(b,i){ if(i) B[par[i]].add(b); b.position.copy(L[i].p); b.quaternion.copy(L[i].q); });
  var sk=new THREE.SkinnedMesh(M.g,mat); sk.frustumCulled=false; sk.castShadow=true; sk.receiveShadow=true; G.add(sk); sk.add(B[0]); sk.bind(new THREE.Skeleton(B,M.inv),new THREE.Matrix4());
  /* repère commode : le poignet à l'origine, les doigts vers -z, le dos de la main vers +y */
  var ref=new THREE.Group(), q0=L[0].q.clone().invert(); sk.quaternion.copy(q0); sk.position.copy(L[0].p.clone().applyQuaternion(q0).multiplyScalar(-1)); ref.add(G); ref.scale.set(k<0?-1:1,1,1);
  var tq=new THREE.Quaternion(), X=new THREE.Vector3(1,0,0), Y=new THREE.Vector3(0,1,0), Z=new THREE.Vector3(0,0,1);
  ref.os=B; ref.peau=sk;
  ref.pose=function(p){
    ['pouce','index','majeur','annulaire','auriculaire'].forEach(function(n,d){ var c=MAIN_CHAINES[d], v=p[n]||0, e=(p.ecart||0)*[0,1,.25,-.45,-1.1][d];
      c.forEach(function(i,r){ if(r===c.length-1) return; var b=B[i]; b.quaternion.copy(L[i].q);
        if(d===0){ if(r===0){ b.quaternion.multiply(tq.setFromAxisAngle(Y,-(p.oppose||0))); b.quaternion.multiply(tq.setFromAxisAngle(X,-(p.rentre||0))); } else b.quaternion.multiply(tq.setFromAxisAngle(X,-v*(r===1?.7:1))); }
        else if(r===1){ b.quaternion.multiply(tq.setFromAxisAngle(Y,-e)); b.quaternion.multiply(tq.setFromAxisAngle(X,-v*1.25)); }
        else if(r>1) b.quaternion.multiply(tq.setFromAxisAngle(X,-v*(r===2?1.45:.95))); }); }); };
  return ref;
}
