import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CanvasRenderer } from './canvas-renderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBuilding, createVillager, createTree, createRock, createAnimal, createRuin, createConstructionSite } from './models.js';
import { height, edge, rng, distance } from './terrain.js';
import { BUILDINGS, NODES, MYSTERIES } from './data.js';
import { hour, isNight, solved, placementError } from './sim.js';

const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.9,flatShading:true,...extra});
function mergeStatic(group){
  group.updateMatrixWorld(true);const buckets=new Map();
  group.traverseVisible(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.material.uuid;let b=buckets.get(key);if(!b){b={material:o.material,geos:[]};buckets.set(key,b);}b.geos.push(o.geometry.clone().applyMatrix4(o.matrixWorld));});
  const result=new THREE.Group();for(const b of buckets.values()){const geom=mergeGeometries(b.geos,false);if(geom){const m=new THREE.Mesh(geom,b.material);m.castShadow=true;m.receiveShadow=true;result.add(m);}for(const g of b.geos)g.dispose();}return result;
}
export function terrainGeometry(scale=1,yOffset=0){
  const positions=[],colors=[],indices=[],segments=144,rings=25,random=rng(587);
  for(let r=0;r<=rings;r++)for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2,f=r/rings,shape=1+.035*Math.sin(a*5)+.025*Math.cos(a*3),x=Math.cos(a)*18*f*shape*scale,z=Math.sin(a)*14*f*shape*scale;
    positions.push(x,height(x/scale,z/scale)+yOffset,z);
    const color=new THREE.Color(f>.84?'#ead59d':f>.80?'#b3c97b':'#90b86a');color.offsetHSL((random()-.5)*.012,(random()-.5)*.05,(random()-.5)*.055);colors.push(color.r,color.g,color.b);
    if(r<rings&&i<segments){const j=r*(segments+1)+i;indices.push(j,j+1,j+segments+1,j+1,j+segments+2,j+segments+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
export class World {
  constructor(container,state,onPick,onPlace){
    this.container=container;this.state=state;this.onPick=onPick;this.onPlace=onPlace;this.entities=new Map();this.animals=[];this.effects=[];this.buildType=null;this.rotation=0;this.pointer=new THREE.Vector2();this.ray=new THREE.Raycaster();this.plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.48);this.groundPoint=new THREE.Vector3();this.hover=null;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#69c6c5');this.scene.fog=new THREE.Fog('#69c6c5',65,140);
    this.camera=new THREE.OrthographicCamera(-23,23,18,-18,.1,180);this.camera.position.set(27,34,32);
    const testCanvas=document.createElement('canvas'),gl=testCanvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
    this.renderer=gl?new THREE.WebGLRenderer({canvas:testCanvas,context:gl,antialias:true,powerPreference:'high-performance'}):new CanvasRenderer();this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.3;this.renderer.domElement.setAttribute('aria-label','Interactive island. Select people and locations, drag to pan, scroll to zoom.');this.renderer.domElement.tabIndex=0;container.appendChild(this.renderer.domElement);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,0,0);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.minZoom=.65;this.controls.maxZoom=3.2;this.controls.maxPolarAngle=Math.PI*.42;this.controls.minPolarAngle=.35;this.controls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};this.controls.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_ROTATE};this.controls.update();
    this.ambient=new THREE.HemisphereLight('#e9fbff','#627f45',2.4);this.scene.add(this.ambient);
    this.sun=new THREE.DirectionalLight('#ffe7b5',3.4);this.sun.position.set(-16,32,14);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);Object.assign(this.sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:1,far:80});this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.035;this.scene.add(this.sun);
    this.fill=new THREE.DirectionalLight('#bce8ee',.6);this.fill.position.set(10,10,-20);this.scene.add(this.fill);
    this.buildEnvironment();this.makeParticles();this.sync();this.selection=new THREE.Mesh(new THREE.RingGeometry(.62,.73,48),new THREE.MeshBasicMaterial({color:'#fff1a3',side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));this.selection.rotation.x=-Math.PI/2;this.selection.visible=false;this.scene.add(this.selection);
    this.buildRing=new THREE.Mesh(new THREE.RingGeometry(1,1.08,48),new THREE.MeshBasicMaterial({color:'#fff1a3',side:THREE.DoubleSide,transparent:true,opacity:.9,depthWrite:false}));this.buildRing.rotation.x=-Math.PI/2;this.buildRing.visible=false;this.scene.add(this.buildRing);
    const canvas=this.renderer.domElement;canvas.addEventListener('pointerdown',e=>{this.down={x:e.clientX,y:e.clientY,t:performance.now(),button:e.button};});
    canvas.addEventListener('pointermove',e=>this.pointerMove(e));canvas.addEventListener('pointerup',e=>{if(!this.down||this.down.button!==0||Math.hypot(e.clientX-this.down.x,e.clientY-this.down.y)>7)return;this.pointerMove(e);if(this.buildType&&this.hover)this.onPlace(this.buildType,this.hover.x,this.hover.z,this.rotation);else this.pick(e);});canvas.addEventListener('contextmenu',e=>e.preventDefault());
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);this.resize();
  }
  addEntity(id,kind,model,x,z){model.position.set(x,height(x,z),z);model.userData.entity={id,kind};model.traverse(o=>{if(o.isMesh)o.userData.entity={id,kind};});this.scene.add(model);this.entities.set(id,{kind,model});return model;}
  buildEnvironment(){
    const ground=new THREE.Mesh(terrainGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true;this.scene.add(ground);
    this.ocean=new THREE.Mesh(new THREE.PlaneGeometry(350,350,1,1),new THREE.ShaderMaterial({uniforms:{time:{value:0},night:{value:0}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform float time;uniform float night;void main(){float r=length(p.xz/vec2(21.,17.));float wave=sin(p.x*.65+p.z*.35+time*.65)*sin(p.z*.9-p.x*.14+time*.45);float sparkle=pow(max(0.,sin(p.x*3.+p.z*1.5+time*.9)*sin(p.z*3.7+time*.4)),18.);vec3 c=mix(vec3(.20,.64,.67),vec3(.32,.77,.75),clamp(1.7-r,0.,1.));c+=wave*.016+sparkle*.07;c*=1.-night*.59;gl_FragColor=vec4(c,1.);}`,transparent:false}));this.ocean.rotation.x=-Math.PI/2;this.ocean.position.y=-.075;this.scene.add(this.ocean);
    this.foams=[];for(let j=0;j<3;j++){const pts=[];for(let i=0;i<=144;i++){const a=i/144*Math.PI*2,f=1+.035*Math.sin(a*5)+.025*Math.cos(a*3);pts.push(new THREE.Vector3(Math.cos(a)*18*f*(1.01+j*.025),-.055,Math.sin(a)*14*f*(1.01+j*.025)));}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#edfff0',transparent:true,opacity:.5-j*.12}));this.scene.add(line);this.foams.push(line);}
    const env=new THREE.Group(),random=rng(this.state.seed);this.treePositions=[];
    for(let i=0;i<110;i++){
      const x=(random()-.5)*34,z=(random()-.5)*25,r=edge(x,z);
      if(r>.93||r<.2||Math.abs(x)<6&&z>-5||MYSTERIES.some(m=>distance(m,{x,z})<2.5)||NODES.some(n=>distance(n,{x,z})<1.8))continue;
      const tree=createTree(r>.7?'palm':random()>.35?'broadleaf':'palm',i+1);tree.position.set(x,height(x,z),z);tree.scale.setScalar(.75+random()*.6);env.add(tree);this.treePositions.push({x,z});
    }
    for(let i=0;i<32;i++){const a=random()*Math.PI*2,r=.85+random()*.13,x=Math.cos(a)*18*r,z=Math.sin(a)*14*r;const rock=createRock(i);rock.scale.setScalar(.25+random()*.5);rock.position.set(x,height(x,z),z);env.add(rock);}
    // Tiny flowers and ground-cover use instancing instead of hundreds of draw calls.
    const grass=new THREE.InstancedMesh(new THREE.ConeGeometry(.09,.3,3),mat('#618f48'),450),flowers=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07),mat('#f8db92'),150);let gi=0,fi=0;const dummy=new THREE.Object3D();
    for(let i=0;i<900&&gi<450;i++){const x=(random()-.5)*33,z=(random()-.5)*25;if(edge(x,z)>.79||Math.abs(x)<6&&z>-5||MYSTERIES.some(m=>distance(m,{x,z})<2))continue;dummy.position.set(x,.59,z);dummy.rotation.y=random()*6;dummy.scale.setScalar(.7+random()*.8);dummy.updateMatrix();grass.setMatrixAt(gi++,dummy.matrix);if(fi<150){dummy.position.y=.75;dummy.updateMatrix();flowers.setMatrixAt(fi++,dummy.matrix);}}
    grass.count=gi;flowers.count=fi;this.scene.add(grass,flowers);this.grass=grass;this.flowers=flowers;
    this.scenerySources=env;this.environment=mergeStatic(env);this.scene.add(this.environment);
    for(const n of NODES){let model;if(n.type==='stone')model=createRock(77);else if(n.type==='heal')model=createBuilding('garden');else model=createTree(n.type==='forage'?'fruit':'broadleaf',55);this.addEntity(n.id,'node',model,n.x,n.z);}
    for(const m of MYSTERIES)this.addEntity(m.id,'mystery',createRuin(m.type),m.x,m.z);
    this.fire=createBuilding('campfire');this.fire.position.set(0,.48,3);this.scene.add(this.fire);this.fireLight=new THREE.PointLight('#ffad55',4,9,2);this.fireLight.position.set(0,1.2,3);this.scene.add(this.fireLight);
    // Decorative offshore islets and sailboat provide a sense of place.
    for(const[x,z,scale]of [[-25,-13,.18],[23,-17,.24],[-27,16,.12]]){const island=new THREE.Mesh(terrainGeometry(scale,-.12),mat('#e4cf97'));island.position.set(x,0,z);island.receiveShadow=true;this.scene.add(island);for(let i=0;i<3;i++){const tree=createTree('palm',i+31);tree.position.set(x+(i-1)*1.2,.25,z);tree.scale.setScalar(.75);this.scene.add(tree);}}
    const boat=new THREE.Group();const hull=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),mat('#a96a42'));hull.scale.set(1.6,.3,.65);boat.add(hull);const mast=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,2.8,6),mat('#62432f'));mast.position.y=1.2;boat.add(mast);const sail=new THREE.Mesh(new THREE.ConeGeometry(1.1,2.2,3,1,true),mat('#fff0d2',{side:THREE.DoubleSide}));sail.position.set(.4,1.6,0);sail.scale.z=.05;boat.add(sail);boat.position.set(-22,0,9);boat.rotation.y=.6;this.boat=boat;this.scene.add(boat);
    for(let i=0;i<7;i++){const kind=i<4?'chicken':'turtle',animal=createAnimal(kind);const x=i<4?-4+i*1.1:6+(i-4)*2,z=i<4?5:10;animal.position.set(x,height(x,z),z);this.scene.add(animal);this.animals.push({model:animal,x,z,phase:random()*20,kind});}
    this.birds=[];for(let i=0;i<5;i++){const g=new THREE.Group(),material=mat('#f7f5df');for(const side of[-1,1]){const wing=new THREE.Mesh(new THREE.ConeGeometry(.18,.8,3),material);wing.rotation.z=side*1.15;wing.position.x=side*.23;g.add(wing);}this.scene.add(g);this.birds.push(g);}
  }
  makeParticles(){
    const n=400,positions=new Float32Array(n*3),random=rng(77);for(let i=0;i<n;i++){positions[i*3]=(random()-.5)*40;positions[i*3+1]=random()*15;positions[i*3+2]=(random()-.5)*30;}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));this.rain=new THREE.Points(geo,new THREE.PointsMaterial({color:'#e6f6ff',size:.055,transparent:true,opacity:.5}));this.scene.add(this.rain);
    const fireflies=new Float32Array(60*3);for(let i=0;i<60;i++){fireflies[i*3]=(random()-.5)*27;fireflies[i*3+1]=.8+random()*2;fireflies[i*3+2]=(random()-.5)*18;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(fireflies,3));this.fireflies=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffe69c',size:.085,transparent:true,opacity:.8}));this.scene.add(this.fireflies);
  }
  sync(){
    const s=this.state,valid=new Set([...NODES.map(n=>n.id),...MYSTERIES.map(m=>m.id)]);
    const sceneryKey=s.buildings.map(b=>b.id).join(',');if(sceneryKey!==this.sceneryKey){this.sceneryKey=sceneryKey;for(const o of this.scenerySources.children)o.visible=!s.buildings.some(b=>b.type!=='path'&&Math.hypot(b.x-o.position.x,b.z-o.position.z)<BUILDINGS[b.type].radius+1.2);this.scene.remove(this.environment);this.environment.traverse(o=>{if(o.isMesh)o.geometry.dispose();});this.environment=mergeStatic(this.scenerySources);this.scene.add(this.environment);}
    for(const b of s.buildings){valid.add(b.id);let e=this.entities.get(b.id);if(!e){let model;if(b.type==='path'){model=new THREE.Group();const stone=new THREE.Mesh(new THREE.CylinderGeometry(.3,.35,.07,7),mat('#d3cbb4'));model.add(stone);}else model=createBuilding(b.type);model.rotation.y=b.rotation;this.addEntity(b.id,'building',model,b.x,b.z);e=this.entities.get(b.id);}
      e.model.scale.y=b.progress>=1?1:.18+b.progress*.82;e.model.userData.progress=b.progress;
      if(b.progress<1&&!e.scaffold){e.scaffold=createConstructionSite(BUILDINGS[b.type].radius);e.scaffold.position.set(b.x,height(b.x,b.z),b.z);this.scene.add(e.scaffold);}if(b.progress>=1&&e.scaffold){this.scene.remove(e.scaffold);e.scaffold=null;}
    }
    for(const v of s.villagers){valid.add(v.id);let e=this.entities.get(v.id);const signature=v.color+v.skin+v.hair+v.job+(v.age<16);if(e&&e.signature!==signature){this.scene.remove(e.model);this.entities.delete(v.id);e=null;}if(!e){this.addEntity(v.id,'villager',createVillager(v),v.x,v.z);this.entities.get(v.id).signature=signature;}}
    for(const[id,e]of this.entities)if(!valid.has(id)){this.scene.remove(e.model);if(e.scaffold)this.scene.remove(e.scaffold);this.entities.delete(id);}
    if(s.pet&&!this.cat){this.cat=createAnimal('cat');this.scene.add(this.cat);this.animals.push({model:this.cat,x:2,z:4,phase:3,kind:'cat'});}
  }
  pointerMove(e){const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);if(this.ray.ray.intersectPlane(this.plane,this.groundPoint)){this.hover={x:Math.round(this.groundPoint.x*2)/2,z:Math.round(this.groundPoint.z*2)/2};if(this.buildType){this.ghost.position.set(this.hover.x,height(this.hover.x,this.hover.z),this.hover.z);this.ghost.rotation.y=this.rotation;this.buildRing.position.set(this.hover.x,height(this.hover.x,this.hover.z)+.06,this.hover.z);this.buildRing.material.color.set(placementError(this.state,this.buildType,this.hover.x,this.hover.z)?'#ed6e61':'#e7ffd0');this.ghost.visible=true;this.buildRing.visible=true;}}}
  pick(){this.ray.setFromCamera(this.pointer,this.camera);const hits=this.ray.intersectObjects([...this.entities.values()].map(e=>e.model),true);const hit=hits.find(h=>h.object.userData.entity);this.onPick(hit?.object.userData.entity||null);}
  setBuild(type){this.buildType=type;this.controls.enablePan=!type;if(this.ghost){this.scene.remove(this.ghost);this.ghost.traverse(o=>{if(o.isMesh)o.material.dispose();});this.ghost=null;}this.buildRing.visible=false;if(type){this.ghost=type==='path'?new THREE.Group():createBuilding(type);this.ghost.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.55;o.castShadow=false;}});this.ghost.visible=false;this.scene.add(this.ghost);this.buildRing.scale.setScalar(BUILDINGS[type].radius);}}
  select(selection){this.selected=selection;this.selection.visible=!!selection;}
  focus(x,z){const delta=new THREE.Vector3(x,0,z).sub(this.controls.target);this.camera.position.add(delta);this.controls.target.set(x,0,z);this.controls.update();}
  home(){this.controls.target.set(0,0,0);this.camera.position.set(27,34,32);this.camera.zoom=1;this.camera.updateProjectionMatrix();this.controls.update();}
  zoom(factor){this.camera.zoom=Math.max(.65,Math.min(3.2,this.camera.zoom*factor));this.camera.updateProjectionMatrix();}
  rotate(angle){const offset=this.camera.position.clone().sub(this.controls.target);offset.applyAxisAngle(new THREE.Vector3(0,1,0),angle);this.camera.position.copy(this.controls.target).add(offset);this.controls.update();}
  project(x,y,z){const v=new THREE.Vector3(x,y,z).project(this.camera);return{x:(v.x*.5+.5)*this.width,y:(-v.y*.5+.5)*this.height,visible:v.z<1&&v.x>-1&&v.x<1&&v.y>-1&&v.y<1};}
  resize(){this.width=this.container.clientWidth;this.height=this.container.clientHeight;const aspect=this.width/this.height,span=18;this.camera.left=-span*aspect;this.camera.right=span*aspect;this.camera.top=span;this.camera.bottom=-span;this.camera.updateProjectionMatrix();this.renderer.setSize(this.width,this.height);}
  quality(value){this.renderer.setPixelRatio(value==='low'?1:Math.min(devicePixelRatio,1.75));this.renderer.shadowMap.enabled=value!=='low';}
  render(t,dt,paused=false){
    const s=this.state;this.controls.update();const h=hour(s),night=h>=20||h<6?1:h>=18?(h-18)/2:h<8?(8-h)/2:0;
    this.sun.intensity=3.4*(1-night*.92)*(s.weather==='storm'?.45:s.weather==='rain'?.7:1);this.ambient.intensity=2.4-night*1.3;this.sun.color.set(night>.1?'#ffd4a0':'#ffe7b5');this.fill.intensity=.6+night*.2;this.ocean.material.uniforms.time.value=t;this.ocean.material.uniforms.night.value=night;
    this.scene.background.set(night>.5?'#244c61':'#69c6c5');this.fireLight.intensity=(1+night*5)*(1+Math.sin(t*9)*.06);this.fireflies.visible=night>.4;this.fireflies.material.opacity=(.5+Math.sin(t*2)*.3)*night;
    this.rain.visible=s.weather==='rain'||s.weather==='storm';if(this.rain.visible&&!s.settings.reducedMotion){const p=this.rain.geometry.attributes.position;for(let i=0;i<p.count;i++){p.array[i*3+1]-=dt*10;if(p.array[i*3+1]<0)p.array[i*3+1]=15;}p.needsUpdate=true;}
    if(!s.settings.reducedMotion){this.boat.position.y=Math.sin(t*.8)*.1;this.boat.rotation.z=Math.sin(t*.6)*.04;this.foams.forEach((f,i)=>{f.material.opacity=.23+Math.sin(t*.8-i)*.13;f.scale.setScalar(1+Math.sin(t*.4+i)*.007);});if(this.fire.userData.flame)this.fire.userData.flame.scale.y=1+Math.sin(t*11)*.12;
      this.birds.forEach((b,i)=>{const a=t*.06+i*1.4;b.position.set(Math.cos(a)*(17+i),8+Math.sin(a*3),Math.sin(a)*(11+i));b.rotation.y=-a;b.children.forEach((w,j)=>w.rotation.z=(j===0?-1:1)*(1.15+Math.sin(t*4+i)*.25));});}
    for(const v of s.villagers){const e=this.entities.get(v.id);if(!e)continue;const m=e.model,last=e.last||{x:v.x,z:v.z},moving=distance(v,last)>.0001;const a=v.path[0];if(a)m.rotation.y=Math.atan2(a.x-v.x,a.z-v.z);m.position.set(v.x,height(v.x,v.z),v.z);const phase=t*9+Number(v.id.slice(1)),walking=moving&&!paused&&!s.settings.reducedMotion,working=!paused&&!v.path.length&&v.target&&!['rest','idle','play'].includes(v.target.kind);const joints=m.userData;
      if(joints.leftLeg){joints.leftLeg.rotation.x=walking?Math.sin(phase)*.5:0;joints.rightLeg.rotation.x=walking?-Math.sin(phase)*.5:0;joints.leftArm.rotation.x=walking?-Math.sin(phase)*.5:working?-.6+Math.sin(t*5)*.35:0;joints.rightArm.rotation.x=walking?Math.sin(phase)*.5:working?-.6-Math.sin(t*5)*.35:0;}e.last={x:v.x,z:v.z};}
    if(!paused&&!s.settings.reducedMotion)for(const a of this.animals){const p=s.time*.06+a.phase;a.model.position.set(a.x+Math.sin(p)*.8,height(a.x,a.z),a.z+Math.cos(p*.7)*.7);a.model.rotation.y=Math.atan2(Math.cos(p),-Math.sin(p*.7)*.7);}
    if(this.selected){const e=this.entities.get(this.selected.id);if(e){this.selection.position.copy(e.model.position);this.selection.position.y+=.065;const size=e.kind==='villager'?.65:e.kind==='building'?BUILDINGS[s.buildings.find(b=>b.id===this.selected.id)?.type]?.radius||1:1.5;this.selection.scale.setScalar(size*(1+Math.sin(t*3)*.04));}else this.selection.visible=false;}
    for(const m of MYSTERIES){const e=this.entities.get(m.id);if(solved(s,m.id)&&!e.glow){const light=new THREE.PointLight('#aaf3c6',3,6,2);light.position.set(0,2,0);e.model.add(light);e.glow=true;}}
    this.renderer.render(this.scene,this.camera);
  }
}
