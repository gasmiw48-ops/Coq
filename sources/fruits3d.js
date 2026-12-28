/* ============================================================
   FRUITS DÉFENDUS : 51 fruits, chacun avec son design 3D original
   (forme, motif gravé, tige, lueur). Rendu three.js : une vignette
   par fruit (calculée une fois), et une vue 3D qui tourne quand on
   en ouvre un. Sans WebGL : l'emoji du fruit.
   ============================================================ */
var FRUITS=[
  {cle:'mera', emo:'\u{1F525}', nom:'Piment ardent', util:2, pouvoir:'Brûle une carte d’un adversaire : il la jette sans la regarder et en pioche une autre.',
   d:{forme:'goutte', motif:'flammes', c1:'#FF6A1A', c2:'#FFD23F', tige:'braise', lueur:'#FF4D00'}},
  {cle:'hie', emo:'\u{1F9CA}', nom:'Mangue givrée', util:2, pouvoir:'Gèle un joueur : il passe son prochain tour.',
   d:{forme:'cristal', motif:'givre', c1:'#BFEFFF', c2:'#FFFFFF', tige:'glacon', lueur:'#7FD8FF', verre:true}},
  {cle:'goro', emo:'⚡', nom:'Grenade éclair', util:1, pouvoir:'Foudroie : tous les adversaires piochent une carte de pénalité.',
   d:{forme:'rond', motif:'eclairs', c1:'#2B3A8C', c2:'#FFE45C', tige:'antenne', lueur:'#FFE45C', anneau:'#FFE45C'}},
  {cle:'yami', emo:'\u{1F311}', nom:'Mûre noire', util:3, pouvoir:'Aspire la défausse : tu prends la carte du dessus et l’échanges avec une des tiennes.',
   d:{forme:'rond', motif:'nebuleuse', c1:'#14081F', c2:'#7B2CFF', tige:'ronce', lueur:'#5A1AB8'}},
  {cle:'pika', emo:'\u{1F4A1}', nom:'Citron flash', util:1, pouvoir:'Éclair : tu regardes toutes tes cartes pendant 3 secondes.',
   d:{forme:'etoile', motif:'rayons', c1:'#FFF3A8', c2:'#FFFFFF', tige:'feuille', lueur:'#FFF07A'}},
  {cle:'mane', emo:'\u{1FA9E}', nom:'Kiwi miroir', util:2, pouvoir:'Copie : tu reproduis le dernier pouvoir de figure joué.',
   d:{forme:'oeuf', motif:'miroir', c1:'#D8DEE9', c2:'#8FA3BF', tige:'cristal', metal:true}},
  {cle:'jiki', emo:'\u{1F9F2}', nom:'Prune aimant', util:2, pouvoir:'Attire : tu prends une carte d’un adversaire au hasard et lui donnes une des tiennes.',
   d:{forme:'rond', motif:'bandes', c1:'#C8202E', c2:'#2D3A4A', tige:'boulon', metal:true}},
  {cle:'suke', emo:'\u{1FAE5}', nom:'Litchi fantôme', util:2, pouvoir:'Invisible : personne ne peut te viser ni te coller jusqu’à ton prochain tour.',
   d:{forme:'poire', motif:'bulles', c1:'#E8F7FF', c2:'#A8D8F0', tige:'feuille', verre:true}},
  {cle:'ope', emo:'\u{1F504}', nom:'Melon chirurgien', util:2, pouvoir:'Bistouri : tu échanges deux cartes de n’importe qui, et tu peux regarder les deux.',
   d:{forme:'coeur', motif:'quadrillage', c1:'#E0405A', c2:'#7FE3FF', tige:'feuille', lueur:'#47C8FF'}},
  {cle:'gura', emo:'\u{1F300}', nom:'Coco séisme', util:1, pouvoir:'Séisme : chaque joueur passe une carte au hasard à son voisin de gauche.',
   d:{forme:'rond', motif:'fissures', c1:'#F2EEE2', c2:'#3A3A3A', tige:'branche'}},
  {cle:'kenbun', emo:'\u{1F441}️', nom:'Datte voyante', util:3, pouvoir:'Prémonition : tu regardes la carte du dessus de la pioche et tu la laisses ou la mets sous le paquet.',
   d:{forme:'oeuf', motif:'yeux', c1:'#2E1A47', c2:'#FFD23F', tige:'feuille', lueur:'#FFB000'}},
  {cle:'toki', emo:'\u{1F570}️', nom:'Cerise sablier', util:1, pouvoir:'Retour en arrière : tu annules le dernier pouvoir joué contre toi.',
   d:{forme:'rond', motif:'cadrans', c1:'#F4E3B5', c2:'#7A5A20', tige:'aiguille', metal:true, anneau:'#C8A14A'}},
  {cle:'hebi', emo:'\u{1F40D}', nom:'Figue vipère', util:1, pouvoir:'Venin : la carte que tu désignes chez un adversaire vaut +10 au décompte.',
   d:{forme:'poire', motif:'ecailles', c1:'#1E7A3A', c2:'#B8F060', tige:'crochet'}},
  {cle:'ame', emo:'\u{1F36C}', nom:'Raisin bonbon', util:2, pouvoir:'Collage gratuit : ton prochain collage raté ne coûte rien.',
   d:{forme:'citrouille', motif:'sucre', c1:'#FF8FC8', c2:'#FFFFFF', tige:'sucette'}},
  {cle:'fusen', emo:'\u{1F388}', nom:'Pastèque ballon', util:1, pouvoir:'Gonfle : le prochain coq raté d’un adversaire lui coûte le double.',
   d:{forme:'ballon', motif:'pois', c1:'#FF4A6E', c2:'#FFE1E8', tige:'ficelle', brillant:true}},
  {cle:'moku', emo:'\u{1F4A8}', nom:'Olive fumée', util:2, pouvoir:'Fumée : un adversaire mélange ses cartes face cachée.',
   d:{forme:'nuage', motif:'volutes', c1:'#C9CED6', c2:'#8C94A3', tige:'aucune'}},
  {cle:'memo', emo:'\u{1F9E0}', nom:'Abricot mémoire', util:2, pouvoir:'Vol de mémoire : un adversaire te dit la valeur d’une carte qu’il connaît.',
   d:{forme:'citrouille', motif:'circuits', c1:'#FFB3C7', c2:'#C2185B', tige:'feuille', lueur:'#FF6FA0'}},
  {cle:'ishi', emo:'\u{1FAA8}', nom:'Amande de pierre', util:3, pouvoir:'Pétrification : une carte devient intouchable (ni échange ni collage) toute la manche.',
   d:{forme:'cristal', motif:'roche', c1:'#7D7468', c2:'#B7AE9F', tige:'mousse', mat:true}},
  {cle:'tori', emo:'\u{1F985}', nom:'Pêche du coq', util:1, pouvoir:'Envol : tu peux coquer au milieu du tour d’un autre joueur.',
   d:{forme:'goutte', motif:'plumes', c1:'#2E6FD8', c2:'#9FE3FF', tige:'plume', lueur:'#3FA8FF'}},
  {cle:'ryu', emo:'\u{1F409}', nom:'Pitaya dragon', util:1, pouvoir:'Rugissement : à la fin de la manche, tu enlèves 10 points à ton score. L’app compte toute seule.',
   d:{forme:'piques', motif:'ecailles', c1:'#0F8A6A', c2:'#FFD23F', tige:'corne'}},
  {cle:'mitsu', emo:'\u{1F36F}', nom:'Coing miel', util:2, pouvoir:'Miel : tu donnes une de tes cartes à un adversaire, qui ne peut pas refuser.',
   d:{forme:'citrouille', motif:'alveoles', c1:'#F5A623', c2:'#FFE08A', tige:'feuille', brillant:true}},
  {cle:'nami', emo:'\u{1F30A}', nom:'Orange tsunami', util:1, pouvoir:'Raz-de-marée : tu jettes deux cartes d’un coup et tu n’en pioches qu’une.',
   d:{forme:'goutte', motif:'vagues', c1:'#0A5CA8', c2:'#7FE7FF', tige:'aucune', verre:true}},
  {cle:'kage', emo:'\u{1F3AD}', nom:'Myrtille ombre', util:2, pouvoir:'Ombre : tu prends le pouvoir de la figure de ton choix (valet, dame ou roi noir) sans jouer de carte.',
   d:{forme:'oeuf', motif:'losanges', c1:'#1A1A24', c2:'#B03030', tige:'ronce'}},
  {cle:'doku', emo:'\u{1F9EA}', nom:'Kaki poison', util:1, pouvoir:'Poison : un adversaire ne peut plus coller jusqu’à la fin de la manche.',
   d:{forme:'poire', motif:'veines', c1:'#5A1E7A', c2:'#7CFF4D', tige:'goutte', lueur:'#5CFF2A'}},
  {cle:'kaze', emo:'\u{1F343}', nom:'Clémentine mistral', util:1, pouvoir:'Vent : n’importe quand dans la partie, tu fais retirer le pouvoir de manche à la machine. Le nouveau remplace l’ancien tout de suite.',
   d:{forme:'rond', motif:'courants', c1:'#DFF8EC', c2:'#3CB88A', tige:'feuilles'}},
  {cle:'bari', emo:'\u{1F6E1}️', nom:'Châtaigne bouclier', util:3, pouvoir:'Barrière : tu bloques un pouvoir lancé contre toi.',
   d:{forme:'rond', motif:'hexagones', c1:'#5CE1FF', c2:'#E8FBFF', tige:'cristal', verre:true, lueur:'#5CE1FF'}},
  {cle:'yomi', emo:'\u{1F480}', nom:'Pomme phénix', util:1, pouvoir:'Seconde vie : si tu es éliminé, tu reviens tout seul à 80 points (une fois).',
   d:{forme:'oeuf', motif:'os', c1:'#ECE6D6', c2:'#2A2A2A', tige:'branche', lueur:'#9BFFDA'}},
  {cle:'haki', emo:'\u{1F451}', nom:'Figue sultane', util:1, pouvoir:'Domination : tous les autres te montrent une carte de leur choix.',
   d:{forme:'rond', motif:'zellige', c1:'#1C0F2E', c2:'#FFC94A', tige:'couronne', metal:true, lueur:'#FF2A2A', anneau:'#FF3B3B'}},
  /* les six fruits validés par Wass le 26 décembre 2026 */
  {cle:'futa', emo:'\u{23E9}', nom:'Nectarine double', util:1, pouvoir:'Double tour : tu joues deux tours de suite.',
   d:{forme:'coeur', motif:'bandes', c1:'#FF6A3A', c2:'#FFC04A', tige:'feuille', brillant:true}},
  {cle:'sube', emo:'\u{1F34C}', nom:'Banane glissante', util:2, pouvoir:'Glissade : à son prochain tour, un adversaire doit jeter la carte qu’il pioche, sans l’échanger.',
   d:{forme:'goutte', motif:'pois', c1:'#FFD21E', c2:'#FFF3CC', tige:'branche', brillant:true}},
  {cle:'hane', emo:'\u{1FA83}', nom:'Pamplemousse boomerang', util:2, pouvoir:'Retour à l’envoyeur : le prochain pouvoir lancé contre toi repart sur celui qui l’a lancé.',
   d:{forme:'rond', motif:'rayons', c1:'#FF7A86', c2:'#FFB03A', tige:'feuille', brillant:true}},
  {cle:'toge', emo:'\u{1F335}', nom:'Figue de Barbarie', util:1, pouvoir:'Épines : jusqu’à la fin de la manche, celui qui vise tes cartes avec un pouvoir pioche une carte de pénalité.',
   d:{forme:'piques', motif:'ecailles', c1:'#5BB05A', c2:'#FFD98A', tige:'branche'}},
  {cle:'yoru', emo:'\u{1F319}', nom:'Cassis couvre-feu', util:1, pouvoir:'Couvre-feu : personne ne peut coquer pendant un tour de table complet.',
   d:{forme:'rond', motif:'nebuleuse', c1:'#1E1650', c2:'#8A7AE0', tige:'aucune', lueur:'#7A6AF0'}},
  {cle:'kawa', emo:'\u{1F503}', nom:'Mangoustan troqueur', util:1, pouvoir:'Troc : à la fin de la manche, tu échanges ton score de la manche avec un joueur, sauf celui qui a coqué. L’app fait l’échange toute seule.',
   d:{forme:'rond', motif:'bulles', c1:'#6A1A58', c2:'#F2B0B8', tige:'branche', brillant:true}},
  /* les dix-sept fruits choisis par Wass le 28 décembre 2026 */
  {cle:'mira', emo:'\u{1F9F3}', nom:'Mirabelle voyageuse', util:1, pouvoir:'Voyage : tu échanges toute ta main avec un adversaire, même s’il a coqué. Ensuite, tu regardes deux cartes de ta nouvelle main.',
   d:{forme:'rond', motif:'pois', c1:'#F5B52E', c2:'#FFE28A', tige:'branche', brillant:true}},
  {cle:'duri', emo:'\u{1F922}', nom:'Durian puant', util:1, pouvoir:'Puanteur : un adversaire jette toute sa main et repioche autant de cartes, sans les regarder.',
   d:{forme:'piques', motif:'ecailles', c1:'#8A9A2E', c2:'#E8D870', tige:'branche'}},
  {cle:'kumq', emo:'\u{1F90F}', nom:'Kumquat minuscule', util:1, pouvoir:'Minuscule : à la fin de la manche, ta plus grosse carte vaut 0.',
   d:{forme:'oeuf', motif:'bulles', c1:'#FF8A1E', c2:'#FFC46A', tige:'feuille', brillant:true}},
  {cle:'nois', emo:'\u{1F43F}\uFE0F', nom:'Noisette cachette', util:1, pouvoir:'Cachette : tu glisses une de tes cartes sous la pioche, sans la montrer.',
   d:{forme:'oeuf', motif:'bandes', c1:'#A8642A', c2:'#D9A05A', tige:'aucune', mat:true}},
  {cle:'anan', emo:'\u{1F34D}', nom:'Ananas couronné', util:1, pouvoir:'Couronne : jusqu’à la fin de la manche, tous tes rois valent 0.',
   d:{forme:'oeuf', motif:'losanges', c1:'#E8A41E', c2:'#8A5A10', tige:'couronne', lueur:'#FFD25A'}},
  {cle:'frai', emo:'\u{1F498}', nom:'Fraise Cupidon', util:1, pouvoir:'Coup de foudre : tu lies deux adversaires. À la fin de la manche, ils prennent tous les deux le plus gros de leurs deux scores. L’app compte toute seule.',
   d:{forme:'coeur', motif:'pois', c1:'#E8243A', c2:'#FFE28A', tige:'feuilles', brillant:true}},
  {cle:'papa', emo:'\u{1F9E1}', nom:'Papaye voleuse', util:1, pouvoir:'Cadeau : à la fin de la manche, tu donnes 5 de tes points à un adversaire. L’app compte toute seule.',
   d:{forme:'poire', motif:'bulles', c1:'#FF9A3A', c2:'#5BB05A', tige:'branche', brillant:true}},
  {cle:'lime', emo:'\u{1F9EB}', nom:'Citron vert acide', util:1, pouvoir:'Acide : plus aucune figure n’a de pouvoir jusqu’à ton prochain tour.',
   d:{forme:'oeuf', motif:'rayons', c1:'#6CC21E', c2:'#E4FF8A', tige:'feuille', lueur:'#B4FF3A'}},
  {cle:'cara', emo:'\u{1F31F}', nom:'Carambole étoilée', util:1, pouvoir:'Étoile filante : plus personne ne peut coller jusqu’à ton prochain tour.',
   d:{forme:'etoile', motif:'rayons', c1:'#F2D21E', c2:'#FFF6B0', tige:'aucune', lueur:'#FFE45C'}},
  {cle:'phys', emo:'\u{1F3EE}', nom:'Physalis lanterne', util:1, pouvoir:'Lanterne : tu regardes deux cartes d’un adversaire.',
   d:{forme:'ballon', motif:'veines', c1:'#FF7A2A', c2:'#FFD28A', tige:'branche', lueur:'#FF9A3A'}},
  {cle:'yuzu', emo:'\u{1F9E7}', nom:'Yuzu chanceux', util:2, pouvoir:'Chance : à ton tour, tu pioches trois cartes au lieu d’une et tu gardes celle que tu veux. Les deux autres passent sous la pioche.',
   d:{forme:'rond', motif:'bulles', c1:'#F5C81E', c2:'#FFF0A0', tige:'feuilles', brillant:true}},
  {cle:'poir', emo:'\u{1F350}', nom:'Poire aveugle', util:2, pouvoir:'Bandeau : à son prochain tour, un adversaire garde ou jette sa pioche sans la regarder.',
   d:{forme:'poire', motif:'pois', c1:'#9CC43A', c2:'#E8F0A0', tige:'branche'}},
  {cle:'jacq', emo:'\u{1F418}', nom:'Jacquier géant', util:1, pouvoir:'Géant : un adversaire pioche deux cartes de plus.',
   d:{forme:'piques', motif:'hexagones', c1:'#8AA83A', c2:'#D8D070', tige:'branche'}},
  {cle:'quet', emo:'\u{2602}\uFE0F', nom:'Quetsche assurance', util:1, pouvoir:'Assurance : ton prochain coq raté ne te coûte aucune carte de pénalité.',
   d:{forme:'oeuf', motif:'veines', c1:'#4A2A8A', c2:'#9A7AE0', tige:'feuille', brillant:true}},
  {cle:'ramb', emo:'\u{1F9B1}', nom:'Ramboutan ébouriffé', util:1, pouvoir:'Tornade : tous tes adversaires mélangent leurs cartes face cachée, sans les regarder.',
   d:{forme:'piques', motif:'plumes', c1:'#E0243A', c2:'#8AE05A', tige:'branche'}},
  {cle:'coro', emo:'\u{1F4A4}', nom:'Corossol somnifère', util:1, pouvoir:'Sommeil : à la prochaine manche, un adversaire ne regarde aucune de ses cartes au départ.',
   d:{forme:'coeur', motif:'ecailles', c1:'#3A8A4A', c2:'#C8E8A0', tige:'branche', mat:true}},
  {cle:'acer', emo:'\u{1F4AA}', nom:'Acérola vitaminée', util:1, pouvoir:'Vitamines : tu commences la prochaine manche avec 3 cartes seulement.',
   d:{forme:'rond', motif:'courants', c1:'#E8202E', c2:'#FF9A8A', tige:'feuilles', brillant:true}}
];
function fruitDe(cle){ for(var i=0;i<FRUITS.length;i++) if(FRUITS[i].cle===cle) return FRUITS[i]; return null; }

