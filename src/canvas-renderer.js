import * as THREE from 'three';

// Browser compatibility renderer: the same original geometry, camera, raycasting,
// and simulation rendered with Canvas2D when a WebGL context is unavailable.
// Flat lighting and sorted triangles deliberately trade shadows for compatibility.
export class CanvasRenderer {
  constructor(){this.domElement=document.createElement('canvas');this.context=this.domElement.getContext('2d',{alpha:false});this.shadowMap={enabled:false};this.outputColorSpace=null;this.toneMapping=null;this.toneMappingExposure=1;this.pixelRatio=1;this.cache=new WeakMap();this.last=0;this.isCompatibilityRenderer=true;}
  setPixelRatio(n){this.pixelRatio=Math.min(n,1.25);if(this.width)this.setSize(this.width,this.height);}
  setSize(w,h){this.width=w;this.height=h;this.domElement.width=Math.round(w*this.pixelRatio);this.domElement.height=Math.round(h*this.pixelRatio);this.domElement.style.width=w+'px';this.domElement.style.height=h+'px';}
  dispose(){}
  render(scene,camera){
    const now=performance.now();if(now-this.last<65)return;this.last=now;
    const ctx=this.context,w=this.width,h=this.height,pr=this.pixelRatio;ctx.setTransform(pr,0,0,pr,0,0);ctx.fillStyle='#63bdbd';ctx.fillRect(0,0,w,h);
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),triangles=[],lines=[],points=[];
    const sun=scene.children.find(o=>o.isDirectionalLight),sunDir=new THREE.Vector3(-16,32,14).normalize(),night=sun?Math.max(0,1-sun.intensity/3.4):0;
    ctx.fillStyle=night>.65?'#315c6c':'#67c3c2';ctx.fillRect(0,0,w,h);
    const matrix=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3(),pa=new THREE.Vector3(),pb=new THREE.Vector3(),pc=new THREE.Vector3(),normal=new THREE.Vector3();
    const colorCSS=(r,g,b,shade,opacity=1)=>{const channel=x=>Math.round(Math.min(255,Math.max(0,(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055)*255)));return `rgba(${channel(r*shade)},${channel(g*shade)},${channel(b*shade)},${opacity})`;};
    scene.traverseVisible(o=>{
      if(o.isMesh&&o.material?.isShaderMaterial)return;
      if(o.isPoints){if(o===scene.userData?.skipPoints)return;const a=o.geometry.attributes.position;matrix.multiplyMatrices(vp,o.matrixWorld);for(let i=0;i<a.count;i+=2){pa.fromBufferAttribute(a,i).applyMatrix4(matrix);if(Math.abs(pa.x)>1||Math.abs(pa.y)>1)continue;points.push({x:(pa.x+1)*w/2,y:(1-pa.y)*h/2,c:o.material.color?.getStyle()||'#fff3bc',size:o.material.size*w/35,opacity:o.material.opacity});}return;}
      if(o.isLine){const a=o.geometry.attributes.position;matrix.multiplyMatrices(vp,o.matrixWorld);const ps=[];for(let i=0;i<a.count;i++){pa.fromBufferAttribute(a,i).applyMatrix4(matrix);ps.push([(pa.x+1)*w/2,(1-pa.y)*h/2]);}lines.push({ps,c:o.material.color?.getStyle()||'#fff',opacity:o.material.opacity});return;}
      if(!o.isMesh||Array.isArray(o.material))return;
      const geom=o.geometry,material=o.material,pos=geom.attributes.position;if(!pos)return;
      const renderOne=world=>{
        matrix.multiplyMatrices(vp,world);normalMatrix.getNormalMatrix(world);const index=geom.index?.array,count=index?index.length:pos.count,colors=geom.attributes.color,base=material.color||new THREE.Color('#d2ccad');
        // Project vertices once per mesh instead of once for every triangle.
        const projected=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++){pa.fromBufferAttribute(pos,i).applyMatrix4(matrix);projected[i*3]=(pa.x+1)*w/2;projected[i*3+1]=(1-pa.y)*h/2;projected[i*3+2]=pa.z;}
        for(let i=0;i<count;i+=3){
          const ia=index?index[i]:i,ib=index?index[i+1]:i+1,ic=index?index[i+2]:i+2,a=ia*3,b=ib*3,c=ic*3;
          const ax=projected[a],ay=projected[a+1],bx=projected[b],by=projected[b+1],cx=projected[c],cy=projected[c+1],area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
          if(material.side!==THREE.DoubleSide&&area>=0)continue;if(Math.abs(area)<.1)continue;
          if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>w||Math.max(ay,by,cy)<0||Math.min(ay,by,cy)>h)continue;
          pa.fromBufferAttribute(pos,ia);pb.fromBufferAttribute(pos,ib);pc.fromBufferAttribute(pos,ic);normal.subVectors(pb,pa).cross(pc.sub(pa)).normalize().applyMatrix3(normalMatrix).normalize();
          const light=material.isMeshBasicMaterial?1:(.7+Math.max(0,normal.dot(sunDir))*.3)*(1-night*.42);
          let r=base.r,g=base.g,bb=base.b;if(material.vertexColors&&colors){r=(colors.getX(ia)+colors.getX(ib)+colors.getX(ic))/3;g=(colors.getY(ia)+colors.getY(ib)+colors.getY(ic))/3;bb=(colors.getZ(ia)+colors.getZ(ib)+colors.getZ(ic))/3;}
          const em=material.emissive;if(em){r+=em.r*.4;g+=em.g*.4;bb+=em.b*.4;}
          triangles.push({ax,ay,bx,by,cx,cy,z:(projected[a+2]+projected[b+2]+projected[c+2])/3,color:colorCSS(r,g,bb,light,material.opacity)});
        }
      };
      if(o.isInstancedMesh){const instance=new THREE.Matrix4(),wm=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,instance);wm.multiplyMatrices(o.matrixWorld,instance);renderOne(wm);}}
      else renderOne(o.matrixWorld);
    });
    for(const l of lines){ctx.globalAlpha=l.opacity||.3;ctx.strokeStyle=l.c;ctx.lineWidth=1;ctx.beginPath();l.ps.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}ctx.globalAlpha=1;
    triangles.sort((a,b)=>b.z-a.z);for(const t of triangles){ctx.fillStyle=t.color;ctx.beginPath();ctx.moveTo(t.ax,t.ay);ctx.lineTo(t.bx,t.by);ctx.lineTo(t.cx,t.cy);ctx.closePath();ctx.fill();}
    for(const p of points){ctx.globalAlpha=p.opacity;ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,Math.max(1,p.size),Math.max(1,p.size));}ctx.globalAlpha=1;
  }
}
