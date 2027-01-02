// === [AHO_SKINNED_RENDERER_START] ===
/* js/render-outfit-v2.js — dependensi renderer dipasang satu kali, tanpa DOM.
   Nama nilai slot tetap sama untuk kedua kerangka. Preset hanya data. */
(function(A){
'use strict';
const slots={
 hair:['botak','andre','yaya','aryasena','akane','emperor','genderuwo'],headgear:['none','crown','flower','akane_ears','emperor_earpiece'],
 neckwear:['none','cowl','aryasena_scarf','akane_ribbon','emperor_collar'],
 torsoTop:['none','tank','andre_coat','yaya_top','aryasena_vest','akane_dress','emperor_armor','genderuwo_fur'],
 outerBack:['none','gold_cape','pink_wings','aryasena_cloak','akane_bow'],
 bottom:['none','shorts','andre_tails','yaya_skirt','aryasena_tails','akane_skirt','emperor_fins'],
 arms:['none','gear','andre','yaya','aryasena','akane','emperor','genderuwo'],legs:['none','gear','andre','yaya','aryasena','akane','emperor','genderuwo'],
 weapon:['none','star_staff','scythe','cyan_sword','crescent_staff']
};
const keys=Object.keys(slots);
function outfit(hair,headgear,neckwear,torsoTop,outerBack,bottom,arms,legs,weapon,rig=null){
 return {hair,headgear,neckwear,torsoTop,outerBack,bottom,arms,legs,weapon,rig,flight:{enabled:false}};
}
const presets={
 polos:outfit('botak','none','none','none','none','none','none','none','none'),
 gear:outfit('botak','none','none','tank','none','shorts','gear','gear','none'),
 andre:outfit('andre','crown','cowl','andre_coat','gold_cape','andre_tails','andre','andre','star_staff'),
 yaya:outfit('yaya','flower','none','yaya_top','pink_wings','yaya_skirt','yaya','yaya','scythe'),
 aryasena:outfit('aryasena','none','aryasena_scarf','aryasena_vest','aryasena_cloak','aryasena_tails','aryasena','aryasena','cyan_sword'),
 akane:outfit('akane','akane_ears','akane_ribbon','akane_dress','akane_bow','akane_skirt','akane','akane','crescent_staff'),
 emperor:outfit('emperor','emperor_earpiece','emperor_collar','emperor_armor','none','emperor_fins','emperor','emperor','none'),
 genderuwo:outfit('genderuwo','none','none','genderuwo_fur','none','none','genderuwo','genderuwo','none','beast')
};
presets.andre.flight={enabled:true,height:34,bobAmp:5,bobSpeed:3.4,aura:'ring',accent:'#F9C251'};
presets.emperor.flight={enabled:false,height:34,bobAmp:4.5,bobSpeed:3.2,aura:'ring',accent:'#58D8F8'};
presets.genderuwo.flight={enabled:false,height:30,bobAmp:4,bobSpeed:2.8,aura:'ring',accent:'#F44336'};
// ID tombol pendek. ID bagian lengkap juga diterima dari SkeletonV2.
// Nilai eksplisit "none" mengalahkan limbs. Konfigurasi pemanggil tidak diubah.
function partId(id,arm){
 switch(id){
  case 'gear':case 'gear_set':return 'gear_set';
  case 'andre':case 'andre_set':return 'andre_set';
  case 'yaya':case 'yaya_set':return 'yaya_set';
  case 'aryasena':case 'aryasena_set':return 'aryasena_set';
  case 'emperor':case 'emperor_set':return 'emperor_set';
  case 'genderuwo':case 'genderuwo_set':return 'genderuwo_set';
  case 'akane':case 'akane_set':return arm?'akane_arms':'akane_legs';
  case 'akane_arms':return arm?id:'none';
  case 'akane_legs':return arm?'none':id;
  default:return 'none';
 }
}
function armId(cfg){return partId(cfg.arms??cfg.limbs,true)}
function legId(cfg){return partId(cfg.legs??cfg.limbs,false)}
function gloved(cfg){const a=armId(cfg);return a!=='none'&&a!=='akane_arms'&&a!=='genderuwo_set'}
function rigId(cfg){
 if(!cfg)return null;
 if(cfg.rig)return cfg.rig;
 const a=armId(cfg),l=legId(cfg);
 return cfg.torsoTop==='genderuwo_fur'||a==='genderuwo_set'||l==='genderuwo_set'?'beast':null;
}
const partChoices=['none','Tanpa','gear','Gear','andre','Andre','yaya','Yaya','aryasena','Aryasena','akane','Akane','emperor','Emperor','genderuwo','Genderuwo'];
const additions={
 preset:['aryasena','Aryasena','akane','Akane','emperor','Emperor','genderuwo','Genderuwo'],hair:['aryasena','Aryasena','akane','Akane','emperor','Emperor','genderuwo','Genderuwo'],
 headgear:['akane_ears','Telinga','emperor_earpiece','Earpiece'],neckwear:['aryasena_scarf','Syal','akane_ribbon','Pita','emperor_collar','Kerah'],
 torsoTop:['aryasena_vest','Rompi','akane_dress','Gaun','emperor_armor','Armor','genderuwo_fur','Bulu'],
 outerBack:['aryasena_cloak','Jubah es','akane_bow','Pita'],
 bottom:['aryasena_tails','Ekor es','akane_skirt','Akane','emperor_fins','Hip Fin'],
 arms:partChoices,legs:partChoices,weapon:['none','Tanpa','star_staff','Star','scythe','Scythe','cyan_sword','Sword','crescent_staff','Moon']
};
const winter={plum:'#1E1722',crimson:'#9E1228',blush:'#DF465F',fur:'#F0D9D2',gold:'#EEA854',lilac:'#917794'};
const earHeight=new Float32Array([695,678,538,749,716,276,679,975,756,685]);
const earWidth=new Float32Array([475,518,530,814,716,975,810,1020,540,855]);
const ribbonWidth=new Float32Array([580,652,740,811,795,895,822,1020,628,940]);
const emperor={suit:'#171C2A',shadow:'#535D70',silver:'#DCE4EE',hi:'#F6F8FF',cyan:'#58D8F8',blue:'#168BB9'};
const finHeight=new Float32Array([625,605,480,640,685,305,650,910,705,625]);
const finWidth=new Float32Array([510,540,565,690,710,825,805,860,575,850]);
const gdr={dark:'#1E1524',mid:'#46384B',hi:'#6E596F',skin:'#87685E',eye:'#F44336',claw:'#F2E7C7'};
const gdrHeight=new Float32Array([740,720,600,760,880,390,780,1060,820,740]);
const gdrWidth=new Float32Array([680,700,740,860,920,1020,960,980,740,980]);
function fitHeight(set,id){
 return Math.max(set.headgear==='akane_ears'?earHeight[id]:0,set.bottom==='emperor_fins'||set.hair==='emperor'?finHeight[id]:0,rigId(set)==='beast'?gdrHeight[id]:0);
}
function fitWidth(set,id){
 return Math.max(set.headgear==='akane_ears'?earWidth[id]:0,set.outerBack==='akane_bow'||set.hair==='akane'?ribbonWidth[id]:0,set.bottom==='emperor_fins'?finWidth[id]:0,rigId(set)==='beast'?gdrWidth[id]:0);
}
const frost={navy:'#1A1F2E',ice:'#F5F7FF',gold:'#F6C94E',cyan:'#4FD7FF',teal:'#0E8AA7',steel:'#8A92A8'};
function install(api){
 const {elastic,mesh,skin,panel,patch,contour,lineEdge,paint,fill,line,disc,curve,shape,oval,
        M,B,Q,L,tube,foot,fist,frame,poseXY,mat,workXY,bodies,RED,BLUE,SOLID,END,hem,cuff,boot,LIMB_PROFILE,RIGS,TORSO_MESH}=api;
 const F=Float32Array,PI=Math.PI,TAU=2*PI,sin=Math.sin,cos=Math.cos,atan2=Math.atan2;
 const gold='#F9C251',cream='#F5EFE8',coat='#2D292F',ink='#191621',brass='#a76121',light='#ffef9c';
 const rose='#ee5188',berry='#8e254c',wine='#4f1838',pink='#ffabc7',snow='#fff9f7';
 const near='#0b0d14',far='#222836';
 const dark=[paint(coat,'#1e1b26',ink,'#524958'),paint('#23212e','#171522','#110f1a','#40384c')];
 const leather=[paint('#3b3440','#251f30','#15131f',gold),paint('#282536','#191726','#12111b','#c18433')];
 const maroon=[paint('#9e2854','#64163c','#39152e','#ffabc8'),paint('#6f2146','#481936','#2b1327','#cc668c')];
 const shorts=[paint('#3a263c','#251a2d','#221727','#56314a'),paint('#271c32','#1b1526','#17131d','#462947')];
 const {navy,ice,gold:trimGold,cyan,teal,steel}=frost;
 const midnight='#101522',pale='#c7cfe3',sunlit='#fff5b1',ochre='#ac6d2a';
 const trousers=[paint(ice,'#b6bfd8','#28334c',steel),paint('#acb9d2','#73819e','#1a2439','#52607f')];
 const armour=[paint('#252e44','#131929','#101421',trimGold),paint('#1c2233','#101421','#101421','#bb9351')];
 const shell=new F(128),folds=new F(12);
 // Tepi kain yang bersentuhan dengan lantai saat karakter telentang.
 function compressed(src){
  const m=new F(src);
  for(let i=0;i<m.length;i+=6)if(m[i]<-48)m[i]=-48;
  return m;
 }
 let c,model,female,solid,style,cfg,wave,lag,flap,motion,swish,down,floor,glow,rig;
 let roll=0,airLag=0,gripping=false,airborne=false,arms='none',legs='none',armedSlot=false,draft=0;
 function makePanels(girl){
  const d=bodies[girl?1:0],m=d.core;
  // Panel tepi memakai vertex dan bobot yang sama dengan tubuh.
  const shell=new F(d.tank);
  for(let i=0;i<shell.length;i+=6)shell[i]+=Math.sign(shell[i])*1.45;
  const front=panel(m,20,29,3.2,girl?[22,-144,37,-117,32,-98,21,-68,19,-47]:[29,-149,38,-124,32,-94,24,-72,24,-46]);
  // Geser batas dalam panel dan lis bersama-sama. Bobot bind tidak berubah.
  for(let k=60;k<front.length;k+=6)front[k]+=front[k+1]<-90?4.3:2.35;
  const yoke=panel(m,3,9,3.2,girl?[-15,-46,-13,-75,-22,-105,-11,-139,-14,-157]:[-19,-46,-22,-76,-28,-102,-18,-137,-22,-160]);
  const emblemX=girl?36:33,emblemY=girl?-116:-122;
  return {
   shell,front,yoke,flatTop:compressed(shell),flatBack:compressed(yoke),
   flatHip:compressed(d.pants),flatShade:compressed(d.briefShade),
   ivory:mesh(girl?[-20,-154,-7,-150,6,-139,12,-120,11,-101,1,-72,0,-47,-20,-47,-18,-70,-25,-100,-28,-137]:
      [-27,-158,-11,-151,3,-140,8,-118,9,-97,1,-73,0,-46,-24,-46,-23,-68,-29,-94,-34,-132]),
   piping:mesh(girl?[-9,-155,11,-135,15,-112,12,-91,5,-64,5,-46,1,-46,0,-62,8,-91,11,-110,7,-133,-14,-152]:
        [-11,-153,6,-138,12,-113,12,-95,5,-63,5,-46,1,-46,-1,-63,8,-96,8,-113,2,-136,-15,-153]),
   rightGold:mesh(girl?[15,-155,29,-141,39,-121,39,-105,29,-84,22,-58,21,-47,17,-47,18,-64,25,-85,34,-107,35,-118,25,-141]:
                         [21,-159,34,-139,39,-119,36,-100,29,-80,26,-47,22,-47,24,-79,32,-100,35,-120,30,-137,17,-156]),
   bib:mesh(girl?[-14,-159,16,-162,31,-146,39,-132,29,-136,13,-141,-6,-131,-20,-131]:
                   [-22,-162,18,-167,32,-154,43,-139,32,-141,14,-146,-8,-135,-28,-135]),
   seam:mesh(girl?[-35,-128,-21,-139,4,-142,29,-137,40,-139,45,-133,29,-131,4,-136,-19,-133,-34,-121]:
                  [-43,-131,-23,-143,6,-149,27,-145,40,-151,45,-145,31,-139,6,-143,-21,-136,-42,-124]),
   side:mesh(girl?[-34,-139,-16,-140,-10,-126,-18,-111,-9,-80,-1,-70,-13,-67,-3,-54,-17,-45,-27,-52,-28,-79,-36,-109]:
                  [-44,-144,-20,-144,-17,-125,-27,-104,-17,-83,-4,-72,-17,-68,-9,-55,-27,-46,-33,-53,-36,-86,-44,-114]),
   shine:mesh(girl?[1,-110,10,-101,22,-97,39,-97,28,-92,17,-90,6,-97]:[1,-117,12,-109,28,-105,48,-106,39,-101,22,-100,10,-105]),
   star:starMesh(emblemX,emblemY,girl?14:13,17),
   crest:starMesh(girl?21:19,girl?-114:-116,11.9,17.7),
   collar:mesh([-38,-184,-24,-189,6,-187,30,-182,38,-178,31,-165,35,-160,28,-150,13,-145,-17,-150,-35,-162,-32,-170]),
   rim:mesh([-38,-184,-24,-189,6,-187,35,-182,39,-177,33,-176,5,-183,-22,-184,-34,-180]),
   scarfFold:mesh([-34,-174,-13,-165,13,-161,31,-168,21,-157,4,-157,-18,-164,-9,-155,24,-152,1,-148,-26,-156]),
   waist:mesh(girl?[-30,-56,-37,-39,-6,-35,27,-35,39,-38,33,-53,9,-50]:[-35,-55,-42,-39,-14,-35,25,-35,43,-38,40,-54,13,-51]),
   streak:mesh(girl?[-31,-53,-33,-49,24,-45,35,-47,34,-50,11,-48]:[-36,-53,-37,-49,27,-45,40,-48,39,-51,13,-49])
  };
 }
 function starMesh(x,y,w,h){
  return mesh([x,y-h,x+w*.30,y-h*.29,x+w,y,x+w*.28,y+h*.24,x,y+h,x-w*.28,y+h*.24,x-w,y,x-w*.28,y-h*.27]);
 }
 const cloth=[makePanels(false),makePanels(true)];
 const fit=cloth[1];
 elastic(fit.shell,12);elastic(fit.flatTop,12);elastic(fit.front,3);
 elastic(fit.shine,-1);elastic(fit.star,-1);elastic(fit.rightGold,-1);
 for(let i=0;i<2;i++){
  const r=cloth[i],trim=r.rightGold;
  for(let k=0;k<trim.length;k+=6)trim[k]+=trim[k+1]<-90?4.3:2.35;
  for(let k=0;k<r.ivory.length;k+=6)if(r.ivory[k]<-16)r.ivory[k]+=3;
 }
 // Aryasena. Ikatan rambut mengikuti tengkuk, dengan ayunan tersendiri.
 function lowTail(){
  const theta=atan2(mat[17],mat[16]);
  c.save();c.translate(poseXY[10],poseXY[11]);c.rotate(theta);
  if(female){c.translate(0,5);c.scale(.954,1)}
  c.translate(down?-29:-36,-8);
  c.rotate((down?2.896:.035)+.13*lag+.045*flap-.21*motion-.52*airLag+.79*draft);
  M(5,1);Q(-8,-15,-32,3);Q(-19,-1,-14,1);
  B(-44,3,-58,29,-56,54);Q(-53,41,-44,35);
  Q(-49,50,-38,71);Q(-40,57,-32,49);
  Q(-32,57,-26,62);Q(-28,49,-16,38);
  Q(-7,27,-8,18);Q(-5,21,-9,31);Q(4,21,5,1);
  shape(solid?far:navy,solid?null:midnight,2.1);
  if(!solid){
   M(1,2);Q(-31,2,-46,33);L(-36,26);Q(-44,41,-39,54);Q(-39,35,-23,24);
   Q(-13,18,1,2);shape('#333d56');
   M(-5,3);Q(-32,5,-43,29);Q(-29,11,-5,3);shape('#596480');
   M(-16,23);Q(-23,29,-31,45);Q(-17,36,-16,23);shape('#101521');
   M(-1,-8);L(9,1);L(-1,13);L(-11,2);shape(teal,midnight,1.5);
   M(-6,-4);L(5,7);line(trimGold,2.2);
  }
  c.restore();
 }
 function iceHair(){
  // Poni terbelah, pelipis dan beberapa bidang cahaya dingin.
  M(-6,-6);Q(-16,2,-25,4);L(-20,-3);Q(-35,6,-45,2);L(-37,-4);
  Q(-50,-4,-57,-17);Q(-49,-12,-42,-15);Q(-54,-21,-56,-31);
  Q(-51,-26,-47,-27);Q(-53,-43,-39,-62);L(-50,-54);
  B(-43,-68,-17,-85,4,-79);Q(-7,-85,-22,-82);
  Q(-9,-90,14,-82);Q(25,-79,28,-72);
  Q(36,-82,31,-92);Q(45,-80,32,-69);
  B(47,-68,50,-47,61,-47);Q(53,-43,46,-49);
  Q(57,-31,49,-18);Q(48,-28,43,-32);
  Q(45,-25,38,-18);Q(39,-30,34,-40);
  Q(32,-32,25,-24);L(26,-35);Q(17,-26,6,-23);
  Q(13,-30,14,-37);Q(4,-27,1,-16);L(0,-22);
  Q(-6,-13,-4,-4);L(-9,-12);Q(-12,-8,-6,-6);
  shape(solid?near:navy,solid?null:'#0a101e',2.15);
  if(solid)return;
  M(-50,-51);Q(-26,-81,7,-76);Q(14,-77,26,-70);
  Q(3,-72,-12,-55);L(-8,-62);Q(-24,-49,-39,-47);L(-32,-54);
  Q(-37,-56,-50,-51);shape('#35405a');
  M(26,-70);Q(0,-61,-4,-44);L(4,-49);L(0,-42);
  Q(11,-45,20,-55);L(17,-47);Q(26,-53,26,-70);shape('#313a53');
  M(28,-69);Q(28,-54,34,-48);L(35,-54);Q(40,-45,47,-44);
  Q(44,-62,28,-69);shape('#36405a');
  M(-44,-40);Q(-25,-38,-8,-53);Q(-10,-46,-23,-34);L(-18,-35);
  Q(-34,-24,-48,-29);Q(-32,-30,-28,-37);shape('#28344b');
  M(-45,-23);Q(-31,-18,-10,-35);Q(-22,-19,-32,-17);L(-22,-17);
  L(-39,-4);L(-35,-13);Q(-47,-13,-45,-23);shape(midnight);
  M(-5,-15);Q(1,-36,21,-52);Q(9,-35,-5,-15);shape('#101626');
  M(11,-33);Q(27,-44,29,-59);Q(31,-43,11,-33);shape('#0c1323');
  M(-34,-63);Q(-17,-77,8,-75);L(-8,-72);L(-5,-70);Q(-18,-72,-34,-63);shape('#64708a');
  M(-6,-52);L(6,-59);L(3,-55);L(15,-61);L(7,-52);L(6,-55);shape('#505c77');
  M(32,-65);L(42,-55);L(37,-57);L(36,-53);shape('#596681');
  M(-52,-20);Q(-48,-17,-42,-17);M2(-46,-40,-42,-49);line('#7888a1',1.14);
  M(24,-74);Q(17,-82,4,-83);M2(-25,-74,-36,-68);line('#8290ab',1.35);
 }

 // Rompi disalin dari kontur tank. Verteks tepi atas tetap memakai bobot
 // kulit yang sama, sedangkan tepi bawah berhenti tepat di atas sabuk.
 function icePattern(girl){
  const d=bodies[girl?1:0],vest=new F(d.tank);
  const waist=mesh(girl?[-24,-65,-18,-62,9,-69,28,-62]:[-34,-65,-19,-62,10,-69,39,-62]);
  vest.set(waist,6*6);
  const flat=compressed(vest);
  const chest=mesh(girl?[-32,-142,-10,-131,18,-111,48,-128,45,-117,20,-94,2,-102,-22,-120]:
      [-37,-145,-12,-138,17,-116,45,-133,43,-121,19,-99,2,-106,-27,-125]);
  const cross=mesh(girl?[4,-154,21,-138,41,-132,52,-121,44,-117,22,-124,2,-141]:
      [3,-156,24,-145,44,-137,49,-126,39,-123,20,-130,0,-143]);
  const side=mesh(girl?[-33,-139,-17,-124,-4,-96,-8,-72,-21,-66,-26,-89]:
      [-43,-139,-23,-124,-7,-97,-13,-70,-31,-66,-39,-94]);
  const accent=mesh(girl?[-24,-133,8,-116,43,-99,31,-95,8,-103,-20,-122]:
      [-31,-135,9,-120,42,-109,33,-103,6,-109,-21,-122]);
  const edge=mesh(girl?[34,-146,39,-141,55,-120,57,-107,48,-97,32,-89,26,-63,
     24,-68,29,-91,46,-100,53,-108,51,-120,36,-140]:[33,-150,39,-148,50,-129,52,-114,47,-107,39,-95,35,-65,
     32,-68,35,-96,44,-110,48,-116,46,-129,34,-145]);
  if(girl){
   elastic(vest,12);elastic(flat,12);elastic(chest,-1);elastic(cross,-1);elastic(accent,-1);elastic(edge,-1);
  }
  return {vest,flat,chest,cross,accent,side,edge};
 }
 const fittings=[icePattern(false),icePattern(true)];
 const collarHigh=mesh([-32,-171,-30,-197,-8,-192,20,-187,34,-183,31,-159,4,-153]);
 const scarfBody=mesh([-45,-151,-42,-171,-25,-183,-6,-182,8,-175,37,-170,45,-159,41,-147,33,-133,
   17,-129,-16,-144,-28,-151,-47,-141]);
 const scarfShade=mesh([-43,-154,-31,-170,-14,-173,11,-158,28,-156,42,-160,27,-150,9,-153,
   -3,-155,20,-140,37,-145,30,-132,13,-133,-20,-149,-34,-157]);
 const scarfRidge=mesh([-35,-164,-30,-179,-11,-182,8,-172,36,-168,39,-163,15,-165,-12,-174,-22,-175]);
 const mantleEdge=mesh([-40,-154,-28,-163,-12,-160,10,-143,29,-136,36,-140,32,-133,22,-133,-12,-150,-29,-157]);
 const seal=mesh([-20,-163]);
 const beltMid=mesh([-30,-53,-34,-41,-12,-38,22,-38,34,-41,31,-51,10,-49,-10,-50]);
 function iceVest(){
  const d=fittings[female?1:0],base=down?d.flat:d.vest;
  patch(base,solid?near:navy);
  if(solid)return;
  patch(d.side,'#323e55');patch(d.cross,teal);patch(d.chest,ice,midnight,1.55);
  patch(d.accent,'#147891');patch(d.edge,trimGold);
  skin(d.accent,shell);
  M(shell[0],shell[1]);Q(shell[2],shell[3],shell[4],shell[5]);line(trimGold,2.1);
  const n=skin(base,shell);
  M(shell[10],shell[11]);sweepLine(shell,5*2,10*2);line(trimGold,4);
  lineEdge(shell,n,midnight,2.05);
 }
 function iceScarf(){
  patch(collarHigh,solid?near:navy,solid?null:midnight,2);
  if(!solid){
   skin(collarHigh,shell);
   M(shell[0],shell[1]);sweepLine(shell,0,8);line(trimGold,2.15);
  }
  patch(scarfBody,solid?near:ice,solid?null:midnight,2.15);
  if(solid)return;
  patch(scarfShade,steel);patch(scarfRidge,pale);patch(mantleEdge,trimGold);
  skin(scarfShade,shell);M(shell[4],shell[5]);Q(shell[6],shell[7],shell[8],shell[9]);line('#5a6784',1.75);
 }
 function iceBrooch(){
  if(cfg.neckwear!=='aryasena_scarf'||solid)return;
  skin(seal,shell);
  c.save();c.translate(shell[0],shell[1]);c.rotate(atan2(mat[13],mat[12])-.22);
  M(-17,7);L(-9,-5);Q(8,-10,17,-5);L(13,2);L(-3,6);L(-18,14);shape(teal,midnight,1.25);
  diamond(0,0,14,10,trimGold,cyan,sunlit,ochre);
  c.restore();
 }
 // Dua belahan jubah berbagi titik tambat dan batas lantai dalam koordinat dunia.
 function iceCloak(){
  const x=poseXY[6]-mat[12]*19,y=poseXY[7]-mat[13]*19-5;
  capeLimit=floor-y-4.3;
  const theta=roll-.43*airLag+.91*draft;
  capeCos=cos(theta);capeSin=sin(theta);
  capeStretch=down?1:Math.min(1,Math.max(0,capeLimit)/307);
  c.save();c.translate(x,y);
  if(down){
   capeM(-14,-16);capeQ(-97,-32,-158,8);capeB(-100,21,69,48,218,34);
   capeL(188,18);capeL(255,21);capeQ(162,-17,-14,-16);shape(solid?far:navy,solid?null:midnight,2);
   if(!solid){
    capeM(-152,7);capeQ(-77,-18,-11,-14);capeQ(133,-9,243,18);
    capeL(166,14);capeL(194,29);capeQ(-3,29,-152,7);shape(pale);
    capeM(5,16);capeQ(70,25,184,25);capeL(164,14);line(trimGold,2.2);
   }
  }else{
   const trail=23*swish-20*motion-26*(1-capeStretch),tip=-190+trail,slit=-96+.61*trail,short=-53+.4*trail;
   // Lapisan gelap dan sisi dalam.
   capeM(-15,-7);capeB(-42,73,-36,181,slit-42,266);
   capeQ(short,238,short+33,287);capeL(32,232);capeB(-4,122,45,44,10,-8);
   shape(solid?far:navy,solid?null:midnight,2.3);
   if(!solid){
    capeM(9,1);capeQ(-24,195,slit-37,259);capeQ(short,233,short+33,281);
    capeQ(short+17,227,9,1);shape(teal);
   }
   capeM(13,-6);capeB(-60,5,-64,171,tip,291);
   capeQ(tip+43,260,slit-17,304);capeL(slit+7,223);
   capeL(short+24,270);capeQ(5,227,30,225);capeQ(-7,165,13,-6);
   shape(solid?far:ice,solid?null:midnight,2.55);
   if(!solid){
    capeM(7,1);capeB(-34,55,-56,179,tip+8,284);capeQ(tip+44,257,slit-18,298);
    capeQ(-60,149,7,1);shape(pale);
    capeM(-2,17);capeB(-58,70,-75,179,tip+5,283);
    capeQ(tip+20,269,tip+43,267);capeQ(-46,150,-2,17);shape(steel);
    capeM(5,8);capeQ(-19,135,slit+7,223);capeL(short+24,267);
    capeQ(-9,233,25,224);capeQ(-9,143,5,8);shape('#a5b1ce');
    capeM(7,14);capeQ(-38,144,slit-16,298);capeL(slit+7,223);capeQ(-27,138,7,14);shape('#dbe3f6');
    capeM(10,-3);capeQ(-44,39,-60,124);capeL(-24,76);capeL(-16,95);capeQ(3,35,10,-3);shape(navy);
    capeM(9,-3);capeQ(-35,38,-55,112);capeL(-15,56);capeL(-13,75);capeQ(3,27,9,-3);shape(teal);
    capeM(tip+8,280);capeQ(tip+46,254,slit-20,295);capeL(slit+5,212);capeL(short+25,259);
    capeQ(-2,222,24,221);line(trimGold,3.3);
    capeM(slit-15,274);capeL(slit-28,226);capeL(slit+9,158);capeL(slit+1,220);
    capeL(slit-15,274);line(ochre,3.6);line(trimGold,2.25);
    capeM(slit-15,248);capeL(slit-18,225);capeL(slit,194);capeL(slit-6,218);shape(trimGold);
    capeM(tip+46,263);capeL(slit-29,238);capeL(slit-19,272);line(trimGold,2.2);
   }
  }
  c.restore();
 }
 // Panel pinggang mengikuti sudut paha dalam basis pelvis.
 function iceTails(back){
  const a=mat[0],b=mat[1],dx=poseXY[30]-poseXY[28],dy=poseXY[31]-poseXY[29];
  const fx=poseXY[14]-poseXY[12],fy=poseXY[15]-poseXY[13];
  const lift=Math.max(-.65,Math.min(1.45,atan2(dx*a+dy*b,dy*a-dx*b)));
  const spread=Math.max(0,Math.min(1.3,atan2(fx*a+fy*b,fy*a-fx*b)));
  const drift=.06*lag-.084*motion;
  c.save();lockPelvis();
  if(back){
   c.translate(-18,-39);c.rotate(down?-.048:.67+.16*spread-drift);
   M(-19,0);L(31,0);Q(36,83,5,166);L(-11,139);L(-28,148);Q(-7,98,-19,0);
   shape(solid?far:navy,solid?null:midnight,2.1);
   if(!solid){
    M(-17,3);Q(5,59,-21,136);L(1,122);L(7,151);Q(27,61,22,4);shape(teal);
    M(17,13);Q(32,87,5,159);L(-11,134);L(-24,142);line(trimGold,2.4);
   }
  }else{
   for(let i=0;i<2;i++){
    const front=i===1,h=front?111:154,ww=front?14:22;
    c.save();c.translate(front?21:-15,-43);
    c.rotate(down?(front?-.095:.015):front?-.42-.54*spread-.49*Math.max(0,lift)-drift:.43-.54*lift+.11*spread-drift);
    M(-ww+2,-1);L(ww-2,0);Q(ww+3,h*.44,ww-3,h-18);
    L(-ww+1,h);Q(-ww+4,h*.63,-ww+2,-1);
    shape(solid?near:ice,solid?null:midnight,2.1);
    if(!solid){
     M(-ww+3,1);Q(-ww+14,h*.44,-ww+8,h-8);L(-ww+2,h-2);Q(-ww+5,h*.64,-ww+3,1);shape(steel);
     M(ww-3,0);Q(ww-14,h*.5,-ww+7,h-7);L(ww-5,h-19);Q(ww+2,h*.49,ww-3,0);shape(pale);
     M(-ww+6,h-7);L(ww-6,h-22);Q(ww,h*.45,ww-6,1);line(trimGold,3.3);
     M(-ww+8,h-28);L(ww-7,h-52);L(ww-8,h-27);line('#be8d3c',1.9);
     M(-ww+8,h-28);L(-ww+8,h-8);L(-ww+14,h-29);shape(trimGold);
    }
    c.restore();
   }
  }
  c.restore();
  if(back)return;
  patch(rig.waist,solid?near:trimGold,solid?null:midnight,2.1);
  if(solid)return;
  patch(beltMid,teal);patch(rig.streak,'#72cbdc');
  skin(rig.waist,shell);
  const x=shell[6]*.75+shell[4]*.25,y=(shell[7]+shell[11])*.5;
  c.save();c.translate(x,y);c.rotate(atan2(mat[5],mat[4]));
  diamond(0,-.5,14,13,trimGold,cyan,sunlit,ochre);c.restore();
 }

 function localAxis(j){
  c.translate(poseXY[j],poseXY[j+1]);
  c.rotate(atan2(poseXY[j]-poseXY[j+2],poseXY[j+3]-poseXY[j+1]));
 }
 function armRunes(j,i){
  const bright=i?'#32afce':cyan,flash=i?'#b6deed':ice;
  c.save();localAxis(j);
  if(female)c.scale(.77,.95);
  M(-17,5);L(-2,23);L(-5,35);L(-8,22);L(-18,14);shape(bright);
  M(-16,7);L(-4,22);L(-6,20);shape(flash);
  M(17,1);L(14,16);L(2,30);L(-1,48);L(-3,28);L(9,14);shape(bright);
  M(14,10);L(12,16);L(1,29);L(2,25);shape(flash);
  M(11,26);L(9,41);L(-4,57);L(-7,74);L(-9,55);L(6,39);shape(bright);
  M(7,38);L(6,43);L(-6,57);L(-7,55);shape(flash);
  M(-15,28);L(-8,40);L(-12,55);L(-12,41);shape(bright);
  c.restore();
 }
 function bracer(j,i){
  c.save();localAxis(j+2);
  if(female)c.scale(.79,.944);
  M(-18,24);L(11,24);L(19,10);L(21,31);Q(18,57,12,77);L(-8,79);
  shape(solid?limbColour:i?'#253147':'#37425b',solid?null:midnight,1.85);
  if(!solid){
   M(-16,25);L(5,36);L(17,19);L(11,64);L(-3,77);shape(navy);
   M(18,14);L(16,46);L(8,69);L(12,37);shape(i?steel:'#7384a6');
   M(-19,24);L(5,34);L(19,10);L(18,21);L(6,40);L(-19,29);
   shape(i?'#b48436':trimGold,midnight,1.2);
   M(-12,28);L(5,34);L(15,21);line(i?trimGold:sunlit,1.45);
   M(6,42);L(8,48);L(3,64);L(2,50);shape(i?teal:cyan);
  }
  c.restore();
 }
 function openGlove(j,i,b){
  // Ujung jari tampak di luar lapisan kulit sarung tangan.
  c.save();c.translate(poseXY[j+4],poseXY[j+5]);
  c.rotate(atan2(poseXY[j+5]-poseXY[j+3],poseXY[j+4]-poseXY[j+2]));
  const z=(female?.88:1.03)*1.14;c.scale(z,z);
  M(11,-5);L(23,-7);L(28,-3);L(18,3);L(8,1);shape(i?'#35435c':'#44516a');
  M(9,-5);L(15,1);L(25,-2);line(i?'#bf913a':trimGold,1.55);
  M(27,-10);Q(28,-13,32,-11);L(34,-6);L(29,-4);L(26,-6);shape(b.base,b.ink,1.1);
  M(29,-3.8);L(34,-5);Q(37,-3,35,.6);L(30,1);Q(27,0,29,-3.8);shape(b.base,b.ink,1.1);
  M(28,2);L(35,1);Q(35,6,32,7);L(27,7);Q(26,4,28,2);shape(b.base,b.ink,1.1);
  M(24,8);L(32,7.7);Q(33,11,27,12);L(24,11);shape(b.shade,b.ink,1.1);
  c.restore();
 }
 function trouserSeam(j,i){
  const x=poseXY[j],y=poseXY[j+1],k=poseXY[j+2],l=poseXY[j+3];
  const u=poseXY[j+4],v=poseXY[j+5],a=k-x,b=l-y,f=u-k,g=v-l;
  const col=i?teal:cyan;
  M(x+.035*a+.087*b,y+.035*b-.087*a);
  Q(x+.58*a+.15*b,y+.58*b-.15*a,k-.12*a+.07*b,l-.12*b-.07*a);
  Q(k+.04*(b+g),l-.04*(a+f),k+.1*f+.042*g,l+.1*g-.042*f);
  L(k+.38*f+.03*g,l+.38*g-.03*f);
  L(k+.38*f-.005*g,l+.38*g+.005*f);
  Q(k+.035*b,l-.035*a,k-.115*a+.036*b,l-.115*b-.036*a);
  Q(x+.58*a+.088*b,y+.58*b-.088*a,x+.035*a+.087*b,y+.035*b-.087*a);shape(col);
  c.save();localAxis(j);
  M(-18,114);Q(-8,128,11,131);L(-9,128);L(-19,124);shape(i?'#707e9a':'#a2aec9');
  M(-14,137);L(0,142);L(-9,143);shape(i?'#73819e':steel);
  c.restore();
 }
 function bootTrim(j,i){
  c.save();localAxis(j+2);
  if(female)c.scale(.895,1);
  M(-29,50);L(-4,55);L(18,44);L(19,61);L(6,82);L(-17,78);
  shape(solid?limbColour:navy,solid?null:midnight,1.85);
  if(!solid){
   M(-28,51);L(-3,57);L(17,46);L(14,57);L(-3,63);L(-26,58);shape(i?'#80592b':trimGold);
   M(-24,60);L(1,73);L(17,57);L(13,68);L(2,79);L(-17,74);shape(i?'#175269':teal);
   M(7,82);L(11,75);L(9,117);L(2,129);L(4,98);shape(i?'#394158':'#4c5974');
   M(-17,80);L(-8,84);L(-3,118);L(-8,132);shape(midnight);
   diamond(1,66,7,13,i?ochre:trimGold,i?teal:cyan,i?trimGold:sunlit,ochre);
  }
  c.restore();
 }
 function iceLimbs(j,i,arm,p,b){
  const plate=solid?b:armour[i],white=solid?b:trousers[i];
  const gild=i?'#cc8737':trimGold,glint=i?trimGold:sunlit;
  if(arm){
   tube(p,b,true,0,END,0,i);
   if(!solid)armRunes(j,i);
   if(!i)iceBrooch();
   tube(p,plate,true,cuff,END,2,i);
   bracer(j,i);
   band(p,.909,.95,gild,glint,2.8);
   const armed=!i&&armedSlot;
   if(armed)weapon(true);
   fist(plate,true,i,armed);
   if(!solid)openGlove(j,i,b);
   return;
  }
  tube(p,white,false,0,END,2.1,i);
  if(!solid)trouserSeam(j,i);
  const brief=innerPalette(i);
  if(brief&&brief!==trousers[i])tube(p,solid?b:brief,false,0,hem,3.8,i);
  tube(p,plate,false,cuff,END,3.05,i);
  bootTrim(j,i);
  band(p,.898,.925,gild,glint,3.45);
  foot(j,p,plate,3.05);
  if(!solid){
   const ax=poseXY[j+4],ay=poseXY[j+5],bx=poseXY[j+6],by=poseXY[j+7];
   const tx=poseXY[j+8],ty=poseXY[j+9];
   c.save();c.translate(ax,ay);c.rotate(atan2(by-ay,bx-ax)-atan2(16,38));
   M(-12,18);L(2,18);line(i?ochre:trimGold,2.7);
   M(11,-4);Q(20,3,34,3);L(27,5);Q(17,4,11,-4);shape(i?'#405071':'#5c6b8c');
   c.restore();
   c.save();c.translate(bx,by);c.rotate(atan2(ty-by,tx-bx));
   M(-6,4);Q(12,5,23,4);L(28,3);line(i?ochre:trimGold,2.3);c.restore();
  }
 }

 // Sudut dalam radian, diukur searah jarum jam dari arah atas.
 const offsets=new F([-.11,-.194,-.276,.14,0,-.027,-.052,-.136]);
 const fallback=new F([.24,1.048,1.22,5.33,.51,1.5828,1.65,.96]);
 function setGripPose(o,moon,id){
  const gripDistance=moon?82:44;
  if(!Number.isFinite(o.weaponAngle)&&!A.weaponAngle&&id>=0&&id<8)aim=fallback[id];
  aim+=(moon?moonOffsets[id]:offsets[id])||0;
  if(down&&!Number.isFinite(o.weaponAngle))aim=PI*.5-.018;
  gripping=(id===1||id===2)&&!down&&!airborne;
  if(!gripping)return;
  // IK untuk dua tangan bekerja pada salinan internal sendi dan menjaga
  // panjang kedua ruas. Kepalan jauh ditempatkan di bawah pelindung bilah.
  const q=o.fxWeight===undefined?1:o.fxWeight;
  const dx=poseXY[42]-poseXY[40],dy=poseXY[43]-poseXY[41];
  const z=20*(female?.88:1.03)*(gloved(cfg)?1.14:1);
  const k=z/Math.max(.01,Math.sqrt(dx*dx+dy*dy));
  const a=poseXY[22],b=poseXY[23];
  const x=poseXY[42]+dx*k+gripDistance*sin(aim)-a,y=poseXY[43]+dy*k-gripDistance*cos(aim)-b;
  let u=poseXY[24]-a,v=poseXY[25]-b;
  const l=Math.sqrt(u*u+v*v);
  u=poseXY[26]-poseXY[24];v=poseXY[27]-poseXY[25];
  const r=Math.sqrt(u*u+v*v),hand=r+z,d=x*x+y*y;
  if(d<.01||d>(l+hand)*(l+hand)||d<(l-hand)*(l-hand))return;
  const f=.5+(l*l-hand*hand)/(2*d),w=Math.sqrt(Math.max(0,l*l/d-f*f));
  const ex=f*x-y*w,ey=f*y+x*w;
  const targetU=atan2(ey,ex),targetV=atan2(y-ey,x-ex);
  const startU=atan2(poseXY[25]-b,poseXY[24]-a),startV=atan2(v,u);
  const up=startU+q*atan2(sin(targetU-startU),cos(targetU-startU));
  const fore=startV+q*atan2(sin(targetV-startV),cos(targetV-startV));
  poseXY[24]=a+l*cos(up);poseXY[25]=b+l*sin(up);
  poseXY[26]=poseXY[24]+r*cos(fore);poseXY[27]=poseXY[25]+r*sin(fore);
 }
 function sword(h,glove,z){
  // Gagang tunggal. Semua batas proyeksi mencakup permata dan ujung bilah.
  const sn=Math.abs(sin(aim)),cs=cos(aim);
  const extent=Math.max(-294*cs,11*sn-262*cs,37*sn-83*cs,37*sn-62*cs,
     10*sn+47*cs,60*cs);
  c.save();c.translate(nearHand[0],nearHand[1]);
  if(extent>h-4)c.scale(1,Math.max(.002,(h-4)/extent));
  c.rotate(aim);
  M(-10,-75);L(-8,-261);L(0,-294);L(9,-261);L(11,-75);
  shape(solid?near:ice,solid?null:midnight,2.65);
  if(!solid){
   M(-9,-77);L(-7,-260);L(0,-289);L(-3,-249);L(0,-80);shape(cyan);
   M(-3,-83);L(0,-275);L(5,-255);L(6,-91);L(0,-78);shape(teal);
   M(1,-255);L(7,-256);L(9,-85);L(5,-93);shape(cyan);
   M(-1,-244);L(1,-194);L(.8,-120);L(-2,-95);shape('#bcfaff');
   M(-8,-82);L(0,-104);L(9,-82);L(5,-73);L(-5,-73);shape(trimGold,midnight,1.25);
  }
  M(-8,-72);L(8,-72);L(7,36);L(-7,36);
  shape(solid?near:navy,solid?null:midnight,2.25);
  if(!solid){
   for(let i=0;i<10;i++){
    const y=-63+i*9.4;
    M(-7,y+6);L(7,y);L(7,y+4.8);L(-7,y+10.5);shape(steel);
    M(-6,y+5.8);L(3,y+2);line(pale,1.1);
   }
   M(-8,25);L(8,25);L(9,33);L(-9,33);shape(trimGold,midnight,1.25);
   M(-6,28);L(2,28);line(sunlit,1.5);
  }
  // Pelindung emas meruncing dengan dudukan permata wajik.
  M(-36,-82);L(-28,-84);L(-10,-79);L(0,-93);L(10,-79);L(29,-84);
  L(36,-80);L(15,-67);L(6,-58);L(-6,-58);L(-15,-67);
  shape(solid?near:trimGold,solid?null:midnight,2.3);
  if(!solid){
   M(-33,-81);L(-10,-76);L(-13,-71);shape(sunlit);
   M(33,-80);L(12,-76);L(10,-66);shape(ochre);
   M(-28,-81);L(-17,-78);M2(17,-79,28,-81);line(sunlit,1.5);
   diamond(0,-73,16,22,trimGold,cyan,sunlit,ochre);
   M(0,-84);L(-7,-73);L(0,-64);L(-3,-73);shape('#c1ffff');
   diamond(0,43,12,17,trimGold,cyan,sunlit,ochre);
  }else{
   M(-12,43);L(0,26);L(12,43);L(0,60);shape(near);
   if(glow){M(-5,-73);L(0,-82);L(5,-73);L(0,-64);shape(cyan)}
  }
  if(gripping)wrapFingers(glove,aim,z);
  c.restore();
 }

 // Yukishiro Akane. Panel dan profil pakaian dibuat sekali dalam bind pose.
 const {plum,crimson,blush,fur,gold:amber,lilac}=winter;
 const coal='#160f1d',felt='#631129',ruby='#c32740',satin='#fa7182',garnet='#461324';
 const frostWhite='#fff6ee',plush='#cdaebd',paleGold='#ffe59b',burnish='#a65634';
 const sleevesRed=[paint(crimson,'#63142f','#3d1223',blush),paint('#771427','#480f25','#330e20','#ab3445')];
 const bootsRed=[paint(crimson,'#57142c','#341322',amber),paint('#75122b','#471025','#2a1022','#c77a42')];
 function dressPanel(girl){
  const core=bodies[girl?1:0].core;
  const back=panel(core,5,9,2.45,girl?[-27,-42,31,-42]:[-33,-42,37,-42]);
  const front=panel(core,20,27,2.55,girl?[42,-139,26,-134,13,-125,-13,-136,-31,-146]:
                                      [46,-144,29,-139,14,-129,-13,-141,-35,-149]);
  const bodice=new F(back.length+front.length);
  bodice.set(back);bodice.set(front,back.length);
  const flat=compressed(bodice);
  const shade=mesh(girl?[-41,-138,-15,-135,-19,-118,-11,-97,6,-79,-9,-69,-4,-46,-26,-46,-22,-70,-34,-101]:
                         [-50,-137,-26,-135,-25,-113,-15,-101,0,-81,-15,-66,-8,-47,-32,-47,-31,-69,-43,-109]);
  const sheen=mesh(girl?[4,-127,31,-131,55,-122,57,-111,50,-102,32,-97,17,-103,10,-116]:
                         [9,-127,33,-133,50,-130,53,-116,44,-109,27,-105,14,-112]);
  const frontTrim=mesh(girl?[32,-128,48,-118,49,-106,38,-94,27,-77,25,-48,22,-48,23,-78,35,-95,46,-106,45,-116,30,-127]:
                            [31,-136,43,-125,45,-113,38,-98,30,-76,31,-48,28,-48,26,-76,35,-98,42,-114,40,-125,29,-134]);
  const piping=mesh(girl?[-9,-134,4,-111,3,-96,1,-78,7,-50,4,-50,-2,-75,-1,-102,-13,-132]:
                         [-15,-135,-3,-111,-2,-96,-6,-76,0,-50,-3,-50,-9,-76,-5,-99,-18,-132]);
  const trim=mesh(girl?[-45,-130,-40,-146,-21,-147,2,-143,16,-134,24,-139,42,-144,51,-139,
      59,-131,63,-118,54,-121,49,-119,41,-121,29,-118,25,-114,16,-112,10,-118,-4,-122,-13,-121,-23,-126,-34,-124,-44,-120]:
     [-52,-129,-48,-146,-26,-151,-1,-148,16,-139,26,-145,40,-148,52,-141,
      58,-132,59,-122,51,-126,45,-123,39,-125,28,-122,24,-118,16,-116,8,-121,-6,-124,-18,-123,-26,-128,-39,-127,-52,-120]);
  const rim=mesh(girl?[-43,-135,-30,-142,-11,-137,9,-129,16,-122,26,-127,40,-132,56,-128,61,-120,
     49,-121,37,-121,27,-117,16,-114,8,-120,-7,-124,-15,-123,-24,-127,-34,-125,-43,-122]:
    [-50,-135,-36,-143,-16,-139,6,-131,15,-126,25,-129,39,-135,53,-131,57,-123,
     45,-125,34,-125,26,-122,16,-117,7,-123,-7,-125,-20,-125,-28,-129,-38,-128,-50,-122]);
  const gleam=mesh(girl?[-25,-144,-9,-144,13,-138,17,-133,24,-137,42,-143,53,-135,38,-138,23,-131,17,-126,6,-133]:
    [-33,-147,-9,-147,13,-141,17,-138,25,-143,41,-146,50,-139,38,-142,25,-136,17,-131,6,-137]);
  const buttons=mesh(girl?[22,-108,18,-90,15,-73]:[18,-112,14,-91,12,-73]);
  if(girl){
   elastic(bodice,10);elastic(flat,10);elastic(sheen,-1);elastic(frontTrim,-1);
   elastic(trim,-1);elastic(rim,-1);elastic(gleam,-1);elastic(buttons,-1);
  }
  return {bodice,flat,shade,sheen,frontTrim,piping,trim,rim,gleam,buttons};
 }
 const winterPanels=[dressPanel(false),dressPanel(true)];
 const ribbonSeat=mesh([17,-167]),buckleSeat=mesh([20,-45]);
 function sparkle(x,y,r,col){
  M(x,y-r);Q(x+1,y-1,x+r*.74,y);Q(x+1,y+1,x,y+r);
  Q(x-1,y+1,x-r*.74,y);Q(x-1,y-1,x,y-r);shape(col);
 }
 function winterDress(){
  const d=winterPanels[female?1:0],base=down?d.flat:d.bodice;
  patch(base,solid?near:crimson,solid?null:garnet,2.1);
  if(!solid){
   patch(d.shade,felt);patch(d.sheen,ruby);patch(d.piping,amber);
   patch(d.frontTrim,amber);
   skin(d.buttons,shell);
   sparkle(shell[0],shell[1],6.2,paleGold);
   disc(shell[2],shell[3],2.5,amber);disc(shell[4],shell[5],2.1,amber);
  }
  patch(d.trim,solid?near:fur,solid?null:plum,2.1);
  if(solid)return;
  patch(d.rim,plush);patch(d.gleam,frostWhite);
  lineEdge(workXY,skin(d.trim,workXY),plum,1.55);
 }
 function winterCollar(){
  skin(ribbonSeat,shell);
  c.save();c.translate(shell[0],shell[1]);c.rotate(atan2(mat[13],mat[12])+.1);
  M(-37,-4);Q(-17,-1,6,-7);L(6,2);Q(-15,8,-35,5);shape(solid?near:plum);
  M(-3,1);L(-9,26);L(-1,20);L(2,25);L(4,7);L(13,23);L(15,17);L(21,19);L(4,0);
  shape(solid?near:crimson,solid?null:felt,1.35);
  M(-1,-2);Q(-19,-14,-19,-9);Q(-24,2,-18,7);L(-1,3);
  Q(13,7,15,4);L(13,-11);Q(9,-13,-1,-2);shape(solid?near:crimson,solid?null:garnet,1.5);
  if(!solid){
   M(-16,-8);L(-4,-2);L(-16,-4);M2(2,-2,11,-8);line(blush,2);
   disc(-1,0,6,plum);disc(-1,0,4.7,amber);disc(-2,-1,2.1,paleGold);
  }
  c.restore();
 }
 function winterBelt(){
  patch(rig.waist,solid?near:plum,solid?null:coal,2);
  if(solid)return;
  patch(rig.streak,'#4b2e42');skin(buckleSeat,shell);
  c.save();c.translate(shell[0],shell[1]);c.rotate(atan2(mat[5],mat[4]));
  M(-11,-10);L(11,-10);L(11,10);L(-11,10);shape(amber,garnet,1.8);
  M(-7,-6);L(7,-6);L(7,6);L(-7,6);shape(plum);
  M(-9,7);L(-9,-8);L(7,-8);line(paleGold,1.8);M(1,0);L(9,0);line(amber,2.15);
  c.restore();
 }
 // Lapis belakang dan lima lipit memakai kelim yang sama dengan sudut paha.
 function winterSkirtBack(){
  c.save();lockPelvis();
  const x=folds[0],y=folds[1],a=folds[10],b=folds[11];
  M(-33,-44);Q(-49,-16,x-3,y+6);
  B(x+8,y+22,22,103,a+3,b+5);Q(55,-25,32,-44);
  shape(solid?far:garnet,solid?null:coal,2.1);
  if(!solid){
   M(x,y+4);B(x+12,y+21,27,97,a,b+4);line(lilac,5.6);
  }
  c.restore();
 }
 function winterSkirt(){
  c.save();lockPelvis();
  M(-35,-44);Q(-48,-15,folds[0],folds[1]);
  for(let k=0;k<10;k+=2)Q((folds[k]+folds[k+2])*.5,(folds[k+1]+folds[k+3])*.5+4,folds[k+2],folds[k+3]);
  Q(54,-22,35,-44);shape(solid?near:crimson,solid?null:garnet,2.15);
  for(let i=0;i<5;i++){
   const k=i*2,x=folds[k],y=folds[k+1],a=folds[k+2],b=folds[k+3];
   const u=-35+i*14,v=u+14,h=-42;
   const m=(x+a)*.5,n=(y+b)*.5;
   const ix=x*.866+u*.134,iy=y*.866+h*.134,ex=a*.866+v*.134,ey=b*.866+h*.134;
   if(!solid){
    M(u,h);Q(.5*(u+x)-3,h*.47+y*.53,x,y);
    L(a,b);Q(.5*(a+v)+3,h*.51+.49*b,v,h);shape(i===0?'#80162e':i===3?ruby:crimson);
    M(u,h);Q(.5*(u+x)-3,h*.47+y*.53,x,y);
    L(x*.61+a*.39,.61*y+.39*b);L(u+3,h);shape(i===0?garnet:felt);
    M(u+2,h);Q(.5*(x+u),h*.45+y*.55,ix,iy);line(i===0?garnet:'#79152b',1.4);
    M(ix,iy-3);Q((ix+ex)*.5,(iy+ey)*.5+1,ex,ey-3);line(amber,2.5);
    if(i===1||i===2||i===4){
     const sx=.748*m+.252*(u+7),sy=.748*n+.252*h;
     sparkle(sx,sy,i===2?6.6:4.9,frostWhite);
     disc(sx+6,sy-4,1.5,fur);
    }
   }
   // Lis bulu mengikuti arah radial setiap lipatan, juga saat paha terangkat.
   M(ix,iy);Q(.5*(ix+ex),.5*(iy+ey)+3,ex,ey);
   L(a,b);Q(.73*a+.27*x,.73*b+.27*y+6,m,n+2);Q(.74*x+.26*a,.74*y+.26*b+7,x,y);
   shape(solid?near:i===0?plush:fur);
   if(!solid){
    M(x,y);Q(.74*x+.26*a,.74*y+.26*b+7,m,n+2);Q(.73*a+.27*x,.73*b+.27*y+6,a,b);line(garnet,1.95);
    M(ix,iy);Q(.5*(ix+ex),.5*(iy+ey)+3,ex,ey);line(garnet,1.65);
    M(ix,iy+2);L(.57*ix+.43*ex,.57*iy+.43*ey+3);L(x+2,y);shape(i===0?lilac:plush);
   }
  }
  if(!solid){
   M(-33,-40);L(11,-40);Q(5,-10,folds[0]*.72-5,folds[1]*.49-9);
   Q(-40,-19,-33,-40);shape(crimson,garnet,1.85);
   M(10,-38);Q(-1,-9,folds[0]*.72-3,folds[1]*.49-11);line(amber,2.15);
   M(19,-40);L(34,-43);Q(42,-22,folds[10]*.66,folds[11]*.42-14);Q(25,-15,19,-40);shape(ruby,garnet,1.5);
   M(21,-38);Q(26,-15,folds[10]*.66,folds[11]*.42-14);line(amber,1.95);
  }
  c.restore();winterBelt();
 }

 // Titik kontrol rambut dan pita diproyeksikan ke dunia sebelum pembatas lantai.
 function hangingAt(x,y,theta,compression){
  capeCos=cos(theta);capeSin=sin(theta);
  capeLimit=floor-y-4.25;capeStretch=compression;
  c.translate(x,y);
 }
 function longHair(){
  const x=poseXY[10]-20*mat[16]+27*mat[17],y=poseXY[11]-20*mat[17]-27*mat[16];
  const swing=11*lag+6*flap-20*motion;
  c.save();hangingAt(x,y,roll-.48*airLag+1.08*draft,1);
  if(down){
   capeM(-32,1);capeB(-82,-37,-130,13,-180,7);capeQ(-147,26,-90,19);
   capeQ(-132,33,-175,29);capeB(-128,51,-32,39,22,22);capeL(12,-16);
   shape(solid?far:plum,solid?null:coal,2.3);
   if(!solid){
    capeM(-171,10);capeQ(-92,-16,-22,8);capeQ(-92,-5,-171,10);shape('#49304a');
    capeM(-130,29);capeQ(-53,22,-12,11);capeQ(-53,28,-130,29);shape('#6e4464');
    capeM(-152,12);capeQ(-101,-5,-48,-3);line(lilac,1.2);
   }
  }else{
   const u=-88+swing,v=-55+.46*swing,h=203+4*wave;
   capeM(19,-12);capeB(-39,-46,-44,48,u,104);
   capeB(u-24,142,u-21,h-14,u+2,h);capeQ(u-6,h-25,u+1,h-43);
   capeQ(u+3,h-8,u+27,h+9);capeQ(u+15,h-12,u+20,h-19);
   capeB(v+8,h+2,v+41,h+7,v+59,h-4);capeQ(v+46,h-5,v+41,h-21);
   capeQ(v+62,h-2,v+79,h-14);capeB(0,134,30,70,19,-12);
   shape(solid?far:plum,solid?null:coal,2.5);
   if(!solid){
    capeM(1,-14);capeB(-43,12,-52,57,u+5,109);
    capeQ(u-20,153,u-3,h-18);capeB(u-13,109,-10,83,1,-14);shape('#3c293f');
    capeM(-6,18);capeB(-20,76,u,118,u+8,158);
    capeQ(u+28,104,-6,18);shape('#301f36');
    capeM(5,7);capeB(3,61,v-41,161,u+22,h+2);
    capeQ(v-20,h-39,v+35,76);shape('#110d1b');
    capeM(11,25);capeQ(v-26,179,v+25,196);capeQ(v-7,166,11,25);shape('#412b43');
    capeM(-16,1);capeB(-28,32,u+17,86,u-10,124);line('#80536d',1.35);
    capeM(u+8,107);capeQ(u-5,154,u+2,h-10);line('#67425c',1.5);
    capeM(v-3,115);capeQ(v-21,177,u+26,h+7);line('#81536b',1.15);
    capeM(-18,18);capeQ(u-42,123,u-12,h-18);line('#392137',1.6);
   }
  }
  c.restore();
 }
 function winterHair(){
  c.save();
  if(down){c.translate(3,0);c.scale(.93,1)}
  M(-9,5);Q(-27,9,-41,-7);B(-55,-28,-48,-62,-27,-71);
  B(-10,-83,16,-82,35,-65);Q(54,-47,47,-19);
  L(43,-26);Q(43,-19,38,-14);L(38,-31);Q(34,-24,27,-21);
  Q(32,-31,30,-43);Q(23,-28,15,-25);L(17,-33);
  Q(11,-24,5,-23);L(7,-33);Q(1,-26,1,-15);Q(-9,-14,-9,5);
  shape(solid?near:plum,solid?null:coal,2.05);
  if(!solid){
   M(-41,-25);Q(-45,-61,-11,-72);Q(9,-78,29,-66);Q(-9,-65,-19,-42);
   L(-18,-54);Q(-27,-48,-32,-30);L(-31,-42);shape('#3e2b43');
   M(-32,-47);Q(-11,-73,18,-66);L(-1,-63);L(4,-61);Q(-15,-59,-32,-47);shape('#604362');
   M(27,-67);Q(33,-49,22,-29);L(25,-42);Q(20,-35,13,-32);Q(26,-52,21,-65);shape('#38253c');
   M(33,-62);Q(47,-51,46,-29);Q(43,-44,37,-46);L(39,-37);Q(31,-48,33,-62);shape('#4b3148');
   M(-39,-13);Q(-22,-18,-10,-46);Q(-21,-16,-17,-1);shape('#100d18');
   M(-25,-55);Q(-7,-71,9,-69);Q(-9,-66,-25,-55);shape(lilac);
   M(11,-64);Q(19,-45,9,-29);Q(23,-46,11,-64);shape('#100e1c');
   M(-12,-49);L(3,-54);L(-3,-48);L(-2,-52);L(-12,-46);shape('#6d455e');
   M(18,-51);L(23,-53);L(20,-47);shape('#79516d');
   M(-42,-17);Q(-52,-43,-31,-63);line('#976481',1.15);
  }
  c.restore();
 }
 function winterLock(){
  M(-6,-13);Q(-9,-40,14,-55);B(2,-29,-2,-3,12,15);
  Q(26,35,23,52);Q(19,33,7,26);L(9,32);Q(-6,15,-6,-13);
  shape(solid?near:plum,solid?null:coal,1.45);if(solid)return;
  M(3,-35);Q(-6,-9,7,16);Q(-3,6,3,-35);shape('#573652');
  M(6,17);Q(19,28,22,40);line('#8a5672',1.05);
 }
 function rabbitEar(front){
  c.save();
  c.translate(front?-14:8,front?-72:-73);
  c.rotate((front?-.31:.205)+(down?.445:0)+.018*lag);
  if(!front)c.scale(.94,.94);
  M(-8,4);B(-16,-28,-20,-81,-7,-104);Q(0,-115,7,-102);
  B(22,-74,16,-26,8,4);Q(0,12,-8,4);
  shape(solid?near:front?fur:plush,solid?null:plum,2.15);
  if(!solid){
   M(-7,1);B(-15,-34,-18,-76,-6,-101);Q(-1,-110,2,-103);
   B(-9,-75,-6,-29,2,1);shape(front?frostWhite:fur);
   M(-3,-6);B(-8,-33,-9,-78,0,-98);B(14,-82,12,-38,5,-6);shape(front?blush:crimson);
   M(2,-95);B(9,-78,6,-42,2,-15);Q(12,-68,2,-95);shape('#ffa4ac');
   M(-8,-1);L(-12,-20);Q(0,-13,12,-22);L(8,-1);shape(crimson,garnet,1.45);
   M(-10,-18);Q(-2,-12,11,-20);line(amber,1.4);
  }
  c.restore();
 }
 function bunnyEars(){
  rabbitEar(false);rabbitEar(true);
  M(-44,-37);Q(-31,-82,3,-82);Q(28,-82,39,-58);
  Q(6,-90,-28,-51);L(-39,-33);shape(solid?near:crimson,solid?null:coal,1.9);
  if(!solid){
   M(-43,-37);Q(-26,-75,0,-76);Q(21,-79,37,-61);line(fur,3.05);
  }
  // Dua pita di sisi kepala, dilekatkan di bawah simpul.
  c.save();c.translate(-27,-61);c.rotate((down?-.30:.035)+.04*lag);
  M(-3,-1);Q(-29,28,-34,61);L(-28,54);L(-23,58);
  Q(-22,35,4,2);shape(solid?near:crimson,solid?null:garnet,1.65);
  M(0,0);Q(-13,33,-10,76);L(-3,67);L(2,69);Q(-6,25,5,2);shape(solid?near:ruby,solid?null:garnet,1.6);
  if(!solid){
   M(-31,50);L(-23,47);M2(-9,64,0,61);line(amber,2.5);
   M(-4,8);Q(-15,30,-7,53);Q(-8,33,0,8);shape(satin);
   M(-15,23);Q(-22,35,-27,48);line(blush,1.6);
  }
  M(1,-4);Q(-17,-19,-22,-14);Q(-29,1,-20,12);Q(-12,14,1,5);
  Q(15,10,25,1);Q(25,-14,16,-17);Q(8,-15,1,-4);
  shape(solid?near:crimson,solid?null:coal,1.8);
  if(!solid){
   M(-19,-12);Q(-6,-9,-1,0);L(-11,-4);L(-20,3);shape(blush);
   M(5,-3);Q(15,-13,17,-14);L(22,-5);Q(15,-8,5,-3);shape(ruby);
   M(-21,-13);Q(-26,-1,-20,11);M2(17,-15,23,-5);line(amber,1.45);
   M(-2,1);L(-14,4);L(-10,0);L(-18,-7);L(-10,-6);L(-11,-13);Q(1,-10,-2,1);
   c.moveTo(0,0);L(3,-14);L(7,-10);L(13,-17);L(12,-10);L(19,-10);L(7,-1);shape('#184237','#122626',1.1);
   disc(-5,-3,4.4,garnet);disc(3,-5,4.7,garnet);disc(2,3,4.65,garnet);
   disc(-5,-3,3.3,ruby);disc(3,-5,3.5,blush);disc(2,3,3.6,crimson);
   disc(-6,-4,1.1,fur);disc(2,-6,1.2,frostWhite);disc(1,2,1,fur);
  }
  c.restore();
 }

 const bowSeat=mesh([-45,-48]);
 // Ujung, jahitan, dan titik kontrol memakai batas lantai yang sama.
 function winterBow(){
  skin(bowSeat,shell);
  const x=shell[0]-14*mat[0],y=down?Math.min(floor-25,shell[1]-29):shell[1]-14*mat[1];
  const waveX=15*lag-23*motion+4*flap;
  const h=down?1:Math.max(.18,Math.min(1,(floor-y-4.5)/198));
  c.save();hangingAt(x,y,roll-.45*airLag+.83*draft,h);
  if(down){
   capeM(-25,3);capeB(19,-32,81,-8,154,-9);
   capeL(130,0);capeL(159,14);capeQ(63,24,-25,7);
   shape(solid?far:crimson,solid?null:garnet,2);
   if(!solid){
    capeM(0,2);capeQ(98,-12,150,13);capeQ(51,13,0,2);shape(felt);
    capeM(-2,5);capeQ(65,18,154,13);capeL(130,0);line(amber,2.6);
   }
  }else{
   const tip=-120+waveX,tail=-25+.52*waveX;
   capeM(-6,3);capeB(28,54,2,109,tail+43,160);
   capeL(tail+8,177);capeL(tail-17,197);capeB(tail-10,143,-43,92,-6,3);
   shape(solid?far:felt,solid?null:garnet,2.25);
   if(!solid){
    capeM(0,4);capeB(-3,36,-22,124,tail-10,188);
    capeL(tail+37,159);capeQ(6,112,0,4);shape(crimson);
    capeM(tail-11,188);capeL(tail+36,158);capeQ(12,120,3,6);line(amber,2.5);
    capeM(-6,27);capeQ(-24,108,tail+8,161);capeQ(-8,82,-6,27);shape(blush);
   }
   capeM(7,1);capeB(-6,74,tip+34,99,tip+21,176);
   capeL(tip+1,155);capeL(tip-33,140);capeB(tip-16,91,-53,70,-17,-3);
   shape(solid?far:crimson,solid?null:garnet,2.2);
   if(!solid){
    capeM(-10,6);capeQ(-42,79,tip-30,138);capeQ(tip+10,115,-4,76);shape(felt);
    capeM(-15,14);capeQ(-76,116,tip+5,151);capeQ(tip-13,128,-15,14);shape(blush);
    capeM(tip-26,138);capeL(tip+1,150);capeL(tip+17,167);capeB(tip+33,100,-9,80,4,11);line(amber,2.35);
    capeM(tip-29,136);capeB(tip-15,91,-53,72,-15,3);line('#ffcc90',1.75);
    const u=tip+7,v=128;
    capeM(u,v-9);capeL(u+2,v-2);capeL(u+8,v);capeL(u+2,v+2);capeL(u,v+9);capeL(u-2,v+2);capeL(u-7,v);capeL(u-2,v-2);shape(fur);
   }
  }
  capeM(-3,-6);capeQ(-31,-38,-58,-37);
  capeB(-73,-19,-65,12,-55,27);capeQ(-31,33,0,8);
  capeQ(25,29,47,18);capeQ(64,-7,50,-35);capeQ(22,-36,-3,-6);
  shape(solid?far:crimson,solid?null:coal,2.35);
  if(!solid){
   capeM(-58,-33);capeQ(-32,-27,-8,-5);capeQ(-40,-16,-57,-8);shape(blush);
   capeM(-61,11);capeQ(-40,-3,-9,3);capeQ(-44,35,-55,24);shape(felt);
   capeM(-47,5);capeL(-18,1);capeL(-32,10);shape('#761534');
   capeM(4,1);capeQ(29,-29,50,-27);capeQ(20,-14,12,6);shape(blush);
   capeM(8,6);capeQ(25,-1,50,14);capeQ(24,23,8,6);shape(felt);
   capeM(-57,-33);capeQ(-68,-12,-54,23);line(amber,2.15);
   capeM(-57,-29);capeQ(-62,-17,-60,-14);line(fur,1.6);
   capeM(-12,-10);capeL(5,-11);capeL(9,10);capeL(-9,13);shape(felt,coal,1.55);
   // Hiasan bintang mengikuti simpul, termasuk saat berputar di udara.
   for(let i=0;i<16;i++){
    const t=i*PI/8,r=i%2?6:i%4?12:16,bx=-4+r*sin(t),by=-r*cos(t);
    if(i===0)capeM(bx,by);else capeL(bx,by);
   }
   shape(amber,garnet,1.55);
   capeM(-4,-12);capeL(-1,-2);capeL(8,0);capeL(-4,2);capeL(-14,0);shape(paleGold);
   capeM(-4,-4);capeL(0,0);capeL(-4,5);capeL(-8,0);shape(frostWhite);
  }
  c.restore();
 }

 // Leher lengan dibiarkan terbuka. Profil membesar ke arah manset.
 function flared(p){
  const a=new F(p.front),b=new F(p.back);
  for(let i=15;i<=END;i++){
   const d=(p.t[i]-.67)/.33;
   a[i]+=4.2*d*d;b[i]+=7.2*d*d;
  }
  return {t:p.t,front:a,back:b,shade:p.shade,cap:p.cap};
 }
 const bellSleeves=[flared(LIMB_PROFILE.male.arm),flared(LIMB_PROFILE.female.arm)];
 function furBand(j,d,w,h,i){
  c.save();localAxis(j);c.translate(0,d);c.scale(w/20,h/12);
  M(-20,-5);Q(-19,-10,-12,-7);Q(-8,-9,-4,-6);
  Q(2,-8,5,-6);Q(11,-9,13,-6);Q(21,-10,20,-4);
  L(22,1);L(20,2);Q(21,8,14,6);Q(10,10,5,7);
  Q(1,10,-3,7);Q(-9,10,-13,6);Q(-22,7,-21,2);L(-22,0);
  shape(solid?limbColour:i?plush:fur,solid?null:plum,1.75);
  if(!solid){
   M(-20,-4);Q(-17,2,-9,1);Q(-7,5,-3,3);Q(5,8,17,3);
   Q(16,7,12,5);Q(10,9,5,6);Q(1,9,-3,6);Q(-9,9,-13,5);
   Q(-21,6,-20,-4);shape(i?lilac:plush);
   M(-13,-4);Q(-9,-8,-5,-4);L(2,-5);Q(7,-4,12,-5);Q(2,0,-13,-4);shape(i?fur:frostWhite);
  }
  c.restore();
 }
 function winterArms(j,i,p,b){
  const jacket=solid?b:sleevesRed[i],g=female;
  const upper=g?96:101,lower=upper-11;
  tube(p,b,true,0,END,0,i);
  if(!i)iceBrooch();
  tube(bellSleeves[g?1:0],jacket,true,2,END,1.85,i);
  if(!solid){
   c.save();localAxis(j);
   if(g)c.scale(.80,.95);
   M(-16,27);L(-8,29);Q(-17,66,-8,88);Q(-21,66,-16,27);shape(i?felt:'#7e142b');
   M(15,30);Q(21,61,12,85);Q(16,48,9,36);shape(i?'#a42e47':blush);
   M(-17,31);Q(3,35,18,31);line(i?burnish:amber,1.95);
   sparkle(1,51,6.6,i?plush:fur);disc(8,43,1.75,amber);disc(-6,56,1.8,amber);
   c.restore();
   c.save();localAxis(j+2);
   if(g)c.scale(.84,.945);
   M(-15,38);L(-12,32);L(-5,79);L(-15,83);shape(i?garnet:felt);
   M(10,35);Q(15,57,13,85);L(5,79);shape(i?crimson:blush);
   M(-16,70);Q(1,75,15,70);line(i?burnish:amber,2.25);
   c.restore();
  }
  furBand(j,.20*upper,g?22.5:28.5,15,i);
  furBand(j+2,lower-7,g?18:20.5,11.7,i);
  const armed=!i&&armedSlot;
  if(armed)weapon(false);
  fist(b,false,false,armed);
 }
 function winterLegs(j,i,p,b){
  const shoe=solid?b:bootsRed[i];
  tube(p,b,false,0,END,0,i);
  const lining=innerPalette(i);
  if(lining)tube(p,solid?b:lining,false,0,cfg.bottom==='shorts'?hem:3,3.4,i);
  band(p,.29,.316,i?felt:crimson,i?amber:paleGold,1.6);
  if(!solid){
   c.save();localAxis(j);
   c.translate(0,9);M(-28,78);Q(1,82,30,78);line(i?burnish:amber,2.35);
   M(-1,82);L(-12,75);L(-14,88);L(-4,85);L(-9,95);L(-1,88);
   L(6,94);L(4,84);L(14,87);L(11,75);shape(i?felt:crimson,garnet,1.35);
   M(-12,77);L(-5,81);M2(5,81,10,78);line(blush,1.6);
   diamond(0,82,5.2,6.2,amber,blush,paleGold,burnish);
   c.restore();
  }
  tube(p,shoe,false,15,END,2.5,i);
  if(!solid){
   c.save();localAxis(j+2);
   if(female)c.scale(.89,1);
   M(-18,57);Q(-5,90,-7,122);L(-14,134);Q(-9,92,-24,59);shape(i?garnet:felt);
   M(10,57);Q(15,98,9,124);Q(6,82,2,56);shape(i?crimson:blush);
   M(10,58);Q(5,97,7,121);L(13,130);line(i?burnish:amber,2.35);
   M(-25,61);Q(-8,67,16,61);line(i?burnish:amber,2.65);
   M(-11,128);L(6,119);L(14,128);line(i?burnish:amber,2.1);
   diamond(6,118,5,9,amber,i?crimson:blush,paleGold,burnish);
   c.restore();
  }
  furBand(j+2,51,female?25.8:29.6,14.3,i);
  foot(j,p,shoe,2.5);
 }

 // Satu tongkat bulan, poros genggaman tetap mengikuti telapak dekat.
 const moonOffsets=new F([-.052,-.12,-.15,.165,0,-.03,-.08,-.025]);
 function moonStaff(h,glove,z){
  const co=cos(aim),sn=Math.abs(sin(aim));
  const extent=Math.max(220*co,11*sn+192*co,8*sn,67*sn-250*co,67*sn-137*co,-272*co+24*sn);
  c.save();c.translate(nearHand[0],nearHand[1]);
  if(extent>h-4)c.scale(1,Math.max(.001,(h-4)/extent));
  c.rotate(aim);
  M(-6,-178);L(6,-178);L(5,187);L(-5,187);
  shape(solid?near:crimson,solid?null:coal,2.4);
  if(!solid){
   M(1,-173);L(5,-173);L(4,185);L(1,185);shape(felt);
   M(-4.4,-169);L(-3.5,183);line('#ff8790',1.45);
   M(3,-169);L(3,183);line(amber,1.05);
   for(let i=0;i<5;i++){
    const y=-135+i*12;
    M(-6,y-4);L(0,y);L(6,y-4);L(6,y+2);L(0,y+6);L(-6,y+2);
    shape(amber,garnet,1.05);
    M(-5,y-2);L(0,y+1);line(paleGold,1.2);
   }
   M(-7,-61);L(7,-61);L(7,55);L(-7,55);shape(felt,coal,1.3);
   for(let i=0;i<7;i++){
    const y=-53+15*i;
    M(-7,y);L(7,y-5);L(7,y+1);L(-7,y+6);shape(i===0||i===6?amber:ruby);
   }
   M(-8,56);L(8,56);M2(-8,158,8,158);M2(-7,166,7,166);line(amber,4);
   diamond(0,78,7.8,13,amber,blush,paleGold,burnish);
  }
  M(-6,176);L(6,176);L(10,191);L(0,220);L(-10,191);
  shape(solid?near:amber,solid?null:garnet,1.85);
  if(!solid){
   M(0,177);L(8,191);L(0,216);shape(burnish);
   M(-6,190);L(0,178);L(0,209);shape(paleGold);
   M(-6,182);L(6,182);line(crimson,3.5);
  }
  if(gripping)wrapFingers(glove,aim,z);
  c.translate(0,-210);
  M(-13,37);L(13,37);L(7,63);L(0,73);L(-7,63);
  shape(solid?near:amber,solid?null:garnet,2.05);
  if(!solid){
   M(-10,43);L(10,43);L(6,54);L(0,58);L(-6,54);shape(crimson);
   diamond(0,56,7,10,amber,blush,paleGold,burnish);
   M(-9,38);L(-4,38);L(-1,47);L(-6,46);shape(paleGold);
  }
  // Profil luar dan dalam sabit membentuk satu kontur cekung terbuka.
  M(-31,-37);B(-63,-9,-47,43,0,45);B(44,45,65,-6,32,-37);
  B(48,-2,19,17,0,18);B(-22,17,-44,-5,-31,-37);
  shape(solid?near:amber,solid?null:coal,2.35);
  if(!solid){
   M(-30,-34);B(-62,-3,-36,42,1,43);B(-24,33,-47,5,-30,-34);shape(paleGold);
   M(-30,-30);Q(-35,13,-1,19);Q(-28,18,-30,-30);shape(burnish);
   M(-37,19);Q(-8,51,28,19);Q(45,4,34,-29);B(59,8,30,43,0,43);Q(-23,41,-37,19);shape('#b85a30');
   M(3,39);Q(37,33,42,1);Q(33,38,3,39);shape(paleGold);
   M(-42,-2);L(-39,-14);L(-37,-3);L(-32,1);L(-38,3);L(-39,11);L(-41,3);L(-45,1);shape(frostWhite);
  }
  M(0,-59);L(22,-24);L(0,14);L(-22,-24);
  shape(solid?near:blush,solid?null:plum,2.3);
  if(!solid){
   M(0,-55);L(0,-23);L(-20,-24);shape('#ff94b1');
   M(0,11);L(-20,-23);L(0,-23);shape(crimson);
   M(0,-54);L(20,-24);L(0,11);L(10,-24);shape('#9e174a');
   M(0,-46);L(12,-24);L(0,-2);L(-12,-24);shape('#ff7299');
   M(0,-43);L(6,-24);L(-1,-9);L(-8,-24);shape(fur);
   sparkle(-5,-30,7,frostWhite);
  }else if(glow)sparkle(0,-24,10,blush);
  c.restore();
 }

 // Emperor. Armor futuristik ramping, palet silver-graphite, aksen energi cyan.
 const empInk='#0e121d',empMid='#9aa6b8',empDeep='#232a3c',empBright='#c4f4ff';
 const empSuit=[paint(emperor.suit,'#101420',empInk,'#2f374b'),paint('#131724','#0c1019','#090c14','#242b3d')];
 const empArmor=[paint(emperor.silver,emperor.shadow,empInk,emperor.hi),paint('#9ca7b8','#434c5e','#111521','#c6d0df')];
 let empClip=0;
 function empNode(x,y,rx,ry,rot,farSide){
  const ring=farSide?'#126b91':emperor.blue,core=farSide?'#3aa8c8':emperor.cyan;
  oval(x,y,rx+1.9,ry+1.9,rot,farSide?'#101420':emperor.suit);
  c.beginPath();c.ellipse(x,y,rx+1.9,ry+1.9,rot,0,TAU);line(empInk,1.15);
  oval(x,y,rx+.55,ry+.55,rot,ring);
  oval(x,y,rx*.78,ry*.78,rot,core);
  if(!farSide){
   oval(x-rx*.18,y-ry*.2,rx*.42,ry*.42,rot,empBright);
   disc(x-rx*.26,y-ry*.28,Math.max(1.1,Math.min(rx,ry)*.2),emperor.hi);
  }
 }
 function empPattern(girl){
  const d=bodies[girl?1:0],base=new F(d.tank);
  for(let i=0;i<base.length;i+=6)base[i]+=Math.sign(base[i])*1.1;
  const flat=compressed(base);
  // Pelat dada silver meruncing ke sternum, menyisakan undersuit graphite di rusuk & pinggang.
  const chest=mesh(girl?
   [-28,-156,-8,-151,12,-149,33,-141,45,-126,56,-111,55,-99,45,-92,28,-89,14,-74,4,-74,-7,-91,-22,-99,-33,-117,-34,-138]:
   [-34,-160,-10,-155,14,-152,37,-144,49,-128,53,-114,51,-103,40,-96,25,-93,14,-74,4,-74,-7,-92,-24,-101,-39,-118,-41,-140]);
  const chestShade=mesh(girl?
   [-33,-117,-22,-99,-7,-91,4,-74,14,-74,28,-89,45,-92,53,-99,36,-98,17,-83,2,-85,-14,-104,-25,-123,-29,-146]:
   [-39,-118,-24,-101,-7,-92,4,-74,14,-74,25,-93,40,-96,49,-103,32,-103,16,-84,2,-86,-16,-106,-31,-125,-34,-149]);
  const chestHi=mesh(girl?
   [10,-148,32,-140,44,-126,53,-112,44,-114,32,-129,12,-140,-8,-146]:
   [12,-151,35,-143,47,-128,51,-115,41,-117,30,-132,12,-143,-10,-150]);
  // Pelat punggung atas silver ramping mengikuti belikat.
  const backPlate=mesh(girl?
   [-24,-158,-34,-150,-39,-136,-37,-116,-30,-96,-20,-90,-18,-108,-22,-130,-16,-151]:
   [-32,-161,-42,-152,-47,-138,-46,-116,-38,-94,-24,-88,-23,-108,-28,-131,-20,-154]);
  const backShade=mesh(girl?
   [-39,-136,-37,-116,-30,-96,-23,-92,-28,-112,-31,-134,-28,-151]:
   [-47,-138,-46,-116,-38,-94,-29,-90,-35,-112,-38,-135,-34,-154]);
  // Panel perut depan & aksen jahitan graphite di sisi pinggang.
  const abs=mesh(girl?
   [3,-72,14,-72,22,-58,20,-45,4,-45,-1,-58]:
   [3,-72,14,-72,24,-58,23,-45,3,-45,-2,-58]);
  const absHi=mesh(girl?
   [12,-70,19,-58,18,-47,12,-47,13,-58]:
   [12,-70,21,-58,20,-47,13,-47,14,-58]);
  const ribStripe=mesh(girl?
   [-12,-93,-2,-75,-6,-52,-13,-52,-11,-74,-20,-95]:
   [-15,-94,-3,-75,-7,-52,-16,-52,-14,-74,-25,-96]);
  const coreSeat=mesh(girl?[28,-116]:[27,-120]);
  if(girl){
   elastic(base,12);elastic(flat,12);elastic(chest,-1);elastic(chestShade,-1);
   elastic(chestHi,-1);elastic(coreSeat,-1);
  }
  return {base,flat,chest,chestShade,chestHi,backPlate,backShade,abs,absHi,ribStripe,coreSeat};
 }
 const empPanels=[empPattern(false),empPattern(true)];
 const empCollarMesh=mesh([-23,-171,-21,-192,-20,-201,18,-199,19,-187,22,-169,2,-160]);
 const empCollarShade=mesh([-23,-171,-21,-192,-20,-201,-3,-199,-4,-184,-2,-163]);
 const empCollarTrim=mesh([-28,-167,-22,-172,2,-164,25,-172,29,-166,18,-158,-2,-154,-20,-159]);
 const empCoreSeat=mesh([21,-44]);
 function empArmorTop(){
  const d=empPanels[female?1:0],base=down?d.flat:d.base;
  patch(base,solid?near:emperor.suit,solid?null:empInk,2.05);
  if(solid){
   if(glow){
    skin(d.coreSeat,shell);
    oval(shell[0],shell[1],7.8,10.2,atan2(mat[13],mat[12])-.08,emperor.cyan);
   }
   return;
  }
  patch(d.ribStripe,empDeep);
  patch(d.abs,emperor.shadow,empInk,1.25);
  patch(d.absHi,emperor.silver);
  patch(d.backPlate,emperor.silver,empInk,1.65);
  patch(d.backShade,emperor.shadow);
  patch(d.chest,emperor.silver,empInk,1.85);
  patch(d.chestShade,emperor.shadow);
  patch(d.chestHi,emperor.hi);
  skin(d.coreSeat,shell);
  c.save();c.translate(shell[0],shell[1]);c.rotate(atan2(mat[13],mat[12])-.08);
  empNode(0,0,female?7.6:8.6,female?10.2:11.6,0,false);
  c.restore();
  lineEdge(workXY,skin(base,workXY),empInk,2.1);
 }
 function empCollar(){
  patch(empCollarMesh,solid?near:'#535D70',solid?null:empInk,1.85);
  if(!solid){
   patch(empCollarShade,'#3B4354');
   skin(empCollarMesh,shell);
   M(shell[10],shell[11]);Q(shell[12],shell[13],shell[0],shell[1]);line('#6E7B91',1.65);
  }
  patch(empCollarTrim,solid?near:emperor.silver,solid?null:empInk,1.7);
  if(!solid){
   skin(empCollarTrim,shell);
   M(shell[2],shell[3]);Q(shell[4],shell[5],shell[6],shell[7]);line(emperor.hi,1.6);
   M(shell[14],shell[15]);Q(shell[12],shell[13],shell[10],shell[11]);line('#DCE4EE',1.35);
  }
 }
 function empBelt(){
  patch(rig.waist,solid?near:emperor.silver,solid?null:empInk,1.95);
  if(!solid){
   patch(rig.streak,emperor.hi);
   skin(rig.waist,shell);
   M(shell[0],shell[1]);L(shell[2],shell[3]);line(emperor.shadow,2.1);
   skin(empCoreSeat,shell);
   c.save();c.translate(shell[0],shell[1]);c.rotate(atan2(mat[5],mat[4]));
   empNode(0,0,7.2,6.4,0,false);
   c.restore();
  }else if(glow){
   skin(empCoreSeat,shell);
   oval(shell[0],shell[1],5.2,4.5,atan2(mat[5],mat[4]),emperor.cyan);
  }
 }
 // Sepasang hip fin energi semi-rigid. Terkunci pada pelvis agar tidak pernah hilang
 // saat knockdown, spin_slash, salto, float, maupun fly_dash.
 function empFin(back){
  const sway=.042*lag+.018*flap-.055*motion-.095*airLag+.24*draft;
  const len=back?152:166,sx=back?10:-12,sy=back?-31:-33;
  // Saat telentang (knockdown), sudut negatif mengangkat ujung sirip menjauhi lantai.
  const ang=down?(back?-.055:-.145)+.012*lag:(back?.33:.42)+sway;
  c.save();lockPelvis();
  c.translate(sx,sy);c.rotate(ang);
  if(back)c.scale(.92,.96);
  // Bilah energi ramping meruncing ke ujung.
  M(-3,8);L(9,10);B(14,len*.36,12,len*.72,1,len);
  Q(-11,len*.76,-14,len*.44);Q(-14,len*.18,-3,8);
  shape(solid?(back?far:near):back?'#1379a3':emperor.blue,solid?null:empInk,1.9);
  if(!solid){
   M(-1,13);L(6.5,14);B(10,len*.36,8.5,len*.70,1,len-5);
   Q(-6.5,len*.74,-9,len*.44);Q(-9,len*.22,-1,13);
   shape(back?'#3bb7db':emperor.cyan);
   M(2,18);L(5.2,18);Q(6.8,len*.44,1.2,len-14);Q(1.8,len*.44,2,18);
   shape(back?'#9ee9fc':empBright);
   M(-10.5,len*.30);L(-4,len*.42);L(-5.5,len*.62);L(-10,len*.50);
   shape(back?'#0d5675':emperor.blue);
   M(8.5,14);Q(12.2,len*.38,1.5,len-6);line(back?'#b6f0ff':emperor.hi,1.25);
  }else if(glow){
   M(0,18);L(4.2,19);Q(5.5,len*.48,1,len-12);Q(-3.2,len*.48,0,18);
   shape(back?emperor.blue:emperor.cyan);
  }
  // Dudukan engsel armor silver di pangkal pinggul.
  M(-11,-7);Q(1,-14,13,-6);L(15,12);Q(2,21,-12,13);Q(-16,2,-11,-7);
  shape(solid?(back?far:near):back?empMid:emperor.silver,solid?null:empInk,1.8);
  if(!solid){
   M(-10,4);Q(1,16,13,6);L(14,12);Q(2,20,-11,12);shape(emperor.shadow);
   M(-7,-6);Q(2,-11,10,-5);line(emperor.hi,1.6);
   disc(1,2,3.1,back?emperor.blue:emperor.cyan);
  }
  c.restore();
 }
 function empFins(back){
  empFin(back);
  if(!back)empBelt();
 }
 function empLimbs(j,i,arm,p,b){
  const suit=solid?b:empSuit[i],plate=solid?b:empArmor[i];
  const repulse=!solid&&(empClip===3||empClip===4||empClip===6||empClip===9);
  if(arm){
   tube(p,suit,true,0,END,1.2,i);
   if(!i)iceBrooch();
   // Pelat lengan atas silver tipis (menyisakan graphite di sisi dalam).
   if(!solid){
    c.save();localAxis(j);
    if(female)c.scale(.80,.95);
    M(-16,28);L(10,32);L(8,76);L(-12,72);shape(i?empMid:emperor.silver,empInk,1.4);
    M(-15,30);L(-6,32);L(-5,72);L(-11,71);shape(emperor.shadow);
    M(3,33);L(8,33);L(6,72);L(2,70);shape(i?emperor.silver:emperor.hi);
    c.restore();
   }
   // Pauldron bahu melengkung dengan node cyan.
   c.save();localAxis(j);
   if(female)c.scale(.82,.88);
   M(-25,-4);B(-29,-24,-10,-33,4,-31);B(21,-29,31,-14,27,9);
   Q(20,27,1,30);Q(-21,28,-25,-4);
   shape(solid?b.base:i?empMid:emperor.silver,solid?null:empInk,2);
   if(!solid){
    M(-24,-2);Q(-17,22,2,26);Q(19,23,26,9);Q(19,28,1,30);Q(-20,28,-24,-2);shape(emperor.shadow);
    M(-18,-18);Q(2,-29,21,-16);Q(6,-23,-14,-13);shape(i?emperor.silver:emperor.hi);
    empNode(3,-3,7.2,8.4,.08,!!i);
   }else if(glow){
    oval(3,-3,5.2,6.2,.08,i?emperor.blue:emperor.cyan);
   }
   c.restore();
   // Gauntlet lengan bawah silver.
   tube(p,plate,true,cuff,END,2.1,i);
   if(!solid){
    c.save();localAxis(j+2);
    if(female)c.scale(.82,.945);
    M(-15,24);Q(0,30,17,20);L(15,30);Q(0,37,-14,32);shape(emperor.shadow,empInk,1.25);
    M(-14,34);L(-6,37);L(-4,77);L(-10,78);shape(emperor.suit);
    M(8,29);L(14,27);L(10,75);L(5,76);shape(i?emperor.silver:emperor.hi);
    empNode(1,50,2.8,7.2,-.06,!!i);
    c.restore();
   }
   // Sendi siku dengan node energi cyan.
   const ex=poseXY[j+2],ey=poseXY[j+3];
   const eu=atan2(ex-poseXY[j],ey-poseXY[j+1]),ev=atan2(poseXY[j+4]-ex,poseXY[j+5]-ey);
   const et=atan2(sin(eu)+sin(ev),cos(eu)+cos(ev));
   c.save();c.translate(ex,ey);c.rotate(-et);c.translate(female?-2:-2.5,0);
   if(female)c.scale(.84,.84);
   M(-10,-9);L(3,-13);L(11,-5);L(9,8);L(0,13);L(-10,8);Q(-14,0,-10,-9);
   shape(solid?b.base:i?empMid:emperor.silver,solid?null:empInk,1.65);
   if(!solid)empNode(-1,0,5.2,6.2,0,!!i);
   c.restore();
   band(p,.915,.955,i?emperor.shadow:emperor.suit,i?emperor.blue:emperor.cyan,1.9);
   const armed=!i&&armedSlot;
   if(armed)weapon(true);
   fist(plate,true,i,armed);
   if(repulse&&!armed){
    c.save();c.translate(poseXY[j+4],poseXY[j+5]);
    c.rotate(atan2(poseXY[j+5]-poseXY[j+3],poseXY[j+4]-poseXY[j+2]));
    const gz=(female?.88:1.03)*1.14;c.scale(gz,gz);
    c.save();c.globalAlpha=i?.22:.38;disc(22,0,16,emperor.cyan);c.restore();
    disc(22,0,6.5,empBright);disc(22,0,3,emperor.hi);
    c.restore();
   }
   return;
  }
  // Kaki: undersuit graphite + pelat paha silver + greave & bot ramping.
  tube(p,suit,false,0,END,1.3,i);
  const inner=innerPalette(i);
  if(inner&&inner!==empSuit[i])tube(p,solid?b:inner,false,0,cfg.bottom==='shorts'?hem:3,3.4,i);
  if(!solid){
   c.save();localAxis(j);
   if(female)c.scale(.92,1);
   M(-14,18);Q(8,12,26,28);Q(24,78,16,126);L(-6,122);Q(-18,74,-14,18);
   shape(i?empMid:emperor.silver,empInk,1.65);
   M(-13,20);Q(-4,22,-1,28);Q(-6,75,-2,121);L(-6,122);Q(-17,74,-13,20);shape(emperor.shadow);
   M(10,24);L(21,31);Q(19,76,13,121);L(6,119);shape(i?emperor.silver:emperor.hi);
   M(-32,36);L(-22,40);Q(-20,82,-14,116);L(-23,112);shape(i?'#3a4354':emperor.shadow);
   c.restore();
  }
  tube(p,plate,false,boot,END,2.45,i);
  if(!solid){
   c.save();localAxis(j+2);
   if(female)c.scale(.90,1);
   M(-26,34);Q(-2,44,17,30);L(15,43);Q(-2,54,-24,44);shape(emperor.shadow,empInk,1.45);
   M(-23,46);L(-10,50);Q(-8,92,-7,132);L(-13,134);Q(-19,92,-23,46);shape(emperor.suit);
   M(6,40);L(13,38);Q(10,88,8,126);L(2,126);shape(i?emperor.silver:emperor.hi);
   M(-12,118);Q(0,124,13,118);L(11,126);Q(0,131,-11,125);shape(emperor.suit,empInk,1.15);
   disc(2,122,2.4,i?emperor.blue:emperor.cyan);
   c.restore();
  }
  // Pelindung lutut silver dengan node energi cyan.
  const kx=poseXY[j+2],ky=poseXY[j+3];
  const ku=atan2(kx-poseXY[j],ky-poseXY[j+1]),kv=atan2(poseXY[j+4]-kx,poseXY[j+5]-ky);
  const kt=atan2(sin(ku)+sin(kv),cos(ku)+cos(kv));
  c.save();c.translate(kx,ky);c.rotate(-kt);c.translate(female?12:14,0);
  if(female)c.scale(.89,.89);
  M(-12,-14);L(4,-22);L(14,-7);L(11,12);L(1,21);L(-12,12);Q(-18,0,-12,-14);
  shape(solid?b.base:i?empMid:emperor.silver,solid?null:empInk,1.85);
  if(!solid){
   M(-10,-12);L(-2,-17);L(-4,17);L(-10,11);shape(emperor.shadow);
   empNode(1,0,5.8,8.8,0,!!i);
  }
  c.restore();
  foot(j,p,plate,2.45);
  if(!solid){
   const ax=poseXY[j+4],ay=poseXY[j+5],bx=poseXY[j+6],by=poseXY[j+7];
   c.save();c.translate(ax,ay);c.rotate(atan2(by-ay,bx-ax)-atan2(16,38));
   M(-13,14);Q(4,16,22,12);line(i?empDeep:emperor.shadow,2.1);
   M(8,-2);Q(20,5,34,6);L(27,9);Q(16,7,8,-2);shape(i?emperor.silver:emperor.hi);
   c.restore();
  }
 }
 function empEarpiece(){
  c.save();c.translate(-8,-6);c.rotate(-.12);
  oval(0,0,13.5,14.8,0,solid?near:emperor.silver);
  if(!solid){
   c.beginPath();c.ellipse(0,0,13.5,14.8,0,0,TAU);line(empInk,2);
   M(-12,2);Q(-9,14,2,14);Q(10,13,12,4);Q(4,10,-4,9);shape(emperor.shadow);
   M(-10,-8);Q(-2,-14,8,-9);line(emperor.hi,1.8);
   empNode(1,0,8.2,9.2,0,false);
  }else if(glow){
   oval(1,0,7.2,8.1,0,emperor.cyan);
   oval(0,-1,3.4,3.8,0,empBright);
  }
  c.restore();
 }
 function empHair(flat){
  const rear=flat?-46:-69;
  M(-6,6);Q(-20,8,flat?-38:-45,4);L(-29,-1);
  Q(-41,1,rear+8,-10);Q(-45,-9,-39,-17);
  Q(-54,-16,rear,-31);B(-56,-30,-47,-39,-38,-48);
  Q(-50,-47,rear+3,-54);Q(-42,-53,-32,-63);
  Q(-44,-66,flat?-44:-55,-76);B(-35,-67,-22,-80,-6,-83);
  Q(6,-88,20,-84);Q(15,-92,-2,-92);Q(22,-95,30,-79);
  B(40,-76,48,-63,53,-51);Q(59,-45,62,-44);
  Q(55,-41,47,-45);B(53,-38,54,-28,48,-19);
  Q(46,-28,41,-31);Q(43,-22,36,-15);Q(37,-27,31,-37);
  Q(29,-28,22,-22);Q(24,-33,19,-40);Q(14,-30,8,-21);
  Q(9,-30,6,-37);Q(1,-27,0,-14);Q(-5,-14,-6,6);
  shape(solid?SOLID[0].base:emperor.silver,solid?null:empInk,2.05);
  if(solid)return;
  M(-44,-22);Q(-26,-23,-10,-44);Q(-13,-31,-20,-24);
  L(-9,-26);Q(-18,-10,-33,-2);L(-29,-9);Q(-40,-8,-44,-22);shape(emperor.shadow);
  M(-38,-45);Q(-18,-68,8,-71);Q(27,-72,39,-58);
  Q(24,-63,11,-61);Q(-6,-60,-18,-48);shape(empMid);
  M(-34,-58);Q(-12,-79,14,-79);L(-1,-73);L(4,-73);L(-14,-64);L(-11,-68);shape(emperor.hi);
  M(18,-76);Q(34,-70,45,-55);L(33,-62);L(35,-56);shape(emperor.hi);
  M(21,-52);Q(35,-41,33,-24);Q(38,-35,32,-47);shape(emperor.shadow);
  M(13,-54);Q(4,-37,-8,-26);Q(5,-31,14,-44);shape(emperor.shadow);
  M(-28,-48);Q(-10,-57,8,-54);line(emperor.shadow,1.25);
  M(24,-79);Q(17,-87,3,-88);line(emperor.hi,1.35);
 }

 // Genderuwo. Raksasa bungkuk berbulu lebat, cakar & taring tajam, ringan di HP.
 const gdrInk='#0F0A14',gdrSkinShade='#5C433C',gdrSkinHi='#A8867A',gdrMouth='#421622',gdrTongue='#8A3B48';
 const gdrFur=[paint(gdr.mid,gdr.dark,gdrInk,gdr.hi),paint('#2d2233','#140d19','#09050c','#4c3b50')];
 const gdrSkin=[paint(gdr.skin,gdrSkinShade,gdrInk,gdrSkinHi),paint('#654a42','#422e29','#140c0c','#846459')];
 function gdrPattern(){
  const by=RIGS.beast.bindY,m=TORSO_MESH.beast;
  // Punuk & surai bulu besar melengkung di atas punggung bungkuk.
  const hump=mesh([
   -36,-68,-58,-92,-76,-126,-88,-160,-84,-192,-64,-220,-34,-236,
   4,-238,38,-222,56,-196,42,-176,12,-170,-18,-156,-34,-126,-36,-92
  ],by);
  const humpHi=mesh([
   -72,-158,-70,-188,-52,-214,-24,-228,8,-230,36,-216,48,-198,
   24,-204,-6,-204,-34,-190,-54,-168
  ],by);
  const bellyShade=mesh([
   -62,-82,-48,-52,-32,-20,-12,18,16,42,48,38,64,12,62,-26,
   42,-48,18,-30,-8,-46,-30,-74
  ],by);
  const chestHi=mesh([
   14,-168,48,-162,74,-138,78,-108,60,-84,38,-96,52,-120,38,-146
  ],by);
  // Gerigi bulu di sepanjang punggung atas & punuk (satu kontur tertutup).
  const backTufts=mesh([
   -64,-76,-94,-88,-74,-108,-108,-126,-82,-144,-116,-168,-84,-184,
   -108,-208,-72,-218,-88,-242,-48,-240,-56,-262,-16,-248,-12,-266,
   20,-244,34,-256,52,-226,68,-232,62,-202,42,-200,26,-218,-10,-224,
   -46,-208,-68,-178,-70,-136,-58,-98
  ],by);
  const chestTufts=mesh([
   56,-150,86,-142,72,-124,96,-108,74,-92,90,-74,64,-62,74,-44,
   48,-36,54,-20,32,-18,46,-46,58,-80,62,-118
  ],by);
  return {m,hump,humpHi,bellyShade,chestHi,backTufts,chestTufts};
 }
 const gdrPanels=gdrPattern();
 // Gambar sekelompok rumbai bulu gerigi di sepanjang sisi kiri/kanan tulang lokal.
 function gdrTuftStrip(x,y0,y1,dir,count,amp,col,edge){
  if(count<2)return;
  M(x,y0);
  const step=(y1-y0)/count;
  for(let k=0;k<count;k++){
   const ya=y0+k*step,ym=ya+step*.48,yb=ya+step;
   const w=amp*(k%2?1.08:.82);
   L(x+dir*w,ym-step*.12);
   L(x+dir*w*.18,yb);
  }
  L(x-dir*6,y1);L(x-dir*6,y0);
  shape(col,edge,1.85);
 }
 function gdrBehind(){
  if(cfg.torsoTop!=='genderuwo_fur')return;
  // Rumbai punuk di belakang bahu & punggung atas.
  patch(gdrPanels.backTufts,solid?far:gdr.dark,solid?null:gdrInk,2.1);
 }
 function gdrTorso(){
  const p=gdrPanels,base=gdrFur[0];
  patch(p.hump,solid?near:base.base,solid?null:gdrInk,2.3);
  patch(p.m,solid?near:base.base,null,0);
  if(solid){
   patch(p.chestTufts,near);
   return;
  }
  patch(p.bellyShade,base.shade);
  patch(p.chestHi,gdr.hi);
  patch(p.humpHi,gdr.hi);
  // Sapuan highlight berlapis tipis di punuk agar terasa berbulu.
  skin(p.humpHi,shell);
  M(shell[2],shell[3]);Q(shell[6],shell[7],shell[10],shell[11]);
  Q(shell[14],shell[15],shell[18],shell[19]);line('#866e88',2.2);
  lineEdge(workXY,skin(p.m,workXY),gdrInk,2.55);
  patch(p.chestTufts,base.shade,gdrInk,1.8);
 }
 function gdrFurCuff(j,dist,rx,ry,i){
  c.save();localAxis(j);c.translate(0,dist);
  const col=solid?limbColour:gdrFur[i].base,sh=gdrFur[i].shade;
  M(-rx,-ry*.5);
  L(-rx-10,ry*.65);L(-rx*.55,ry*.35);L(-rx*.45,ry*1.08);
  L(0,ry*.45);L(rx*.42,ry*1.05);L(rx*.58,ry*.35);
  L(rx+10,ry*.65);L(rx,-ry*.5);Q(0,-ry*.95,-rx,-ry*.5);
  shape(col,solid?null:gdrInk,1.9);
  if(!solid){
   M(-rx*.9,-ry*.2);Q(0,ry*.25,rx*.9,-ry*.2);L(rx*.6,ry*.3);Q(0,ry*.6,-rx*.6,ry*.3);shape(sh);
  }
  c.restore();
 }
 function gdrHand(j,i){
  const sk=solid?SOLID[i]:gdrSkin[i],cl=solid?SOLID[i].base:gdr.claw;
  const x=poseXY[j+4],y=poseXY[j+5],ang=atan2(poseXY[j+5]-poseXY[j+3],poseXY[j+4]-poseXY[j+2]);
  c.save();c.translate(x,y);c.rotate(ang);
  const sc=i?.95:1.05;c.scale(sc,sc);
  // Punggung tangan & kepalan besar berwarna kulit.
  M(-4,-18);Q(8,-24,24,-22);L(38,-17);Q(46,-13,44,-4);
  L(46,4);Q(45,14,36,18);L(22,22);Q(6,22,-4,17);
  shape(sk.base,solid?null:gdrInk,2.25);
  if(!solid){
   M(-2,6);L(16,10);L(30,2);L(43,4);Q(43,13,35,17);L(21,21);Q(6,21,-2,15);shape(sk.shade);
   M(6,-19);Q(20,-21,34,-15);line(sk.detail,1.8);
   // Garis buku jari.
   M(24,-14);L(38,-12);M2(24,-4,41,-3);M2(22,6,39,8);line(gdrInk,1.65);
   // Ibu jari kuat di sisi atas/depan.
   M(8,-18);Q(19,-29,30,-23);Q(34,-18,26,-12);L(14,-13);shape(sk.base,gdrInk,1.8);
   M(14,-21);Q(21,-25,27,-21);line(sk.detail,1.2);
  }
  // 4 cakar melengkung besar pucat.
  const claws=[[28,-22,42,-29,34,-16],[40,-15,58,-18,43,-7],[42,-3,61,-2,43,5],[39,9,54,14,36,16]];
  for(let k=0;k<4;k++){
   const q=claws[k];
   M(q[0],q[1]);Q((q[0]+q[2])*.55,q[1]-3,q[2],q[3]);Q((q[2]+q[4])*.5,q[3]+2,q[4],q[5]);
   shape(cl,solid?null:gdrInk,1.65);
  }
  c.restore();
 }
 function gdrFoot(j,i){
  const sk=solid?SOLID[i]:gdrSkin[i],cl=solid?SOLID[i].base:gdr.claw;
  const ax=poseXY[j+4],ay=poseXY[j+5],bx=poseXY[j+6],by=poseXY[j+7],tx=poseXY[j+8],ty=poseXY[j+9];
  const phi=atan2(ty-by,tx-bx);
  // Posisikan terhadap ankle, lalu ikuti orientasi ball -> toe agar sol rata di y=0.
  c.save();c.translate(bx,by);c.rotate(phi);
  // Di ruang lokal ini, lantai tepat berada di y = +10.
  M(-62,-18);Q(-76,-8,-72,8);Q(-64,10,-48,10);L(28,10);
  Q(38,8,36,-4);Q(26,-14,6,-18);Q(-18,-26,-38,-28);Q(-54,-26,-62,-18);
  shape(sk.base,solid?null:gdrInk,2.25);
  if(!solid){
   M(-70,2);Q(-40,6,26,5);L(34,2);Q(36,8,28,10);L(-48,10);Q(-66,10,-70,2);shape(sk.shade);
   M(-44,-24);Q(-18,-22,6,-14);line(sk.detail,1.75);
   M(6,-10);L(22,-8);M2(8,-2,25,-1);line(gdrInk,1.45);
  }
  // 3 cakar kaki besar rata menyentuh lantai.
  const fc=[[26,-11,44,-10,30,-3],[30,-3,49,0,32,5],[29,4,46,8,28,9.5]];
  for(let k=0;k<3;k++){
   const q=fc[k];
   M(q[0],q[1]);Q(q[2]-3,q[1]-1.5,q[2],q[3]);L(q[4],q[5]);
   shape(cl,solid?null:gdrInk,1.55);
  }
  c.restore();
 }
 function gdrLimbs(j,i,arm,p,b){
  const fur=solid?b:gdrFur[i];
  const col=solid?b.base:fur.base,sh=solid?b.base:fur.shade,hi=fur.detail;
  const edge=solid?null:gdrInk;
  const uLen=Math.hypot(poseXY[j+2]-poseXY[j],poseXY[j+3]-poseXY[j+1]);
  const lLen=Math.hypot(poseXY[j+4]-poseXY[j+2],poseXY[j+5]-poseXY[j+3]);
  if(arm){
   // Rumbai bulu luar lengan atas & bawah (digambar di belakang/tepi tabung).
   c.save();localAxis(j);
   gdrTuftStrip(-p.back[4]-2,14,uLen-8,-1,5,17,sh,edge);
   gdrTuftStrip(p.front[4],22,uLen-14,1,4,13,col,edge);
   c.restore();
   c.save();localAxis(j+2);
   gdrTuftStrip(-p.back[15]-2,12,lLen-14,-1,5,16,sh,edge);
   gdrTuftStrip(p.front[15],18,lLen-18,1,4,12,col,edge);
   c.restore();
   tube(p,fur,true,0,END,0,i);
   // Mantel bahu berbulu tebal melengkung.
   c.save();localAxis(j);
   M(-48,4);Q(-54,-34,-12,-46);Q(32,-48,44,-14);Q(42,24,10,34);Q(-30,36,-48,4);
   shape(col,edge,2.2);
   if(!solid){
    M(-36,-22);Q(-4,-42,30,-22);Q(6,-30,-28,-12);shape(hi);
    M(-42,6);L(-56,18);L(-38,24);L(-48,38);L(-24,34);shape(sh,gdrInk,1.65);
    M(12,28);L(28,38);L(30,22);L(44,24);L(38,8);shape(col,gdrInk,1.5);
   }
   c.restore();
   // Highlight bulu di sisi depan/atas lengan bawah.
   if(!solid){
    c.save();localAxis(j+2);
    M(10,16);Q(28,lLen*.45,14,lLen-18);Q(20,lLen*.45,4,24);shape(hi);
    c.restore();
   }
   const armed=!i&&armedSlot;
   if(armed)weapon(false);
   gdrHand(j,i);
   gdrFurCuff(j+2,lLen-10,27,16,i);
   return;
  }
  // Kaki kekar berbulu + rumbai luar.
  c.save();localAxis(j);
  gdrTuftStrip(-p.back[4]-2,10,uLen-10,-1,4,16,sh,edge);
  gdrTuftStrip(p.front[4],18,uLen-16,1,3,11,col,edge);
  c.restore();
  c.save();localAxis(j+2);
  gdrTuftStrip(-p.back[15]-2,10,lLen-14,-1,4,14,sh,edge);
  gdrTuftStrip(p.front[15],16,lLen-16,1,3,10,col,edge);
  c.restore();
  tube(p,fur,false,0,END,0,i);
  if(!solid){
   c.save();localAxis(j);
   M(12,18);Q(34,uLen*.5,20,uLen-14);Q(24,uLen*.5,6,26);shape(hi);
   c.restore();
  }
  gdrFoot(j,i);
  gdrFurCuff(j+2,lLen-10,28,15,i);
 }
 function gdrHead(theta,expr,inAir){
  // Lawan sebagian kemiringan tulang belakang agar kepala tetap menatap garang ke depan.
  const flat=!inAir&&down;
  const rot=flat?theta:inAir?theta:theta*.22+.06;
  const roar=expr==='shout',hurt=expr==='hurt';
  c.save();c.translate(poseXY[10],poseXY[11]);c.rotate(rot);
  c.translate(flat?6:20,flat?-8:-14);
  const edge=solid?null:gdrInk;
  // Telinga jauh lancip (terintip di atas).
  M(2,-36);L(16,-78);L(30,-42);shape(solid?far:gdr.dark,edge,1.8);
  // Surai/cranium bulu besar dengan gerigi menyapu ke belakang.
  M(-22,38);Q(-54,32,-68,8);L(-86,10);L(-70,-10);L(-90,-22);L(-68,-32);
  L(-82,-52);L(-54,-50);L(-60,-74);L(-28,-64);L(-24,-86);L(6,-68);
  L(22,-80);L(32,-56);Q(52,-48,54,-24);Q(58,8,44,32);Q(14,48,-22,38);
  shape(solid?near:gdr.mid,edge,2.35);
  if(!solid){
   M(-56,-44);Q(-24,-74,24,-54);Q(-4,-54,-36,-32);shape(gdr.hi);
   M(-18,-68);L(-14,-82);L(6,-64);L(18,-74);L(24,-54);Q(2,-62,-18,-68);shape('#866e88');
   M(-62,6);Q(-38,34,26,38);Q(-14,44,-54,28);shape(gdr.dark);
  }
  // Telinga dekat besar lancip ke samping-atas.
  M(-18,-18);L(-56,-62);L(-42,-16);Q(-30,-4,-18,-18);
  shape(solid?near:gdr.mid,edge,2);
  if(!solid){
   M(-22,-18);L(-48,-52);L(-36,-18);shape(gdr.skin,gdrInk,1.25);
   M(-26,-20);L(-44,-44);L(-32,-22);shape(gdrSkinShade);
  }
  if(!solid){
   // Wajah kulit terbuka (#87685E).
   M(-2,-24);Q(18,-36,44,-30);Q(56,-20,56,-2);Q(58,18,46,32);
   Q(22,40,0,28);Q(-10,12,-2,-24);
   shape(gdr.skin,gdrInk,2.15);
   // Bayangan pipi & rahang.
   M(-2,2);Q(10,24,44,30);Q(20,38,0,28);Q(-9,16,-2,2);shape(gdrSkinShade);
   // Rongga mata gelap.
   M(6,-18);Q(28,-22,48,-12);Q(42,-2,18,-2);Q(6,-6,6,-18);shape(gdr.dark);
   // Mata merah menyala (#F44336 + inti kuning-oranye).
   if(hurt){
    M(12,-10);L(42,-14);M2(14,-14,40,-7);line(gdr.eye,3.2);
   }else{
    M(12,-14);Q(28,-16,44,-10);Q(36,-2,18,-4);Q(10,-7,12,-14);shape(gdr.eye);
    oval(30,-10,5.2,3.4,.12,'#FFAB40');
    disc(31,-10.5,1.9,'#FFF176');
   }
   // Alis tebal gelap sangat tajam/garang.
   M(2,-24);L(22,-32);L(50,-16);L(46,-8);L(18,-18);L(4,-14);
   shape(gdr.dark,gdrInk,1.75);
   // Hidung / moncong lebar.
   M(22,-2);Q(38,-8,54,-2);Q(60,4,52,10);Q(36,12,22,7);Q(18,2,22,-2);
   shape(gdrSkinHi,gdrInk,1.55);
   oval(36,4,3.8,2.6,.2,gdrInk);oval(48,3.2,3.4,2.4,-.2,gdrInk);
   // Mulut lebar & taring tajam (#F2E7C7).
   if(roar){
    M(8,14);Q(30,8,54,14);Q(58,28,44,40);Q(22,44,8,32);Q(2,22,8,14);
    shape(gdrMouth,gdrInk,2.1);
    M(16,32);Q(32,26,44,36);Q(30,42,16,32);shape(gdrTongue);
    // Deret gigi kecil.
    M(22,12);L(26,18);L(30,12);L(34,18);L(38,12);shape(gdr.claw,gdrInk,1.1);
    M(22,36);L(26,30);L(30,36);L(34,30);L(38,36);shape(gdr.claw,gdrInk,1.1);
    // 2 taring atas tajam.
    M(14,13);L(19,27);L(24,12);shape(gdr.claw,gdrInk,1.55);
    M(40,12);L(45,26);L(49,13);shape(gdr.claw,gdrInk,1.55);
    // 2 taring bawah besar mencuat ke atas.
    M(11,31);L(15,15);L(21,34);shape(gdr.claw,gdrInk,1.7);
    M(41,35);L(47,16);L(51,32);shape(gdr.claw,gdrInk,1.7);
   }else{
    M(8,18);Q(30,13,52,17);Q(50,26,32,28);Q(14,28,8,18);
    shape(gdrMouth,gdrInk,1.9);
    // Gigi tengah.
    M(24,16);L(27,22);L(31,16);L(35,22);L(38,16);shape(gdr.claw,gdrInk,1);
    // 2 taring atas tajam.
    M(17,16);L(21,26);L(25,15);shape(gdr.claw,gdrInk,1.4);
    M(38,16);L(42,25);L(45,16);shape(gdr.claw,gdrInk,1.4);
    // 2 taring bawah besar mencuat keluar di atas bibir.
    M(10,24);L(13,9);L(19,26);shape(gdr.claw,gdrInk,1.65);
    M(43,25);L(49,9);L(52,23);shape(gdr.claw,gdrInk,1.65);
   }
  }else if(glow){
   M(12,-14);Q(28,-16,44,-10);Q(36,-2,18,-4);Q(10,-7,12,-14);shape(gdr.eye);
   oval(30,-10,4.2,2.8,.12,'#FFF176');
  }
  c.restore();
 }

 function begin(ctx,config,o,girl,isShadow,palette,body,rotation,worldFloor,lift,clock,id){
  c=ctx;female=girl;solid=isShadow;style=palette;model=body;rig=cloth[girl?1:0];empClip=id;
  cfg=config||presets.polos;glow=!!o.shadowEyes;
  arms=armId(cfg);legs=legId(cfg);
  armedSlot=cfg.weapon==='star_staff'||cfg.weapon==='scythe'||cfg.weapon==='cyan_sword'||cfg.weapon==='crescent_staff';
  const phase=Number.isFinite(o.phase)?o.phase*TAU:(o.time||0)*2.4;
  wave=sin(phase);lag=sin(phase-.85);flap=sin(phase*2-.45);
  motion=Math.max(-1,Math.min(1,(o.velocityX||0)/240));
  const impulse=Math.max(-1,Math.min(1,(o.upperVelocityX||0)/740));
  motion=.68*motion+.62*impulse;
  swish=.67*lag+.21*flap-.38*motion;
  roll=rotation;
  airborne=Math.abs(roll)>.00001&&Math.abs(roll-TAU)>.00001;
  gripping=id===2;
  airLag=airborne?sin(roll*.5):0;
  floor=worldFloor;
  const pelvisH=floor-poseXY[1],neckH=floor-poseXY[9];
  const hasGround=Number.isFinite(o.groundY);
  const bodyH=Math.max(pelvisH,neckH);
  const nearFloor=!hasGround||bodyH<118;
  down=!airborne&&mat[1]<-.88&&nearFloor;
  if(down&&!hasGround)floor=poseXY[1]+50;
  draft=id===9?(o.fxWeight??1):0;
  if(lift>.2){
   lag+=.36*lift*sin(clock*4.2);flap+=.44*lift*sin(clock*6.2);
   swish+=.42*lift*sin(clock*4.2-.6);motion+=.23*lift+.47*draft;
  }
  aim=Number.isFinite(o.weaponAngle)?o.weaponAngle:
    o.clipId!=null&&id>=0&&A.weaponAngle?A.weaponAngle(id,o.phase||0):
    id===8||id===9?A.Flight.angle(id,o.phase||0):down?PI*.5:.31+.15*atan2(poseXY[43]-poseXY[41],poseXY[42]-poseXY[40]);
  if(down){
   const flatAim=PI*.5+.012;
   if(Number.isFinite(o.weaponAngle)&&hasGround){
    const flatT=Math.max(0,Math.min(1,(118-bodyH)/48))*Math.max(0,Math.min(1,(-mat[1]-.88)/.10));
    aim+=atan2(sin(flatAim-aim),cos(flatAim-aim))*flatT;
   }else aim=flatAim;
  }
  if(cfg.weapon==='cyan_sword'||cfg.weapon==='crescent_staff')setGripPose(o,cfg.weapon==='crescent_staff',id);
  if(airborne)aim+=roll;
 }
 function emblem(src,colour,shade,shine,edge){
  skin(src,shell);
  M(shell[0],shell[1]);for(let i=2;i<16;i+=2)L(shell[i],shell[i+1]);
  shape(colour,edge,1.4);
  const x=.5*(shell[4]+shell[12]),y=.5*(shell[5]+shell[13]);
  M(shell[0],shell[1]);L(shell[14],shell[15]);L(shell[12],shell[13]);L(x,y);shape(shine);
  M(shell[4],shell[5]);L(shell[6],shell[7]);L(shell[8],shell[9]);L(x,y);shape(shade);
  M(shell[8],shell[9]);L(shell[10],shell[11]);L(x,y);shape(shade);
  M(x,y-5);L(x+3.1,y);L(x,y+5);L(x-3.1,y);shape(shine);
 }
 function top(){
  const id=cfg.torsoTop,d=model,r=rig;
  if(!id||id==='none')return;
  if(id==='akane_dress'){winterDress();return}
  if(id==='aryasena_vest'){iceVest();return}
  if(id==='emperor_armor'){empArmorTop();return}
  if(id==='genderuwo_fur'){gdrTorso();return}
  if(id==='tank'){
   patch(d.tank,solid?near:RED[0].base);
   if(!solid){
    patch(d.tankShade,RED[0].shade);patch(d.chest,RED[0].shade);
    lineEdge(workXY,skin(d.tank,workXY),RED[0].ink,2.2);
    if(female)patch(d.mark,'#fff1d7');
   }
   return;
  }
  const isCoat=id==='andre_coat',outer=down?r.flatTop:r.shell,rear=down?r.flatBack:r.yoke;
  patch(outer,solid?near:isCoat?coat:snow);
  if(solid)return;
  if(isCoat){
   patch(rear,'#1c1a25');patch(r.ivory,cream,ink,1.15);
   patch(r.front,cream);patch(r.piping,gold);patch(r.rightGold,gold);
   emblem(r.crest,gold,brass,light,ink);
  }else{
   patch(r.side,'#dc9ab3');patch(rear,berry);patch(r.shine,'#eac1d1');
   patch(r.bib,style[0].base);patch(r.seam,rose,wine,1.05);
   const n=skin(r.seam,workXY);
   M(workXY[0],workXY[1]);sweepLine(workXY,0,Math.min(n-2,8));line(gold,1.75);
   emblem(r.star,rose,berry,'#ffe4ec',wine);
  }
  lineEdge(workXY,skin(outer,workXY),isCoat?ink:wine,2.35);
 }
 function sweepLine(a,k,last){
  for(;k<last;k+=2)Q(a[k],a[k+1],(a[k]+a[k+2])*.5,(a[k+1]+a[k+3])*.5);
  L(a[last],a[last+1]);
 }
 function collar(){
  if(cfg.neckwear==='akane_ribbon'){winterCollar();return}
  if(cfg.neckwear==='aryasena_scarf'){iceScarf();return}
  if(cfg.neckwear==='emperor_collar'){empCollar();return}
  if(cfg.neckwear!=='cowl')return;
  patch(rig.collar,solid?near:cream,ink,2.1);
  if(solid)return;
  patch(rig.scarfFold,'#cbbbc9');
  patch(rig.rim,gold,brass,1);
  lineEdge(workXY,skin(rig.collar,workXY),ink,2);
 }
 let capeLimit=0,capeStretch=1,capeCos=1,capeSin=0;
 function capeX(x,y){return x*capeCos-y*capeStretch*capeSin}
 function capeY(x,y){return Math.min(capeLimit,x*capeSin+y*capeStretch*capeCos)}
 function capeM(x,y){M(capeX(x,y),capeY(x,y))}
 function capeL(x,y){L(capeX(x,y),capeY(x,y))}
 function capeQ(x,y,u,v){Q(capeX(x,y),capeY(x,y),capeX(u,v),capeY(u,v))}
 function capeB(x,y,u,v,a,b){B(capeX(x,y),capeY(x,y),capeX(u,v),capeY(u,v),capeX(a,b),capeY(a,b))}
 function cape(){
  const x=poseXY[6]-mat[12]*12,y=poseXY[7]-mat[13]*12;
  capeLimit=floor-y-4; // sisakan ruang untuk ketebalan garis
  capeStretch=down?1:Math.min(298+6*wave,Math.max(0,capeLimit)*.965)/303;
  const theta=roll-.48*airLag+.88*draft;
  capeCos=cos(theta);capeSin=sin(theta);
  const drift=swish*20-23*motion;
  c.save();c.translate(x,y);
  if(down){
   capeM(-6,-18);capeB(-75,-13,-140,-30,-170,6);capeQ(-167,26,-106,27);capeB(37,40,186,34,240,27);
   capeQ(206,-5,110,-5);capeL(5,-9);shape(solid?far:'#ba742a',solid?null:ink,2);
   if(!solid){capeM(-161,8);capeQ(-57,34,176,23);capeQ(37,37,-146,20);shape(gold)}
  }else{
   const end=-194+drift,mid=-96+drift*.56;
   capeM(12,-16);capeB(-84,19,-69,165,end,258);capeB(end-7,279,mid,305,-34,291);
   capeQ(12,288,29,251);capeB(-5,198,24,54,12,-16);
   shape(solid?far:'#c28130',solid?null:ink,2.4);
   if(!solid){
    capeM(end+1,258);capeB(end+43,239,mid-10,276,-44,265);capeQ(-65,295,mid-18,289);
    capeQ(end+7,281,end+1,258);shape('#805025');
    capeM(11,-15);capeB(-82,20,-69,165,end,258);capeB(end+47,236,mid-38,288,-51,276);
    capeB(-65,207,9,192,11,-15);shape('#e7a33c','#704224',1.4);
    capeM(-4,14);capeB(-51,109,-89,215,end+12,253);capeQ(end+44,247,mid-33,265);
    capeB(-84,227,-54,145,-4,14);shape('#ffc957');
    capeM(3,29);capeQ(-33,202,mid-26,266);capeQ(mid-2,276,mid+8,273);capeQ(-45,203,3,29);shape('#b97529');
    capeM(-20,62);capeQ(-82,219,end+44,242);capeQ(-99,200,-20,62);shape('#ffe39a');
    capeM(end+1,258);capeB(end+47,236,mid-38,288,-51,276);line('#ffde86',3);
    capeM(end+3,262);capeQ(mid-39,287,mid-10,287);line('#613c24',1.45);
   }
  }
  c.restore();
 }
 // Bulu luar dan lapisan penutup berpangkal di belikat.
 const feathers=new F([-233,-120,18,-219,-86,17,-216,-48,18,-205,-7,19,-185,28,18,-169,64,18,-142,93,17,-106,114,16,-78,119,13]);
 function wing(back){
  const dark=back?'#6b2344':'#79213f';
  const tip=back?'#db799e':'#ffdeec',body=back?'#a13967':'#fa94b5';
  c.save();c.translate(poseXY[6]-mat[12]*15,poseXY[7]-mat[13]*15-3);
  if(down){c.rotate(.91);c.scale(.6,.29)}
  else{
   c.rotate(roll-.31*airLag+(back?-.23:.015)+.065*wave+.034*flap-.115*motion);
   if(back)c.scale(.88,.95);
  }
  M(4,-6);Q(-87,-52,-169,-79);Q(-124,53,-59,83);Q(-5,57,4,-6);
  shape(solid?far:dark,solid?null:wine,1.7);
  for(let i=8;i>=0;i--){
   const a=i*3,x=feathers[a],y=feathers[a+1],h=feathers[a+2];
   const ox=-9-i*1.9,oy=-11+i*4.1;
   M(ox,oy);B(x*.48,oy*-0.2+y*.27-h,x*.82,y-h*.6,x,y);
   B(x*.83,y+h*.95,x*.58,y*.66+h,ox,oy+16);
   Q(ox+9,oy+1,ox,oy);
   shape(solid?far:i<3?tip:i<5?body:i<7?(back?'#922f50':'#d84272'):(back?'#75223f':'#a42850'),solid?null:wine,1.55);
   if(!solid){
    M(x+5,y+1);Q(x*.64,y*.64+1,ox,oy+6);L(ox-5,oy+17);
    Q(x*.74,y*.78+h*.78,x+5,y+1);shape(i<3?body:i<5?'#d54c7a':dark);
    M(x+8,y);Q(x*.77,y*.78-6,x*.53,y*.51-5);Q(x*.8,y*.85,x+8,y);shape(i<4?'#fff5f7':body);
   }
  }
  for(let i=5;i>=0;i--){
   const x=-134+i*13,y=-53+i*23;
   M(1,-15);Q(x*.58,y*.56-12,x,y);B(x+13,y+17,-24,y*.69+16,-5,22);Q(7,7,1,-15);
   shape(solid?far:i<3?body:'#cb487a',solid?null:dark,1.3);
   if(!solid){M(x+3,y);Q(x*.35,y*.45,-8,11);Q(-38,y*.49+7,x+3,y);shape(i<3?tip:'#ff8cac')}
  }
  c.restore();
 }
 function behind(withTail,headDepth){
  if(cfg.torsoTop==='genderuwo_fur')gdrBehind();
  if(cfg.outerBack==='gold_cape')cape();
  if(cfg.outerBack==='pink_wings'){wing(true);wing(false)}
  if(cfg.outerBack==='aryasena_cloak')iceCloak();
  if(cfg.hair==='akane'){
   c.save();c.translate(poseXY[10],0);c.scale(headDepth,1);c.translate(-poseXY[10],0);
   longHair();c.restore();
  }
  if(cfg.outerBack==='akane_bow')winterBow();
  if(withTail||cfg.hair==='aryasena'){
   c.save();c.translate(poseXY[10],0);c.scale(headDepth,1);c.translate(-poseXY[10],0);
   if(withTail)ponytail();else lowTail();
   c.restore();
  }
 }
 function innerPalette(ix){
  if(cfg.bottom==='emperor_fins')return empSuit[ix];
  if(cfg.bottom==='aryasena_tails')return trousers[ix];
  if(cfg.bottom==='shorts')return BLUE[ix];
  if(cfg.bottom==='andre_tails')return dark[ix];
  if(cfg.bottom==='yaya_skirt'||cfg.bottom==='akane_skirt')return shorts[ix];
  if(legs==='aryasena_set')return trousers[ix];
  if(legs==='andre_set')return dark[ix];
  if(legs==='emperor_set')return empSuit[ix];
  return null;
 }
 function hips(){
  const b=innerPalette(0);
  if(!b)return;
  const hip=down?rig.flatHip:model.pants;
  patch(hip,solid?near:b.base);
  if(solid)return;
  patch(down?rig.flatShade:model.briefShade,b.shade);
  lineEdge(workXY,skin(hip,workXY),b.ink,2.25);
 }
 function diamond(x,y,w,h,outer,inner,lightSide,darkSide){
  M(x,y-h);L(x+w,y);L(x,y+h);L(x-w,y);shape(outer,ink,1.6);
  M(x,y-h);L(x,y);L(x-w,y);shape(lightSide);
  M(x,y+h);L(x,y);L(x+w,y);shape(darkSide);
  M(x,y-h*.55);L(x+w*.48,y);L(x,y+h*.55);L(x-w*.48,y);shape(inner,ink,1.05);
  M(x,y-h*.45);L(x+w*.23,y);L(x-w*.31,y+.6);shape('#fff2cb');
 }
 function lockPelvis(){
  c.translate(poseXY[0],poseXY[1]);c.rotate(atan2(mat[1],mat[0]));
 }
 function prepareHem(){
  const a=mat[0],b=mat[1];
  const u=(poseXY[30]-poseXY[28])*a+(poseXY[31]-poseXY[29])*b;
  const v=(poseXY[30]-poseXY[28])*(-b)+(poseXY[31]-poseXY[29])*a;
  const f=(poseXY[14]-poseXY[12])*a+(poseXY[15]-poseXY[13])*b;
  const h=(poseXY[14]-poseXY[12])*(-b)+(poseXY[15]-poseXY[13])*a;
  const lift=Math.max(0,Math.min(1,(atan2(u,v)-.38)/1.20));
  const bend=Math.min(1,Math.max(0,(atan2(f,h)-.64)*1.28));
  const fan=down?0:Math.max(lift,bend*.7);
  const bias=.05*wave+.048*lag+.11*motion;
  const left=down?-.315:-.91-fan*.18+bias;
  const right=down? .355:.86+.76*fan+.08*bend+bias;
  const skirt=cfg.bottom==='yaya_skirt'||cfg.bottom==='akane_skirt',length=cfg.bottom==='akane_skirt'?117:skirt?105:124;
  for(let i=0;i<=5;i++){
   const u=i*.2,t=left+(right-left)*u;
   const r=length+(skirt?0:7*(1-u))+.023*length*sin(u*4+wave);
   folds[2*i]=sin(t)*r;
   folds[2*i+1]=-39+cos(t)*r-(skirt?0:9)*u+(down?0:8*fan*(1-u));
  }
 }
 function bottomBack(){
  if(cfg.bottom==='akane_skirt'){prepareHem();winterSkirtBack();return}
  if(cfg.bottom==='aryasena_tails'){iceTails(true);return}
  if(cfg.bottom==='emperor_fins'){empFins(true);return}
  const skirt=cfg.bottom==='yaya_skirt';
  if(!skirt&&cfg.bottom!=='andre_tails')return;
  prepareHem();c.save();lockPelvis();
  const x=folds[0]-6,y=folds[1],u=folds[10]+4,v=folds[11];
  M(-32,-45);Q(down?-41:-67,-29,x,y);
  B(x+13,y+22,4,skirt?83:52,u,v+7);Q(70,-28,33,-43);
  shape(solid?far:skirt?'#801f49':'#1f1b2c',solid?null:ink,2);
  if(!solid){
   M(x,y+1);Q(-31,skirt?66:78,5,skirt?53:69);L(-11,4);Q(-47,-11,x,y+1);shape(skirt?'#c64b75':'#594657');
  }
  c.restore();
 }
 // Mantel Andre memakai dua keping terpisah dengan bukaan di depan.
 // Enam titik kelim mengikuti sumbu pinggul dan sudut kedua paha.
 function coatTails(){
  const ax=folds[0],ay=folds[1],bx=folds[4],by=folds[5]+3;
  const ex=folds[6]-9,ey=folds[7]-3,fx=folds[6]+13,fy=folds[7]-11;
  const gx=folds[10],gy=folds[11],mx=folds[8]+2,my=folds[9]-7;
  // Panel paha depan. Lis putih mengikuti sisi belahan sampai kelim.
  M(12,-44);Q(27,-43,35,-42);Q(50,-30,gx,gy);
  L(mx,my);L(fx,fy);Q(22,-19,12,-44);
  shape(solid?near:gold,solid?null:ink,2.1);
  if(!solid){
   M(14,-42);L(33,-42);Q(48,-29,gx*.92+2,gy*.92-2);
   L(mx*.94+1,my*.93-2);L(fx*.94+2,fy*.93-2);Q(23,-18,14,-42);shape(coat);
   M(16,-42);L(23,-42);L(mx*.83+3,my*.91-2);L(fx*.94+2,fy*.93-2);Q(23,-18,16,-42);shape(cream);
   M(28,-41);Q(48,-24,gx*.92+2,gy*.92-2);L(mx*.94+1,my*.93-2);shape('#211e29');
   M(15,-39);Q(20,-8,fx,fy);line(gold,3);
  }
  // Panel panjang belakang, lengkung luar tanpa gerigi.
  M(-35,-44);L(16,-43);Q(21,-17,ex,ey);
  L(bx,by);Q(ax+15,ay+22,ax,ay);Q(down?-40:-62,-14,-35,-44);
  shape(solid?near:gold,solid?null:ink,2.2);
  if(solid)return;
  const x=ax*.93-2,y=ay*.92-3,u=bx*.94,v=by*.94-3;
  M(-34,-43);L(13,-42);Q(17,-18,ex-3,ey-7);
  L(u,v);Q(x+12,y+20,x,y);Q(down?-39:-60,-13,-34,-43);shape(coat);
  M(-34,-43);Q(down?-39:-69,11,x,y);Q(x+7,y+10,x+14,y+12);Q(down?-37:-51,-8,-28,-42);shape('#1c1925');
  M(-18,-43);Q(-32,6,folds[2]*.74,folds[3]*.74-8);
  L(folds[2]*.74+11,folds[3]*.74-10);Q(-14,3,-18,-43);shape('#423844');
  M(-1,-43);L(13,-42);Q(17,-18,ex-3,ey-7);
  L(u,v);Q(u+17,15,-1,-43);shape(cream);
  M(-1,-43);Q(u+10,12,u,v);L(u+7,v-1);Q(u+23,18,-1,-43);shape('#d4c5d2');
  M(-35,-44);Q(down?-40:-62,-14,ax,ay);Q(ax+15,ay+22,bx,by);L(ex,ey);Q(21,-17,16,-43);line(ink,1.9);
  M(x,y);Q(x+20,y+21,u,v);L(ex-3,ey-7);line(light,1.1);
 }
 function skirtFront(){
  // Satu bidang dasar menutup sela lipit, termasuk pada mode siluet.
  M(-35,-43);Q(-43,-23,folds[0],folds[1]);
  for(let i=0;i<10;i+=2){
   L((folds[i]+folds[i+2])*.5,(folds[i+1]+folds[i+3])*.5+10);
   L(folds[i+2],folds[i+3]);
  }
  Q(56,-25,35,-43);shape(solid?near:berry,solid?null:wine,1.6);
  if(solid)return;
  for(let i=4;i>=0;i--){
   const k=i*2,ax=folds[k],ay=folds[k+1],bx=folds[k+2],by=folds[k+3];
   const sx=-35+i*14,ex=sx+14.6,ty=-43;
   const centerX=(ax+bx)*.5,tip=(ay+by)*.5+10;
   M(sx,ty);Q((sx+ax)*.5+3,ty+(ay-ty)*.39,ax,ay);
   L(centerX,tip);L(bx,by);Q((ex+bx)*.5-4,ty+(by-ty)*.4,ex,ty);L(sx,ty);
   shape(rose,wine,1.9);
   M(sx+1,ty);L(ax*.88+sx*.12,ay*.93+ty*.07);
   L(centerX*.92+(sx+7)*.08,tip*.92+ty*.08);
   L(bx*.95+ex*.05,by*.93+ty*.07);L(ex-.6,ty);shape(i===0?'#dba5bb':i===4?'#ffe2e7':snow);
   M(sx+1,ty);L(ax*.88+sx*.12,ay*.93+ty*.07);
   L(ax*.66+bx*.23+sx*.11,ay*.78+by*.14+ty*.08);L(sx+3.5,ty);
   shape(i===0?'#bc7497':'#edb6ca');
  }
 }
 function bottomFront(){
  if(cfg.bottom==='akane_skirt'){winterSkirt();return}
  if(cfg.torsoTop==='akane_dress'&&(!cfg.bottom||cfg.bottom==='none'))winterBelt();
  if(cfg.torsoTop==='emperor_armor'&&(!cfg.bottom||cfg.bottom==='none'))empBelt();
  if(cfg.bottom==='emperor_fins'){empFins(false);return}
  if(cfg.bottom==='aryasena_tails'){iceTails(false);return}
  const skirt=cfg.bottom==='yaya_skirt';
  if(cfg.bottom==='shorts'){
   patch(model.belt,solid?near:'#202f56',BLUE[0].ink,1.65);
   if(!solid)patch(model.stripe,BLUE[0].detail);
  }
  if(!skirt&&cfg.bottom!=='andre_tails')return;
  c.save();lockPelvis();
  if(skirt)skirtFront();else coatTails();
  c.restore();
  patch(rig.waist,solid?near:gold,skirt?wine:ink,2);
  if(!solid){
   patch(rig.streak,light);
   skin(rig.waist,shell);
   const x=shell[6]*.74+shell[4]*.26,y=(shell[7]+shell[11])*.5;
   c.save();c.translate(x,y);c.rotate(atan2(mat[5],mat[4]));
   diamond(0,-1,skirt?9:12,skirt?8:11,gold,skirt?berry:brass,light,'#ca7921');
   c.restore();
  }
 }
 // Rentang t berada pada rantai dua tulang. Ukuran manset diinterpolasi
 // dari kedua sisi profil untuk mencegah geser saat siku ditekuk.
 function band(p,start,end,tint,shine,depth){
  const low=start>=.50,j=low?1:0;
  let k=low?11:1;
  while(k<END&&p.t[k]<start)k++;
  const f=(start-p.t[k-1])/(p.t[k]-p.t[k-1]);
  const front=p.front[k-1]+(p.front[k]-p.front[k-1])*f+depth;
  const back=p.back[k-1]+(p.back[k]-p.back[k-1])*f+depth;
  while(k<END&&p.t[k]<end)k++;
  const t=(end-p.t[k-1])/(p.t[k]-p.t[k-1]);
  const ef=p.front[k-1]+(p.front[k]-p.front[k-1])*t+depth;
  const eb=p.back[k-1]+(p.back[k]-p.back[k-1])*t+depth;
  const i=limbIndex+2*j,x=poseXY[i],y=poseXY[i+1],dx=poseXY[i+2]-x,dy=poseXY[i+3]-y;
  const len=Math.sqrt(dx*dx+dy*dy);
  const a=(2*start-j)*len,b=(2*end-j)*len;
  c.save();c.translate(x,y);c.rotate(atan2(-dx,dy));
  M(-back,a);Q(0,a+3,front,a);L(ef,b);Q(0,b+3,-eb,b);L(-back,a);
  shape(solid?limbColour:tint,solid?null:ink,1.15);
  if(!solid){
   M(-back+1,a+.5);L(-back*.4,a+1.5);L(-eb*.41,b+.5);L(-eb+1,b-.45);shape(tint===gold||tint===trimGold?brass:tint==='#cc8737'?'#84522e':'#b98099');
   M(1,a+1);L(7,a+1);L(4,b+.85);L(-1,b+.85);shape(shine);
  }
  c.restore();
 }
 let limbIndex=0,limbColour=near;
 function kneecap(j,ix){
  const x=poseXY[j+2],y=poseXY[j+3];
  const u=atan2(poseXY[j+2]-poseXY[j],poseXY[j+3]-poseXY[j+1]);
  const v=atan2(poseXY[j+4]-x,poseXY[j+5]-y);
  const theta=atan2(sin(u)+sin(v),cos(u)+cos(v));
  c.save();c.translate(x,y);c.rotate(-theta);c.translate(female?12:14,0);
  if(female)c.scale(.91,.91);
  M(-15,-14);L(4,-24);L(14,-8);L(12,11);L(3,22);L(-15,13);Q(-22,1,-15,-14);
  shape(solid?limbColour:ix?'#9e6134':brass,solid?null:ink,1.9);
  if(!solid)diamond(-1,0,14,20,ix?'#c48333':gold,ix?'#624530':cream,ix?gold:light,brass);
  c.restore();
 }
 function laces(j,ix){
  if(solid)return;
  const x=poseXY[j+2],y=poseXY[j+3],dx=poseXY[j+4]-x,dy=poseXY[j+5]-y;
  const len=Math.sqrt(dx*dx+dy*dy),col=ix?'#d99bbc':'#fff5e9';
  c.save();c.translate(x,y);c.rotate(atan2(-dx,dy));
  for(let i=0;i<6;i++){
   const y=len*(.28+i*.097),x=8-i*.76,r=6.4-i*.42;
   M(x-r,y);L(x+r-.3,y+10.8);M2(x+r,y,x-r-.5,y+10.8);line(col,2.4);
   disc(x-r,y,1.28,gold);disc(x+r,y,1.28,gold);
  }
  c.restore();
 }
 /* Slot weapon. Sumbu gagang lokal -Y, poros di pusat kepalan.
    nearHand adalah sendi virtual yang diturunkan dari nearElbow dan nearWrist. */
 const nearHand=new F(2);
 const bronze='#70421b',edgeGold='#39202d',sun='#ffd768',flare='#fff4b9';
 let aim=0;
 function bandGold(y,slant,w,h){
  M(-w,y);L(w,y-slant);L(w,y+h-slant);L(-w,y+h);
  shape(gold,edgeGold,1.1);
  M(-w+.4,y+.4);L(-w*.32,y-.34*slant+.4);L(-w*.32,y+h-.34*slant-.4);L(-w+.4,y+h-.5);shape('#bb722b');
  M(w*.12,y-.56*slant+.5);L(w*.74,y-.87*slant+.5);L(w*.74,y+h-.87*slant-.5);L(w*.12,y+h-.56*slant-.5);shape(flare);
 }
 function shaft(sickle){
  const wood=sickle?'#a12c5e':'#3a3846',dark=sickle?'#5c1a3e':'#151420';
  M(-8,-170);L(8,-170);L(6.5,199);L(-6.5,199);
  shape(solid?near:wood,solid?null:ink,2.3);
  if(!solid){
   M(-7.3,-169);L(-2.1,-169);L(-1,198);L(-5.8,198);shape(dark);
   M(2,-169);L(5,-169);L(4.35,197);L(2.5,197);shape(sickle?'#e25c88':'#584b60');
   M(-7.8,-54);L(7.8,-54);L(7.8,74);L(-7.8,74);shape(dark,ink,1.4);
   if(!sickle){M(-6.74,-168);L(-5.47,194);line('#6b7280',1.46)}
   for(let i=0;i<6;i++)bandGold(-42+i*21,7,8,4.7);
   bandGold(-55,0,9,7);bandGold(69,0,9,7);
   bandGold(-149,0,8.5,4);bandGold(176,0,7.5,3.6);
  }
  M(-17,-181);L(17,-181);L(9,-154);L(-9,-154);
  shape(solid?near:brass,solid?null:edgeGold,1.8);
  if(!solid){
   M(-14,-180);L(13,-180);L(5,-155);L(-5,-155);shape(gold);
   M(4,-179);L(12,-179);L(4,-155);L(0,-155);shape(light);
   bandGold(-158,0,10,5);
  }
  M(-7,186);L(7,186);L(10,197);L(16,211);L(0,239);L(-16,211);L(-10,197);
  shape(solid?near:gold,solid?null:edgeGold,2.1);
  if(!solid){
   M(-15,211);L(0,194);L(0,237);shape(brass);
   M(0,194);L(15,211);L(0,211);shape('#fff797');
   M(0,237);L(15,211);L(0,211);shape('#e78c26');
   M(-10,211);L(0,199);L(9,211);L(0,225);shape('#ffe07e',bronze,1.2);
   M(0,199);L(9,211);L(0,215);shape('#fff9c9');
   bandGold(185,0,9,7);
  }
 }
 function blade(){
  M(-5,-32);B(48,-60,124,-3,150,112);
  B(110,50,61,16,14,46);L(-4,33);
  shape(solid?near:'#e73674',solid?null:ink,2.7);
  if(solid)return;
  M(8,-35);B(74,-50,124,27,147,106);
  B(109,37,65,-5,24,20);L(6,1);shape('#ff79a4');
  M(25,22);B(72,-8,126,54,149,110);
  B(109,48,60,15,14,44);shape('#fff9f5',wine,1.45);
  M(18,42);Q(53,14,91,43);Q(51,24,18,45);shape('#ffd0e2');
  M(14,-36);B(51,-40,95,-12,122,44);Q(85,-23,28,-29);shape('#ffb1c9');
  M(18,-27);L(42,9);L(15,41);L(3,24);shape('#952149');
  M(27,-15);Q(44,-21,65,-7);Q(48,-14,29,-11);shape('#fff0f2');
  M(72,-7);L(76,1);L(84,5);L(77,5);L(77,12);L(73,4);L(66,1);L(72,1);shape('#fff6f3');
 }
 function orbit(front){
  // Dua setengah pita elips, satu di balik kepala dan satu di depannya.
  c.save();c.rotate(.97);
  const d=front?1:-1;
  M(-68,0);B(-68,17*d,-37,31*d,0,31*d);B(37,31*d,68,17*d,68,0);
  L(63,0);B(63,14*d,35,26*d,0,26*d);B(-35,26*d,-63,14*d,-63,0);
  shape(solid?near:front?sun:gold,solid?null:bronze,1.2);
  if(!solid){
   M(-66,0);B(-66,16*d,-36,29*d,0,29*d);B(36,29*d,66,16*d,66,0);line(flare,1.6);
   if(front){disc(40,23,3.1,flare);disc(-55,16,2.15,'#fffbe0')}
  }
  c.restore();
 }
 function starHead(sickle){
  // Empat ujung dengan bidang emas dan batu yang dipotong wajik.
  M(0,-62);Q(12,-26,21,-20);Q(33,-10,57,0);
  Q(31,11,21,20);Q(12,29,0,59);Q(-12,29,-21,20);
  Q(-30,11,-57,0);Q(-31,-11,-21,-20);Q(-10,-31,0,-62);
  shape(solid?near:gold,solid?null:edgeGold,2.4);
  if(solid)return;
  M(0,-59);L(0,0);L(-53,0);Q(-28,-10,-19,-19);Q(-12,-24,0,-59);shape('#ffe58a');
  M(0,-58);L(18,-19);L(53,0);L(0,0);shape('#eda529');
  M(54,0);L(18,19);L(0,56);L(0,0);shape('#c5791b');
  M(0,56);Q(-11,28,-21,18);L(-54,0);L(-25,0);L(0,28);shape('#94541f');
  M(-45,-2);Q(-12,-9,-3,-47);Q(-8,-6,-45,-2);shape('#fffde1');
  M(1,48);L(7,23);L(33,6);L(16,18);shape('#ffda5e');
  M(0,-35);L(35,0);L(0,34);L(-35,0);shape(bronze,edgeGold,1.15);
  M(0,33);L(-34,0);L(34,0);shape('#ffdf68');
  const top=sickle?'#ff4096':'#9155ff',deep=sickle?'#a20e58':'#482097';
  M(0,-29);L(30,0);L(0,28);L(-30,0);shape(deep,ink,2.1);
  M(0,-26);L(26,0);L(0,25);L(-24,1);shape(top);
  M(0,-26);L(0,0);L(-24,1);shape(sickle?'#ff99c8':'#c7a5ff');
  M(26,0);L(0,25);L(7,3);shape(sickle?'#df1767':'#7026d5');
  M(-16,0);L(0,-16);L(16,0);L(0,17);shape(sickle?'#ffc7e6':'#ebceff');
  M(0,-15);L(4,-4);L(15,0);L(4,4);L(0,15);L(-4,4);L(-15,0);L(-4,-4);shape('#ffffff');
  M(-19,-12);L(-12,-12);L(-10,-5);L(-16,-8);L(-22,-6);shape('#fffdea');
 }
 // Batas sudut terhadap horizontal untuk titik kontrol bilah (x,-y).
 function bladeLimit(h,x,y){
  const r=Math.sqrt(x*x+y*y),k=h-5;
  return Math.asin(Math.min(1,Math.max(0,k)/r))-atan2(x,y)+Math.max(0,k-r)*.095;
 }
 function wrapFingers(glove,pitch,z){
  const x=poseXY[26]-poseXY[24],y=poseXY[27]-poseXY[25],k=20*z/Math.max(.001,Math.sqrt(x*x+y*y));
  const dx=poseXY[26]+x*k-nearHand[0],dy=poseXY[27]+y*k-nearHand[1];
  const across=dx*cos(pitch)+dy*sin(pitch),along=dy*cos(pitch)-dx*sin(pitch);
  if(Math.abs(across)>9||along>-35||along< -155)return;
  const p=solid?SOLID[1]:!glove?style[1]:arms==='aryasena_set'?armour[1]:arms==='andre_set'?dark[1]:arms==='yaya_set'?maroon[1]:RED[1];
  for(let j=0;j<3;j++){
   const b=along-10+j*6.45;
   M(-5,b+.8);Q(-8,b+4,-4,b+6.4);L(7,b+6);Q(13,b+3,9,b-.3);
   shape(p.base,solid?null:p.ink,1.15);
   if(!solid){M(-3,b+1);L(7,b+.6);line(p.detail,1.1)}
  }
 }
 function weapon(glove){
  const sickle=cfg.weapon==='scythe';
  const dx=poseXY[42]-poseXY[40],dy=poseXY[43]-poseXY[41];
  const z=(female?.88:1.03)*(glove?1.14:1);
  const k=20*z/Math.max(.001,Math.sqrt(dx*dx+dy*dy));
  nearHand[0]=poseXY[42]+dx*k;nearHand[1]=poseXY[43]+dy*k;
  // Ketika tangan mendekati lantai, batasi sudut di sekitar posisi mendatar.
  // Batas diukur dari genggaman sampai ujung gagang dan kepala bintang.
  const h=Math.max(1,floor-nearHand[1]),level=PI*.5;
  if(cfg.weapon==='cyan_sword'){sword(h,glove,z);return}
  if(cfg.weapon==='crescent_staff'){moonStaff(h,glove,z);return}
  let pitch=aim;
  if(h<295&&!airborne&&!down&&!draft){
   const minAngle=Math.acos(Math.min(1,Math.max(0,h-3)/239));
   const reach=Math.asin(Math.min(1,Math.max(0,h-80)/205));
   let maxAngle=level+reach+Math.max(0,h-281)*.13;
   if(sickle){
    const room=Math.min(bladeLimit(h,48,265),bladeLimit(h,75,256),bladeLimit(h,124,208),bladeLimit(h,150,93));
    maxAngle=Math.min(maxAngle,level+Math.max(0,room));
   }
   pitch=Math.min(maxAngle,Math.max(minAngle,pitch));
  }
  c.save();c.translate(nearHand[0],nearHand[1]);
  // Batas proyeksi vertikal dalam ruang lantai, termasuk saat perpindahan klip.
  // Proyeksikan hanya jika tangan cukup rendah. Pivot tetap tepat di genggaman.
  if(down)c.scale(1,Math.min(.74,Math.max(.01,(h-4)/82)));
  else if(h<295){
   const u=sin(pitch),v=cos(pitch),w=Math.abs(u);
   let low=Math.max(239*v,211*v+16*w,17*w-181*v,(sickle?63:72)-205*v);
   if(sickle){
    const b=u*(airborne?1:Math.min(1,Math.max(-1,(h-134)/46)));
    low=Math.max(low,48*b-265*v,75*b-256*v,124*b-208*v,150*b-93*v,14*b-159*v);
   }
   if(low>h-4)c.scale(1,Math.max(.001,(h-4)/low));
  }
  c.rotate(pitch);
  if(!down&&!airborne&&h<65)c.scale(Math.max(.02,(h-3)/62),1);
  shaft(sickle);
  if(gripping)wrapFingers(glove,pitch,z);
  c.translate(0,-205);
  if(sickle){
   // Bilah berputar mengitari gagang saat tangan bangkit dari lantai.
   const side=down?-.66:airborne?1:Math.min(1,Math.max(-1,(h-134)/46));
   if(Math.abs(side)>.001){
    c.save();c.scale(side,1);blade();c.restore();
   }
  }else orbit(false);
  starHead(sickle);
  if(!sickle)orbit(true);
  c.restore();
 }
 function M2(x,y,u,v){c.moveTo(x,y);L(u,v)}
 function limb(j,back,arm,p){
  const i=back?1:0,b=style[i],kind=arm?arms:legs,knight=kind==='andre_set',angel=kind==='yaya_set',test=kind==='gear_set';
  const cloth=solid?b:knight?dark[i]:angel?maroon[i]:test?(arm?RED[i]:BLUE[i]):b;
  const shoe=solid?b:knight?leather[i]:cloth;
  limbIndex=j;limbColour=b.base;
  const accent=back?'#cc8737':gold,glint=back?gold:light;
  frame(j);
  if(kind==='aryasena_set'){iceLimbs(j,i,arm,p,b);return}
  if(kind==='emperor_set'){empLimbs(j,i,arm,p,b);return}
  if(kind==='genderuwo_set'){gdrLimbs(j,i,arm,p,b);return}
  if(kind==='akane_arms'){winterArms(j,i,p,b);return}
  if(kind==='akane_legs'){winterLegs(j,i,p,b);return}
  tube(p,knight?cloth:b,arm,0,END,knight?1.45:0,back);
  if(arm&&!back)iceBrooch();
  if(arm){
   if(test||angel)tube(p,cloth,true,cuff,END,2,back);
   if(knight){
    band(p,.728,.772,accent,glint,2.8);
    band(p,.824,.865,accent,glint,2.8);
    band(p,.952,.975,accent,glint,2.1);
   }else if(angel){
    band(p,.178,.235,back?'#d37597':pink,cream,1.6);
    band(p,.182,.201,accent,glint,2);
    band(p,.626,.661,accent,glint,2.8);
    band(p,.916,.954,accent,glint,2.5);
   }
   const glove=knight||angel||test;
   const armed=!back&&armedSlot;
   if(armed)weapon(glove);
   fist(cloth,glove,back&&knight,armed);
  }else{
   const inner=innerPalette(i);
   if(inner&&(!knight||inner!==dark[i]))tube(p,solid?b:inner,false,0,cfg.bottom==='shorts'?hem:3,3.4,back);
   if(test||knight||angel)tube(p,shoe,false,boot,END,knight?2.8:2,back);
   if(knight){
    band(p,.433,.464,accent,glint,3.1);band(p,.588,.62,accent,glint,3.4);
    band(p,.744,.777,accent,glint,3.25);
    kneecap(j,i);
   }else if(angel){
    band(p,.604,.633,back?'#d37597':pink,cream,2.5);laces(j,i);
   }
   foot(j,p,shoe,knight?2.8:angel||test?2:0);
  }
 }
 function sole(p){
  if(p===bootsRed[0]||p===bootsRed[1])return '#381725';
  if(p===empArmor[0]||p===empArmor[1])return p===empArmor[0]?'#171C2A':'#0f131f';
  if(p===armour[0]||p===armour[1])return p===armour[0]?'#0b1221':'#0a0f1e';
  return p===leather[0]?gold:p===leather[1]?'#c78b3c':p===maroon[0]?'#51203c':p===maroon[1]?'#36162d':p===BLUE[0]?'#284baf':'#1d3569';
 }
 function crown(theta){
  if(cfg.headgear!=='crown')return;
  const lean=airborne?0:Math.min(1,Math.max(0,(Math.abs(theta)-.52)/.86));
  const damp=lean*lean*(3-2*lean);
  c.save();c.translate(poseXY[10],poseXY[11]);
  c.rotate(theta*(1-.75*damp)-.125*airLag);
  c.translate(0,-105+3.3*lag+(female?5:0)+damp*13);
  c.rotate(-.13*(1-damp)+.035*wave-.16*airLag);
  M(-31,-3);L(-40,-38);L(-16,-21);L(1,-56);L(16,-22);L(38,-38);L(31,-3);
  Q(1,8,-31,-3);shape(solid?near:gold,solid?null:'#39251b',2.2);
  if(!solid){
   M(-38,-34);L(-19,-21);L(-13,-11);L(-32,-9);shape(brass);
   M(1,-54);L(5,-16);L(-15,-19);shape('#ffe486');
   M(-2,-43);L(-4,-22);L(-12,-22);shape('#fff8b2');
   M(2,-53);L(16,-21);L(8,-16);shape('#df8b25');
   M(36,-34);L(23,-13);L(32,-8);shape('#a66123');
   M(-31,-5);L(-33,-16);Q(0,-13,33,-16);L(31,-4);Q(0,6,-31,-5);shape('#e8992e','#734120',1.35);
   M(-30,-14);Q(-1,-11,32,-14);L(31,-11);Q(-1,-8,-30,-10);shape(light);
   oval(0,-3,30.9,5.9,0,'#41252a');oval(0,-3.9,27,3.5,0,'#9e5624');
   diamond(0,-12,7,8.3,gold,'#d58121',light,brass);
   M(-21,-14);L(-18,-7);L(-14,-8);L(-17,-13);shape('#fff4a9');
  }
  c.restore();
 }
 function flower(){
  c.save();c.translate(-13,-59);c.rotate(-.2);
  for(let i=0;i<5;i++){
   M(0,1);B(-6,-3,-13,-13,-1,-23);B(9,-18,11,-7,0,1);
   shape(solid?near:snow,solid?null:wine,1.3);
   if(!solid){
    M(-1,0);Q(-8,-7,-4,-16);Q(-4,-9,3,-4);shape('#f4bfd7');
    M(1,-6);Q(5,-10,4,-15);line('#f6d3df',1.1);
   }
   c.rotate(TAU/5);
  }
  if(!solid){
   disc(0,0,6,wine);disc(0,0,5.2,gold);disc(.6,1.4,3.25,'#ef8b25');disc(-1.5,-1.7,1.65,light);
  }
  c.restore();
 }
 function faceTrim(){
  if(cfg.headgear==='flower')flower();
  if(cfg.headgear==='akane_ears')bunnyEars();
  if(cfg.headgear==='emperor_earpiece')empEarpiece();
  if(solid&&glow){
   if(cfg.hair==='emperor'){
    M(9,-23.6);Q(22,-20.5,37,-18);Q(28,-9.5,16,-17.2);shape(emperor.cyan);
    M(20,-19.2);L(33,-17.4);Q(26,-14,20,-19.2);shape(emperor.hi);return;
   }
   if(cfg.hair==='akane'){
    M(9,-24);Q(19,-20,37,-18);Q(28,-9,16,-17);shape(blush);
    M(21,-18);L(33,-17.6);Q(24,-14,21,-18);shape(fur);return;
   }
   if(cfg.hair==='aryasena'){
    M(9,-23.8);Q(22,-20.7,37,-18);Q(28,-9.5,16,-17.2);shape(cyan);
    M(20,-19.4);L(33,-17.4);Q(26,-14,20,-19.4);shape(ice);return;
   }
   M(11,-23);Q(20,-20,36,-18);Q(27,-10,17,-18);shape(female?'#ff328e':'#80ceff');
   M(20,-19.5);Q(27,-17,33,-17.6);Q(26,-13,20,-19.5);shape(female?'#ffd4f0':'#ffd868');
  }
 }
 /* Kuncir belakang, titik ikat mengikuti kerangka, tanpa simulasi fisika. */
function ponytail(){
 const theta=atan2(poseXY[10]-poseXY[8],poseXY[9]-poseXY[11]);
 const down=!airborne&&theta<-1.20;
 const ink='#21172f';
 c.save();c.translate(poseXY[10],poseXY[11]);c.rotate(theta);
 c.translate(down?-26:-35,-47);
 if(down)c.rotate(2.86+.022*lag);
 else c.rotate(.098*lag+.030*flap-.205*motion-.50*airLag+.86*draft);
 M(5,7);B(-12,20,-5,49,-26,81);Q(-20,65,-23,59);
 B(-29,87,-50,108,-65,113);Q(-54,97,-53,84);
 B(-66,108,-85,119,-103,124);B(-88,109,-88,92,-86,81);
 Q(-93,97,-109,101);B(-94,80,-108,64,-83,28);
 Q(-94,35,-106,61);B(-97,19,-58,-10,-39,-13);
 Q(-72,-10,-98,15);B(-71,-17,-35,-27,-11,-9);Q(4,-7,5,7);
 shape(solid?SOLID[1].base:'#482254',solid?null:ink,1.8);
 if(!solid){
  M(-1,1);B(-27,18,-23,62,-52,92);Q(-43,79,-44,64);
  Q(-51,92,-80,104);Q(-64,81,-63,46);B(-43,14,-19,-9,-1,1);shape('#341b47');
  M(-18,-7);B(-41,-9,-72,24,-87,66);B(-81,31,-55,-4,-33,-9);
  Q(-25,-12,-18,-7);shape('#673578');
  M(-12,-3);B(-41,7,-50,24,-74,78);Q(-63,23,-35,5);L(-44,8);Q(-29,-4,-12,-3);shape('#794489');
  M(-16,4);Q(-29,20,-35,50);Q(-34,18,-16,4);shape('#884d93');
  M(-54,-2);Q(-69,7,-77,22);L(-68,14);Q(-67,20,-73,28);L(-54,8);L(-59,10);Q(-54,2,-47,-3);shape('#aa67b2');
  M(-6,4);B(-27,29,-13,66,-52,95);line('#25162f',1.4);
  M(-27,-6);B(-81,15,-71,82,-94,104);line('#301535',1.2);
  M(-21,-3);B(-64,-8,-89,32,-94,68);line('#ad63b0',.95);
  oval(-2,-.2,7.3,11,-.41,'#25152f');
  M(-5,-10);Q(-13,0,-6,9);L(-3,8);Q(-8,0,-2,-9);shape('#ab639e');
 }
 c.restore();
}
function andreHair(down){
 const k='#181522';
 // Yang tertekan lantai memakai siluet belakang lebih pendek.
 const rear=down?-45:-70;
 M(-5,6);Q(-22,8,down?-43:-50,3);L(-33,-.6);
 Q(-44,0,rear+7,-9);Q(-46,-8,-41,-16);
 Q(-53,-14,rear,-29);B(-57,-28,-48,-36,-40,-46);
 Q(-52,-44,rear+4,-49);Q(-43,-50,-34,-61);
 Q(-45,-62,down?-47:-58,-73);B(-38,-65,-28,-76,-13,-78);
 Q(-1,-81,10,-78);Q(9,-89,-8,-91);Q(14,-93,20,-77);
 B(32,-74,41,-63,47,-54);Q(54,-46,59,-46);
 Q(54,-44,47,-48);B(53,-43,55,-34,52,-26);Q(50,-33,46,-35);
 Q(48,-26,43,-18);Q(42,-27,37,-32);Q(38,-23,31,-21);
 Q(33,-31,25,-39);Q(28,-34,27,-30);Q(22,-35,20,-40);
 B(15,-33,5,-26,5,-11);Q(2,-16,3,-20);Q(-3,-16,-4,-5);
 L(-9,-12);Q(-18,-7,-17,-1);L(-12,-3);L(-14,3);L(-7,1);
 shape(solid?SOLID[0].base:'#312d3f',solid?null:k,1.9);
 if(solid)return;
 M(-8,2);L(-17,4);L(-14,0);Q(-24,5,-37,2);L(-32,-1);
 Q(-41,-3,-44,-8);L(-34,-9);L(-42,-13);
 Q(-27,-14,-15,-30);Q(-18,-21,-25,-18);
 Q(-14,-19,-6,-27);Q(-11,-12,-8,2);shape('#211f31');
 M(-41,-20);Q(-22,-27,-10,-49);Q(-11,-37,-17,-30);
 Q(-3,-39,8,-57);Q(8,-38,-10,-22);L(-9,-30);Q(-20,-20,-41,-20);shape('#484256');
 M(-42,-46);Q(-21,-71,4,-73);Q(24,-74,36,-59);Q(24,-63,17,-65);
 L(21,-59);Q(5,-62,-3,-57);L(2,-63);Q(-12,-57,-20,-50);L(-17,-57);Q(-32,-52,-42,-46);shape('#4e485c');
 M(-39,-53);Q(-18,-74,6,-73);L(-8,-68);L(-4,-68);L(-21,-60);L(-18,-64);shape('#70687c');
 M(-21,-52);Q(-13,-57,-7,-58);L(-14,-51);L(-13,-55);shape('#82798e');
 M(24,-68);Q(36,-61,43,-50);L(33,-57);L(35,-51);shape('#5e576c');
 M(24,-54);Q(36,-43,33,-27);Q(37,-37,33,-47);shape('#1b1929');
 M(16,-52);B(8,-36,-6,-27,-16,-23);Q(-2,-25,4,-31);Q(-4,-21,-3,-11);B(3,-24,17,-34,16,-52);shape('#221e31');
 M(7,-47);Q(-3,-28,-24,-24);line(k,1.2);
 M(11,-77);Q(8,-86,-3,-89);Q(17,-86,17,-75);shape('#595266');
}
function yayaHair(){
 const k='#27162f';
 M(-7,3);B(-29,-1,-44,-15,-47,-39);B(-51,-68,-23,-82,2,-80);
 B(29,-80,50,-63,51,-41);Q(52,-31,46,-19);
 Q(46,-28,43,-32);Q(43,-25,40,-21);
 Q(40,-35,32,-43);L(33,-33);
 Q(31,-31,27,-31);L(24,-43);Q(24,-34,21,-30);Q(14,-30,9,-27);
 Q(7,-9,9,7);Q(10,20,17,28);Q(9,24,5,17);
 Q(5,22,9,29);B(-2,22,-6,2,-7,-10);
 Q(-12,-13,-16,-9);Q(-13,-1,-7,3);
 shape(solid?SOLID[0].base:'#572867',solid?null:k,1.8);
 if(solid)return;
 M(-44,-48);Q(-40,-27,-17,-15);L(-21,-21);Q(-17,-15,-10,-16);
 Q(-15,-30,-9,-52);B(-16,-34,-8,-14,-5,1);
 B(-25,0,-43,-20,-44,-48);shape('#351a46');
 M(-6,-47);B(-11,-20,-6,8,4,20);Q(-.3,1,1,-31);
 Q(-4,-20,-6,-47);shape('#3a1a4c');
 M(-5,-58);B(-4,-73,11,-76,25,-69);B(39,-62,46,-53,47,-41);
 Q(37,-57,32,-55);L(34,-50);Q(26,-59,12,-56);L(10,-59);L(8,-55);Q(4,-59,-5,-55);shape('#733982');
 M(-38,-53);B(-30,-73,-12,-76,4,-77);B(-16,-71,-17,-65,-34,-58);L(-29,-59);shape('#80448c');
 M(-5,-55);L(0,-59);L(-1,-53);L(6,-57);L(4,-50);L(1,-53);L(-4,-49);shape('#a65cad');
 M(11,-56);L(15,-58);L(18,-51);L(14,-53);L(12,-49);shape('#c47ac7');
 M(26,-57);Q(31,-55,34,-47);L(30,-50);L(29,-47);shape('#ac61b1');
 M(5,-41);Q(0,-14,7,13);Q(3,-15,8,-34);shape('#884294');
 M(-35,-51);Q(-31,-25,-13,-21);line('#85418d',1.3);
 M(-6,-35);Q(-8,-54,7,-69);line('#381b4a',1.25);
 M(8,-29);Q(16,-38,15,-50);line('#351943',1.1);
 M(39,-31);Q(38,-48,31,-54);line('#3b1f49',1.15);
 M(-2,-8);Q(1,15,12,20);Q(3,10,3,-13);shape('#321637');
}

 const drawDropped=(ctx,w,x,y,ang,sc,sh,gl)=>{if(!w||w==='none')return;c=ctx;cfg=w==='scythe'?presets.yaya:w==='cyan_sword'?presets.aryasena:w==='crescent_staff'?presets.akane:presets.andre;solid=!!sh;glow=!!gl;aim=ang;nearHand[0]=0;nearHand[1]=0;floor=9999;roll=0;airborne=false;down=false;gripping=false;const s=sc||1;c.save();c.translate(x,y);c.scale(s,s);if(w==='cyan_sword'){sword(9999,false,1)}else if(w==='crescent_staff'){moonStaff(9999,false,1)}else{const k=w==='scythe';c.rotate(ang);shaft(k);c.translate(0,-205);if(k){blade()}else{orbit(false)}starHead(k);if(!k)orbit(true)}c.restore()};A._drawAstraWeapon=drawDropped;return {begin,behind,top,collar,hips,bottomBack,bottomFront,limb,sole,faceTrim,crown,andreHair,yayaHair,iceHair,winterHair,winterLock,empHair,gdrHead};
}
A.OutfitV2={slots,keys,presets,install,additions,frost,winter,emperor,gdr,armId,legId,gloved,rigId,fitHeight,fitWidth};
})(window.AHO=window.AHO||{});