/* ---------- motifs gravés (texture équirectangulaire 512×256) ---------- */
function fruitMotif(d){
  return t3toile(512,256,function(x,w,h){
    var a=d.c1, b=d.c2, R=function(n){ return t3hasard(n+d.motif.length*7.3); };
    var g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,b); g.addColorStop(.35,a); g.addColorStop(1,a);
    x.fillStyle=a; x.fillRect(0,0,w,h); x.globalAlpha=.35; x.fillStyle=g; x.fillRect(0,0,w,h); x.globalAlpha=1;
    x.strokeStyle=b; x.fillStyle=b; x.lineCap='round'; x.lineJoin='round';
    var i,j,k;
    switch(d.motif){
      case 'flammes':
        for(i=0;i<14;i++){ var fx=i*w/14+R(i)*12, fh=h*(.45+R(i+3)*.4);
          x.beginPath(); x.moveTo(fx-16,h); x.quadraticCurveTo(fx-18,h-fh*.5,fx+R(i+9)*10,h-fh);
          x.quadraticCurveTo(fx+16,h-fh*.45,fx+16,h); x.fill(); }
        break;
      case 'givre':
        x.lineWidth=2;
        for(i=0;i<26;i++){ var gx=R(i)*w, gy=R(i+40)*h, gr=6+R(i+80)*12;
          for(k=0;k<6;k++){ var an=k*Math.PI/3; x.beginPath(); x.moveTo(gx,gy); x.lineTo(gx+Math.cos(an)*gr,gy+Math.sin(an)*gr); x.stroke();
            x.beginPath(); x.moveTo(gx+Math.cos(an)*gr*.55,gy+Math.sin(an)*gr*.55); x.lineTo(gx+Math.cos(an+.5)*gr*.8,gy+Math.sin(an+.5)*gr*.8); x.stroke(); } }
        break;
      case 'eclairs':
        x.lineWidth=5;
        for(i=0;i<9;i++){ var ex=i*w/9+20, ey=0; x.beginPath(); x.moveTo(ex,ey);
          while(ey<h){ ex+=(R(i*7+ey)-.5)*40; ey+=22; x.lineTo(ex,ey); } x.stroke(); }
        break;
      case 'nebuleuse':
        for(i=0;i<60;i++){ var nx=R(i)*w, ny=R(i+9)*h, nr=8+R(i+20)*40, ng=x.createRadialGradient(nx,ny,0,nx,ny,nr);
          ng.addColorStop(0,b); ng.addColorStop(1,'rgba(0,0,0,0)'); x.globalAlpha=.25; x.fillStyle=ng; x.fillRect(nx-nr,ny-nr,nr*2,nr*2); }
        x.globalAlpha=1; x.fillStyle='#fff';
        for(i=0;i<90;i++){ x.fillRect(R(i+200)*w,R(i+300)*h,1.5,1.5); }
        break;
      case 'rayons':
        x.globalAlpha=.6; x.lineWidth=7;
        for(i=0;i<24;i++){ x.beginPath(); x.moveTo(i*w/24,0); x.lineTo(i*w/24+w/48,h); x.stroke(); }
        break;
      case 'miroir':
        for(i=0;i<8;i++) for(j=0;j<4;j++){ x.globalAlpha=.25+R(i*4+j)*.5; x.fillStyle=(i+j)%2?a:b; x.fillRect(i*w/8+2,j*h/4+2,w/8-4,h/4-4); }
        break;
      case 'bandes':
        for(i=0;i<8;i++){ x.fillStyle=i%2?a:b; x.fillRect(i*w/8,0,w/8,h); }
        break;
      case 'bulles':
        x.lineWidth=2; x.globalAlpha=.7;
        for(i=0;i<40;i++){ x.beginPath(); x.arc(R(i)*w,R(i+50)*h,4+R(i+90)*16,0,Math.PI*2); x.stroke(); }
        break;
      case 'quadrillage':
        x.lineWidth=2;
        for(i=0;i<=16;i++){ x.beginPath(); x.moveTo(i*w/16,0); x.lineTo(i*w/16,h); x.stroke(); }
        for(i=0;i<=8;i++){ x.beginPath(); x.moveTo(0,i*h/8); x.lineTo(w,i*h/8); x.stroke(); }
        break;
      case 'fissures':
        x.lineWidth=3;
        for(i=0;i<16;i++){ var cx=R(i)*w, cy=R(i+30)*h; x.beginPath(); x.moveTo(cx,cy);
          for(k=0;k<6;k++){ cx+=(R(i*9+k)-.5)*60; cy+=(R(i*13+k)-.5)*60; x.lineTo(cx,cy); } x.stroke(); }
        break;
      case 'yeux':
        for(i=0;i<8;i++) for(j=0;j<3;j++){ var yx=i*w/8+w/16+(j%2)*w/16, yy=j*h/3+h/6;
          x.beginPath(); x.ellipse(yx,yy,20,10,0,0,Math.PI*2); x.fillStyle=b; x.fill();
          x.beginPath(); x.arc(yx,yy,6,0,Math.PI*2); x.fillStyle=a; x.fill(); }
        break;
      case 'cadrans':
        x.lineWidth=2;
        for(i=0;i<6;i++){ var dx=i*w/6+w/12, dy=h/2+(i%2?-30:30);
          x.beginPath(); x.arc(dx,dy,30,0,Math.PI*2); x.stroke();
          for(k=0;k<12;k++){ var ak=k*Math.PI/6; x.beginPath(); x.moveTo(dx+Math.cos(ak)*24,dy+Math.sin(ak)*24); x.lineTo(dx+Math.cos(ak)*29,dy+Math.sin(ak)*29); x.stroke(); }
          x.beginPath(); x.moveTo(dx,dy); x.lineTo(dx+14,dy-10); x.stroke(); }
        break;
      case 'ecailles':
        x.lineWidth=2.5;
        for(j=0;j<12;j++) for(i=0;i<20;i++){ var sx=i*w/20+(j%2)*w/40, sy=j*h/12;
          x.beginPath(); x.arc(sx,sy,w/40,0,Math.PI); x.stroke(); }
        break;
      case 'sucre':
        for(i=0;i<10;i++){ x.globalAlpha=.8; x.fillStyle=i%2?b:a; x.beginPath(); x.moveTo(i*w/10,0); x.lineTo(i*w/10+w/10,0); x.lineTo(i*w/10+w/20,h); x.fill(); }
        break;
      case 'pois':
        for(i=0;i<10;i++) for(j=0;j<5;j++){ x.beginPath(); x.arc(i*w/10+(j%2)*w/20+w/20,j*h/5+h/10,9,0,Math.PI*2); x.fill(); }
        break;
      case 'volutes':
        x.lineWidth=6; x.globalAlpha=.6;
        for(i=0;i<10;i++){ x.beginPath(); var vy=R(i)*h; x.moveTo(0,vy);
          for(k=0;k<=8;k++) x.quadraticCurveTo(k*w/8+w/16,vy+(k%2?-18:18),(k+1)*w/8,vy); x.stroke(); }
        break;
      case 'circuits':
        x.lineWidth=2.5;
        for(i=0;i<30;i++){ var px=R(i)*w, py=R(i+70)*h; x.beginPath(); x.moveTo(px,py);
          px+=(R(i+5)>.5?1:-1)*30; x.lineTo(px,py); py+=(R(i+6)>.5?1:-1)*24; x.lineTo(px,py); x.stroke();
          x.beginPath(); x.arc(px,py,3.5,0,Math.PI*2); x.fill(); }
        break;
      case 'roche':
        for(i=0;i<70;i++){ x.globalAlpha=.25+R(i)*.4; x.fillStyle=R(i+3)>.5?b:'#5a5248';
          x.beginPath(); x.arc(R(i+11)*w,R(i+17)*h,4+R(i+23)*18,0,Math.PI*2); x.fill(); }
        break;
      case 'plumes':
        x.lineWidth=2;
        for(j=0;j<6;j++) for(i=0;i<12;i++){ var qx=i*w/12+(j%2)*w/24, qy=j*h/6+h/12;
          x.beginPath(); x.ellipse(qx,qy,10,20,.3,0,Math.PI*2); x.stroke(); x.beginPath(); x.moveTo(qx-5,qy+18); x.lineTo(qx+5,qy-18); x.stroke(); }
        break;
      case 'alveoles':
        x.lineWidth=3;
        for(j=0;j<9;j++) for(i=0;i<18;i++){ var hx=i*w/18+(j%2)*w/36, hy=j*h/9+h/18, hr=w/40;
          x.beginPath(); for(k=0;k<6;k++){ var ah=k*Math.PI/3+Math.PI/6; x[k?'lineTo':'moveTo'](hx+Math.cos(ah)*hr,hy+Math.sin(ah)*hr); } x.closePath(); x.stroke(); }
        break;
      case 'vagues':
        x.lineWidth=6;
        for(j=0;j<9;j++){ x.beginPath(); var wy=j*h/9+10; x.moveTo(0,wy);
          for(i=0;i<16;i++) x.quadraticCurveTo(i*w/16+w/32,wy+(i%2?-12:12),(i+1)*w/16,wy); x.stroke(); }
        break;
      case 'losanges':
        for(j=0;j<6;j++) for(i=0;i<12;i++){ var lx=i*w/12+(j%2)*w/24, ly=j*h/6+h/12;
          x.beginPath(); x.moveTo(lx,ly-18); x.lineTo(lx+10,ly); x.lineTo(lx,ly+18); x.lineTo(lx-10,ly); x.closePath(); x.fill(); }
        break;
      case 'veines':
        x.lineWidth=3;
        for(i=0;i<12;i++){ var vx=R(i)*w, vy2=0; x.beginPath(); x.moveTo(vx,vy2);
          while(vy2<h){ vx+=(R(i*3+vy2)-.5)*26; vy2+=16; x.lineTo(vx,vy2); } x.stroke(); }
        break;
      case 'courants':
        x.lineWidth=4;
        for(j=0;j<7;j++){ x.beginPath(); var cy2=j*h/7+18; x.moveTo(0,cy2); x.bezierCurveTo(w*.3,cy2-30,w*.6,cy2+30,w,cy2); x.stroke(); }
        break;
      case 'entailles':
        x.lineWidth=4;
        for(i=0;i<20;i++){ var tx=R(i)*w, ty=R(i+8)*h; x.beginPath(); x.moveTo(tx-18,ty-8); x.lineTo(tx+18,ty+8); x.stroke(); }
        break;
      case 'petales':
        for(j=0;j<3;j++) for(i=0;i<8;i++){ var ox=i*w/8+w/16+(j%2)*w/16, oy=j*h/3+h/6;
          for(k=0;k<5;k++){ x.save(); x.translate(ox,oy); x.rotate(k*Math.PI*2/5); x.beginPath(); x.ellipse(0,-11,6,11,0,0,Math.PI*2); x.fill(); x.restore(); }
          x.beginPath(); x.arc(ox,oy,4,0,Math.PI*2); x.fillStyle='#FFE35C'; x.fill(); x.fillStyle=b; }
        break;
      case 'hexagones':
        x.lineWidth=2.5;
        for(j=0;j<7;j++) for(i=0;i<14;i++){ var bx=i*w/14+(j%2)*w/28, by=j*h/7+h/14, br=w/30;
          x.beginPath(); for(k=0;k<6;k++){ var ab=k*Math.PI/3; x[k?'lineTo':'moveTo'](bx+Math.cos(ab)*br,by+Math.sin(ab)*br); } x.closePath(); x.stroke(); }
        break;
      case 'os':
        x.lineWidth=7;
        for(i=0;i<9;i++){ var ox2=i*w/9+28, oy2=h*(.3+(i%2)*.4); x.beginPath(); x.moveTo(ox2-16,oy2); x.lineTo(ox2+16,oy2); x.stroke();
          [-16,16].forEach(function(s){ x.beginPath(); x.arc(ox2+s,oy2-5,5,0,Math.PI*2); x.fill(); x.beginPath(); x.arc(ox2+s,oy2+5,5,0,Math.PI*2); x.fill(); }); }
        break;
      case 'zellige':
        dessinZellige(x,w,h,{fond:a,etoile:b,coeur:'#8A1C1C',croix:b,joint:'#000000'});
        break;
    }
    x.globalAlpha=1;
  });
}

