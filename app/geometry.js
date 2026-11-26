import * as T from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export { T };
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const steel = (color, metalness = 0, roughness = 0.55, extra = {}) => new T.MeshStandardMaterial({color, metalness, roughness, ...extra});
export const group = (parent) => { const g = new T.Group(); if (parent) parent.add(g); return g; };
const cube = new T.BoxGeometry(1, 1, 1);
const cylinders = new Map();
export function mesh(parent, geometry, material, x=0, y=0, z=0) {
  const m = new T.Mesh(geometry, material); m.position.set(x,y,z); parent.add(m); return m;
}
export function box(parent, mat, x,y,z, w,h,d, rx=0,ry=0,rz=0) {
  const m=mesh(parent,cube,mat,x,y,z); m.scale.set(w,h,d); m.rotation.set(rx,ry,rz); return m;
}
export function casting(parent,mat,x,y,z,w,h,d,r) {
  return mesh(parent,new RoundedBoxGeometry(w,h,d,2,r),mat,x,y,z);
}
export function cyl(parent, mat, x,y,z, r,length, axis='y', sides=32, topFactor=1) {
  const key = `${sides}:${topFactor}`;
  if(!cylinders.has(key)) cylinders.set(key,new T.CylinderGeometry(topFactor,1,1,sides));
  const m=mesh(parent,cylinders.get(key),mat,x,y,z); m.scale.set(r,length,r);
  if(axis==='z') m.rotation.x=Math.PI/2;
  if(axis==='x') m.rotation.z=-Math.PI/2;
  return m;
}
export function rod(parent, mat, a,b,r, n=12) {
  const start=V(...a), end=V(...b), d=end.clone().sub(start);
  const m=cyl(parent,mat,0,0,0,r,d.length(),'y',n);
  m.position.copy(start).lerp(end,.5); m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return m;
}
export function tube(parent,mat,points,r=.008,n=7,sides=7) {
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal');
  return mesh(parent,new T.TubeGeometry(curve,n,r,sides,false),mat);
}
export function lathe(parent,mat,profile, x=0,y=0,z=0, segments=60, axis='z') {
  const m=mesh(parent,new T.LatheGeometry(profile.map(([r,s])=>new T.Vector2(r,s)),segments),mat,x,y,z);
  if(axis==='z') m.rotation.x=Math.PI/2;
  if(axis==='x') m.rotation.z=-Math.PI/2;
  return m;
}
export function face(parent,mat,points) {
  const idx=[]; for(let i=1;i<points.length-1;i++) idx.push(0,i,i+1);
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap((_,i)=>[[0,0],[1,0],[1,1],[0,1]][i%4]),2));
  geom.setIndex(idx); geom.computeVertexNormals(); return mesh(parent,geom,mat);
}
export function strip(parent,mat,rows) {
  const idx=[],coords=[],uv=[], n=rows[0].length;
  rows.forEach((row,i)=>row.forEach((point,j)=>{coords.push(...point);uv.push(i/(rows.length-1),j/(n-1));
    if(i&&j){const k=i*n+j; idx.push(k-n-1,k-1,k,k-n-1,k,k-n);}
  }));
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();return mesh(parent,geom,mat);
}
export function outline(parent, mat, points, r=.008, close=false) {
  for(let i=1;i<points.length;i++) rod(parent,mat,points[i-1],points[i],r,7);
  if(close)rod(parent,mat,points.at(-1),points[0],r,7);
}
export function canvasTexture(w,h,draw) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function labelMaterial(text, bg, fg, opts={}) {
  const tex=canvasTexture(opts.w||256,opts.h||64,(ctx,w,h)=>{
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);} ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=opts.font||`bold ${Math.floor(h*.70)}px sans-serif`;ctx.fillText(text,w/2,h*.53,w*.94);
  });
  return steel(0xffffff,opts.metal||.12,opts.rough||.46,{map:tex,transparent:!bg,alphaTest:bg?0:.18,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
}
// Bake static shapes sharing a material into a single draw call. Moving pieces are batched independently.
export function batch(parent, mapMaterial=m=>m) {
  parent.updateWorldMatrix(true,true);
  const inverse=parent.matrixWorld.clone().invert(), pools=new Map();
  parent.traverse(o=>{
    if(!o.isMesh) return;
    const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    for(const attr of Object.keys(geom.attributes))if(!['position','normal','uv'].includes(attr))geom.deleteAttribute(attr);
    if(!geom.attributes.uv)geom.setAttribute('uv',new T.BufferAttribute(new Float32Array(geom.attributes.position.count*2),2));
    if(!pools.has(o.material))pools.set(o.material,[]);pools.get(o.material).push(geom);
  });
  parent.clear();for(const [material,geoms] of pools){const merged=mergeGeometries(geoms);mesh(parent,merged,mapMaterial(material));geoms.forEach(g=>g.dispose());}
  return parent;
}
// Screen-door fading keeps the depth buffer correct while the bodywork clears the inspection view.
export function inspectionMaterials(fade,focus,highlight) {
  const cache=new Map();return original=>{
    if(cache.has(original))return cache.get(original);
    const mat=original.clone();
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{uHousingFade:fade,uFocus:focus,uPart:highlight});
      shader.fragmentShader='uniform float uHousingFade;\nuniform float uFocus;\nuniform float uPart;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if(uHousingFade < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > uHousingFade) discard;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
        outgoingLight += vec3(0.55,0.87,0.16) * (edge * (0.21*uFocus + 0.86*uPart) + 0.10*uPart);
        #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey=()=>'garage-inspection-v1';cache.set(original,mat);return mat;
  };
}
