import {T,V,group,mesh,box,casting,cyl,rod,tube,lathe,steel,batch,inspectionMaterials,labelMaterial} from './geometry.js';

export const catalog={
  engine:{no:'01',title:'V8-Motor',family:'Antrieb',spec:'5.0 HO · V8',at:[-1.13,.411,0],view:[-.75,.36],
    info:'Unter der langen Haube sitzt der 5.0 HO. Seine acht Zylinder stehen in zwei Bänken im 90°-Winkel. In der Mitte verteilt die Ansaugbrücke die Luft auf beide Seiten.',parts:{block:'Motorblock',heads:'Zylinderköpfe',covers:'Ventildeckel',intake:'Ansaugbrücke'}},
  wheel:{no:'02',title:'Vorderrad',family:'Räder',spec:'15-Zoll-Alufelge',at:[-1.32,.329,.745],view:[-.62,.23],
    info:'Der Reifen sitzt auf einer Leichtmetallfelge im zeittypischen Zehnloch-Design. Vier Radmuttern befestigen das linke Vorderrad an der Radnabe.',parts:{tire:'Reifen',rim:'Felge',nuts:'Radmuttern',cap:'Nabenkappe'}},
  brake:{no:'03',title:'Scheibenbremse',family:'Bremsanlage',spec:'Scheibe & Sattel',at:[-1.32,.329,.696],view:[-.62,.26],
    info:'Beim Bremsen presst der Sattel zwei Beläge an die rotierende Scheibe. Zwischen den Reibflächen führen Luftkanäle Wärme ab.',parts:{hub:'Radnabe',disc:'Bremsscheibe',pads:'Bremsbeläge',caliper:'Bremssattel'}},
  suspension:{no:'04',title:'Radaufhängung',family:'Vorderachse',spec:'Feder & Federbein',at:[-1.32,.32,.62],view:[-.88,.26],
    info:'Vorne führt ein unterer Querlenker das Rad. Die Schraubenfeder stützt sich separat auf dem Querlenker ab. Daneben dämpft das Federbein die Bewegung.',parts:{arm:'Querlenker',spring:'Schraubenfeder',strut:'Federbein',knuckle:'Achsschenkel'}}
};
export const partNotes={
  engine:{block:'Der Block trägt die Kurbelwelle und enthält die acht Zylinderbohrungen.',heads:'Auf jeder Zylinderbank sitzt ein Kopf. Seine Kanäle und Ventile steuern den Gaswechsel.',covers:'Die beiden Deckel schliessen den Ventiltrieb nach oben ab und halten das Motoröl im Inneren.',intake:'Die Ansaugbrücke verteilt die einströmende Luft auf die acht Einlasskanäle.'},
  wheel:{tire:'Beim linken Vorderrad dieses Hecktrieblers überträgt der Reifen vor allem Lenk- und Bremskräfte auf die Fahrbahn.',rim:'Das Felgenbett nimmt den Reifen auf. Die zehn Öffnungen geben den Blick auf die Bremse frei.',nuts:'Die vier Radmuttern verspannen die Felge mit der Radnabe.',cap:'Die kleine Kappe deckt die Mitte der Felge ab.'},
  brake:{hub:'Die Nabe verbindet das rotierende Rad mit seiner Lagerung am Achsschenkel.',disc:'Die Reibflächen drehen sich mit dem Rad. Stege zwischen den beiden Flächen bilden Kühlkanäle.',pads:'Die zwei Reibbeläge liegen auf gegenüberliegenden Seiten der Bremsscheibe.',caliper:'Der Bremssattel umfasst die Scheibe und presst die Beläge beim Bremsen gegen sie.'},
  suspension:{arm:'Der untere Querlenker führt das Rad seitlich und stützt die Schraubenfeder ab.',spring:'Die Schraubenfeder trägt das Fahrzeuggewicht und kann bei Bodenunebenheiten nachgeben.',strut:'Das Federbein führt den Achsschenkel und dämpft die Schwingung der separaten Schraubenfeder.',knuckle:'Der Achsschenkel verbindet Radlagerung, Querlenker und Federbein und schwenkt beim Lenken.'}
};
const metal=steel(0x929d9e,.83,.29,{side:T.DoubleSide}),machined=steel(0xc3cacc,.87,.215,{side:T.DoubleSide}),
  graphite=steel(0x272c2e,.67,.35,{side:T.DoubleSide}),cast=steel(0x4c5657,.7,.49,{side:T.DoubleSide}),
  dark=steel(0x161b1d,.22,.68,{side:T.DoubleSide}),rubber=steel(0x1e2325,.035,.78,{side:T.DoubleSide}),
  rubberEdge=steel(0x2c3030,.07,.62,{side:T.DoubleSide}),blue=steel(0x214c66,.53,.43),
  caliperPaint=steel(0xb63420,.53,.29),brass=steel(0xb4a179,.78,.31),springPaint=steel(0x39464b,.62,.31);