/* ---------- formes : une sphère déformée ---------- */
function fruitGeometrie(forme){
  if(forme==='cristal'){ var gc=new THREE.IcosahedronGeometry(1,1); gc.computeVertexNormals(); return gc; }
  var g=new THREE.SphereGeometry(1,72,56), p=g.attributes.position, v=new THREE.Vector3();
  for(var i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    var x=v.x, y=v.y, z=v.z, phi=Math.atan2(z,x), m;
    switch(forme){
      case 'coeur':
        x*=1.12; z*=0.85;
        if(y>0) y-=0.32*Math.exp(-x*x*9)*y;
        if(y<0){ m=1+y*0.55; x*=m; z*=m; y*=1.15; }
        break;
      case 'poire': m=0.72+0.3*(1-y)/2; x*=m; z*=m; y*=1.12; break;
      case 'goutte': m=1-Math.pow(Math.max(0,y),1.6)*0.82; x*=m; z*=m; y*=1.22; break;
      case 'citrouille': m=1+0.07*Math.cos(8*phi); x*=m*1.08; z*=m*1.08; y*=0.82; break;
      case 'etoile': m=0.78+0.28*Math.pow(Math.abs(Math.cos(2.5*phi)),2); x*=m; z*=m; y*=1.05; break;
      case 'oeuf': y*=1.22; m=1-0.1*y; x*=m; z*=m; break;
      case 'ballon': y*=1.15; if(y<-0.9){ m=0.6; x*=m; z*=m; } break;
      case 'nuage': m=1+0.1*Math.sin(5*phi)*Math.cos(3*y)+0.06*Math.sin(9*phi+2*y); x*=m*1.1; z*=m; y*=0.85; break;
      case 'piques': y*=1.05; break;
    }
    p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();
  return g;
}
/* ---------- tiges et accessoires ---------- */
function fruitTige(d,haut){
  var G=new THREE.Group(), brun=new THREE.MeshStandardMaterial({color:'#5B3A1E',roughness:.8}),
      vert=new THREE.MeshStandardMaterial({color:'#3E9A4A',roughness:.6,side:THREE.DoubleSide});
  var bout=function(geo,mat,y){ var m=new THREE.Mesh(geo,mat); m.position.y=y; G.add(m); return m; };
  switch(d.tige){
    case 'feuille': case 'feuilles':
      bout(new THREE.CylinderGeometry(.035,.05,.28,10),brun,.14).rotation.z=.15;
      for(var f=0;f<(d.tige==='feuilles'?3:1);f++){
        var fe=new THREE.Mesh(new THREE.SphereGeometry(.2,16,8),vert); fe.scale.set(1,.12,.5);
        fe.position.set(.16*Math.cos(f*2.1),.24,.16*Math.sin(f*2.1)); fe.rotation.set(.2,f*2.1,-.4); G.add(fe); }
      break;
    case 'branche':
      var t=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(.05,.25,0),new THREE.Vector3(.22,.34,0)),12,.035,8);
      G.add(new THREE.Mesh(t,brun)); break;
    case 'braise':
      bout(new THREE.ConeGeometry(.09,.32,10),new THREE.MeshStandardMaterial({color:'#FFB13B',emissive:'#FF5A00',emissiveIntensity:1.6}),.16); break;
    case 'glacon': case 'cristal':
      bout(new THREE.OctahedronGeometry(.13,0),new THREE.MeshStandardMaterial({color:d.c2,metalness:.2,roughness:.05,transparent:true,opacity:.85,emissive:d.lueur||'#000',emissiveIntensity:.4}),.16).scale.set(.8,1.6,.8); break;
    case 'antenne':
      bout(new THREE.CylinderGeometry(.02,.02,.36,8),t3laiton(),.18);
      bout(new THREE.SphereGeometry(.06,12,8),new THREE.MeshStandardMaterial({color:'#FFF6B0',emissive:'#FFE45C',emissiveIntensity:2}),.38); break;
    case 'ronce':
      for(var r=0;r<3;r++){ var c=bout(new THREE.ConeGeometry(.04,.26,8),new THREE.MeshStandardMaterial({color:'#24122E',roughness:.5}),.12); c.rotation.z=(r-1)*.5; c.position.x=(r-1)*.06; }
      break;
    case 'boulon':
      bout(new THREE.CylinderGeometry(.08,.08,.12,6),new THREE.MeshStandardMaterial({color:'#B8C2CC',metalness:.9,roughness:.25}),.07); break;
    case 'aiguille':
      bout(new THREE.CylinderGeometry(.03,.03,.1,8),t3laiton(),.05);
      var ai=bout(new THREE.BoxGeometry(.035,.3,.02),t3laiton(),.2); ai.rotation.z=-.5; break;
    case 'crochet':
      bout(new THREE.TorusGeometry(.1,.025,8,16,Math.PI),brun,.12); break;
    case 'sucette':
      bout(new THREE.CylinderGeometry(.02,.02,.3,8),new THREE.MeshStandardMaterial({color:'#ffffff'}),.15);
      bout(new THREE.SphereGeometry(.07,12,8),new THREE.MeshStandardMaterial({color:'#7FE3FF',roughness:.2}),.32); break;
    case 'ficelle':
      var fi=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.05,-.25,0),new THREE.Vector3(-.04,-.5,0),new THREE.Vector3(.03,-.75,0)]),20,.008,6);
      var mf=new THREE.Mesh(fi,new THREE.MeshStandardMaterial({color:'#f2f2f2'})); mf.position.y=-2*haut-0.05; G.add(mf); break;
    case 'mousse':
      for(var m2=0;m2<6;m2++){ var mo=bout(new THREE.SphereGeometry(.07,8,6),vert,.03); mo.position.x=(t3hasard(m2)-.5)*.25; mo.position.z=(t3hasard(m2+9)-.5)*.25; }
      break;
    case 'plume':
      var pl=new THREE.Mesh(new THREE.SphereGeometry(.22,16,8),new THREE.MeshStandardMaterial({color:d.c2,side:THREE.DoubleSide}));
      pl.scale.set(.25,1,.05); pl.position.set(.06,.22,0); pl.rotation.z=-.35; G.add(pl); break;
    case 'corne':
      var co=bout(new THREE.ConeGeometry(.06,.34,10),new THREE.MeshStandardMaterial({color:'#F2E6C8',roughness:.4}),.16); co.rotation.z=-.3; break;
    case 'goutte':
      bout(new THREE.SphereGeometry(.07,12,10),new THREE.MeshStandardMaterial({color:d.c2,emissive:d.lueur,emissiveIntensity:1.2}),.1).scale.set(1,1.4,1); break;
    case 'manche':
      bout(new THREE.CylinderGeometry(.03,.035,.34,8),brun,.17); break;
    case 'fleur':
      bout(new THREE.CylinderGeometry(.02,.03,.18,8),vert,.09);
      for(var pe=0;pe<5;pe++){ var pt=new THREE.Mesh(new THREE.SphereGeometry(.07,10,6),new THREE.MeshStandardMaterial({color:d.c2}));
        pt.scale.set(1,.3,.6); var ap=pe*Math.PI*2/5; pt.position.set(Math.cos(ap)*.08,.2,Math.sin(ap)*.08); pt.rotation.y=-ap; G.add(pt); }
      break;
    case 'couronne':
      bout(new THREE.CylinderGeometry(.16,.16,.08,16,1,true),t3laiton(),.04);
      for(var cr=0;cr<6;cr++){ var cc=new THREE.Mesh(new THREE.ConeGeometry(.04,.12,6),t3laiton()); var ac=cr*Math.PI/3;
        cc.position.set(Math.cos(ac)*.15,.13,Math.sin(ac)*.15); G.add(cc); }
      bout(new THREE.SphereGeometry(.04,10,8),new THREE.MeshStandardMaterial({color:'#FF2A2A',emissive:'#FF0000',emissiveIntensity:.8}),.12);
      break;
  }
  G.position.y=haut*0.98;
  return G;
}
function fruitMesh(d){
  var G=new THREE.Group(), tex=fruitMotif(d), geo=fruitGeometrie(d.forme);
  var mat=new THREE.MeshPhysicalMaterial({map:tex,bumpMap:tex,bumpScale:d.mat?.06:.025,
    roughness:d.verre?.08:d.brillant?.2:d.mat?.95:.45, metalness:d.metal?.75:0,
    clearcoat:(d.verre||d.brillant)?1:.3, clearcoatRoughness:.2,
    transparent:!!d.verre, opacity:d.verre?.82:1,
    emissive:d.lueur||'#000000', emissiveIntensity:d.lueur?.22:0,
    flatShading:d.forme==='cristal'});
  var corps=new THREE.Mesh(geo,mat); G.add(corps);
  geo.computeBoundingBox(); var haut=geo.boundingBox.max.y;
  if(d.forme==='piques'){
    var pm=new THREE.MeshStandardMaterial({color:d.c2,roughness:.4});
    for(var i=0;i<40;i++){ var u=t3hasard(i)*2-1, a=t3hasard(i+50)*Math.PI*2, s=Math.sqrt(1-u*u);
      var n=new THREE.Vector3(s*Math.cos(a),u*1.05,s*Math.sin(a)).normalize();
      var c=new THREE.Mesh(new THREE.ConeGeometry(.07,.22,6),pm); c.position.copy(n.clone().multiplyScalar(1.02));
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n); G.add(c); }
  }
  if(d.anneau){
    var an=new THREE.Mesh(new THREE.TorusGeometry(1.32,.035,10,80),new THREE.MeshStandardMaterial({color:d.anneau,emissive:d.anneau,emissiveIntensity:.9,metalness:.4,roughness:.3}));
    an.rotation.x=Math.PI/2.4; G.add(an); G.userData.anneau=an;
  }
  if(d.tige&&d.tige!=='aucune') G.add(fruitTige(d,haut));
  G.userData.corps=corps;
  return G;
}
function fruitScene(d){
  var S=new THREE.Scene();
  S.add(new THREE.HemisphereLight('#FFFFFF','#30304a',1.0));
  var dl=new THREE.DirectionalLight('#FFFFFF',2.0); dl.position.set(-2,3,4); S.add(dl);
  var rl=new THREE.DirectionalLight(d.lueur||'#9FB8FF',1.2); rl.position.set(3,-1,-3); S.add(rl);
  if(d.lueur){ var pl=new THREE.PointLight(d.lueur,2.2,6); pl.position.set(0,0,0); S.add(pl); }
  var f=fruitMesh(d); S.add(f);
  return {scene:S,fruit:f};
}

