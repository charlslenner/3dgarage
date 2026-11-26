import {T,group,mesh,box,cyl,rod,tube,face,strip,outline,steel,batch,inspectionMaterials,labelMaterial,canvasTexture} from './geometry.js';
import {passiveWheel} from './mechanics.js';

const paint=new T.MeshPhysicalMaterial({color:0xb82316,metalness:.51,roughness:.235,clearcoat:1,clearcoatRoughness:.115,side:T.DoubleSide});
const paintEdge=new T.MeshPhysicalMaterial({color:0x9b251b,metalness:.46,roughness:.28,clearcoat:.8,side:T.DoubleSide});
const trim=steel(0x1b2022,.22,.51,{side:T.DoubleSide}),seal=steel(0x181a1b,.08,.76,{side:T.DoubleSide}),gap=steel(0x4a201d,.38,.38,{side:T.DoubleSide});
const glassTint=canvasTexture(128,128,(ctx,w,h)=>{
  const tint=ctx.createLinearGradient(0,0,w*.72,h);tint.addColorStop(0,'#293f4b');tint.addColorStop(.35,'#415864');tint.addColorStop(.55,'#526771');tint.addColorStop(.57,'#526873');tint.addColorStop(.74,'#344751');tint.addColorStop(1,'#263a46');ctx.fillStyle=tint;ctx.fillRect(0,0,w,h);
});
const glass=new T.MeshPhysicalMaterial({color:0x9cabb2,map:glassTint,metalness:.48,roughness:.14,clearcoat:1,clearcoatRoughness:.06,side:T.DoubleSide});
const shiny=steel(0xbbc3c5,.84,.25,{side:T.DoubleSide}),silver=steel(0x677477,.72,.31,{side:T.DoubleSide});
const head=steel(0xc1c9be,.50,.21,{side:T.DoubleSide,emissive:0xa0a18b,emissiveIntensity:.17});
const amber=steel(0xf2872b,.33,.23,{side:T.DoubleSide,emissive:0xe3660b,emissiveIntensity:.22});
const tail=steel(0x922522,.38,.21,{side:T.DoubleSide,emissive:0x962016,emissiveIntensity:.19});
const xs=[-2.25,-2.12,-1.74,-1.32,-.72,-.48,.13,.88,1.25,1.77,2.08,2.21];
const ys=[.673,.728,.771,.799,.838,.839,.835,.835,.833,.824,.789,.737];
const ws=[.743,.824,.867,.874,.862,.855,.854,.865,.877,.871,.839,.788];
const axles=[-1.32,1.24], archR=.363, ay=.327;
function interpolate(x,vals){if(x<=xs[0])return vals[0];for(let i=1;i<xs.length;i++)if(x<=xs[i])return T.MathUtils.lerp(vals[i-1],vals[i],(x-xs[i-1])/(xs[i]-xs[i-1]));return vals.at(-1);}
const top=x=>interpolate(x,ys),wide=x=>interpolate(x,ws);
function lower(x){for(const c of axles){const dx=Math.abs(x-c);if(dx<=archR)return ay+Math.sqrt(Math.max(0,archR*archR-dx*dx));if(dx<archR+.015)return T.MathUtils.lerp(ay,.202,(dx-archR)/.015);}return .202;}
function shellBody(g){
  const samples=[...xs];for(const c of axles){for(let i=0;i<=30;i++)samples.push(c+archR*Math.cos(Math.PI*i/30));samples.push(c-archR-.015,c+archR+.015);}
  const stations=[...new Set(samples.map(v=>+v.toFixed(5)))].sort((a,b)=>a-b);
  for(const s of [-1,1]){
    const rows=stations.map(x=>{const w=wide(x),y=top(x),lo=lower(x);return [[x,lo,(w-.039)*s],[x,Math.min(lo+.035,y-.053),(w-.009)*s],[x,Math.max(lo+.039,y-.083),w*s],[x,y-.025,(w-.009)*s],[x,y,(w-.060)*s]];});
    strip(g,paint,rows);
    for(const c of axles){const lip=[],liner=[];for(let i=0;i<=30;i++){const a=Math.PI*i/30,x=c+archR*Math.cos(a),y=ay+archR*Math.sin(a),w=wide(x);lip.push([[x,y,(w-.035)*s],[x,y+.012,(w-.010)*s],[x,y+.024,(w-.006)*s]]);liner.push([[x,y-.001,(w-.035)*s],[x,y-.008,(w-.19)*s]]);}strip(g,paint,lip);strip(g,seal,liner);}
    for(const [from,to] of [[-2.22,-1.69],[-.946,.864],[1.615,2.19]]){
      const X=[from,(from+to)/2,to];strip(g,trim,X.map(x=>[[x,.401,(wide(x)-.008)*s],[x,.412,(wide(x)+.008)*s],[x,.449,(wide(x)+.010)*s],[x,.464,(wide(x)-.001)*s]]));
      strip(g,silver,X.map(x=>[[x,.449,(wide(x)+.0105)*s],[x,.453,(wide(x)+.010)*s]]));}
    strip(g,paintEdge,[-.935,-.70,.55,.852].map(x=>[[x,.195,(wide(x)-.041)*s],[x,.216,(wide(x)+.002)*s],[x,.247,(wide(x)-.006)*s]]));
    const line=[[ -.64,.825],[ -.605,.746],[ -.583,.490],[ -.548,.277],[ -.495,.255],[ .486,.255],[ .548,.286],[ .606,.489],[ .628,.805]];
    outline(g,gap,line.map(([x,y])=>[x,y,(wide(x)-(y>.75?.011:.002))*s]),.0045);
    box(g,trim,.411,.717,.855*s,.157,.040,.014,0,0,.015);box(g,silver,.406,.724,.863*s,.102,.005,.009);
    const mirror=group(g);mirror.position.set(-.453,.862,.787*s);
    rod(mirror,trim,[0,-.035,0],[-.018,.020,.115*s],.022);box(mirror,trim,-.029,.042,.13*s,.15,.094,.117,0,s*.16,-.08);
    box(mirror,paintEdge,-.066,.055,.13*s,.091,.075,.118,0,s*.16,-.08);
    box(mirror,silver,.048,.045,.13*s,.006,.059,.086,0,s*.16,-.08);
    const badge=mesh(g,new T.PlaneGeometry(.136,.050),labelMaterial('5.0',null,'#e3e5df',{font:'italic bold 58px sans-serif'}),-.817,.574,(wide(-.817)+.001)*s);if(s<0)badge.rotation.y=Math.PI;
  }
  strip(g,paint,stations.map(x=>{const w=wide(x),y=top(x);return [[x,y,-w+.060],[x,y+.012,-w*.77],[x,y+.023,0],[x,y+.012,w*.77],[x,y,w-.060]];}));
  box(g,trim,.04,.213,0,3.70,.108,1.24);
  // The hood's crown and folded edges catch long white reflections from the workshop lights.
  const hoodXs=[-2.108,-1.92,-1.49,-.92,-.626];
  strip(g,paint,hoodXs.map((x,i)=>{const w=.758-i*.010,y=top(x);return [[x,y+.017,-w],[x,y+.032,-w*.77],[x,y+.045,-w*.68],[x,y+.052,0],[x,y+.045,w*.68],[x,y+.032,w*.77],[x,y+.017,w]];}));
  for(const s of [-1,1])outline(g,gap,hoodXs.map((x,i)=>[x,top(x)+.019,(.760-i*.010)*s]),.004);
  for(const [x,w] of [[-2.108,.755],[-.626,.719]])outline(g,gap,[[x,top(x)+.020,-w],[x,top(x)+.054,0],[x,top(x)+.020,w]],.0045);
}
function glazing(g){
  const roofRows=[[-.069,1.282,.620],[-.010,1.309,.614],[.27,1.332,.606],[.70,1.328,.602],[.834,1.297,.612]];
  strip(g,paint,roofRows.map(([x,y,w])=>[[x,y-.026,-w-.018],[x,y,-w],[x,y+.014,-w*.65],[x,y+.022,0],[x,y+.014,w*.65],[x,y,w],[x,y-.026,w+.018]]));
  const front=[[-.650,.865,-.741],[-.067,1.285,-.620],[-.067,1.285,.620],[-.650,.865,.741]];
  const windRows=[];for(let i=0;i<=10;i++){const u=i/5-1,crown=1-u*u;windRows.push([[-.650-.021*crown,.865+.005*crown,.741*u],[-.367-.041*crown,1.082+.008*crown,.684*u],[-.067-.014*crown,1.285+.004*crown,.620*u]]);}strip(g,glass,windRows);outline(g,seal,front,.013,true);
  const rear=[[.808,1.298,-.599],[1.76,.860,-.720],[1.76,.860,.720],[.808,1.298,.599]];
  face(g,glass,rear);outline(g,trim,rear,.019,true);
  for(let i=1;i<=9;i++){const t=i/11;const x=.808+.952*t,y=1.298-.438*t+.003,w=.585+.114*t;rod(g,silver,[x,y,-w],[x,y,w],.0009,4);}
  for(const s of [-1,1]){
    const S=(x,y,z)=>[x,y,z*s];
    const lowA=S(-.626,.852,.759),highA=S(-.034,1.265,.637),highB=S(.575,1.277,.631),lowB=S(.576,.849,.754);
    const frontPane=[lowA,highA,highB,lowB];face(g,glass,frontPane);outline(g,trim,frontPane,.016,true);
    const quarter=[S(.622,.850,.755),S(.622,1.273,.628),S(.781,1.263,.631),S(1.513,.867,.739)];
    face(g,glass,quarter);outline(g,trim,quarter,.017,true);
    face(g,trim,[lowB,highB,quarter[1],quarter[0]]);
    const aRail=[[S(-.687,.851,.735),S(-.628,.851,.772)],[S(-.066,1.295,.622),S(-.020,1.274,.655)]];strip(g,paint,aRail);
    const cRail=[S(.776,1.276,.628),S(.838,1.295,.611),S(1.818,.850,.714),S(1.509,.849,.766)];face(g,paint,cRail);
    outline(g,paint,roofRows.map(([x,y,w])=>S(x,y-.003,w+.008)),.012);
    strip(g,trim,[-.633,.575,.82,1.514].map(x=>[S(x,.836,.766),S(x,.855,.766)]));
    face(g,trim,[lowA,S(-.509,.945,.729),S(-.449,.855,.761)]);
    // Wipers rest at the base of the windscreen.
    rod(g,trim,S(-.593,.910,.060),S(-.556,.944,.36),.005,7);rod(g,trim,S(-.594,.909,.23),S(-.509,.969,.598),.006,7);
  }
  const hatchX=[1.775,1.945,2.139];strip(g,paint,hatchX.map((x,i)=>[[x,top(x)+.020,-.722+i*.017],[x,top(x)+.034,0],[x,top(x)+.020,.722-i*.017]]));
  for(const z of [-.54,.54])box(g,paintEdge,1.932,.841,z,.127,.078,.067,0,0,-.16);
  strip(g,paint,[[-.756,-.714],[-.56,-.55],[.56,.55],[.756,.714]].map(([z,tip])=>[[1.836,.878,z],[1.868,.902,z],[2.064,.915,tip],[2.083,.900,tip],[2.058,.883,tip]]));
}
function fascias(g){
  // Wraparound bumper profiles, a closed aero nose, and separate ribbed headlamp lenses.
  for(const end of [-1,1]){
    const front=end<0,base=front?-2.19:2.15;
    const zrow=[-.815,-.774,-.669,-.37,0,.37,.669,.774,.815];
    function shapeRow(y,offset,narrow=0){return zrow.map(z=>{const edge=Math.abs(z)/.815;return [base+end*(offset-.100*Math.pow(edge,5)),y-Math.pow(edge,4)*.010,z*(1-narrow)];});}
    const shape=[[.207,.012,.046],[.239,.060,.020],[.315,.084,.002],[.393,.079,0],[.411,.078,0],[.451,.074,0],[.503,.069,.002],[.542,.047,.01],[front?.672:.758,.026,.057]];
    for(let i=1;i<shape.length;i++)strip(g,(i===5)?trim:paint,[shapeRow(...shape[i-1]),shapeRow(...shape[i])]);
    strip(g,trim,[shapeRow(.203,.009,.044),shapeRow(.213,.025,.040)]);
    if(front){
      const faceX=(z)=>-2.283+.098*Math.pow(Math.abs(z)/.815,3.5);
      const nose=zrow.map(z=>[faceX(z),.698-.024*Math.pow(Math.abs(z)/.815,2),z]);
      strip(g,paint,[zrow.map(z=>[faceX(z)-.001,.510-.008*Math.abs(z),z]),nose]);
      strip(g,paint,[nose,zrow.map(z=>[-2.102,.728+.013*(1-Math.abs(z)/.815),z*.985])]);
      for(const ss of [-1,1]){
        const capRows=shape.slice(0,8).map(([y,o,n])=>{const z=.815*(1-n),frontX=-2.19-o+.100;return [[frontX,y-.010,z*ss],[-2.07,y-.009,(.822-.025*n)*ss]];});
        strip(g,paint,capRows);strip(g,trim,[[[-2.174,.402,.814*ss],[-2.065,.402,.828*ss]],[[-2.165,.449,.815*ss],[-2.065,.449,.830*ss]]]);
        face(g,paint,[[faceX(.815),.512,.815*ss],[-2.067,.523,.826*ss],[-2.102,.729,.808*ss],[faceX(.815),.674,.815*ss]]);
      }
      const intake=trim;box(g,intake,-2.265,.301,0,.016,.079,.83);
      for(const y of [.277,.301,.325])box(g,seal,-2.274,y,0,.011,.006,.814);
      for(const z of [-.538,.538])box(g,trim,-2.252,.302,z,.017,.066,.154);
      for(const s of [-1,1]){
        const point=(absZ,y,offset)=>[faceX(absZ)-offset,y,absZ*s];
        const patch=(m,z0,z1,y0,y1,o)=>face(g,m,[point(z0,y0,o),point(z1,y0,o),point(z1,y1-.008,o),point(z0,y1,o)]);
        patch(trim,.235,.797,.525,.691,.010);patch(head,.255,.548,.545,.674,.014);patch(head,.561,.690,.544,.671,.014);patch(amber,.701,.784,.544,.663,.014);
        for(let j=0;j<24;j++){const z=.265+j*.022;if(z>.780)break;rod(g,z>.697?amber:shiny,point(z,.548,.016),point(z,.664-z*.012,.016),.0017,5);}
        patch(silver,.252,.694,.544,.552,.016);
        face(g,amber,[[-2.147,.544,.798*s],[-2.054,.554,.832*s],[-2.060,.643,.834*s],[-2.147,.65,.800*s]]);
      }
      box(g,trim,-2.286,.521,0,.016,.018,.425);
      const oval=cyl(g,shiny,-2.290,.616,0,.036,.009,'x',28);oval.scale.z*=2.34;
      const em=cyl(g,steel(0x193c59,.52,.27),-2.296,.616,0,.029,.009,'x',28);em.scale.z*=2.45;
      const fd=mesh(g,new T.PlaneGeometry(.110,.031),labelMaterial('Ford',null,'#f1efe5',{font:'italic bold 53px serif'}),-2.302,.617,0);fd.rotation.y=-Math.PI/2;
    }else{
      box(g,trim,2.179,.632,0,.018,.179,1.48);
      for(const s of [-1,1]){for(let j=0;j<3;j++){box(g,tail,2.193,.575+j*.049,s*.473,.019,.040,.452);box(g,j===1?head:tail,2.192,.575+j*.049,s*.202,.019,.040,.067);}
        for(const z of [.28,.43,.58,.70])box(g,trim,2.204,.627,s*z,.004,.15,.004);}
      const plate=mesh(g,new T.PlaneGeometry(.295,.113),labelMaterial('FOX • 89','#dedcc4','#23323e',{w:256,h:96}),2.209,.620,0);plate.rotation.y=Math.PI/2;
      for(const z of [-.57,.57]){cyl(g,silver,2.105,.160,z,.034,.190,'x');cyl(g,seal,2.202,.160,z,.028,.005,'x');}
    }
  }
}
export function buildVehicle(parent){const shell=group(parent);shellBody(shell);glazing(shell);fascias(shell);
  const wheel=passiveWheel();for(const [x,s] of [[-1.32,-1],[1.24,-1],[1.24,1]]){const w=wheel.clone();w.position.set(x,.329,.745*s);if(s<0)w.rotation.y=Math.PI;shell.add(w);}
  const fade={value:1};batch(shell,inspectionMaterials(fade,{value:0},{value:0}));return {shell,fade};
}
