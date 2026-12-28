/* ============================================================
   LE PANIER ET MARSEILLE LA NUIT : CE QUI ARRIVE AU PERDANT, ET LA FÊTE
   Les codes validés par Wass le 28 décembre.
   Au Panier : le tir au fer, Fanny, le mistral, le platane foudroyé ; on fête
   avec un carreau, ou un bal sous les lampions.
   La nuit : la fourrière, le gabian, la coupure de courant, le scooter ; on
   fête avec un tag à son nom, ou sous le rayon de la Bonne Mère.
   ============================================================ */
/* ce qui reste sur la jauge du perdant : la pancarte « Fanny » au Panier, un PV de fourrière la nuit */
function n3TraceMot(sc){
  var nuit=sc.decorK==='nuit', n=nuit?'pv':'fanny', t=N3.tex['trace-'+n]; if(!t){ var c=document.createElement('canvas'), x, i; c.width=nuit?300:460; c.height=nuit?400:300; x=c.getContext('2d'); x.textAlign='center'; x.textBaseline='middle';
      if(nuit){ x.fillStyle='#FFE23A'; arrondi(x,6,6,288,388,14); x.fill(); x.fillStyle='#17130A'; arrondi(x,6,6,288,86,14); x.fill(); x.fillStyle='#FFE23A'; tb3Texte(x,'FOURRIÈRE',150,51,50,'800 condensed',262); x.fillStyle='#17130A'; tb3Texte(x,'PV',150,178,150,'800 condensed',250); x.fillRect(34,268,232,8); x.fillRect(34,296,190,8); x.fillRect(34,324,214,8); x.save(); x.translate(196,338); x.rotate(-.22); x.strokeStyle='#C8202A'; x.lineWidth=7; arrondi(x,-84,-30,168,60,8); x.stroke(); x.fillStyle='#C8202A'; tb3Texte(x,'ÉLIMINÉ',0,2,44,'800 condensed',150); x.restore(); }
      else { x.strokeStyle='#C9A86A'; x.lineWidth=9; x.beginPath(); x.moveTo(90,96); x.lineTo(230,14); x.lineTo(370,96); x.stroke(); x.fillStyle='#7A4A22'; arrondi(x,14,90,432,196,22); x.fill(); x.save(); arrondi(x,14,90,432,196,22); x.clip(); for(i=0;i<26;i++){ x.strokeStyle='rgba('+(i%2?'40,20,6,':'190,130,70,')+(.10+.12*((i*37)%7)/7).toFixed(2)+')'; x.lineWidth=2+(i%4); x.beginPath(); var y=92+i*7.8; x.moveTo(0,y); x.bezierCurveTo(140,y+((i*53)%13)-6,300,y-((i*29)%11)+5,460,y+3); x.stroke(); } x.restore(); x.strokeStyle='#4A2A10'; x.lineWidth=8; arrondi(x,18,94,424,188,20); x.stroke(); x.fillStyle='#FFF1D2'; tb3Texte(x,'FANNY',230,176,124,'800 condensed',380); x.fillStyle='#FFC94A'; tb3Texte(x,'13 à 0',230,250,46,'800 condensed',200); [[50,122],[410,122]].forEach(function(q){ x.fillStyle='#E8C27A'; x.beginPath(); x.arc(q[0],q[1],9,0,7); x.fill(); }); }
      t=N3.tex['trace-'+n]=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.garde=true; }
  var m=new THREE.Mesh(new THREE.PlaneGeometry(nuit?.72:1.16,nuit?.96:.757),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.35,roughness:.62,metalness:0,side:THREE.DoubleSide,envMapIntensity:.6})); m.renderOrder=7; return m;
}