/* ---------- vignettes : un seul moteur, une image par fruit ---------- */
var FRUIT_IMG={}, fruitMoteur=null;
function fruitVignette(fr){
  if(FRUIT_IMG[fr.cle]) return FRUIT_IMG[fr.cle];
  if(!t3pret()) return null;
  try{
    if(!fruitMoteur){
      var cv=document.createElement('canvas'); cv.width=cv.height=240;
      fruitMoteur={r:new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true}),cv:cv,
        cam:new THREE.PerspectiveCamera(30,1,.1,20)};
      fruitMoteur.r.setSize(240,240,false); fruitMoteur.r.outputColorSpace=THREE.SRGBColorSpace;
      fruitMoteur.r.toneMapping=THREE.ACESFilmicToneMapping;
    }
    var sc=fruitScene(fr.d), M=fruitMoteur;
    sc.fruit.rotation.set(.15,-.5,0);
    M.cam.position.set(0,.5,5.4); M.cam.lookAt(0,.12,0);
    M.r.setClearColor(0,0); M.r.render(sc.scene,M.cam);
    FRUIT_IMG[fr.cle]=M.cv.toDataURL('image/png');
    sc.scene.traverse(function(o){ if(o.geometry) o.geometry.dispose(); if(o.material){ if(o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  }catch(e){ return null; }
  return FRUIT_IMG[fr.cle];
}
/* calcule les vignettes manquantes petit à petit, sans bloquer l'écran */
function vignettesFruits(fin){
  if(!t3pret()) return;
  var manque=FRUITS.filter(function(f){ return !FRUIT_IMG[f.cle]&&!n3FruitPhoto(f.cle); });
  if(!manque.length) return;
  (function pas(i){
    if(i>=manque.length){ if(fin) fin(); return; }
    fruitVignette(manque[i]);
    var img=document.querySelector('[data-fruit-img="'+manque[i].cle+'"]');
    if(img){ img.src=FRUIT_IMG[manque[i].cle]; img.classList.add('pret'); }
    setTimeout(function(){ pas(i+1); },16);
  })(0);
}
/* ---------- la vue 3D qui tourne ---------- */
var FRUIT_VUE=null;
function monterFruit3D(){
  var boite=document.getElementById('fruitvue');
  if(!boite||!t3pret()) return;
  if(n3VueFruit()){ if(FRUIT_VUE){ t3detruire(FRUIT_VUE); FRUIT_VUE=null; } return; }
  var cle=boite.getAttribute('data-fruit');
  if(FRUIT_VUE&&!FRUIT_VUE.fini&&FRUIT_VUE.cle===cle&&boite.contains(FRUIT_VUE.canvas)) return;
  if(FRUIT_VUE) t3detruire(FRUIT_VUE);
  var fr=fruitDe(cle); if(!fr) return;
  var canvas=document.createElement('canvas'); canvas.className='fruit3d'; boite.innerHTML=''; boite.appendChild(canvas);
  var s=fruitScene(fr.d);
  var sc={canvas:canvas,cle:cle,r:t3rendu(canvas,{alpha:true}),scene:s.scene,cam:new THREE.PerspectiveCamera(30,1,.1,20)};
  var socle=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.25,.12,48),new THREE.MeshStandardMaterial({color:'#20152e',metalness:.5,roughness:.4}));
  socle.position.y=-1.55; s.scene.add(socle);
  var halo=new THREE.Mesh(new THREE.TorusGeometry(1.15,.02,8,64),new THREE.MeshStandardMaterial({color:fr.d.lueur||fr.d.c1,emissive:fr.d.lueur||fr.d.c1,emissiveIntensity:1.2}));
  halo.rotation.x=Math.PI/2; halo.position.y=-1.48; s.scene.add(halo);
  var glisse=null, vitesse=.6, ang=0;
  canvas.addEventListener('pointerdown',function(e){ glisse=e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove',function(e){ if(glisse===null) return; ang+=(e.clientX-glisse)*.012; glisse=e.clientX; });
  canvas.addEventListener('pointerup',function(){ glisse=null; });
  sc.maj=function(dt,t){
    var w=canvas.clientWidth||260, h=canvas.clientHeight||260; t3taille(sc,w,h);
    sc.cam.position.set(0,.55,6.4); sc.cam.lookAt(0,-.35,0);
    if(glisse===null&&!t3ralenti()) ang+=dt*vitesse;
    s.fruit.rotation.y=ang; s.fruit.position.y=Math.sin(t*1.6)*.08;
    if(s.fruit.userData.anneau) s.fruit.userData.anneau.rotation.z=t*.8;
  };
  FRUIT_VUE=sc; t3boucle(sc);
}
