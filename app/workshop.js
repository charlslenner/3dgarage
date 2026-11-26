import {T,V,group,mesh,box,cyl,rod,tube,steel,batch,lathe,canvasTexture,labelMaterial} from './geometry.js';

const tau=Math.PI*2;
export function lighting(scene){
  scene.add(new T.HemisphereLight(0xe5f2ff,0x746762,1.28));
  for(const [where,col,power] of [[[-3,6,4],0xfff0dc,2.12],[[2,4,-4],0xc5e6ff,2.30],[[4,2,3],0xedc1a8,.58]]){
    const l=new T.DirectionalLight(col,power);l.position.set(...where);scene.add(l);
  }
}
// A small local HDR light field gives the lacquer and machined metal softbox reflections.
export function environment(renderer){
  const w=256,h=128, data=new Uint16Array(w*h*4), half=T.DataUtils.toHalfFloat;
  const panels=[[.13,.65,.090,.013,5.7],[.41,.70,.105,.019,4.3],[.72,.63,.100,.016,5.1],[.91,.76,.072,.029,3.35],[.43,.84,.27,.041,1.18],[.04,.53,.055,.020,1.12]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h, sky=.07+.20*Math.max(v-.35,0),r=sky*.82,g=sky*.98,b=sky*1.14;let cool=0,warm=0;
    for(let i=0;i<panels.length;i++){const [cx,cy,wx,wy,pow]=panels[i];const dx=Math.min(Math.abs(u-cx),1-Math.abs(u-cx));
      const val=Math.exp(-Math.pow(dx/wx,8)-Math.pow((v-cy)/wy,6))*pow;if(i%3===0)warm+=val;else cool+=val;}
    const k=(y*w+x)*4;data[k]=half(r+cool*.87+warm);data[k+1]=half(g+cool*.96+warm*.90);data[k+2]=half(b+cool+warm*.76);data[k+3]=half(1);
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);tex.mapping=T.EquirectangularReflectionMapping;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  const generator=new T.PMREMGenerator(renderer);const env=generator.fromEquirectangular(tex);tex.dispose();generator.dispose();return env;
}
function brushed(){
  const tex=canvasTexture(256,256,(ctx,w,h)=>{const image=ctx.createImageData(w,h);let seed=7654;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let y=0;y<h;y++){const grain=rnd()*4;for(let x=0;x<w;x++){const n=201+grain+rnd()*17+Math.sin(x*.019)*2;const i=(y*w+x)*4;image.data[i]=n;image.data[i+1]=n;image.data[i+2]=n;image.data[i+3]=255;}}ctx.putImageData(image,0,0);});
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(9,9);return tex;
}
const wallMat=steel(0x343d43,.38,.68),beam=steel(0x252e34,.5,.55),seam=steel(0x151d22,.23,.75),al=steel(0x626e71,.71,.40),
  door=steel(0x455258,.48,.56),cab=steel(0x3f4547,.45,.54),cabAccent=steel(0x74382d,.47,.45),rubber=steel(0x23282a,.11,.74),
  yellow=steel(0x9d9355,.26,.55),led=steel(0xe1f2fa,.08,.27,{emissive:0xd8edff,emissiveIntensity:2.35}),
  lamp=steel(0xf2cba1,.06,.28,{emissive:0xffd8af,emissiveIntensity:1.85});
