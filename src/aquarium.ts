import * as T from 'three';

// One damped surface normal per rigid figure. Camera movement isn't an input.
export class Aquarium {
 readonly normal=new T.Vector3(0,1,0);
 private previous=new T.Quaternion();
 private change=new T.Quaternion();
 private velocity=new T.Vector2();
 private tilt=new T.Vector2();
 private started=false;
 update(rotation:T.Quaternion,dt:number){
  if(this.started&&dt>0){
   const q=this.change.copy(this.previous).invert().premultiply(rotation);
   const sign=q.w<0?-1:1;
   this.tilt.x+=sign*(q.z+.45*q.y);
   this.tilt.y+=sign*(-q.x+.35*q.y);
   this.tilt.clampLength(0,.48);
   for(let left=Math.min(dt,.1);left>0;left-=.008){
    const step=Math.min(left,.008);
    this.velocity.addScaledVector(this.tilt,-125*step).multiplyScalar(Math.exp(-4.8*step));
    this.tilt.addScaledVector(this.velocity,step);
   }
   this.normal.set(this.tilt.x,1,this.tilt.y).normalize();
  }
  this.previous.copy(rotation);this.started=true;
 }
 configure(material:T.MeshStandardMaterial){
  material.customProgramCacheKey=()=>'aquarium-v1';
  material.onBeforeCompile=shader=>{
   shader.uniforms.waterNormal={value:this.normal};
   shader.vertexShader=`varying vec3 tankPoint, tankRay, localUp;
    uniform vec3 waterNormal;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     mat4 tank=modelMatrix;
     #ifdef USE_INSTANCING
       tank=modelMatrix*instanceMatrix;
     #endif
     tankPoint=position;
     tankRay=position+(tank[3].xyz-cameraPosition)*mat3(tank);
     localUp=waterNormal*mat3(tank);`);
   // Intersect the viewing ray with the back wall. Both intersections stay
   // inside the original mesh silhouette, even during a quarter turn.
   shader.fragmentShader='varying vec3 tankPoint, tankRay, localUp;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec3 ray=normalize(tankRay);
    vec3 reach=(vec3(.454)-sign(ray)*tankPoint)/max(abs(ray),vec3(.00001));
    float path=max(0.,min(reach.x,min(reach.y,reach.z)));
    float front=dot(tankPoint,localUp);
    float rear=front+path*dot(ray,localUp);
    float wet=1.-smoothstep(-.009,.009,front);
    float surface=(1.-wet)*(1.-smoothstep(-.009,.009,rear));
    float line=1.-smoothstep(.004,.022,abs(front));
    vec3 deep=mix(vec3(.002,.047,.18),vec3(.005,.38,.58),clamp(1.+front*1.9,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,deep,wet);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.68,.78),surface);
    diffuseColor.rgb+=line*vec3(.42,.85,.85);
    diffuseColor.a=min(.97,.32+.61*wet+.48*surface+.35*line);`);
  };
  material.needsUpdate=true;
 }
}
