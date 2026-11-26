import {T,V,group} from './geometry.js';
import {catalog,createAssembly} from './mechanics.js';
import {buildVehicle} from './vehicle.js';
import {lighting,environment,createWorkshop} from './workshop.js';

const keys=Object.keys(catalog),clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,TAU=Math.PI*2;
const anchorPoints={engine:V(-1.17,.855,.08),wheel:V(-1.38,.27,.85),brake:V(-1.31,.385,.789),suspension:V(-1.29,.58,.69)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

export class GarageView {
  constructor(canvas,stage,callbacks){
    this.canvas=canvas;this.stage=stage;this.cb=callbacks;this.width=1;this.height=1;
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false});
    this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.04;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(34,1,.025,65);
    this.env=environment(this.renderer);this.scene.environment=this.env.texture;lighting(this.scene);
    this.rotor=group(this.scene);this.workshop=createWorkshop(this.scene,this.rotor);this.car=buildVehicle(this.rotor);
    this.groups={};for(const k of keys)this.groups[k]=createAssembly(k,this.rotor);
    this.selected=null;this.subpart=null;this.spin=false;this.showPins=true;this.open=false;this.openAmount=0;this.zoom=1;
    this.yaw=this.wantYaw=-.73;this.elevation=this.wantElevation=.244;this.radius=6;this.target=V(0,.60,0);this.aim=V(0,.60,0);
    this.ray=new T.Raycaster();this.pointer=new T.Vector2();this.pointers=new Map();this.raf=0;this.last=0;this.dirty=true;
    this.onFrame=this.onFrame.bind(this);this.bindGestures();
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(stage);this.resize();
    this.radius=this.distance();this.orient();this.renderer.render(this.scene,this.camera);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(this.raf);this.raf=0;this.last=0;this.pointers.clear();this.canvas.classList.remove('dragging');}else this.redraw();});
    canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();this.lost=true;cancelAnimationFrame(this.raf);this.cb.error('Der Browser hat den 3D-Grafikspeicher freigegeben. Lade die Werkstatt erneut.');});
  }
  resize(){
    const w=Math.max(1,this.stage.clientWidth),h=Math.max(1,this.stage.clientHeight);this.width=w;this.height=h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,w*h>1200000?1.35:1.65));this.renderer.setSize(w,h,false);
    this.camera.aspect=w/h;const portraitScale=Math.max(1,1.20/this.camera.aspect);
    this.camera.fov=Math.min(77,2*Math.atan(Math.tan(17*Math.PI/180)*portraitScale)*180/Math.PI);this.camera.setViewOffset(w,h,0,-Math.round(h*(h<390?.043:.049)),w,h);this.camera.updateProjectionMatrix();this.redraw();
  }
  redraw(){this.dirty=true;if(!this.raf&&!document.hidden&&!this.lost)this.raf=requestAnimationFrame(this.onFrame);}
  setSpin(on){this.spin=!!on&&!this.selected;this.cb.spin(this.spin);this.redraw();}
  toggleMarkers(){this.showPins=!this.showPins;this.cb.markers(this.showPins);this.redraw();}
  setZoom(factor){this.zoom=clamp(this.zoom*factor,this.selected ? .58 : .64,2.0);this.redraw();}
  resetCamera(){const def=this.selected?catalog[this.selected].view:[-.73,.244];const yaw=def[0]+this.rotor.rotation.y;this.wantYaw=this.yaw+wrap(yaw-this.yaw);
    this.wantElevation=def[1];this.zoom=1;this.redraw();}
  select(key){
    if(key&&!this.groups[key])return;
    if(this.selected===key){this.resetCamera();return;}
    // Clear the outgoing assembly before reusing the explosion interpolation for another one.
    if(this.selected){const previous=this.groups[this.selected];for(const p of previous.pieces)p.obj.position.set(0,0,0);}
    this.selected=key;this.subpart=null;this.open=false;this.openAmount=0;this.setSpin(false);
    this.resetCamera();this.cb.selection(key);this.redraw();
  }
  selectPart(id){if(!this.selected||!Object.hasOwn(catalog[this.selected].parts,id))return;
    this.subpart=this.subpart===id?null:id;this.cb.part(this.subpart);this.redraw();}
  toggleExplosion(){if(!this.selected)return;this.open=!this.open;this.cb.explosion(this.open);this.redraw();}
  distance(){
    const aspect=this.width/this.height,tan=Math.tan(this.camera.fov*Math.PI/360);
    if(!this.selected)return Math.max(4.83,4.80/(2*tan*aspect*.83))*this.zoom;
    const g=this.groups[this.selected],d=g.closed.size.clone().lerp(g.open.size,this.openAmount);
    // The projected width can change freely during orbit. Reserve room for all explosion directions.
    const span=Math.hypot(d.x,d.z),height=d.y+span*.24;
    return Math.max(height/(2*tan*.68),span/(2*tan*Math.max(.3,aspect)*.78),span*.90,.65)*this.zoom;
  }
  orient(){const c=Math.cos(this.elevation);this.camera.position.set(this.target.x+this.radius*c*Math.sin(this.yaw),Math.max(.060,this.target.y+this.radius*Math.sin(this.elevation)),this.target.z+this.radius*c*Math.cos(this.yaw));this.camera.lookAt(this.target);this.camera.updateMatrixWorld();this.workshop.clearSightline(this.camera.position);}
  onFrame(now){
    this.raf=0;if(this.lost||document.hidden)return;
    const dt=this.last?Math.min(.055,(now-this.last)/1000):1/60;this.last=now;
    const a=reduced.matches?1:1-Math.exp(-dt*7.6), b=reduced.matches?1:1-Math.exp(-dt*10);let moving=false;
    const smooth=(v,end,rate=a,eps=.00065)=>{if(Math.abs(end-v)<eps)return end;moving=true;return lerp(v,end,rate);};
    if(this.spin){this.rotor.rotation.y=(this.rotor.rotation.y+dt*.245)%TAU;moving=true;}
    this.rotor.updateMatrixWorld();
    this.openAmount=smooth(this.openAmount,this.open?1:0,a,.0009);
    this.car.fade.value=smooth(this.car.fade.value,this.selected?0:1,b,.002);this.car.shell.visible=this.car.fade.value>.002;
    this.workshop.shadow.opacity=.89*this.car.fade.value;
    for(const key of keys){const g=this.groups[key],active=this.selected===key;
      g.fade.value=smooth(g.fade.value,!this.selected||active?1:0,b,.002);g.root.visible=g.fade.value>.002;
      g.focus.value=smooth(g.focus.value,active?1:0,a,.002);
      g.root.position.copy(g.base);g.root.position.y+=g.focus.value*.23;
      for(const id of Object.keys(g.levels))g.levels[id].value=smooth(g.levels[id].value,active&&this.subpart===id?1:0,b,.003);
      if(active){for(const p of g.pieces)p.obj.position.copy(p.offset).multiplyScalar(this.openAmount);}
    }
    if(this.selected){const g=this.groups[this.selected];this.aim.copy(g.closed.center).lerp(g.open.center,this.openAmount);g.root.localToWorld(this.aim);}else this.aim.set(0,.58,0);
    for(const dim of ['x','y','z'])this.target[dim]=smooth(this.target[dim],this.aim[dim]);
    this.yaw=smooth(this.yaw,this.wantYaw,b,.00025);this.elevation=smooth(this.elevation,this.wantElevation,b,.00025);this.radius=smooth(this.radius,this.distance(),a,.0006);
    this.orient();this.renderer.render(this.scene,this.camera);this.placeMarkers();this.dirty=false;
    if(moving&&!document.hidden)this.raf=requestAnimationFrame(this.onFrame);else this.last=0;
  }
  placeMarkers(){
    const visible=!this.selected&&this.showPins&&this.car.fade.value>.78;
    this.cb.pinLayer.hidden=!visible;if(!visible)return;
    const small=this.width<560,scale=small ? .80 : 1;const offsets={engine:[-29,-55],wheel:[-60,29],brake:[3,68],suspension:[64,-26]};
    const taken=[];const maxY=Math.max(30,this.height-65),minimumY=this.height<360?32:49;
    for(const key of keys){const pt=anchorPoints[key].clone();this.rotor.localToWorld(pt);pt.project(this.camera);
      const x=(pt.x+1)*this.width*.5,y=(1-pt.y)*this.height*.5;const pin=this.cb.pins[key],outside=pt.z< -1||pt.z>1||x<0||x>this.width||y<0||y>this.height;
      pin.button.hidden=outside;pin.line.style.display=pin.dot.style.display=outside?'none':'';if(outside)continue;
      const [dx,dy]=offsets[key],mx=clamp(x+dx*scale,23,this.width-23);let my=clamp(y+dy*scale,minimumY,maxY);
      if(taken.some(v=>Math.abs(mx-v[0])<41&&Math.abs(my-v[1])<39)){const gap=42;my=clamp(my+(dy<0?-gap:gap),minimumY,maxY);}
      taken.push([mx,my]);pin.button.style.left=`${mx.toFixed(1)}px`;pin.button.style.top=`${my.toFixed(1)}px`;
      pin.line.setAttribute('d',`M ${x.toFixed(1)} ${y.toFixed(1)} L ${(mx-dx*.16).toFixed(1)} ${my.toFixed(1)} L ${mx.toFixed(1)} ${my.toFixed(1)}`);
      pin.dot.setAttribute('cx',x.toFixed(1));pin.dot.setAttribute('cy',y.toFixed(1));
    }
  }
  pick(clientX,clientY){const r=this.canvas.getBoundingClientRect();this.pointer.set((clientX-r.left)/r.width*2-1,1-(clientY-r.top)/r.height*2);
    this.ray.setFromCamera(this.pointer,this.camera);this.scene.updateMatrixWorld(true);
    if(this.selected){const h=this.ray.intersectObject(this.groups[this.selected].root,true)[0];if(h?.object.userData.part)this.selectPart(h.object.userData.part);return;}
    const hits=this.ray.intersectObjects([this.car.shell,...keys.map(k=>this.groups[k].root)],true);
    if(!hits.length)return;const h=hits[0];if(h.object.userData.assembly){this.select(h.object.userData.assembly);return;}
    const p=this.rotor.worldToLocal(h.point.clone());if(p.x<-.60&&p.x> -2.16&&p.y>.60&&Math.abs(p.z)<.80)this.select('engine');
    else if(p.x<-.94&&p.x> -1.71&&Math.abs(p.z)>.64&&p.y<.71)this.select('wheel');
  }
  bindGestures(){
    const c=this.canvas,points=this.pointers;let pinch=0;
    const distance=()=>{const [a,b]=Array.from(points.values());return Math.hypot(a.x-b.x,a.y-b.y);};
    c.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(points.size>=2)return;
      points.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false});c.setPointerCapture(e.pointerId);
      if(points.size===2){points.forEach(p=>p.moved=true);pinch=distance();this.setSpin(false);}
      c.classList.add('dragging');});
    c.addEventListener('pointermove',e=>{const p=points.get(e.pointerId);if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
      if(points.size===2){const d=distance();if(d>3&&pinch>3)this.setZoom(pinch/d);pinch=d;return;}
      if(Math.hypot(p.x-p.sx,p.y-p.sy)>5)p.moved=true;
      if(p.moved){if(this.spin)this.setSpin(false);this.wantYaw-=dx*.0073;this.wantElevation=clamp(this.wantElevation+dy*.0056,this.selected?-.38:.065,1.24);this.redraw();}});
    const finish=(e,tap)=>{const p=points.get(e.pointerId);if(!p)return;points.delete(e.pointerId);if(!points.size)c.classList.remove('dragging');
      if(tap&&!p.moved&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<7)this.pick(e.clientX,e.clientY);};
    c.addEventListener('pointerup',e=>finish(e,true));c.addEventListener('pointercancel',e=>finish(e,false));c.addEventListener('lostpointercapture',e=>finish(e,false));
    c.addEventListener('wheel',e=>{e.preventDefault();const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.height:1);this.setZoom(Math.exp(clamp(pixels,-150,150)*.0015));},{passive:false});
    c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')this.wantYaw+=.15;else if(e.key==='ArrowRight')this.wantYaw-=.15;
      else if(e.key==='ArrowUp')this.wantElevation=clamp(this.wantElevation+.09,.065,1.24);else if(e.key==='ArrowDown')this.wantElevation=clamp(this.wantElevation-.09,.065,1.24);
      else if(e.key==='+'||e.key==='=')this.setZoom(.84);else if(e.key==='-')this.setZoom(1.19);else return;e.preventDefault();this.redraw();});
  }
  thumbnails(canvases){
    const w=156,h=116,rt=new T.WebGLRenderTarget(w,h);rt.texture.colorSpace=T.SRGBColorSpace;
    const scene=new T.Scene();scene.environment=this.env.texture;lighting(scene);const cam=new T.PerspectiveCamera(31,w/h,.01,12);
    const old=this.renderer.getClearColor(new T.Color()),alpha=this.renderer.getClearAlpha();
    try{this.renderer.setRenderTarget(rt);this.renderer.setClearColor(0,0);
      for(const key of keys){const gr=this.groups[key],model=gr.root.clone();model.position.set(0,0,0);scene.add(model);
        const box=new T.Box3().setFromObject(model),ctr=box.getCenter(V(0,0,0)),size=box.getSize(V(0,0,0));
        const dir=(key==='wheel'?V(-.49,.19,1):key==='brake'?V(-.49,.30,1):V(-.81,.55,1)).normalize();
        cam.position.copy(ctr).addScaledVector(dir,Math.max(size.y,Math.hypot(size.x,size.z)*.77)*2.36);cam.lookAt(ctr);this.renderer.clear();this.renderer.render(scene,cam);
        const bytes=new Uint8Array(w*h*4);this.renderer.readRenderTargetPixels(rt,0,0,w,h,bytes);
        const dest=canvases[key];dest.width=w;dest.height=h;const ctx=dest.getContext('2d');const img=ctx.createImageData(w,h);
        for(let y=0;y<h;y++)img.data.set(bytes.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);
        ctx.putImageData(img,0,0);dest.parentElement.classList.add('ready');scene.remove(model);
      }
    }finally{this.renderer.setRenderTarget(null);this.renderer.setClearColor(old,alpha);rt.dispose();this.redraw();}
  }
}