const tau=Math.PI*2;
const plateMat=()=>labelMaterial('5.0  HO','#263436','#e4ebe3',{w:192,h:48});
const makers={engine:makeEngine,wheel:makeWheel,brake:makeBrake,suspension:makeSuspension};
export function createAssembly(key,parent) {
  const root=group(parent);root.position.set(...catalog[key].at);
  const pieces=[], fade={value:1}, focus={value:0};const levels={};
  for(const id of Object.keys(catalog[key].parts))levels[id]={value:0};
  const part=(id,offset)=>{const obj=group(root);obj.userData.part=id;pieces.push({id,obj,offset:V(...offset)});return obj;};
  makers[key](part);
  const palettes={};
  for(const p of pieces){palettes[p.id]??=inspectionMaterials(fade,focus,levels[p.id]);batch(p.obj,palettes[p.id]);
    for(const m of p.obj.children){m.userData.assembly=key;m.userData.part=p.id;}}
  root.updateWorldMatrix(true,true);
  // Store bounds in local coordinates in both end positions to frame even the smallest assemblies.
  const bounds=(amount)=>{const b=new T.Box3(); for(const p of pieces){const delta=p.offset.clone().multiplyScalar(amount);
    for(const m of p.obj.children){m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().translate(delta));}}
    return {center:b.getCenter(V(0,0,0)),size:b.getSize(V(0,0,0))};};
  return {root,pieces,fade,focus,levels,base:root.position.clone(),closed:bounds(0),open:bounds(1)};
}
// The three non-inspectable wheels share one baked geometry set.
export function passiveWheel(){const g=group();makeWheel(()=>g);return batch(g);}
function makeWheel(part) {
  const tire=part('tire',[0,0,-.23]),rim=part('rim',[0,0,.115]),nuts=part('nuts',[0,0,.43]),cap=part('cap',[0,0,.60]);
  const tread=[[.196,-.083],[.203,-.100],[.239,-.111],[.279,-.111],[.301,-.101],[.319,-.081],[.325,-.061],[.328,-.047],
    [.328,-.039],[.322,-.036],[.322,-.031],[.329,-.028],[.329,-.009],[.323,-.007],[.323,-.002],[.329,.001],
    [.329,.024],[.323,.027],[.323,.032],[.329,.035],[.328,.055],[.324,.070],[.318,.083],[.303,.098],[.283,.108],[.248,.113],[.216,.108],[.196,.088],[.196,-.083]];
  lathe(tire,rubber,tread);for(const r of [.217,.284,.294])lathe(tire,rubberEdge,[[r-.001,.109],[r,.111],[r+.001,.108]]);
  for(let i=0;i<54;i++){
    const a=i*tau/54;for(const s of [-1,1]){const b=a+s*.027;
      rod(tire,dark,[.320*Math.cos(a),.320*Math.sin(a),s*.082],[.326*Math.cos(b),.326*Math.sin(b),s*.058],.0018,4);}}
  lathe(rim,metal,[[.192,-.096],[.205,-.099],[.207,-.095],[.200,-.076],[.196,-.061],[.193,.067],[.202,.083],[.207,.090],[.207,.099],[.199,.103],[.185,.090],[.180,.070],[.181,-.080],[.192,-.096]]);
  lathe(rim,machined,[[.184,.086],[.191,.093],[.200,.103],[.207,.101],[.208,.097]]);
  const shape=new T.Shape();shape.absarc(0,0,.188,0,tau,false);
  for(let i=0;i<10;i++){const a=tau*i/10+.08,r=.137;const hole=new T.Path();hole.absellipse(Math.cos(a)*r,Math.sin(a)*r,.034,.026,0,tau,true,a+Math.PI/2);shape.holes.push(hole);}
  const faceGeom=new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.0026,bevelThickness:.002,curveSegments:7});mesh(rim,faceGeom,metal,0,0,.069);
  lathe(rim,machined,[[.069,.085],[.083,.090],[.094,.085],[.106,.081]]);
  cyl(cap,metal,0,0,.099,.052,.021,'z',40,.91);cyl(cap,graphite,0,0,.111,.027,.004,'z',24);
  for(let i=0;i<4;i++){const a=tau*i/4+Math.PI/4,x=.060*Math.cos(a),y=.060*Math.sin(a);
    cyl(rim,graphite,x,y,.084,.016,.005,'z',18);cyl(nuts,machined,x,y,.097,.013,.024,'z',6,.90);}
  cyl(rim,dark,.083,-.151,.095,.005,.022,'z',9);
}
function makeEngine(part){
  const base=part('block',[0,-.13,0]),intake=part('intake',[.015,.59,0]);
  casting(base,graphite,0,-.101,0,.54,.118,.296,.029);casting(base,blue,0,.003,0,.584,.183,.296,.024);
  box(base,cast,.022,-.172,0,.43,.044,.26);for(const z of [-.11,.11])box(base,metal,0,-.105,z,.56,.015,.025);
  for(const s of [-1,1]){
    const bank=group(base);bank.position.set(0,.063,.121*s);bank.rotation.x=s*.55;
    box(bank,blue,0,.013,0,.564,.128,.17);box(bank,machined,0,.084,0,.559,.014,.168);
    for(let i=0;i<4;i++){const x=-.204+i*.137;cyl(bank,graphite,x,.093,0,.055,.005,'y',28);cyl(bank,cast,x,.096,0,.046,.005,'y',24);}
    const heads=part('heads',[0,.15,s*.21]),covers=part('covers',[0,.34,s*.37]);
    const head=group(heads);head.position.set(0,.140,s*.175);head.rotation.x=s*.55;
    casting(head,cast,0,0,0,.61,.093,.173,.014);box(head,machined,0,.048,0,.605,.010,.165);
    const cover=group(covers);cover.position.set(0,.204,s*.215);cover.rotation.x=s*.55;
    casting(cover,metal,0,0,0,.60,.067,.173,.025);box(cover,graphite,0,-.034,0,.613,.009,.183);
    for(const zz of [-.062,-.041,-.020,.001,.022,.043,.064])box(cover,machined,0,.036,zz,.513,.011,.007);
    for(const x of [-.256,-.085,.085,.256]){cyl(cover,brass,x,.041,-s*.07,.008,.010,'y',6);
      tube(head,metal,[[x,-.016,s*.071],[x-.01,-.084,s*.16],[x+.035,-.131,s*.183],[.23,-.141,s*.182]],.018,9,7);}
    for(let i=0;i<4;i++){const x=-.20+i*.136;
      tube(base,dark,[[x,.13,s*.212],[x-.02,.203,s*.253],[-.213+i*.020,.263,s*.08],[-.258,.218,.01]],.006,10,6);}
  }
  box(intake,cast,0,.207,0,.48,.10,.19);
  for(let i=0;i<8;i++){const x=-.206+i*.058,s=i%2?1:-1;
    tube(intake,metal,[[x,.165,s*.13],[x,.247,s*.106],[x+.016,.294,s*.07],[x+.04,.308,-s*.032]],.022,8,8);}
  casting(intake,metal,.006,.304,0,.465,.108,.207,.040);
  for(let i=0;i<10;i++)box(intake,machined,-.17+i*.037,.362,0,.012,.010,.177);
  const plaque=mesh(intake,new T.PlaneGeometry(.21,.064),plateMat(),-.005,.370,0);plaque.rotation.x=-Math.PI/2;
  cyl(intake,cast,.075,.302,-.144,.062,.13,'z');lathe(intake,dark,[[.054,-.08],[.060,-.075],[.060,.062],[.054,.066]],.075,.302,-.22,28);
  cyl(base,dark,-.307,.056,0,.086,.042,'x',36);cyl(base,machined,-.331,.056,0,.057,.012,'x',28);
  cyl(base,graphite,-.319,.189,-.095,.051,.045,'x');cyl(base,metal,-.343,.189,-.095,.036,.008,'x',24);
  cyl(base,cast,-.279,.19,.117,.058,.115,'x',24);cyl(base,dark,-.343,.19,.117,.039,.018,'x');
  tube(base,dark,[[-.338,.02,-.065],[-.338,.185,-.145],[-.338,.230,-.096],[-.338,.232,.114],[-.338,.188,.155],[-.338,.012,.058],[-.338,-.026,0],[-.338,.02,-.065]],.009,32,6);
}
function makeBrake(part){
  const hub=part('hub',[0,0,-.14]),disc=part('disc',[0,0,.073]),cal=part('caliper',[.10,.13,-.018]);
  const profile=(r0,r1,z,t)=>[[r0,z-t],[r1-.003,z-t],[r1,z-t+.001],[r1,z+t-.001],[r1-.003,z+t],[r0,z+t],[r0,z-t]];
  for(const z of [-.011,.011])lathe(disc,metal,profile(.073,.145,z,.005),0,0,0,72);
  for(let i=0;i<36;i++){const a=tau*i/36;const f=box(disc,cast,.109*Math.cos(a),.109*Math.sin(a),0,.061,.004,.016);f.rotation.z=a+.18;}
  for(const r of [.082,.097,.113,.128,.137])lathe(disc,machined,[[r-.00035,.016],[r+.00035,.0164]],0,0,0,72);
  lathe(disc,graphite,[[.034,-.015],[.073,-.015],[.078,-.010],[.078,.017],[.061,.030],[.034,.030],[.034,-.015]]);
  cyl(hub,cast,0,0,-.029,.059,.045,'z');cyl(hub,metal,0,0,.004,.030,.074,'z');
  for(let i=0;i<4;i++){const a=tau*i/4+Math.PI/4;cyl(hub,brass,.047*Math.cos(a),.047*Math.sin(a),.035,.006,.070,'z',12);}
  const clamp=group(cal);clamp.position.set(.103,.076,0);clamp.rotation.z=.61;
  casting(clamp,caliperPaint,0,.004,.027,.056,.119,.025,.012);casting(clamp,caliperPaint,.019,.004,-.025,.052,.128,.034,.017);
  for(const y of [-.048,.048]){box(clamp,caliperPaint,.010,y,0,.055,.025,.086);cyl(clamp,metal,.004,y,-.046,.009,.011,'z',6);}
  cyl(clamp,caliperPaint,-.003,.01,-.044,.031,.014,'z',24);cyl(clamp,brass,-.010,.053,-.045,.005,.012,'z',6);
  for(const s of [-1,1]){const pad=part('pads',[.022,.026,s*.115]);const p=group(pad);p.position.set(.094,.072,s*.023);p.rotation.z=.60;
    box(p,dark,0,0,0,.030,.090,.010);box(p,cast,.001,0,s*.006,.036,.100,.004);}
}
function makeSuspension(part){
  const arm=part('arm',[0,-.17,-.10]),spring=part('spring',[.01,.16,-.23]),strut=part('strut',[0,.24,.13]),hub=part('knuckle',[.15,-.035,.25]);
  const a=[-.21,-.135,-.27],b=[.205,-.135,-.29],c=[.013,-.145,.078];
  rod(arm,graphite,a,c,.035,12);rod(arm,graphite,b,c,.039,12);rod(arm,cast,a,b,.026,12);
  cyl(arm,cast,-.016,-.125,-.12,.092,.033,'y');for(const p of [a,b]){cyl(arm,rubber,...p,.043,.081,'x',24);cyl(arm,metal,...p,.016,.089,'x',18);}
  const pts=[];for(let i=0;i<=112;i++){const a=i/112*tau*6.4;pts.push([-.016+.069*Math.cos(a),-.105+.33*i/112,-.13+.069*Math.sin(a)]);}
  tube(spring,springPaint,pts,.011,112,8);for(const y of [-.109,.232])cyl(spring,dark,-.016,y,-.13,.089,.014,'y');
  rod(strut,graphite,[.018,-.017,.059],[.031,.281,-.005],.034,24);rod(strut,machined,[.031,.26,0],[.035,.415,-.045],.017,20);
  rod(strut,rubber,[.031,.28,-.007],[.033,.354,-.028],.032,18);
  for(let i=0;i<7;i++){cyl(strut,graphite,.032,.282+i*.010,-.006-i*.0027,.035,.005,'y',20);}
  cyl(strut,cast,.035,.418,-.044,.069,.024,'y');for(let i=0;i<3;i++){const a=i*tau/3;cyl(strut,metal,.035+.05*Math.cos(a),.434,-.044+.05*Math.sin(a),.009,.012,'y',6);}
  rod(hub,cast,[.013,-.128,.073],[.01,.061,.061],.037,12);cyl(hub,graphite,.01,.006,.079,.058,.045,'z');cyl(hub,machined,.01,.006,.113,.030,.061,'z');
  for(const y of [-.001,.060])cyl(hub,brass,.016,y,.061,.012,.081,'x',6);
}