function cabinet(g,x,z,width=1.45){
  for(const n of [-1,1])for(const s of [-1,1])cyl(g,rubber,x+n*(width*.5-.11),-.067,z+s*.19,.070,.048,'z',12);
  box(g,cab,x,.285,z,width,.642,.49);box(g,beam,x,.617,z,width+.04,.044,.53);box(g,al,x,.649,z,width+.06,.022,.54);
  for(let i=0;i<5;i++){const y=.041+i*.114;box(g,i===4?cabAccent:cab,x,y,z+.259,width-.076,.099,.025);box(g,al,x,y+.034,z+.277,width-.17,.008,.018);}
}
function wall(g,idx){
  const z=-6.55;box(g,wallMat,0,2.25,z,13.25,5,.20);
  for(let x=-6.3;x<6.5;x+=1.54){box(g,beam,x,2.20,z+.13,.035,4.86,.063);}
  box(g,beam,0,.17,z+.113,13.0,.41,.048);box(g,al,0,1.36,z+.115,13,.032,.028);
  for(const x of [-6.1,-2.95,2.97,6.10]){box(g,beam,x,2.20,z+.18,.138,4.85,.17);box(g,al,x-.053,2.20,z+.279,.018,4.85,.025);}
  if(idx===0||idx===3){
    const x=-.07;box(g,seam,x,1.48,z+.135,4.94,3.40,.082);
    for(let i=0;i<22;i++){const y=-.089+i*.146;box(g,door,x,y,z+.194,4.74,.138,.050);box(g,al,x,y+.061,z+.218,4.70,.009,.014);}
    for(const s of [-1,1]){box(g,beam,x+s*2.48,1.47,z+.237,.12,3.47,.17);
      box(g,beam,x+s*2.48,1.95,z+.342,.077,1.18,.042);box(g,led,x+s*2.48,1.95,z+.365,.027,1.10,.012);}
    box(g,beam,x,3.22,z+.21,5.02,.18,.25);
    mesh(g,new T.PlaneGeometry(1.18,.62),labelMaterial(idx===0?'01':'02',null,'#929c99',{font:'bold 107px sans-serif',w:210,h:120}),x+.96,2.14,z+.236);
    cabinet(g,4.47,z+.53,1.79);
    box(g,beam,4.48,1.32,z+.156,1.87,.84,.064);
    for(let i=0;i<8;i++){const tx=3.76+i*.17;rod(g,al,[tx,1.56,z+.215],[tx+.009,1.29-i%3*.06,z+.215],.012,7);}
    box(g,beam,4.49,1.84,z+.206,1.85,.065,.244);box(g,lamp,4.49,1.798,z+.295,1.68,.019,.048);
    // Stacked spare tyres by the roller door.
    for(let i=0;i<3;i++){lathe(g,rubber,[[.18,-.084],[.264,-.093],[.298,-.068],[.306,0],[.298,.069],[.265,.091],[.180,.079],[.18,-.084]],-3.67,-.081+i*.183,z+.59,28,'y');}
  }else{
    cabinet(g,-1.01,z+.57,2.32);cabinet(g,1.40,z+.57,1.84);
    for(const x of [-3.9,-1.8,.3,2.4,4.5]){
      box(g,beam,x,2.36,z+.17,1.48,1.24,.06);for(let j=0;j<3;j++)box(g,door,x-.47+j*.47,2.36,z+.214,.444,1.12,.022);
      box(g,al,x,2.35,z+.235,1.45,.031,.018);}
    for(const y of [.47,.54])rod(g,al,[-5.81,y,z+.32],[5.71,y,z+.32],.019,10);
  }
  mesh(g,new T.PlaneGeometry(1.27,.25),labelMaterial('SERVICE BAY','#393f40','#d4d6c8'),-4.63,1.82,z+.137);
  const glowMat=new T.MeshBasicMaterial({map:wall.glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.24});
  for(const x of [-4.42,.0,4.42]){
    box(g,beam,x,3.46,z+.22,2.06,.115,.19);box(g,led,x,3.43,z+.33,1.98,.030,.045);
    mesh(g,new T.PlaneGeometry(3.05,2.38),glowMat,x,2.62,z+.302);}
}
wall.glow=null;
export function createWorkshop(scene,rotor){
  scene.background=new T.Color(0x202931);scene.fog=new T.FogExp2(0x202931,.051);
  const geo=group(scene),floorTex=brushed();
  const floor=steel(0x20292f,.49,.51,{map:floorTex});box(geo,floor,0,-.218,0,31,.05,31);
  for(let n=-8;n<=8;n+=2){box(geo,seam,n,-.1915,0,.012,.002,17);box(geo,seam,0,-.1915,n,17,.002,.012);}
  for(const s of [-1,1]){box(geo,yellow,0,-.190,s*3.65,8.1,.002,.043);
    for(let i=0;i<16;i++)box(geo,seam,-3.9+i*.36,-.187,s*4.12,.218,.006,.028);}
  wall.glow=canvasTexture(128,128,(ctx,w,h)=>{const g=ctx.createRadialGradient(w/2,h*.8,1,w/2,h*.8,w*.65);g.addColorStop(0,'rgba(175,205,225,.62)');g.addColorStop(.5,'rgba(111,155,180,.17)');g.addColorStop(1,'rgba(92,145,180,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
  const walls=[];
  for(let i=0;i<4;i++){const sector=group(scene);sector.rotation.y=i*Math.PI/2;wall(sector,i);batch(sector);walls.push(sector);}
  const ceiling=group(scene);
  for(const x of [-4.40,-1.50,1.50,4.40]){box(ceiling,beam,x,4.21,0,.18,.22,13);
    for(const z of [-4,-.5,3.0]){box(ceiling,beam,x,3.74,z,.19,.092,2.13);box(ceiling,led,x,3.681,z,.075,.021,1.96);
      for(const dz of [-.8,.8])rod(ceiling,al,[x,4.12,z+dz],[x,3.78,z+dz],.011,7);}}
  batch(ceiling);batch(geo);
  const disc=group(rotor);const platter=steel(0x2c353b,.53,.44,{map:floorTex}),edge=steel(0x262f35,.74,.31),rim=steel(0x747f80,.77,.33),marks=steel(0xadb76c,.33,.48);
  cyl(disc,edge,0,-.105,0,3.06,.170,'y',112);cyl(disc,rim,0,-.043,0,3.065,.023,'y',112);
  cyl(disc,platter,0,-.018,0,3.035,.035,'y',112);
  const ring=(r,width,y,m)=>{const a=mesh(disc,new T.RingGeometry(r-width,r,128),m,0,y,0);a.rotation.x=-Math.PI/2;};
  ring(2.99,.023,.001,rim);ring(2.88,.007,.0015,edge);ring(2.77,.009,.001,edge);ring(2.35,.005,.001,edge);
  for(let i=0;i<96;i++){const a=tau*i/96,r=2.925;const m=box(disc,i%8===0?marks:edge,Math.sin(a)*r,.002,Math.cos(a)*r,i%8===0?.029:.010,.003,i%8===0?.089:.043);m.rotation.y=a;}
  for(let i=0;i<12;i++){const a=tau*i/12;const m=box(disc,al,Math.sin(a)*3.054,-.091,Math.cos(a)*3.054,.27,.015,.014);m.rotation.y=a;}
  batch(disc);
  const sm=canvasTexture(128,128,(ctx,w,h)=>{const g=ctx.createRadialGradient(64,64,4,64,64,63);g.addColorStop(0,'rgba(0,0,0,.93)');g.addColorStop(.43,'rgba(0,0,0,.86)');g.addColorStop(.75,'rgba(0,0,0,.38)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
  const shadow=new T.MeshBasicMaterial({map:sm,transparent:true,depthWrite:false,opacity:.89,polygonOffset:true,polygonOffsetFactor:-1});
  function contact(x,z,w,d,y){const m=mesh(rotor,new T.PlaneGeometry(w,d),shadow,x,y,z);m.rotation.x=-Math.PI/2;}
  contact(0,0,4.75,2.30,.007);for(const x of [-1.32,1.24])for(const s of [-1,1])contact(x,s*.744,.76,.45,.009);
  // Cut away a near wall when the orbit or a portrait zoom places the camera behind it.
  const outward=walls.map((_,i)=>V(-Math.sin(i*Math.PI/2),0,-Math.cos(i*Math.PI/2)));
  function clearSightline(cameraPosition){walls.forEach((wall,i)=>{wall.visible=cameraPosition.dot(outward[i])<5.48;});ceiling.visible=cameraPosition.y<3.48;}
  return {shadow,clearSightline};
}