/* AETHER HERO / ORIGIN
 * js/render-body-v2.js. Muat modul OutfitV2 di atas terlebih dahulu.
 * Semua koordinat bind dalam unit model, sumbu Y ke bawah. Unit tinggi = 600.
 * Inisialisasi data dan scratch berlangsung sekali, sebelum menggambar.
 */
(function (A) {
'use strict';
const PI=Math.PI, TAU=2*PI, cos=Math.cos, sin=Math.sin, atan2=Math.atan2, sqrt=Math.sqrt;
const F=Float32Array;
const names = [
 'pelvis','spineLower','spineMid','spineUpper','neckBase','head',
 'farHip','farKnee','farAnkle','farBall','farToe','farShoulder','farElbow','farWrist',
 'nearHip','nearKnee','nearAnkle','nearBall','nearToe','nearShoulder','nearElbow','nearWrist'
];
const bindY=new F([0,-48,-96,-142,-174,-207]);
/* Urutan dari tengkuk turun melewati punggung, panggul, lalu naik ke dagu.
   Setiap vertex tersimpan sebagai [x,y,bone0,weight0,bone1,weight1]. */
function mesh(xy,by){
 const yr=by||bindY,out=new F(xy.length*3);
 for(let i=0,k=0;i<xy.length;i+=2,k+=6){
  const h=-xy[i+1]; let j=0;
  while(j<4 && h>=-yr[j+1]+19) j++;
  let b=j===4?0:Math.max(0,Math.min(1,(h+yr[j+1]+19)/38));
  // Kelipatan 2^-20 membuat kedua bobot tepat terwakili di Float32.
  b=Math.round(1048576*b*b*(3-2*b))/1048576;
  out[k]=xy[i];out[k+1]=xy[i+1];out[k+2]=j;
  out[k+3]=1-b;out[k+4]=b?j+1:j;out[k+5]=1-out[k+3];
 }
 return out;
}
// 32 vertex per kontur. Tepi pinggang ada pada indeks 9 dan 20.
const TORSO_MESH={
 male:mesh([
  -20,-207, -19,-189, -23,-172, -34,-163, -44,-155, -49,-141, -48,-119, -40,-92,
  -32,-66, -31,-51, -39,-29, -48,-14, -51,5, -44,25, -30,35, -1,37,
  25,29, 34,13, 40,-4, 36,-35, 35,-49, 38,-67, 40,-92, 43,-102,
  52,-103, 54,-106, 55,-119, 52,-135, 44,-149, 20,-168, 18,-182, 21,-204
 ]),
 female:mesh([
  -14,-207, -13,-190, -15,-173, -24,-161, -35,-154, -40,-141, -38,-119, -31,-94,
  -22,-70, -25,-54, -40,-26, -47,-11, -51,6, -43,27, -31,35, -4,37,
  25,29, 35,16, 41,1, 33,-35, 29,-50, 26,-69, 32,-90, 39,-94,
  50,-95, 59,-103, 60,-114, 53,-125, 40,-140, 15,-162, 13,-179, 16,-204
 ])
};
/* Panel turunan memakai bobot yang sama dengan tepi torso. */
function panel(src,lo,hi,extra,inner){
 const a=new F((hi-lo+1+inner.length/2)*6);
 for(let i=lo,p=0;i<=hi;i++,p+=6){
  for(let k=0;k<6;k++)a[p+k]=src[i*6+k];
  a[p]+=Math.sign(a[p])*extra;
  if(i>=13 && i<=17)a[p+1]+=extra;
 }
 a.set(mesh(inner),(hi-lo+1)*6);
 return a;
}
function bodyData(f){
 const m=f?TORSO_MESH.female:TORSO_MESH.male;
 // Tepi bawah tank top masuk ke balik sabuk.
 const tank=panel(m,3,9,2,f?[-27,-42,31,-42]:[-34,-42,37,-42]);
 const chestEdge=panel(m,20,29,2,f?[8,-157,-1,-153,-10,-154,-17,-160]:[11,-161,1,-157,-13,-158,-25,-165]);
 const top=new F(tank.length+chestEdge.length);
 top.set(tank);top.set(chestEdge,tank.length);
 const pants=panel(m,9,20,3.5,[22,-47,-12,-47]);
 return {
  core:m, tank:top, pants:pants,
  back:panel(m,0,15,0,f?
   [11,31,18,22,2,20,-21,14,-29,3,-31,-12,-24,-28,-10,-49,-8,-66,-15,-90,-13,-103,0,-120,-9,-142,-4,-163,-3,-183,3,-205]:
   [12,30,17,20,-5,19,-23,11,-28,-4,-20,-27,-9,-49,-13,-61,-22,-72,-11,-85,-16,-102,6,-122,-11,-142,-5,-165,-3,-179,9,-205]),
  neck:mesh(f?[-13,-190,-14,-207,16,-204,13,-191,13,-177,15,-162,-3,-157,-15,-173]:[-19,-189,-20,-207,21,-204,19,-192,18,-180,20,-168,-4,-154,-23,-172]),
  chest:mesh(f?[19,-114,31,-96,49,-100,58,-109,55,-99,47,-94,35,-92,24,-100]:
                   [0,-109,19,-106,49,-107,54,-111,52,-103,42,-102,20,-102]),
  tankShade:panel(tank,0,7,0,f?[-13,-44,-5,-63,-15,-88,0,-110,7,-143,-12,-157]:
                                            [-11,-42,-14,-58,-23,-73,-10,-82,-16,-101,6,-122,-12,-155]),
  briefShade:panel(pants,0,6,0, [21,30,3,12,-14,-18,-8,-44]),
  belt:mesh(f?[-28,-55,-32,-49,-37,-37,-14,-35,16,-35,37,-37,34,-48,32,-53,18,-52,-6,-52]:
              [-34,-54,-36,-49,-39,-37,-20,-35,21,-35,40,-36,40,-48,39,-53,14,-51,-6,-52]),
  stripe:mesh(f?[-32,-50,-33,-45,-8,-43,19,-43,34,-45,33,-49,16,-47,-8,-47]:
                  [-36,-49,-37,-45,-8,-43,20,-43,39,-45,38,-49,18,-47,-8,-47]),
  mark:mesh(f?[24,-123,34,-137,39,-123,35,-123,33,-129,29,-123]:
              [28,-124,37,-139,43,-124,39,-124,37,-131,33,-124])
 };
}
// Profil proporsi rig opsional (default null = manusia 1:6 / 1:5.8 bawaan).
const RIGS={
 beast:{
  id:'beast',worldScale:1.24,
  spine:new F([56,62,60,16,16]),
  bindY:new F([0,-56,-118,-178,-194,-210]),
  hunch:new F([14,24,34,28,52]),
  thigh:122,shin:114,
  armUpper:150,armLower:142,
  farShoulderX:24,nearShoulderX:-18,shoulderY:14,
  footX:48,footY:20,toe:30,ballY:-10,
  handReach:40,handFloor:-20,downY:78,hipHalf:14,
  pyScale:.735,stanceScale:.86
 }
};
// 32 vertex torso monster kekar, di-skin terhadap RIGS.beast.bindY.
TORSO_MESH.beast=mesh([
 -30,-210, -38,-192, -52,-176, -68,-160, -78,-138, -80,-112, -72,-84, -64,-58,
 -58,-34, -60,-14, -66,8, -64,28, -50,42, -26,48, 4,48, 30,44,
 52,32, 64,12, 66,-12, 62,-38, 60,-60, 68,-84, 78,-108, 80,-130,
 74,-150, 62,-166, 48,-178, 36,-188, 28,-196, 20,-204, 10,-208, -10,-210
],RIGS.beast.bindY);
const bodies=[bodyData(0),bodyData(1),{core:TORSO_MESH.beast}];
/* t=0.5 adalah siku atau lutut. Front dan back adalah jarak dari sumbu.
   Baris yang tepat di batas slot menjaga ukuran manset dan kelim. */
const stations=new F([0,.04,.095,.155,.215,.28,.35,.415,.46,.485,.5,.525,.56,.60,.62,.67,.735,.81,.89,.95,.978,1]);
function profile(front,back,shade,cap){
 return {t:stations,front:new F(front),back:new F(back),shade:new F(shade),cap:cap};
}
const legBand=[.28,.32,.35,.34,.29,.24,.21,.24,.32,.34,.32,.29,.26,.29,.31,.34,.33,.30,.24,.19,.23,.25];
const armBand=[.23,.28,.36,.32,.25,.25,.30,.34,.32,.35,.36,.33,.27,.22,.21,.23,.26,.32,.31,.25,.26,.26];
const LIMB_PROFILE={
 male:{
  arm:profile([24.5,26,26.5,24,20,21,20,17,14,13,13,13.5,16,18.5,19,19.5,18,15.5,12.2,10.7,10.6,11],
              [23.5,25,26,24,21,21,20,17.9,16.5,15.9,16,16,16.5,17.3,17.3,16.5,15.5,13,11,10.5,10.5,10.7],armBand,22),
  leg:profile([35,37,39,39.5,38,34,29,23,21,21.5,22,21,19,17,16.5,15.5,14.6,13.6,12.8,11.8,11.7,12],
              [35,37,38,37,34.5,31,27,22,19,18,17.5,18,20,24,26.8,30,29,22,15.2,12,12,12],legBand,31)
 },
 female:{
  arm:profile([18.7,20,20.2,18.6,16.4,16.5,16,13,11.5,11,10.9,11.2,12.5,14.1,14.5,14.8,13.5,11.5,9.5,8.9,8.8,9],
              [18.3,19.5,20,18.8,17,16.5,15.6,14.3,13,12.4,12.8,13,13.6,14,13.8,13.4,12.5,10.6,9.2,8.5,8.6,9],armBand,18),
  leg:profile([36,38,39,38.6,36.7,32,26,21.1,18.8,18.6,18.8,18.4,16.5,14.8,14.2,13.5,12.2,11.7,10.8,10,10,10.1],
              [36,38,38,36,33,29,24,19.6,16,15.4,15,15.3,17,21.5,24,26.5,25,18.7,12.5,10.5,10.3,10.5],legBand,31)
 },
  beast:{
   arm:profile([42,45,46,43,39,38,36,33,30,29,29,30,34,37,38,38,35,31,26,24,23,24],
               [40,43,44,41,38,37,35,32,29,28,28,29,33,36,37,37,34,30,25,23,22,23],armBand,38),
   leg:profile([48,50,52,51,48,44,39,34,31,31,32,31,29,27,26,25,24,23,22,21,21,22],
               [46,48,50,48,45,41,37,32,29,28,28,29,32,36,39,42,40,33,26,23,22,23],legBand,44)
  }
};
const JOINT=10, END=stations.length-1;
const SLOTS={shorts:new F([0,.215]),cuff:new F([.62,1]),boot:new F([.60,1])};
const hem=stations.indexOf(SLOTS.shorts[1]),cuff=stations.indexOf(SLOTS.cuff[0]),boot=stations.indexOf(SLOTS.boot[0]);
/* base, bidang bayangan, tinta, aksen lipatan */
function paint(base,shade,ink,detail){return {base,shade,ink,detail}}
const PALETTES={
 manekin:[paint('#f5e5c9','#c9ab90','#392f36','#966e5e'),paint('#bba594','#89736b','#302c37','#654f4a')],
 kulit:[paint('#ffbc8e','#da795a','#482932','#a94e3a'),paint('#c87c61','#935148','#3e2731','#763d35')],
 gelap:[paint('#899bb1','#526680','#1e2534','#37475d'),paint('#53647d','#35465c','#191f2c','#27374d')]
};
const femaleTones={
 manekin:[PALETTES.manekin[0],paint('#d6a589','#ab735f','#432c36','#825043')],
 kulit:[PALETTES.kulit[0],paint('#db896b','#aa5e4d','#452732','#883e35')]
};
const RED=[paint('#f34d45','#a32637','#422334','#ffd0a6'),paint('#ab3039','#73243a','#341e33','#ed8c84')];
const BLUE=[paint('#397ef3','#22429c','#18223c','#96e5ff'),paint('#2a50ab','#1c306f','#151f38','#6298fb')];
const SOLID=[paint('#0b0d14','#0b0d14','#0b0d14','#0b0d14'),paint('#222836','#222836','#222836','#222836')];
const poseXY=new F(44), mat=new F(20), coreXY=new F(TORSO_MESH.male.length/3), workXY=new F(128);
const front=new F(100),back=new F(100),edgeShade=new F(100),raw=new F(100);
const NONE={};
const frost=A.OutfitV2.frost,winter=A.OutfitV2.winter,emperor=A.OutfitV2.emperor,gdr=A.OutfitV2.gdr;
let c, female, solid, gear, hair, yayaStyle, iceStyle, winterStyle, empStyle, gdrStyle, beastBody, activeRig, style, data, unit;
let x0,y0,x1,y1,x2,y2,ux,uy,vx,vy,cross,dot,turn,lenU,lenV;
let nFront,nBack,nShade;
function line(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function fill(color){c.fillStyle=color;c.fill()}
function disc(x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);fill(color)}
function curve(ax,ay,bx,by,dx,dy,col,w){
 c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(bx,by,dx,dy);line(col,w);
}
/* Kurva kuadratik terbuka. Indeks array dalam satuan float, bukan pasangan. */
function sweep(a,i,last,d){
 for(;i!==last;i+=d)c.quadraticCurveTo(a[i],a[i+1],.5*(a[i]+a[i+d]),.5*(a[i+1]+a[i+d+1]));
 c.lineTo(a[last],a[last+1]);
}
function contour(a,n,col,ink,w){
 c.beginPath(); c.moveTo((a[0]+a[n-2])*.5,(a[1]+a[n-1])*.5);
 for(let i=0;i<n;i+=2){
  const j=i+2===n?0:i+2;
  c.quadraticCurveTo(a[i],a[i+1],(a[i]+a[j])*.5,(a[i+1]+a[j+1])*.5);
 }
 c.closePath();fill(col);if(ink && !solid)line(ink,w);
}
function transforms(){
 const yr=activeRig?activeRig.bindY:bindY;
 for(let i=0;i<5;i++){
  const a=2*i,k=4*i, dx=poseXY[a+2]-poseXY[a],dy=poseXY[a+3]-poseXY[a+1];
  const norm=sqrt(dx*dx+dy*dy),s=norm>.0001?dx/norm:0,h=norm>.0001?-dy/norm:1;
  mat[k]=h;mat[k+1]=s;mat[k+2]=poseXY[a]+s*yr[i];mat[k+3]=poseXY[a+1]-h*yr[i];
 }
}
// Pegas per aktor. Indeks 0..3 berisi offset dan laju, 4..7 riwayat spineUpper.
// Alokasikan satu kali saat membuat aktor. deltaTime dinyatakan dalam detik simulasi.
function createBodyState(){return new F(13)}
const defaultSpring=createBodyState();
let springX=0,springY=0,expression='focus',inFlight=false;
function springStep(o,cfg){
 springX=0;springY=0;
 if(!female)return;
 const s=o.bodyState||defaultSpring,x=poseXY[6],y=poseXY[7];
 const dt=Number.isFinite(o.deltaTime)?o.deltaTime:0;
 if(!s[8]||dt<0||dt>.125||o.resetSpring){
  s.fill(0,0,9);s[4]=x;s[5]=y;s[8]=1;return;
 }
 if(dt>0){
  const vx=(x-s[4])/dt,vy=(y-s[5])/dt;
  const ax=(vx-s[6])/dt,ay=(vy-s[7])/dt;
  s[4]=x;s[5]=y;s[6]=vx;s[7]=vy;
  const coat=cfg.torsoTop==='andre_coat',k=coat?1550:904,damping=coat?60:37;
  const fx=Math.max(-1750,Math.min(1750,-.104*ax));
  const fy=Math.max(-3920,Math.min(3920,255-.218*ay));
  const steps=Math.ceil(144*dt),h=dt/steps;
  for(let i=0;i<steps;i++){
   s[2]+=(fx-k*s[0]-damping*s[2])*h;
   s[3]+=(fy-k*s[1]-damping*s[3])*h;
   s[0]+=h*s[2];s[1]+=h*s[3];
   const r=s[0]*s[0]+s[1]*s[1];
   if(r>9.61){
    const q=3.1/sqrt(r);s[0]*=q;s[1]*=q;
    const v=(s[0]*s[2]+s[1]*s[3])/9.61;
    if(v>0){s[2]-=s[0]*v;s[3]-=s[1]*v}
   }
  }
 }
 springX=s[0];springY=s[1];
}
// Bobot dasar dibagikan ke kontur pakaian yang berasal dari verteks 23..27.
const chestWeights=new F([.23,.78,1,.86,.26]);
function elastic(src,start){
 const a=new F(src.length/6);
 if(start>=0)a.set(chestWeights,start);
 else for(let i=0;i<a.length;i++){
  const x=src[i*6],y=src[i*6+1];
  a[i]=Math.max(0,Math.min(1,(x-18)/32))*Math.max(0,1-Math.abs(y+109)/26);
 }
 src.springWeights=a;
}
elastic(bodies[1].core,23);elastic(bodies[1].tank,12);elastic(bodies[1].chest,-1);
elastic(bodies[1].mark,-1);
A.createBodyState=createBodyState;
function skin(src,dst){
 const weights=female&&src.springWeights;
 let n=0;
 for(let i=0;i<src.length;i+=6){
  const x=src[i],y=src[i+1],a=4*src[i+2],b=4*src[i+4],p=src[i+3],q=src[i+5];
  dst[n++]=p*(mat[a]*x-mat[a+1]*y+mat[a+2])+q*(mat[b]*x-mat[b+1]*y+mat[b+2]);
  dst[n++]=p*(mat[a+1]*x+mat[a]*y+mat[a+3])+q*(mat[b+1]*x+mat[b]*y+mat[b+3]);
  if(weights){const k=weights[i/6];dst[n-2]+=springX*k;dst[n-1]+=springY*k}
 }
 return n;
}
function patch(m,col,ink,w){const n=skin(m,workXY);contour(workXY,n,col,ink,w)}
function torso(){
 const p=style[0],d=data;
 const count=skin(d.core,coreXY);
 if(beastBody){clothes.top();return}
 contour(coreXY,count,p.base,null,0);
 if(!solid){
  patch(d.back,p.shade);patch(d.neck,p.shade);patch(d.chest,p.shade);
  lineEdge(coreXY,count,p.ink,2.45);
 }
 clothes.top();clothes.hips();
}
function lineEdge(a,n,col,w){
 c.beginPath();c.moveTo((a[0]+a[n-2])*.5,(a[1]+a[n-1])*.5);
 for(let i=0;i<n;i+=2){
  const j=i+2===n?0:i+2;
  c.quadraticCurveTo(a[i],a[i+1],(a[i]+a[j])*.5,(a[i+1]+a[j+1])*.5);
 }
 c.closePath();line(col,w);
}
/* Envelope. D1, D2 mengikuti dua tulang. Normal depan = (dy,-dx).
   Penjepit lipatan mencari perpotongan segmen dua offset asimetris.
   Seluruh rentang yang terlipat dibuang SEBELUM penghalusan spline. */
function frame(j){
 x0=poseXY[j];y0=poseXY[j+1];x1=poseXY[j+2];y1=poseXY[j+3];x2=poseXY[j+4];y2=poseXY[j+5];
 ux=x1-x0;uy=y1-y0;vx=x2-x1;vy=y2-y1;
 lenU=sqrt(ux*ux+uy*uy);lenV=sqrt(vx*vx+vy*vy);
 if(lenU<.0001){ux=0;uy=1}else{ux/=lenU;uy/=lenU}
 if(lenV<.0001){vx=ux;vy=uy}else{vx/=lenV;vy/=lenV}
 cross=ux*vy-uy*vx;dot=ux*vx+uy*vy;turn=atan2(cross,dot);
}
function innerCreaseClamp(dst,n,h){
 for(let a=0;a<h;a+=2){
  const ax=raw[a],ay=raw[a+1],dx=raw[a+2]-ax,dy=raw[a+3]-ay;
  for(let b=n-4;b>=h+2;b-=2){
   const bx=raw[b],by=raw[b+1],ex=raw[b+2]-bx,ey=raw[b+3]-by;
   const den=dx*ey-dy*ex;
   if(Math.abs(den)<1e-7)continue;
   const u=((bx-ax)*ey-(by-ay)*ex)/den,v=((bx-ax)*dy-(by-ay)*dx)/den;
   if(u<-.00001||u>1.00001||v<-.00001||v>1.00001)continue;
   const px=ax+u*dx,py=ay+u*dy;
   // Satu titik kontrol di perpotongan, diapit dua titik singgung.
   // Jarak dihitung dalam unit anatomi sehingga radius tidak berubah
   // mendadak saat perpotongan berpindah ke interval berikutnya.
   const radius=Math.min(14,lenU*.099)*(1+.23*Math.abs(cross));
   let left=a,right=b+2;
   while(left>4&&(raw[left]-px)**2+(raw[left+1]-py)**2<radius*radius)left-=2;
   while(right<n-4&&(raw[right]-px)**2+(raw[right+1]-py)**2<radius*radius)right+=2;
   let k=0;
   for(;k<left;k++)dst[k]=raw[k];
   const lx=raw[left]-px,ly=raw[left+1]-py,rx=raw[right]-px,ry=raw[right+1]-py;
   const ul=Math.min(1,radius/(sqrt(lx*lx+ly*ly)+.0001)),ur=Math.min(1,radius/(sqrt(rx*rx+ry*ry)+.0001));
   dst[k++]=px+lx*ul;dst[k++]=py+ly*ul;
   dst[k++]=px;dst[k++]=py;
   dst[k++]=px+rx*ur;dst[k++]=py+ry*ur;
   for(let z=right+2;z<n;z++)dst[k++]=raw[z];
   return k;
  }
 }
 // Ujung offset melewati batas tulang pada lipatan hampir 180 derajat.
 const hx=ux+vx,hy=uy+vy;
 let k=0;
 for(let z=0;z<n;z+=2){
  if(z>0&&z<n-2&&((raw[z]-x1)*hx+(raw[z+1]-y1)*hy)*(z<=h?1:-1)>0)continue;
  dst[k++]=raw[z];dst[k++]=raw[z+1];
 }
 return k;
}
function width(p,i,side,pad){
 if(side===1)return p.front[i]+pad;
 if(side===-1)return -p.back[i]-pad;
 return -p.back[i]-pad+(p.front[i]+p.back[i]+2*pad)*p.shade[i];
}
function edge(dst,p,side,lo,hi,pad){
 const bend=lo<JOINT&&hi>JOINT, inner=bend&&cross*side<-.0002;
 const a=inner?raw:dst;
 let k=0,h=0;
 for(let i=lo;i<=hi;i++){
  const w=width(p,i,side,pad),t=2*p.t[i];
  if(i<=JOINT){
   a[k++]=x0+(x1-x0)*t+uy*w;
   a[k++]=y0+(y1-y0)*t-ux*w;
  }
  if(bend&&i===JOINT){
   h=k-2;
   if(!inner && Math.abs(turn)>.0002){
    const steps=3+Math.ceil(Math.abs(turn)*6.25);
    for(let s=1;s<steps;s++){
     const q=turn*s/steps,co=cos(q),si=sin(q);
     a[k++]=x1+(uy*co+ux*si)*w;
     a[k++]=y1+(-ux*co+uy*si)*w;
    }
   }
  }
  if(i>JOINT || (bend&&i===JOINT)){
   a[k++]=x1+(x2-x1)*(t-1)+vy*w;
   a[k++]=y1+(y2-y1)*(t-1)-vx*w;
  }
 }
 if(inner)return innerCreaseClamp(dst,k,h);
 if(bend){
  // Sapuan lokal adaptif meratakan transisi dari garis tulang ke busur sendi.
  const last=k-2*(hi-JOINT)-2;
  const passes=Math.abs(cross)>.65?4:3;
  for(let pass=0;pass<passes;pass++){
   const firstArc=Math.max(2,h-4),endArc=Math.min(k-4,last+4);
   let ax=a[firstArc-2],ay=a[firstArc-1];
   for(let j=firstArc;j<=endArc;j+=2){
    const x=a[j],y=a[j+1],q=j<h||j>last? .22:.275;
    a[j]=x+q*(ax+a[j+2]-2*x);a[j+1]=y+q*(ay+a[j+3]-2*y);ax=x;ay=y;
   }
  }
 }
 return k;
}
function tube(p,pal,arm,lo,hi,pad,far){
 const root=lo===0,distal=hi===END;
 const cap=(p.cap+pad)*1.33,ink=pal.ink,flag=lo!==0||hi!==END;
 const thigh=root&&!arm&&!far;
 // Titik mulai garis ditempatkan di pertemuan paha dan panggul. Ketika
 // tungkai terangkat garis diteruskan mengikuti lipatan depan panggul.
 const soften=thigh&&!gear&&!female?Math.max(0,uy)*Math.max(0,1-2.5*Math.abs(ux)):0;
 const startF=thigh?Math.min(.68,Math.max(0,.435-ux*.70+.235*soften)):0;
 nFront=edge(front,p,1,lo,hi,pad);
 nBack=edge(back,p,-1,lo,hi,pad);
 const f=nFront-2,b=nBack-2;
 c.beginPath();c.moveTo(front[0],front[1]);sweep(front,0,f,2);
 const mx=(front[f]+back[b])*.5,my=(front[f+1]+back[b+1])*.5;
 c.quadraticCurveTo(mx+(distal?vx*9:ux*6),my+(distal?vy*9:uy*6),back[b],back[b+1]);
 sweep(back,b,0,-2);
 if(root)c.bezierCurveTo(back[0]-ux*cap,back[1]-uy*cap,front[0]-ux*cap,front[1]-uy*cap,front[0],front[1]);
 else c.quadraticCurveTo((back[0]+front[0])*.5+vx*7,(back[1]+front[1])*.5+vy*7,front[0],front[1]);
 c.closePath();fill(pal.base);
 if(solid)return;
 nShade=edge(edgeShade,p,-2,lo,hi,pad);
 const s=nShade-2;
 c.beginPath();c.moveTo(back[0],back[1]);sweep(back,0,b,2);
 c.lineTo(edgeShade[s],edgeShade[s+1]);sweep(edgeShade,s,0,-2);
 if(root){
  c.bezierCurveTo(edgeShade[0]-ux*cap*.68,edgeShade[1]-uy*cap*.68,
    back[0]-ux*cap*.56,back[1]-uy*cap*.56,back[0],back[1]);
 }
 c.closePath();fill(pal.shade);
 // Garis siluet berhenti di pangkal paha. Deltoid memiliki garis bahu terbuka.
 c.beginPath();
 if(!root){
  c.moveTo(back[0],back[1]);
  c.quadraticCurveTo((front[0]+back[0])*.5+vx*7,(front[1]+back[1])*.5+vy*7,front[0],front[1]);
 }else if(arm){
  c.moveTo(x0-ux*cap*.73+uy*6,y0-uy*cap*.73-ux*6);
  c.bezierCurveTo(front[0]-ux*cap*.78,front[1]-uy*cap*.78,front[0]-ux*cap*.4-uy*2,front[1]-uy*cap*.4+ux*2,front[0],front[1]);
 }else{
  const x=front[0]+(front[4]-front[0])*startF,y=front[1]+(front[5]-front[1])*startF;
  c.moveTo(x-uy*1.9*soften,y+ux*1.9*soften);
  c.bezierCurveTo(x+ux*4+uy*soften,y+uy*4-ux*soften,front[4]-ux*5-uy*.55,front[5]-uy*5+ux*.55,front[4],front[5]);
 }
 sweep(front,root&&!arm?4:0,f,2);
 if(!distal)c.quadraticCurveTo(mx+ux*6,my+uy*6,back[b],back[b+1]);
 else c.moveTo(back[b],back[b+1]);
 if(thigh&&!gear&&!female){
  // Lanjutkan tepi glute ke paha tanpa menggandakan garis di pangkal.
  sweep(back,b,4,-2);
  const k=Math.min(1,soften*1.4);
  c.quadraticCurveTo(back[4]-ux*5,back[5]-uy*5,
    back[2]+(back[4]-back[2])*.38*k,back[3]+(back[5]-back[3])*.38*k);
 }else sweep(back,b,thigh?2:0,-2);
 if(root && arm)c.bezierCurveTo(back[0]-ux*cap*.32+uy*1.5,back[1]-uy*cap*.32-ux*1.5,
     back[0]-ux*cap*.68,back[1]-uy*cap*.68,x0-ux*cap*.72-uy*7,y0-uy*cap*.72+ux*7);
 line(ink,far?2.05:2.3);
 if(flag){
  const i=root?f:0,j=root?b:0,dx=root?ux:vx,dy=root?uy:vy,d=root?-6:6;
  curve(front[i]+dx*d-2*dy,front[i+1]+dy*d+2*dx,
    (front[i]+back[j])*.5+dx*(d+5),(front[i+1]+back[j+1])*.5+dy*(d+5),
    back[j]+dx*d+dy*2,back[j+1]+dy*d-dx*2,pal.detail,2.8);
 }else if(!far){
  // Aksen meruncing mengikuti delta bahu, patela, atau garis otot betis.
  const t=.255,sw=female? 0.83:1;
  if(arm){
   c.beginPath();c.moveTo(x0+ux*lenU*t+uy*20*sw,y0+uy*lenU*t-ux*20*sw);
   c.quadraticCurveTo(x0+ux*43+uy*12*sw,y0+uy*43-ux*12*sw,x0+ux*46-uy*6,y0+uy*46+ux*6);
   c.quadraticCurveTo(x0+ux*40+uy*11*sw,y0+uy*40-ux*11*sw,x0+ux*lenU*t+uy*20*sw,y0+uy*lenU*t-ux*20*sw);
   fill(pal.detail);
   curve(x1+vx*9-vy*9*sw,y1+vy*9+vx*9*sw,x1+vx*19-vy*7,y1+vy*19+vx*7,
        x1+vx*29-vy*10*sw,y1+vy*29+vx*10*sw,pal.detail,1.15);
  }else{
   curve(x1-ux*17+uy*14*sw,y1-uy*17-ux*14*sw,x1-ux*9+uy*6*sw,y1-uy*9-ux*6*sw,
      x1+vy*9*sw,y1-vx*9*sw,pal.detail,1.35);
   curve(x1+vx*5+vy*10*sw,y1+vy*5-vx*10*sw,x1+vx*12+vy*6*sw,y1+vy*12-vx*6*sw,
      x1+vx*15-vy*4,y1+vy*15+vx*4,pal.detail,1.3);
  }
 }
}
/* Telapak dibangun dari dua basis lokal. Satu kontur memutari tumit hingga
   jari. Arah sepatu mengikuti kedua segmen, termasuk saat menapak di ball. */
function foot(j,p,pal,pad){
 const bx=poseXY[j+6],by=poseXY[j+7],tx=poseXY[j+8],ty=poseXY[j+9];
 const angle=atan2(by-y2,bx-x2)-atan2(16,38),a=cos(angle),b=sin(angle);
 const phi=atan2(ty-by,tx-bx),e=cos(phi),f=sin(phi);
 const reach=Math.min(1,Math.max(0,(vx*a+vy*b-.37)*1.85));
 // Saat telentang, tepi hak tertekan oleh lantai. Pertahankan titik ankle.
 const heel=19+pad-reach*6-(!inFlight&&mat[1]<-.88&&pad?pad+.75:0),tip=3.5+pad*.65,r=p.front[END]+pad,s=p.back[END]+pad;
 const ax=x2+vy*r,ay=y2-vx*r,hx=x2-vy*s,hy=y2+vx*s;
 const rx=x2-a*heel-b*(16-reach*4),ry=y2-b*heel+a*(16-reach*4);
 const cx=x2-a*(12-reach*5)-b*(24-reach*6),cy=y2-b*(12-reach*5)+a*(24-reach*6);
 const h0x=hx-vx*reach*14,h0y=hy-vy*reach*14;
 const h1x=h0x+vx*6-vy*reach*2,h1y=h0y+vy*6+vx*reach*2;
 const h2x=rx+b*6*(1-reach),h2y=ry-a*6*(1-reach);
 const joinX=bx-a*(21-7*reach)-b*(1+reach*5),joinY=by-b*(21-7*reach)+a*(1+reach*5);
 const soleX=bx-f*8,soleY=by+e*8;
 const toeX=tx+tip*e,toeY=ty+tip*f;
 const instep=1.6+2.75*Math.min(1,Math.max(0,b,.88*(vx*a+vy*b)));
 const tall=9.6+pad+instep*.36;
 // Tiga lintasan berbagi tepi luar: dasar, pita, dan garis tanpa sekat ankle.
 for(let pass=0;pass<3;pass++){
  c.beginPath();c.moveTo(h0x,h0y);
  c.bezierCurveTo(h1x,h1y,h2x,h2y,rx,ry);
  c.quadraticCurveTo(rx-b*(8-reach*2),ry+a*(8-reach*2),cx,cy);
  if(pad){
   const heelLen=13.8-4.5*reach,step=7.4-4.1*reach;
   c.lineTo(cx+a*heelLen,cy+b*heelLen);
   c.quadraticCurveTo(cx+a*(heelLen+1.4),cy+b*(heelLen+1.4),
      cx+a*(heelLen+1.5)+b*step,cy+b*(heelLen+1.5)-a*step);
   c.bezierCurveTo(cx+a*(heelLen+7)+b*(step+1),cy+b*(heelLen+7)-a*(step+1),joinX,joinY,soleX-e*4,soleY-f*4);
  }else c.bezierCurveTo(cx+a*(23-reach*11),cy+b*(23-reach*11),joinX,joinY,soleX-e*4,soleY-f*4);
  c.quadraticCurveTo(soleX+e*5,soleY+f*5,tx-e*3-f*8,ty-f*3+e*8);
  c.quadraticCurveTo(toeX-f*8,toeY+e*8,toeX-f*3,toeY+e*3);
  if(pass===1){
   if(pad){
    c.quadraticCurveTo(tx-e*6-f*3,ty-f*6+e*3,bx-f*3,by+e*3);
    c.bezierCurveTo(bx-a*14+b*5,by-b*14-a*5,cx+a*22+b*11.4,cy+b*22-a*11.4,cx+a*12+b*9,cy+b*12-a*9);
    c.lineTo(cx+b*6,cy-a*6);c.quadraticCurveTo(rx-b*2,ry+a*2,rx,ry);
    shape(clothes.sole(pal));continue;
   }
   c.quadraticCurveTo(bx-f*6,by+e*6,bx-a*12,by-b*12);
   c.quadraticCurveTo(x2-a*6-b*4,y2-b*6+a*4,x2-vy*5-vx*3,y2+vx*5-vy*3);
   c.closePath();fill(pal.shade);continue;
  }
  c.quadraticCurveTo(toeX+f*3,toeY-e*3,tx-e*5+f*4,ty-f*5-e*4);
  c.bezierCurveTo(tx-e*9+f*6,ty-f*9-e*6,bx+e*9+f*tall,by+f*9-e*tall,bx+b*tall,by-a*tall);
  c.bezierCurveTo(bx-15*a+b*(tall+instep),by-15*b-a*(tall+instep),ax+vx*3+a*6+b*instep,ay+vy*3+b*6-a*instep,ax,ay);
  if(pass===2)line(pal.ink,2.25);
  else{
   c.quadraticCurveTo(x2-vx*11,y2-vy*11,h0x,h0y);c.closePath();fill(pal.base);
   if(solid)return;
   if(pad){
    M(h0x,h0y);B(h1x,h1y,h2x,h2y,rx,ry);
    Q(x2-b*16,y2+a*16,bx-6*a,by-6*b);
    Q(x2-a*5-b*5,y2-b*5+a*5,x2-vy*5-vx*2,y2+vx*5-vy*2);
    shape(pal.shade);
   }
  }
 }
 if(pad){
  curve(cx+b*6,cy-a*6,cx+a*5+b*6,cy+b*5-a*6,cx+a*12+b*8,cy+b*12-a*8,pal.detail,1.65);
  curve(x2-a*11-b*4,y2-b*11+a*4,x2-a*3-b*10,y2-b*3+a*10,x2+a*11-b*7,y2+b*11+a*7,pal.detail,2.6);
  curve(soleX-e*4+f*5,soleY-f*4-e*5,soleX+e*5+f*5,soleY+f*5-e*5,tx-e*2-f*3,ty-f*2+e*3,pal.detail,1.6);
 }else{
  curve(x2-4*a+3*b,y2-4*b-3*a,x2-7*a-4*b,y2-7*b+4*a,x2-2*a-6*b,y2-2*b+6*a,pal.detail,1.25);
  curve(tx-e*9+f*5,ty-f*9-e*5,tx-e*6+f,ty-f*6-e,tx-e*6-f,ty-f*6+e,pal.detail,1.25);
 }
}
function fist(p,glove,rim,armed){
 c.save();c.translate(x2,y2);c.rotate(atan2(vy,vx));
 const z=(female? 0.88:1.03)*(glove?1.14:1);
 c.scale(z,z);
 c.beginPath();c.moveTo(-2,-10.6);c.quadraticCurveTo(3,-10,10,-14.5);
 c.quadraticCurveTo(14,-17,19,-16);c.lineTo(30,-14);
 c.quadraticCurveTo(34,-13,34,-9);c.lineTo(36,-3);c.quadraticCurveTo(38,1,35,4);
 c.lineTo(34,8);c.quadraticCurveTo(33,12,29,12);c.quadraticCurveTo(26,16,20,14);
 c.lineTo(10,12.5);c.quadraticCurveTo(5,10,0,10.6);fill(p.base);
 if(!solid){
  line(p.ink,2.3);
  if(rim){
   M(5,-11);Q(13,-17,19,-15.8);L(30,-13.8);Q(34,-13,34,-9);L(36,-3);
   Q(37.7,1,35,4);L(34,8);Q(33,12,29,12);line('#818598',1.92);
  }
  c.beginPath();c.moveTo(0,9.5);c.lineTo(-1.5,5);c.lineTo(13,7);c.lineTo(20,1);
  c.quadraticCurveTo(21,-3,27,-4);c.lineTo(34,-7);c.lineTo(35.5,1);
  c.lineTo(32,9);c.lineTo(26,13.5);c.lineTo(18,13);c.closePath();fill(p.shade);
  c.beginPath();c.moveTo(9,-13);c.lineTo(18,-9);c.quadraticCurveTo(26,-8,27,-4);
  c.quadraticCurveTo(27,1,22,1);c.lineTo(16,-1);c.lineTo(12,2);line(p.ink,1.9);
  curve(28,-5,31,-6,34,-5,p.ink,1.4);
  curve(25,1,30,0,35,1,p.ink,1.4);curve(22,2,21,8,33,7,p.ink,1.5);
  curve(19,6,18,11,28,12,p.ink,1.35);
  if(armed){
   M(12,-14);Q(23,-17,28,-10);Q(30,-6,24,-5);L(17,-8);L(12,-3);
   Q(9,-2,8,-5);Q(7,-9,12,-14);shape(p.base,p.ink,1.45);
   M(17,-12);Q(22,-13,25,-10);line(p.detail,1.12);
   curve(19,0,19,5,32,4,p.ink,1.3);
  }
  if(glove)curve(3,-10,8,0,3,10,p.detail,2.5);
 }
 c.restore();
}
// Pertahankan ketebalan saat sudut 90° tanpa menggeser proyeksi
// pinggul, lutut, atau pergelangan kaki. X dikembalikan sebelum debug.
let spinDepth=1;
const savedLegX=new F(4);
function projectedLeg(j,far){
 if(spinDepth===1){limb(j,far,false);return}
 const pivot=poseXY[j];
 for(let i=0;i<4;i++)savedLegX[i]=poseXY[j+2+i*2];
 poseXY[j+2]=pivot+(savedLegX[0]-pivot)/spinDepth;
 poseXY[j+4]=pivot+(savedLegX[1]-pivot)/spinDepth;
 poseXY[j+6]=poseXY[j+4]+(savedLegX[2]-savedLegX[1]);
 poseXY[j+8]=poseXY[j+4]+(savedLegX[3]-savedLegX[1]);
 c.save();c.translate(pivot,0);c.scale(spinDepth,1);c.translate(-pivot,0);
 limb(j,far,false);c.restore();
 for(let i=0;i<4;i++)poseXY[j+2+i*2]=savedLegX[i];
}
function limb(j,far,arm){
 const profileSet=activeRig?LIMB_PROFILE.beast:female?LIMB_PROFILE.female:LIMB_PROFILE.male;
 const p=arm?profileSet.arm:profileSet.leg;
 clothes.limb(j,far,arm,p);
}
/* Perakitan dilakukan sekali. Semua buffer dan fungsi dipakai ulang antarmodel. */
const clothes=A.OutfitV2.install({elastic,mesh,skin,panel,patch,contour,lineEdge,paint,fill,line,disc,curve,shape,oval,
 M,B,Q,L,tube,foot,fist,frame,poseXY,mat,workXY,bodies,RED,BLUE,SOLID,END,hem,cuff,boot,LIMB_PROFILE,RIGS,TORSO_MESH});
/* Profil 78°. Kepala, rambut, dan mata memakai koordinat lokal kepala.
   Primitive berikut langsung meneruskan angka ke Canvas, tanpa array per pose. */
function M(x,y){c.beginPath();c.moveTo(x,y)}
function B(x1,y1,x2,y2,x3,y3){c.bezierCurveTo(x1,y1,x2,y2,x3,y3)}
function Q(x1,y1,x2,y2){c.quadraticCurveTo(x1,y1,x2,y2)}
function L(x,y){c.lineTo(x,y)}
function shape(col,ink,w){c.closePath();fill(col);if(ink)line(ink,w)}
function oval(x,y,rx,ry,angle,col){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);fill(col);
}
function eye(p){
 const m=!female,k=m?'#201e32':'#2e172c';
 c.save();c.translate(m?24.5:23.8,m?-16.8:-16.6);
 if(!m)c.scale(1.055,1.17);
 if(expression==='hurt'){
  M(-14,-3);Q(-4,-1,10,1);Q(4,4,-9,1);L(-17,-6);shape(k);
  M(-13,-7);Q(-4,-12,11,-11);Q(5,-8,-12,-5);shape(k);
  M(-6,3);Q(1,6,6,4);line(p.detail,1.18);
 }else{
 if(expression==='shout')c.scale(1,1.09);
 // Bidang rongga, tepi atas kelopak dan bagian putih mata.
 M(-13,-8);B(-4,-10,6,-7,12,-3);Q(12,-.5,9,2);L(2,-1);L(-8,-2);shape(p.shade);
 M(-10.8,-3.7);B(-6.8,-6.3,4.9,-5.7,10.15,-1.8);
 B(10.8,1.5,9.1,4.6,7,5.9);B(2.8,7.15,-3.5,5.8,-6.3,2.5);Q(-9,0,-10.8,-3.7);
 shape('#fffdfb');
 M(-10,-4);B(-6,-6,6,-5,10,-1.6);L(9,.3);Q(.5,-2.2,-8,-1.5);shape('#e0dce9');
 // Iris tampak samping dengan bidang cahaya bawah dan dua pantulan.
 oval(3.55,.65,5.3,5.98,-.14,k);
 oval(3.6,.8,4.48,5.18,-.14,winterStyle?winter.crimson:iceStyle?frost.teal:empStyle?emperor.blue:m?'#323265':'#a21d67');
 M(-.32,1.5);B(1.5,3.5,5.4,3.2,8,.1);B(8.4,3.3,6.7,6.05,4.4,6.05);
 Q(.98,5.95,-.32,1.5);shape(winterStyle?winter.blush:iceStyle?frost.cyan:empStyle?emperor.cyan:m?'#8388e2':'#ff70ad');
 oval(4,.15,2.65,4.14,-.13,winterStyle?winter.plum:iceStyle?frost.navy:empStyle?emperor.suit:m?'#191a40':'#4a123e');
 M(1.4,4.2);Q(4,5.8,6.9,3.45);Q(4.3,6.85,1.4,4.2);shape(winterStyle?winter.fur:iceStyle?frost.ice:empStyle?emperor.hi:m?'#c1d4ff':'#ffd1df');
 disc(1.55,-1.75,1.55,winterStyle?winter.fur:'#ffffff');disc(6.6,2.62,.78,'#ffffff');
 // Bulu mata atas meruncing, tepi bawah terbuka.
 M(-14.8,-7.8);Q(-10.5,-6.1,-7.3,-6.7);
 B(-1,-8.1,7,-5.1,11.7,-1.55);L(10.1,-.65);
 B(4.3,-3.7,-3.1,-5.1,-9,-2.55);L(-6.8,1.7);
 Q(-11.2,-.85,-14.8,-7.8);shape(k);
 if(female){
  M(-9,-5);Q(-13,-5.2,-15.8,-9.6);Q(-11,-6.6,-6,-6.7);shape(k);
  M(-9.9,-2.2);L(-14.7,-4.8);Q(-12,-2,-9,-.2);shape(k);
 }
 M(-4.7,4.3);Q(.4,7.7,7.3,5.9);Q(1.6,8.4,-4.7,4.3);shape(k);
 M(-10.7,-8.1);B(-6,-11,1,-9.8,7,-6.3);line(p.detail,.94);
 if(expression==='shout'){
  M(-16,-17);Q(-9,-18,11,-6);L(11,-3);Q(2,-5,-16,-17);shape(k);
 }else{
 M(-14,m?-14:-13.1);B(-7,m?-17:-18.4,1.5,m?-12.7:-15.4,11.8,m?-7.6:-10);
 Q(11.7,m?-6.3:-9.3,9.8,m?-6.6:-9.2);B(1,m?-9.8:-13.5,-4,m?-14.4:-15.3,-14,m?-14:-13.1);
 shape(k);
 }
 }
 c.restore();
}
function ear(p){
 M(-1.5,-10.2);B(-6.5,-19.5,-17.2,-15,-14.4,-6.2);
 B(-13,-.3,-6,5.1,-2,2.2);Q(.1,.7,.3,-3.6);
 fill(p.base);line(p.ink,1.55);
 M(-10.8,-6);B(-13,-13,-6.7,-14,-4.1,-8.6);
 B(-8,-9.7,-9.4,-6.4,-6.4,-4.8);Q(-3.4,-3.2,-5.2,-1.5);
 line(p.detail,1.32);
}
function drawHead(){
 const theta=atan2(mat[17],mat[16]);
 if(gdrStyle){clothes.gdrHead(theta,expression,inFlight);return}
 const p=style[0],m=!female,ink=p.ink,top=m?-68:-73;
 c.save();c.translate(poseXY[10],poseXY[11]);c.rotate(theta);
 if(female){c.translate(0,5);c.scale(.954,1)}
 // Dahi lebih pendek sekitar 9%, garis pipi mulus hingga dagu.
 M(-17,-.6);B(-34,-6,-44,-20,-43,-36);
 B(-42,top+11,-24,top,0,top);B(24,top,39,top+14,41,-43);
 B(42.9,-35,42.4,-30,41.65,-24);
 B(41.5,-21,39.4,-17,40.25,-13.5);
 B(40.65,-11.6,m?44.55:43.25,-9,m?45.6:44,-7.6);
 Q(m?46.3:44.6,-6.3,m?44.45:42.9,-5.3);
 B(m?42.4:41.6,-3.1,41.1,-2.3,40.8,1.5);
 if(m){
  B(40.6,6.8,38.6,10.8,37.7,15.1);
  B(36.8,19.5,36.3,22.9,31.8,23.1);
  B(25,23.2,10.2,17.2,3.3,13.1);Q(-2.8,9.5,-6.2,4);
 }else{
  B(40.1,7,37.1,10.4,35.8,14.4);
  B(34.1,19.7,33.5,22.15,29.7,21.6);
  B(22.5,20.5,3.5,11.4,-6.7,3.7);
 }
 Q(-12,1.8,-17,-.6);shape(p.base,solid?null:ink,2.12);
 if(!solid&&p.base!==ink){
  M(-35,-54);B(-47,-31,-20,-15,-7,-14);
  B(-.7,-14,-.2,-2,3,4);Q(9,13,30,m?21.7:20.3);
  B(20,m?20.1:17,2.7,12,-6,2.6);Q(-13,1,-18,-2.4);
  B(-40,-10,-49,-37,-35,-54);shape(p.shade);
  M(40,-10.8);Q(41.6,-8.3,m?44.5:43,-7.2);Q(41.2,-5.1,38.9,-5.4);shape(p.shade);
  M(39.4,-23.7);Q(41.8,-22.5,40.3,-19.1);L(38.7,-21.4);shape(ink);
  eye(p);
  if(expression==='shout'){
   M(26.5,5);Q(32,1,39,2.1);L(37.6,10);Q(33,13.7,26.5,5);shape('#611d37',ink,1.15);
   M(28,5);Q(33,2.5,38.3,3.1);L(37.7,5.3);shape('#fff4e5');
   M(31.3,8.8);Q(35,6.6,37,9.6);Q(34,11.5,31.3,8.8);shape('#f77a86');
  }else if(expression==='hurt'){
   M(26,9);Q(30,4,38,5);L(36,8);Q(30,7.5,26,9);shape('#fff4e5',ink,1.15);
  }else{M(m?29.5:30,6);B(32.3,4.8,35.5,4.75,38,5.35);line(ink,1.36)}
  if(!hair)ear(p);
 }
 if(hair){
  if(iceStyle){
   c.save();
   if(!inFlight&&theta<-1.2){c.translate(6.5,0);c.scale(.87,1)}
   clothes.iceHair();c.restore();
  }else if(winterStyle)clothes.winterHair();else if(empStyle)clothes.empHair(!inFlight&&theta<-1.2);else if(yayaStyle)clothes.yayaHair();else clothes.andreHair(!inFlight&&theta<-1.2);
  if(solid){disc(-11,-3.5,8,p.base);if(winterStyle)clothes.winterLock()}
  else{
   ear(p);
   // Jambang di depan telinga.
   if(winterStyle)clothes.winterLock();else if(!yayaStyle){M(-5,-17);Q(-8,-10,-2,-4);Q(-2,-10,3,-22);shape(iceStyle?frost.navy:empStyle?emperor.shadow:'#211e30')}
   else{M(-5,-20);Q(-6,-4,1,10);L(.9,-22);shape('#412052')}
  }
 }
 clothes.faceTrim();
 c.restore();clothes.crown(theta);
}
/* Garis terakhir selalu di atas mesh, termasuk segmen ball -> toe.
   Ukuran simpul diskalakan terhadap piksel layar. */
const links=new Uint8Array([0,1,1,2,2,3,3,4,4,5, 0,6,6,7,7,8,8,9,9,10,3,11,11,12,12,13,
 0,14,14,15,15,16,16,17,17,18,3,19,19,20,20,21]);
function skeleton(){
 const a=Math.min(3.4,Math.max(.62,1/unit));
 for(let pass=0;pass<2;pass++){
  for(let i=0;i<links.length;i+=2){
   const u=2*links[i],v=2*links[i+1];
   c.beginPath();c.moveTo(poseXY[u],poseXY[u+1]);c.lineTo(poseXY[v],poseXY[v+1]);
   line(!pass?'#111b2c':i<10?'#ffe055':i<26?'#61c5ff':'#69ffeb',(!pass?3.15:1.55)*a);
  }
 }
 for(let i=21;i>=0;i--){
  const x=poseXY[i*2],y=poseXY[i*2+1],ball=i===9||i===17;
  const marker=.625*a,r=(ball?5.7:i<6?4.6:3.6)*marker;
  disc(x,y,r+1.4*marker,'#131b30');
  disc(x,y,r,ball?'#ff4b89':i<6?'#ffda37':i<14?'#63cbff':'#5cffe6');
  if(ball || i<6)disc(x,y,1.7*marker,ball?'#ffffff':'#3f3018');
 }
}
function dots(){
 const a=Math.min(2.05,Math.max(.55,1/unit));
 lineEdge(coreXY,coreXY.length,'#ef417d',1.35*a);
 for(let i=0;i<coreXY.length;i+=2){
  disc(coreXY[i],coreXY[i+1],2.95*a,'#361d38');
  disc(coreXY[i],coreXY[i+1],1.85*a,'#ff92bf');
 }
}
// Dua tepi busur menipis ke ujung yang sama. Tabel dipakai ulang untuk semua efek.
const arcXY=new F(4*49),taper=new F(49);
for(let i=0;i<=48;i++)taper[i]=sin(PI*i/48);
function smooth(x,a,b){
 const s=Math.min(1,Math.max(0,(x-a)/(b-a)));
 return s*s*(3-2*s);
}
function strength(x,a,b,c,d){return smooth(x,a,b)*(1-smooth(x,c,d))}
function selectFace(o,id,t){
 if(o.expression==='hurt'||o.expression==='focus'||o.expression==='shout')return o.expression;
 if(id===5)return 'hurt';
 return (id===3&&t>=.25&&t<=.59)||(id===4&&t>=.385&&t<=.65)||
        (id===6&&t>=.28&&t<=.69)||(id===7&&t>=.19&&t<=.74)?'shout':'focus';
}
function crescent(x,y,rx,ry,theta,from,sweep,w,col,edge,bend=0){
 const co=cos(theta),si=sin(theta);
 let k=0;
 for(let i=0;i<=48;i++){
  const u=i/48,a=from+sweep*u,f=cos(a),g=sin(a),d=taper[i]*w*(1.19-.45*u);
  const xx=f*rx,yy=g*ry-bend*g*g,ix=xx-d*f,iy=yy-d*g;
  arcXY[k++]=x+co*xx-si*yy;arcXY[k++]=y+si*xx+co*yy;
  arcXY[k++]=x+co*ix-si*iy;arcXY[k++]=y+si*ix+co*iy;
 }
 M(arcXY[0],arcXY[1]);
 for(let i=4;i<196;i+=4)L(arcXY[i],arcXY[i+1]);
 for(let i=194;i>0;i-=4)L(arcXY[i],arcXY[i+1]);
 shape(col);
 if(edge){M(arcXY[0],arcXY[1]);for(let i=4;i<196;i+=4)L(arcXY[i],arcXY[i+1]);line(edge,2.1)}
}
// Dua tepi Bézier membentuk satu sabit terbuka. Sapuan tetap dalam ruang
// layar karakter agar lebarnya tidak ikut menyusut saat yaw melewati 90°.
function spinCut(x,y,p,narrow,t,armed,a,b,edge){
 const swing=smooth(t,.245,.69),mass=p*(.48+.52*narrow);
 const wing=(armed?1:.82)*(.56+.44*p),flare=narrow*p;
 const l=-363,r=314-18*flare,dy=54-99*flare,tip=-213+23*flare;
 const oy=249+83*flare,oy2=101+97*flare;
 const ix=-88+188*mass,iy=oy-318*mass,jx=374-178*mass,jy=oy2-266*mass;
 c.save();c.translate(x+18-46*swing,y-86-17*flare);
 c.rotate(-.205+.244*swing);
 c.scale(wing,.50+.50*p+.27*flare);
 M(l,dy);B(-88,oy,374,oy2,r,tip);B(jx,jy,ix,iy,l,dy);
 shape(b,edge,3.2);
 if(!solid){
  M(l,dy);B(-88,oy,374,oy2,r,tip);
  B(374-67*mass,oy2-135*mass,-88+100*mass,oy-191*mass,l,dy);shape(a);
  // Serpih tipis di sepanjang sisi dalam mengikuti laju tebasan.
  if(p>.4){
   const glint=mass*smooth(p,.4,.81);
   M(r,tip);B(jx,jy,ix,iy,l,dy);B(ix+34*glint,iy+29*glint,jx+25*glint,jy+23*glint,r,tip);shape(a);
  }
 }
 if(p>.15){
  const h=99-50*flare,j=224+64*flare,k=112+59*flare;
  M(-307,h);Q(-74,j,156,k);Q(-74,j+15*p, -307,h);shape(a);
  M(310,-49);Q(309,49+90*flare,175,102+62*flare);
  Q(309+12*p,49+90*flare+4*p,310,-49);shape(b);
 }
 c.restore();
}

function smear(o,cfg,id,t,yaw,front){
 if(o.smear===false||o.smear===0)return;
 const staff=cfg.weapon==='star_staff',blade=cfg.weapon==='scythe',sword=cfg.weapon==='cyan_sword',moon=cfg.weapon==='crescent_staff',armed=staff||blade||sword||moon;
 const empFx=!armed&&(cfg.hair==='emperor'||cfg.torsoTop==='emperor_armor'||cfg.bottom==='emperor_fins'||cfg.arms==='emperor'||cfg.arms==='emperor_set');
 const gdrFx=!armed&&(cfg.hair==='genderuwo'||cfg.torsoTop==='genderuwo_fur'||A.OutfitV2.rigId(cfg)==='beast');
 const a=solid?'#0b0d14':moon?winter.fur:sword?frost.ice:staff?'#F9C251':blade?'#FFF5F8':gdrFx?gdr.eye:empFx?emperor.hi:'#E2E8F0';
 const b=solid?'#0b0d14':moon?winter.blush:sword?frost.cyan:staff?'#A855F7':blade?'#EC4899':gdrFx?gdr.mid:empFx?emperor.cyan:'#8bcafa';
 const edge=moon?(solid?(o.shadowEyes?winter.blush:null):winter.gold):gdrFx?(solid?(o.shadowEyes?gdr.eye:null):gdr.eye):empFx?(solid?(o.shadowEyes?emperor.cyan:null):emperor.blue):solid&&o.shadowEyes?(sword?frost.cyan:blade?'#EC4899':staff?'#F9C251':'#fff2d7'):null;
 const gain=o.fxWeight===undefined?1:o.fxWeight;
 let x=poseXY[0],y=poseXY[1];
 if(id===6||Math.abs(yaw)<.48){
  const narrow=1-smooth(Math.abs(yaw),.14,.60);
  const power=Math.max(narrow,id===6?strength(t,.243,.405,.525,.724)*gain:0);
  if(power<.015)return;
  if(front)spinCut(x,y,power,narrow,t,armed,a,b,edge);
  return;
 }
 if(front||gain<.02)return;
 if(id===3){
  const power=strength(t,.246,.34,.451,.581)*gain;
  if(power<=.015)return;
  const dx=poseXY[36]-x,dy=poseXY[37]-y;
  const r=sqrt(dx*dx+dy*dy)+13,angle=atan2(dy,dx);
  const arc=Math.min(1.22*power+.18,Math.max(0,.68-angle));
  crescent(x,y,r,r,0,angle-.036,arc,43*power,b,edge);
  crescent(x,y,r+4,r+4,0,angle-.043,arc*.87,23*power,a,edge);
 }else if(id===4){
  const power=strength(t,.374,.453,.548,.637)*gain;
  if(power<=.015)return;
  const angle=Number.isFinite(o.weaponAngle)?o.weaponAngle:0;
  const length=sword?290:armed?249:gdrFx?55:0,k=activeRig?(36/activeRig.armLower):(female?18:22)/(female?85:90);
  const hx=poseXY[42]+(poseXY[42]-poseXY[40])*k+length*sin(angle);
  const hy=poseXY[43]+(poseXY[43]-poseXY[41])*k-length*cos(angle);
  x=poseXY[38];y=poseXY[39];
  const dx=hx-x,dy=hy-y,r=sqrt(dx*dx+dy*dy)+12,from=atan2(dy,dx);
  crescent(x,y,r,r,0,from+.017,-(1.75*power+.24),56*power,b,edge);
  crescent(x,y,r+6,r+6,0,from+.03,-(1.57*power+.16),31*power,a,edge);
 }else if(id===7){
  const power=strength(t,.25,.411,.61,.79)*gain;
  if(power<=.015)return;
  const roll=Number.isFinite(o.flipRoll)?o.flipRoll:TAU*smooth(t,.2,.84);
  const r=287+17*power;
  crescent(x,y,r,r,0,roll+.28,-4.05*power,24*power,b,edge);
  crescent(x,y,r+5,r+5,0,roll+.32,-3.74*power,12*power,a,edge);
 }
}
// Penerbangan dalam unit bind. bodyState[9..12] = blend, jam, siap, elevasi.
// Semua pergeseran terjadi pada poseXY, sehingga lantai dunia tidak bergeser.
let flightBlend=0,airTime=0,hoverY=0;
function airLeg(j,k,front){
 const p=poseXY;
 let x=p[j],y=p[j+1];
 for(let i=2;i<=8;i+=2){
  const a=j+i,u=p[a],v=p[a+1],dx=u-x,dy=v-y;
  const r=k*(i===2?(front?-.185:.026):i===4?(front?-.048:.063):front?.34:.36);
  p[a]=p[a-2]+dx*cos(r)-dy*sin(r);p[a+1]=p[a-1]+dx*sin(r)+dy*cos(r);
  x=u;y=v;
 }
}
function airAccent(cfg,p){
 const w=cfg.weapon;
 return w==='scythe'?'#EC4899':w==='cyan_sword'?frost.cyan:w==='crescent_staff'?winter.blush:w==='star_staff'?'#F9C251':
  p.accent||(cfg.hair==='yaya'?'#EC4899':cfg.hair==='aryasena'?frost.cyan:cfg.hair==='akane'?winter.blush:cfg.hair==='genderuwo'||cfg.torsoTop==='genderuwo_fur'?gdr.eye:cfg.hair==='emperor'||cfg.torsoTop==='emperor_armor'?emperor.cyan:'#F9C251');
}
function airFloor(o,x,y,aura,accent){
 const h=Math.min(1,Math.max(0,hoverY/100)),k=flightBlend,ink=solid?'#0b0d14':accent;
 c.save();c.globalAlpha=(.30-.12*h)*k;
 c.beginPath();c.ellipse(x,y,98-28*h,10-3*h,0,0,TAU);fill(solid?'#222836':'#050912');c.restore();
 if(aura!==true&&aura!=='ring'&&aura!=='on'&&aura!=='On')return;
 const cy=y-Math.max(0,hoverY)*.5,r=(106+5*sin(airTime*2))*k;
 c.beginPath();c.ellipse(x,cy,r,r*.102,-.046,0,TAU);line(ink,solid?3.8:2.3);
 if(solid&&o.shadowEyes)line(accent,1.25);
 for(let i=0;i<3;i++){
  const t=(airTime*.49+i/3)-Math.floor(airTime*.49+i/3),u=x+r*(i===0?-.82:i===1?.15:.88),v=cy-(t*67+3)*k;
  const d=8*k*sin(PI*t);
  M(u,v-d);L(u+d*.46,v);L(u,v+d);L(u-d*.46,v);shape(ink,solid&&o.shadowEyes?accent:null,1);
 }
}
function flightStep(o,cfg,id){
 const f=o.flight,p=cfg.flight||NONE,b=typeof f==='object'&&f?f:NONE;
 const active=typeof f==='boolean'?f:b.active??(b.blend!==undefined||p.enabled);
 const special=id===8||id===9,damp=id===2||id===5||id===7;
 const target=special?1:damp||!active?0:Math.min(1,Math.max(0,b.blend??1));
 const s=o.bodyState&&o.bodyState.length>=13?o.bodyState:null,dt=o.deltaTime>0?o.deltaTime:0;
 const speed=b.bobSpeed??p.bobSpeed??3.4;
 flightBlend=s&&s[11]&&dt&&!special?target+(s[9]-target)*Math.exp(-dt*(damp?40:15)):target;
 if(Math.abs(target-flightBlend)<.002)flightBlend=target;
 airTime=Number.isFinite(o.time)?o.time:s&&s[11]&&Number.isFinite(o.deltaTime)?s[10]+dt:(o.phase||0)*TAU/(speed||1);
 hoverY=((b.height??p.height??34)+sin(airTime*speed)*(b.bobAmp??p.bobAmp??5))*flightBlend;
 if(s){s[9]=flightBlend;s[10]=airTime;s[11]=1;s[12]=hoverY}
 const floor=Number.isFinite(o.groundY)?o.groundY:id===5?poseXY[1]+(activeRig?activeRig.downY:50):special?0:Math.max(poseXY[19],poseXY[35])+(activeRig?-activeRig.ballY:8);
 if(flightBlend>.01&&o.palette!=='focus'&&o.palette!=='inactive')airFloor(o,poseXY[0],floor,b.aura??p.aura??'ring',b.accent||airAccent(cfg,p));
 if(flightBlend>.05&&b.poseOverride!==false&&(id===0||id===1||id===4)){
  const k=flightBlend*(o.fxWeight??1);airLeg(12,k,true);airLeg(28,k,false);
 }
 if(hoverY)for(let i=1;i<44;i+=2)poseXY[i]-=hoverY;
 return floor;
}
// Pose mandiri. Angka sudut anggota tubuh diukur dari sumbu vertikal.
function airBone(p,j,a,l){p[j]=p[j-2]+sin(a)*l;p[j+1]=p[j-1]+cos(a)*l}
function airPose(p,sex,id,t,facing,armed,rp){
 const dash=id===9,g=sex==='female',u=sin(TAU*t),v=cos(TAU*t),r=PI/180;
 const sp=rp?rp.spine:null,hu=rp?rp.hunch:null;
 const tilt=(dash?35-3*v:-4+1.6*u)+(hu?hu[0]:0),shoulder=(dash?34-2*v:3+u)+(hu?hu[3]:0);
 p[0]=dash?-18-34*v:-8+3*u;p[1]=(dash?-257+13*u:-344+2*v)*(rp?rp.pyScale:1);
 airBone(p,2,tilt*r,sp?-sp[0]:-48);airBone(p,4,(tilt-2+(hu?hu[1]-hu[0]:0))*r,sp?-sp[1]:-48);
 airBone(p,6,(tilt+2+(hu?hu[2]-hu[0]:0))*r,sp?-sp[2]:-46);
 airBone(p,8,shoulder*r,sp?-sp[3]:-32);airBone(p,10,((dash?9:2+u)+(hu?hu[4]:0))*r,sp?-sp[4]:-33);
 const th=rp?rp.thigh:148,sh=rp?rp.shin:146,fx=rp?rp.footX:38,fy=rp?rp.footY:16,tl=rp?rp.toe:25;
 const au=rp?rp.armUpper:g?96:101,al=rp?rp.armLower:g?85:90,hh=rp?rp.hipHalf:8;
 for(let j=12;j<=28;j+=16){
  const far=j===12,d=far?hh:-hh,a=shoulder*r,s=far?(rp?rp.farShoulderX:g?14:17):(rp?rp.nearShoulderX:g?-8:-10),y=rp?rp.shoulderY:g?2:-4;
  p[j]=p[0]+d*cos(tilt*r);p[j+1]=p[1]+d*sin(tilt*r);
  airBone(p,j+2,((dash?far?-31:-58:far?55:-6)+3*u)*r,th);
  airBone(p,j+4,((dash?far?-73:-78:far?-12:-34)+3*v)*r,sh);
  const toe=(dash?134:far?49:65)*r;
  p[j+6]=p[j+4]+fx*cos(toe)-fy*sin(toe);p[j+7]=p[j+5]+fx*sin(toe)+fy*cos(toe);
  p[j+8]=p[j+6]+tl*cos(toe);p[j+9]=p[j+7]+tl*sin(toe);
  p[j+10]=p[6]+s*cos(a)-y*sin(a);p[j+11]=p[7]+s*sin(a)+y*cos(a);
  airBone(p,j+12,((dash?far?81:-86:far?13:armed?32:-26)+3*u)*r,au);
  airBone(p,j+14,((dash?far?116:-48:far?52:armed?90:15)+3*v)*r,al);
 }
 if(facing===-1)for(let i=0;i<44;i+=2)p[i]=-p[i];
 return p;
}
function airAngle(id,t){return id===9?-1.27+.062*sin(TAU*t):.052+.024*sin(TAU*t)}
function airControls(f,mode,aura){f.active=mode<0?undefined:!!mode;f.aura=aura?'ring':false}
function margin(id,mode,m,f){
 return id===2||id===5||id===7||mode===0&&id<8?0:id>=8||mode===1||m&&m.flight?.enabled||f&&f.flight?.enabled?40:0;
}
A.Flight={margin,pose:airPose,angle:airAngle,controls:airControls,
 ids:{idle_stance:0,guard_hold:1,crouch_hold:2,kick_snap:3,overhead_swing:4,knockdown:5,spin_slash:6,salto_flip:7,float_idle:8,fly_dash:9},
 clips:['float_idle','fly_dash'],labels:['Float','Fly Dash'],duration:[1.30,.75]};
/**
 * AHO.bindEngine(ctx, joints, outfitConfig, opt)
 * outfitConfig = AHO.OutfitV2.presets.andre atau objek berisi nama-nama
 * slot dari AHO.OutfitV2.slots. arms dan legs dapat dipilih terpisah.
 * limbs versi terdahulu mengisi hanya slot yang belum ditentukan.
 * Properti yang tidak disertakan dianggap kosong.
 * opt.flight = boolean atau {active, blend, height, bobAmp, bobSpeed, aura,
 * accent, poseOverride}. Tanpa override, gunakan outfitConfig.flight.enabled.
 * Waktu dalam detik. Buat bodyState terpisah per aktor untuk interpolasi.
 * opt.spinYaw dalam radian memendekkan proyeksi terhadap pelvis, default 0.
 * opt.flipRoll adalah sudut salto yang sudah diterapkan ke joints, untuk aksesori.
 * opt.smear = true, opt.expression = 'auto' | 'focus' | 'shout' | 'hurt'.
 * Buat opt.bodyState = AHO.createBodyState() sekali per karakter, lalu kirim
 * opt.deltaTime dalam detik, 0 ketika dijeda. opt.resetSpring mereset riwayat.
 * Slot weapon mengikuti AHO.OutfitV2.slots.weapon. opt.weaponAngle dalam
 * radian searah jarum jam dari atas, di ruang model sebelum pencerminan.
 * opt.clipId menerima indeks atau nama klip contoh untuk sudut genggaman otomatis.
 * opt.phase = waktu klip 0..1, atau opt.time dalam detik. opt.velocityX dalam
 * unit bind per detik, opt.groundY dalam unit bind. opt.shadowEyes = true
 * mengaktifkan kilatan mata. Panggilan v2 (ctx, joints, opt) tetap didukung.
 * joints = Float32Array(44) berurutan AHO.JOINTS atau peta nama ke {x,y}
 * maupun [x,y], dalam koordinat dunia yang SUDAH menghadap arah karakter.
 * opt = {sex:'male'|'female', facing:1|-1, scale:1, palette:'manekin'|'kulit'|'gelap',
 *        phase:0, velocityX:0, shadow:false, shadowEyes:false, debugSkeleton:false, debugTorso:false, screenScale:1}
 * scale = unit dunia per unit bind. screenScale = piksel CSS per unit bind.
 * Fungsi sinkron menggunakan scratch bersama. Input dan waktu animasi tidak diubah.
 */
function bindEngine(ctx,joints,outfitConfig,opt){
 const item=outfitConfig||NONE;
 const legacy=opt===undefined&&typeof item!=='string'&&item.torsoTop===undefined&&item.outerBack===undefined&&
    item.weapon===undefined&&item.arms===undefined&&item.legs===undefined&&item.limbs===undefined&&item.headgear===undefined&&item.neckwear===undefined&&item.bottom===undefined&&
    item.hair!=='genderuwo'&&item.hair!=='emperor'&&item.hair!=='akane'&&item.hair!=='aryasena'&&item.hair!=='yaya'&&item.hair!=='andre'&&item.hair!=='botak';
 const o=(legacy?item:opt)||NONE,scale=o.scale>0?o.scale:1,face=o.facing===-1?-1:1;
 const presets=A.OutfitV2.presets;
 const cfg=legacy?(o.gear?presets.gear:presets.polos):typeof item==='string'?(presets[item]||presets.polos):item;
 c=ctx;female=(o.sex||o.gender)==='female';solid=!!o.shadow;
 const legs=A.OutfitV2.legId(cfg);
 gear=!!(cfg.bottom&&cfg.bottom!=='none')||legs==='andre_set'||legs==='aryasena_set'||legs==='emperor_set'||legs==='genderuwo_set';
 hair=legacy?(o.hair===true||o.hair===1||o.hair==='preview'):(cfg.hair==='andre'||cfg.hair==='yaya'||cfg.hair==='aryasena'||cfg.hair==='akane'||cfg.hair==='emperor'||cfg.hair==='genderuwo');
 yayaStyle=legacy?female:cfg.hair==='yaya';
 iceStyle=cfg.hair==='aryasena';winterStyle=cfg.hair==='akane';empStyle=cfg.hair==='emperor';gdrStyle=cfg.hair==='genderuwo';
 activeRig=RIGS[A.OutfitV2.rigId(cfg)]||null;
 if(activeRig)female=false;
 beastBody=!!activeRig&&cfg.torsoTop==='genderuwo_fur';
 data=activeRig?bodies[2]:bodies[female?1:0];unit=o.screenScale>0?o.screenScale:scale;
 style=solid?SOLID:(female&&femaleTones[o.palette||'manekin']||PALETTES[o.palette]||PALETTES.manekin);
 const packed=typeof joints.length==='number';
 for(let i=0;i<22;i++){
  const k=i*2;
  if(packed){poseXY[k]=joints[k]*face/scale;poseXY[k+1]=joints[k+1]/scale}
  else{
   const pt=joints[names[i]];
   if(!pt)return false;
   poseXY[k]=(pt.x===undefined?pt[0]:pt.x)*face/scale;
   poseXY[k+1]=(pt.y===undefined?pt[1]:pt.y)/scale;
  }
  if(!Number.isFinite(poseXY[k])||!Number.isFinite(poseXY[k+1]))return false;
 }
 c.save();c.scale(face*scale,scale);c.lineJoin='round';c.lineCap='round';
 const id=typeof o.clipId==='string'?(A.Flight.ids[o.clipId]??-1):(o.clipId??0);
 const t=o.phase||0,worldFloor=flightStep(o,cfg,id);
 const q=cos(Number.isFinite(o.spinYaw)?o.spinYaw:0);
 const sx=(q<0?-1:1)*Math.max(.14,Math.abs(q));
 expression=selectFace(o,id,t);
 const rotation=Number.isFinite(o.flipRoll)?o.flipRoll:id===7?TAU*smooth(t,.2,.84):0;
 inFlight=Math.abs(rotation)>.00001&&Math.abs(rotation-TAU)>.00001;
 transforms();springStep(o,cfg);clothes.begin(ctx,cfg,o,female,solid,style,data,rotation,worldFloor,flightBlend,airTime,id);
 smear(o,cfg,id,t,sx,false);
 c.save();c.translate(poseXY[0],0);c.scale(sx,1);c.translate(-poseXY[0],0);
 const thickness=o.smear===false||o.smear===0||(id!==6&&Math.abs(sx)>=.48)?0:1-smooth(Math.abs(sx),.14,.56);
 spinDepth=1+thickness*(.50/Math.abs(sx)-1);
 const headDepth=1+thickness*(.685/Math.abs(sx)-1);
 clothes.behind(yayaStyle&&hair,headDepth);
 projectedLeg(12,1);limb(22,1,true);clothes.bottomBack();
 if(thickness>0){
  c.save();c.translate(poseXY[8],0);c.scale(headDepth,1);c.translate(-poseXY[8],0);
  torso();c.restore();
 }else torso();
 projectedLeg(28,0);clothes.bottomFront();
 if(thickness>0){
  c.save();c.translate(poseXY[8],0);c.scale(headDepth,1);c.translate(-poseXY[8],0);
  clothes.collar();c.restore();
 }else clothes.collar();
 c.save();c.translate(poseXY[10],0);c.scale(headDepth,1);c.translate(-poseXY[10],0);
 drawHead();c.restore();limb(38,0,true);
 c.restore();smear(o,cfg,id,t,sx,true);
 if(o.debugTorso||o.debugSkeleton){
  c.save();c.translate(poseXY[0],0);c.scale(sx,1);c.translate(-poseXY[0],0);
  if(o.debugTorso){
   c.save();c.translate(poseXY[8],0);c.scale(headDepth,1);c.translate(-poseXY[8],0);
   dots();c.restore();
  }
  if(o.debugSkeleton)skeleton();
  c.restore();
 }
 c.restore();return true;
}
A.bindEngine=bindEngine;A.JOINTS=names;A.TORSO_MESH=TORSO_MESH;A.LIMB_PROFILE=LIMB_PROFILE;
A.PALETTES=PALETTES;A.SLOTS=SLOTS;A.BIND_Y=bindY;A.RIGS=RIGS;
})(window.AHO=window.AHO||{});
// === [AHO_SKINNED_RENDERER_END] ===

/* === AHO.SkinnedAdapterV2 (SkeletonV2 -> Astra v8 bindEngine) === */
(function (A) {
'use strict';
const JOINTS_OUT = new Float32Array(44);
const BIND_TORSO = Math.abs((A.BIND_Y && A.BIND_Y[4]) || 174);
const NECK_BIND_LEN = Math.abs(((A.BIND_Y && A.BIND_Y[5]) !== undefined ? A.BIND_Y[5] : -207) - ((A.BIND_Y && A.BIND_Y[4]) !== undefined ? A.BIND_Y[4] : -174));
const NEUTRAL_TORSO_RATIO = { male: 0.275, female: 0.265 };
const SH_PULL = 0.70;
const SH_BIND = {
 male: { nearFwd: -8.2, nearDown: -7.0, farFwd: 17.4, farDown: 1.6 },
 female: { nearFwd: -8.2, nearDown: -0.6, farFwd: 12.6, farDown: 6.3 }
};
const CLIP_ID_MAP = {
 idle_stance: 0, idle_breath: 0, getup_flip: 2, walk_fwd: 0, walk_back: 0, walk_loop: 0, run_fwd: 0, dash_fwd: 0, staff_idle: 0, scythe_idle: 0,
 cast_sig: 0, cast_ult: 0,
 guard_hold: 1, parry_snap: 1,
 crouch_hold: 2, crouch_test: 2,
 kick_snap: 3, kick_front: 3, sweep: 3, roundhouse: 3, tornado_kick: 3,
 overhead_swing: 4, unarmed_1: 4, unarmed_2: 4, unarmed_3: 4, staff_1: 4, staff_3: 4, scythe_1: 4, scythe_3: 4,
 jab: 4, cross: 4, uppercut: 4, superman_punch: 4, tackle: 4, body_slam: 4, suplex: 4, ground_pound: 4,
 slash_mid: 4, thrust: 4, overhead_cleave: 4, sword_cross: 4, sword_rising: 4, sword_iai: 4,
 hammer_swing: 4, hammer_slam: 4, hammer_throw: 4, hammer_quake: 4, hammer_storm: 4,
 shield_push: 4, shield_edge: 4, shield_bounce: 4, shield_counter: 4, shield_ricochet: 4, shield_fortress: 4,
 dagger_stab: 4, dagger_rend: 4, dagger_lunge: 4, dagger_shadow: 4, dagger_frenzy: 4,
 pole_thrust: 4, pole_hook: 4, pole_vault: 4, pole_dive: 4,
 thrown_straight: 4, thrown_close: 4, thrown_curve: 4, thrown_triple: 4, thrown_surround: 4, thrown_chain: 4,
 knockdown: 5, hit_stagger: 5,
 spin_slash: 6, staff_2: 6, scythe_2: 6, sword_storm: 6, pole_sweep: 6, pole_windmill: 6, hammer_spin: 6, dagger_spin: 6,
 salto_flip: 7, jump_air: 7,
 float_idle: 8,
 fly_dash: 9
};
function validPt(p) { return p && Number.isFinite(p.x) && Number.isFinite(p.y); }
function lerp(a, b, t) { return a + (b - a) * t; }
function setJ(idx, x, y) { const k = idx * 2; JOINTS_OUT[k] = x; JOINTS_OUT[k + 1] = y; }
function setBall(idx, ankle, toe, ball) {
 if (validPt(ball)) { setJ(idx, ball.x, ball.y); return; }
 setJ(idx, lerp(ankle.x, toe.x, 0.68), lerp(ankle.y, toe.y, 0.68));
}
function smooth01(t, a, b) {
 const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
 return u * u * (3 - 2 * u);
}
// Putaran visual klip: spin_slash memutar badan penuh, salto_flip melaporkan roll
// (joint-nya sudah diputar di RigAdapter; nilai ini untuk aksesori Astra).
function spinYawFor(clipId, phase) { return clipId === 'spin_slash' ? Math.PI * 2 * smooth01(phase, 0.245, 0.645) : 0; }
function flipRollFor(clipId, phase) { return clipId === 'salto_flip' ? Math.PI * 2 * smooth01(phase, 0.2, 0.84) : 0; }
function resolveClipId(id) {
 if (Number.isInteger(id) && id >= 0 && id < 10) return id;
 return typeof id === 'string' && Object.prototype.hasOwnProperty.call(CLIP_ID_MAP, id) ? CLIP_ID_MAP[id] : 0;
}
/* Rig opsional (Genderuwo/beast): susun ulang JOINTS_OUT dari arah tulang SkeletonV2
 * dengan panjang tulang RIGS.beast. Hanya membaca skeleton, tanpa alokasi. */
const RIG_FOOT_FIX = Math.atan2(0.042, 0.055) - Math.atan2(20, 48);
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
function rigOf(cfg) {
 const id = A.OutfitV2 && A.OutfitV2.rigId ? A.OutfitV2.rigId(cfg) : null;
 return (id && A.RIGS && A.RIGS[id]) || null;
}
function rigSpine(idx, a, b, hunch, len) {
 const ang = Math.atan2(b.x - a.x, a.y - b.y) + hunch;
 const k = idx * 2;
 setJ(idx + 1, JOINTS_OUT[k] + Math.sin(ang) * len, JOINTS_OUT[k + 1] - Math.cos(ang) * len);
 return ang;
}
function rigArm(idx, ox, oy, sh, el, wr, rig, sc, floorY) {
 const u = rig.armUpper * sc, l = rig.armLower * sc, reach = l + rig.handReach * sc;
 let a = Math.atan2(el.x - sh.x, el.y - sh.y);
 let b = Math.atan2(wr.x - el.x, wr.y - el.y);
 // Tangan panjang tidak boleh menembus lantai: putar seluruh lengan ke atas.
 const ax = u * Math.sin(a) + reach * Math.sin(b), ay = u * Math.cos(a) + reach * Math.cos(b);
 const cap = floorY + rig.handFloor * sc - oy;
 if (ay > cap) {
  const len = Math.hypot(ax, ay);
  if (len > 1 && Math.abs(cap) < len) {
   const adj = Math.atan2((ax < 0 ? -1 : 1) * Math.sqrt(len * len - cap * cap), cap) - Math.atan2(ax, ay);
   a += adj; b += adj;
  }
 }
 setJ(idx, ox, oy);
 setJ(idx + 1, ox + Math.sin(a) * u, oy + Math.cos(a) * u);
 setJ(idx + 2, ox + Math.sin(a) * u + Math.sin(b) * l, oy + Math.cos(a) * u + Math.cos(b) * l);
}
function rigLeg(idx, hx, hy, hip, knee, ankle, toe, ball, pelvis, rootY, rig, sc, facing, lift) {
 const srcBallX = validPt(ball) ? ball.x : lerp(ankle.x, toe.x, 0.68);
 const srcBallY = validPt(ball) ? ball.y : lerp(ankle.y, toe.y, 0.68);
 const ws = rig.worldScale;
 const bx = JOINTS_OUT[0] + (srcBallX - pelvis.x) * ws * rig.stanceScale;
 const by = rootY - (rootY - srcBallY) * ws * lift + rig.ballY * sc;
 const fa = Math.atan2(srcBallY - ankle.y, (srcBallX - ankle.x) * facing) - RIG_FOOT_FIX;
 const footLen = Math.hypot(rig.footX, rig.footY) * sc;
 const fx = Math.cos(fa) * footLen * facing, fy = Math.sin(fa) * footLen;
 const th = rig.thigh * sc, sh = rig.shin * sc;
 const dx = bx - fx - hx, dy = by - fy - hy;
 const raw = Math.hypot(dx, dy) || 1;
 const d = Math.max(Math.abs(th - sh) + 1, Math.min(th + sh - 0.5, raw));
 const ux = dx / raw, uy = dy / raw;
 const bend = (ankle.x - hip.x) * (knee.y - hip.y) - (ankle.y - hip.y) * (knee.x - hip.x) < 0 ? -1 : 1;
 const q = bend * Math.acos(Math.max(-1, Math.min(1, (th * th + d * d - sh * sh) / (2 * th * d))));
 const c = Math.cos(q), s = Math.sin(q);
 const axW = hx + ux * d, ayW = hy + uy * d;
 setJ(idx, hx, hy);
 setJ(idx + 1, hx + (ux * c - uy * s) * th, hy + (ux * s + uy * c) * th);
 setJ(idx + 2, axW, ayW);
 setJ(idx + 3, axW + fx, ayW + fy);
 const ta = Math.atan2(toe.y - srcBallY, toe.x - srcBallX);
 setJ(idx + 4, axW + fx + Math.cos(ta) * rig.toe * sc, Math.min(rootY, ayW + fy + Math.sin(ta) * rig.toe * sc));
}
function buildRigJoints(skel, rig, sc, facing) {
 const p = skel.pelvis, n = skel.neck, h = skel.head;
 const w = validPt(skel.waist) ? skel.waist : p, ch = validPt(skel.chest) ? skel.chest : n;
 const rootX = skel.root ? skel.root.x : p.x;
 const rootY = skel.root ? skel.root.y : Math.max(skel.toeF.y, skel.toeB.y);
 const ws = rig.worldScale;
 // 1 = tegak (bungkuk penuh), 0 = rebah (bungkuk dilepas agar punggung rata di lantai).
 const up = clamp01(((p.y - n.y) / (Math.hypot(n.x - p.x, n.y - p.y) || 1) - 0.2) / 0.6);
 const lift = lerp(1, rig.pyScale, up);
 const height = Math.max((rootY - p.y) * ws * lift, rig.downY * sc * (1 - up));
 setJ(0, rootX + (p.x - rootX) * ws, rootY - height);
 const hk = up * facing * Math.PI / 180;
 rigSpine(0, p, w, rig.hunch[0] * hk, rig.spine[0] * sc);
 rigSpine(1, w, ch, rig.hunch[1] * hk, rig.spine[1] * sc);
 rigSpine(2, w, ch, rig.hunch[2] * hk, rig.spine[2] * sc);
 const ua = rigSpine(3, ch, n, rig.hunch[3] * hk, rig.spine[3] * sc);
 rigSpine(4, n, h, rig.hunch[4] * hk, rig.spine[4] * sc);
 const fwdX = Math.cos(ua) * facing, fwdY = Math.sin(ua) * facing;
 const downX = -Math.sin(ua), downY = Math.cos(ua);
 const sx = JOINTS_OUT[6], sy = JOINTS_OUT[7], yo = rig.shoulderY * sc;
 const hipX = JOINTS_OUT[0], hipY = JOINTS_OUT[1], hh = rig.hipHalf * sc * facing;
 rigLeg(6, hipX + hh, hipY, skel.hipB, skel.kneeB, skel.ankleB, skel.toeB, skel.ballB, p, rootY, rig, sc, facing, lift);
 rigArm(11, sx + (fwdX * rig.farShoulderX) * sc + downX * yo, sy + (fwdY * rig.farShoulderX) * sc + downY * yo, skel.shoulderB, skel.elbowB, skel.wristB, rig, sc, rootY);
 rigLeg(14, hipX - hh, hipY, skel.hipF, skel.kneeF, skel.ankleF, skel.toeF, skel.ballF, p, rootY, rig, sc, facing, lift);
 rigArm(19, sx + (fwdX * rig.nearShoulderX) * sc + downX * yo, sy + (fwdY * rig.nearShoulderX) * sc + downY * yo, skel.shoulderF, skel.elbowF, skel.wristF, rig, sc, rootY);
}
/* Rebah: tebal mesh Genderuwo melewati sendi, jadi seluruh rig diangkat seperlunya.
 * Urutan pad mengikuti JOINTS_OUT (satuan bind); hitbox tidak berubah. */
const RIG_FLOOR_PAD = new Float32Array([38, 46, 52, 52, 40, 46, 20, 18, 12, 8, 8, 30, 18, 16, 20, 18, 12, 8, 8, 30, 18, 16]);
function clampRigFloor(floorY, sc) {
 let sink = 0;
 for (let i = 0; i < 22; i++) sink = Math.max(sink, JOINTS_OUT[i * 2 + 1] + RIG_FLOOR_PAD[i] * sc - floorY);
 if (sink > 0) for (let i = 0; i < 22; i++) JOINTS_OUT[i * 2 + 1] -= sink;
}
function mapOutfit(presetOrCfg) {
 const presets = A.OutfitV2 && A.OutfitV2.presets;
 if (!presetOrCfg) return presets ? presets.polos : {};
 if (typeof presetOrCfg === 'string') return (presets && presets[presetOrCfg]) || presets.polos;
 if (presetOrCfg.limbs !== undefined && presetOrCfg.arms === undefined && presetOrCfg.legs === undefined) {
  return Object.assign({}, presetOrCfg, { arms: presetOrCfg.limbs, legs: presetOrCfg.limbs });
 }
 return presetOrCfg;
}
/* Scratch statis bindOpt: diisi ulang tiap panggilan render (0 alokasi baru). */
const BIND_OPT_SCRATCH = {
 sex: 'male',
 facing: 1,
 scale: 1,
 screenScale: 1,
 palette: 'kulit',
 groundY: undefined,
 spinYaw: 0,
 flipRoll: 0,
 shadow: false,
 shadowEyes: false,
 smear: false,
 expression: 'auto',
 phase: 0,
 time: 0,
 deltaTime: 0,
 velocityX: 0,
 clipId: 0,
 weaponAngle: undefined,
 flight: undefined,
 bodyState: undefined,
 resetSpring: false,
 debugSkeleton: false,
 debugTorso: false
};
function renderFromSkeletonV2(ctx, skel, outfitConfig, opt) {
 if (!ctx || !skel || !A.bindEngine) return false;
 const p = skel.pelvis, w = skel.waist, ch = skel.chest, n = skel.neck, h = skel.head;
 if (!validPt(p) || !validPt(n) || !validPt(h)) return false;
 const o = opt || {};
 const sex = o.sex || skel.bodyType || 'male';
 const isFemale = sex === 'female';
 const torsoLen = Math.hypot(n.x - p.x, n.y - p.y);
 const neutralTorso = skel.worldHeight > 1 ? skel.worldHeight * (isFemale ? NEUTRAL_TORSO_RATIO.female : NEUTRAL_TORSO_RATIO.male) : torsoLen;
 let scale = neutralTorso > 1 ? neutralTorso / BIND_TORSO : (o.scale > 0 ? o.scale : 1);
 const facing = o.facing === -1 ? -1 : (o.facing === 1 ? 1 : (skel.facing === -1 ? -1 : 1));
 const waist = validPt(w) ? w : { x: lerp(p.x, n.x, 0.273), y: lerp(p.y, n.y, 0.273) };
 const chest = validPt(ch) ? ch : { x: lerp(p.x, n.x, 0.691), y: lerp(p.y, n.y, 0.691) };
 const sU_x = lerp(chest.x, n.x, 0.40), sU_y = lerp(chest.y, n.y, 0.40);
 setJ(0, p.x, p.y);
 setJ(1, waist.x, waist.y);
 setJ(2, lerp(waist.x, chest.x, 0.67), lerp(waist.y, chest.y, 0.67));
 setJ(3, sU_x, sU_y);
 setJ(4, n.x, n.y);
 // Place joints[5] at Astra's neck-top bind distance (33 * scale) along neck->head
 const hdx = h.x - n.x, hdy = h.y - n.y;
 const hLen = Math.hypot(hdx, hdy);
 const hux = hLen > 1e-4 ? hdx / hLen : 0;
 const huy = hLen > 1e-4 ? hdy / hLen : -1;
 setJ(5, n.x + hux * NECK_BIND_LEN * scale, n.y + huy * NECK_BIND_LEN * scale);
 // Pull shoulders proportionally toward Astra's spineUpper bind anchors
 const sdx = n.x - sU_x, sdy = n.y - sU_y;
 const sLen = Math.hypot(sdx, sdy);
 const suX = sLen > 1e-4 ? sdx / sLen : 0;
 const suY = sLen > 1e-4 ? sdy / sLen : -1;
 const downX = -suX, downY = -suY;
 const fwdX = -suY * facing, fwdY = suX * facing;
 const sh = isFemale ? SH_BIND.female : SH_BIND.male;
 const farAx = sU_x + (fwdX * sh.farFwd + downX * sh.farDown) * scale;
 const farAy = sU_y + (fwdY * sh.farFwd + downY * sh.farDown) * scale;
 const nearAx = sU_x + (fwdX * sh.nearFwd + downX * sh.nearDown) * scale;
 const nearAy = sU_y + (fwdY * sh.nearFwd + downY * sh.nearDown) * scale;
 setJ(6, skel.hipB.x, skel.hipB.y);
 setJ(7, skel.kneeB.x, skel.kneeB.y);
 setJ(8, skel.ankleB.x, skel.ankleB.y);
 setBall(9, skel.ankleB, skel.toeB, skel.ballB);
 setJ(10, skel.toeB.x, skel.toeB.y);
 setJ(11, lerp(skel.shoulderB.x, farAx, SH_PULL), lerp(skel.shoulderB.y, farAy, SH_PULL));
 setJ(12, skel.elbowB.x, skel.elbowB.y);
 setJ(13, skel.wristB.x, skel.wristB.y);
 setJ(14, skel.hipF.x, skel.hipF.y);
 setJ(15, skel.kneeF.x, skel.kneeF.y);
 setJ(16, skel.ankleF.x, skel.ankleF.y);
 setBall(17, skel.ankleF, skel.toeF, skel.ballF);
 setJ(18, skel.toeF.x, skel.toeF.y);
 setJ(19, lerp(skel.shoulderF.x, nearAx, SH_PULL), lerp(skel.shoulderF.y, nearAy, SH_PULL));
 setJ(20, skel.elbowF.x, skel.elbowF.y);
 setJ(21, skel.wristF.x, skel.wristF.y);
 const cfg = mapOutfit(outfitConfig);
 const rig = rigOf(cfg);
 if (rig) {
  scale *= rig.worldScale;
  buildRigJoints(skel, rig, scale, facing);
  if (o.clipId === 'knockdown' || o.clipId === 'getup_flip') {
   clampRigFloor(Number.isFinite(o.groundY) ? o.groundY : (skel.root ? skel.root.y : p.y), scale);
  }
 }
 let weaponAngle = Number.isFinite(o.weaponAngle) ? o.weaponAngle : undefined;
 if (weaponAngle === undefined) {
  const grip = validPt(skel.weaponGripF) ? skel.weaponGripF : skel.wristF;
  const tip = validPt(skel.weaponTipF) ? skel.weaponTipF : skel.weaponTip;
  if (validPt(grip) && validPt(tip)) {
   const wdx = (tip.x - grip.x) * facing;
   const wdy = tip.y - grip.y;
   if (Math.hypot(wdx, wdy) > 1) weaponAngle = Math.atan2(wdx, -wdy);
  }
 }
 const bindOpt = BIND_OPT_SCRATCH;
 bindOpt.sex = sex;
 bindOpt.facing = facing;
 bindOpt.scale = scale;
 bindOpt.screenScale = o.screenScale > 0 ? o.screenScale : scale;
 bindOpt.palette = o.palette || 'kulit';
 bindOpt.groundY = Number.isFinite(o.groundY) ? o.groundY / scale : undefined;
 bindOpt.spinYaw = o.spinYaw ? o.spinYaw : spinYawFor(o.clipId, o.phase || 0);
 bindOpt.flipRoll = flipRollFor(o.clipId, o.phase || 0);
 bindOpt.shadow = !!(o.shadowMode !== undefined ? o.shadowMode : o.shadow);
 bindOpt.shadowEyes = !!o.shadowEyes;
 bindOpt.smear = o.smearVfx !== undefined ? !!o.smearVfx : (o.smear !== undefined ? !!o.smear : false);
 bindOpt.expression = o.expression || 'auto';
 bindOpt.phase = Number.isFinite(o.phase) ? o.phase : 0;
 bindOpt.time = Number.isFinite(o.time) ? o.time : 0;
 bindOpt.deltaTime = Number.isFinite(o.deltaTime) ? o.deltaTime : 0;
 bindOpt.velocityX = Number.isFinite(o.velocityX) ? o.velocityX : 0;
 bindOpt.clipId = resolveClipId(o.clipId);
 bindOpt.weaponAngle = weaponAngle;
 bindOpt.flight = o.flight;
 bindOpt.bodyState = o.bodyState;
 bindOpt.resetSpring = !!o.resetSpring;
 bindOpt.debugSkeleton = !!o.debugSkeleton;
 bindOpt.debugTorso = !!o.debugTorso;
 const res = A.bindEngine(ctx, JOINTS_OUT, cfg, bindOpt);
 if (o.bodyState && o.bodyState.length >= 13) o.bodyState.hoverY = Number.isFinite(o.hoverY) ? o.hoverY : o.bodyState[12] * scale;
 return res;
}
A.SkinnedAdapterV2 = {
 render: renderFromSkeletonV2,
 drawDroppedWeapon: (ctx, w, x, y, ang, sc, sh, gl) => A._drawAstraWeapon ? A._drawAstraWeapon(ctx, w, x, y, ang, sc, sh, gl) : false,
 createBodyState: A.createBodyState,
 mapOutfit: mapOutfit,
 resolveClipId: resolveClipId,
 CLIP_ID_MAP: CLIP_ID_MAP,
 rigOf: rigOf,
 spinYawFor: spinYawFor,
 joints: JOINTS_OUT,
 BIND_TORSO: BIND_TORSO,
 NECK_BIND_LEN: NECK_BIND_LEN
};
})(window.AHO = window.AHO || {});
