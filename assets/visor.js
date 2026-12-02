/* Visor de la portada: cada .obra[data-modelo] muestra su modelo girando.
   Al entrar en pantalla las piezas llegan desde el explotado y se arman. */
(function(){
if(!window.THREE)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RX=a=>new THREE.Matrix4().makeRotationX(a),RY=a=>new THREE.Matrix4().makeRotationY(a);
const PL={XY:{map:(u,v)=>[u,v],rot:new THREE.Matrix4()},ZY:{map:(u,v)=>[-u,v],rot:RY(Math.PI/2)},XZ:{map:(u,v)=>[u,-v],rot:RX(-Math.PI/2)}};

function grainTex(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#e9e2d6';x.fillRect(0,0,1024,512);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<260;i++){const y=rnd()*512,a=.04+rnd()*.09,w=1+rnd()*3.2;x.strokeStyle=rnd()<.62?`rgba(120,82,45,${a*1.3})`:`rgba(255,246,228,${a*1.6})`;x.lineWidth=w;x.beginPath();x.moveTo(0,y);
    for(let px=0;px<=1024;px+=32)x.lineTo(px,y+Math.sin(px/180+i)*6*rnd()+Math.sin(px/37+i*3)*1.2);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.repeat.set(1/700,1/350);return t;}
function plyTex(e){const c=document.createElement('canvas');c.width=8;c.height=256;const x=c.getContext('2d');const n=11;
  for(let i=0;i<n;i++){x.fillStyle=i%2?'#c9b48f':'#e7d6b4';x.fillRect(0,i*256/n,8,256/n);x.fillStyle='rgba(80,60,30,.35)';x.fillRect(0,i*256/n,8,1.5);}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.repeat.set(1/50,1/e);return t;}
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;

function visor(el,M){
  const cv=el.querySelector('canvas');let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch(e){el.classList.add('nogl');return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,10,60000);
  scene.add(new THREE.HemisphereLight(0xffffff,0xd8ccb8,.8));
  const key=new THREE.DirectionalLight(0xfff1e0,1.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.radius=7;scene.add(key,key.target);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(40000,40000),new THREE.ShadowMaterial({opacity:.14}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const face=new THREE.MeshStandardMaterial({map:grainTex(),color:new THREE.Color(el.dataset.color||'#e2c79c').convertSRGBToLinear(),roughness:.72,side:THREE.DoubleSide});
  const plys={};const ply=e=>plys[e]||(plys[e]=new THREE.MeshStandardMaterial({map:plyTex(e),roughness:.85,side:THREE.DoubleSide}));
  const soft=c=>new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:.95,side:THREE.DoubleSide});
  const hidden=(M.capas||[]).filter(c=>c.oculta).map(c=>c.k);
  const root=new THREE.Group();scene.add(root);
  const parts=[],box=new THREE.Box3();
  M.piezas.filter(d=>!hidden.includes(d.capa)).forEach(d=>{const P=PL[d.plano]||PL.XY;if(!d.contorno||d.contorno.length<3)return;
    const sh=new THREE.Shape();d.contorno.forEach(([u,v],i)=>{const[a,b]=P.map(+u,+v);i?sh.lineTo(a,b):sh.moveTo(a,b);});
    (d.agujeros||[]).forEach(h=>{if(!h||h.length<3)return;const p=new THREE.Path();h.forEach(([u,v],i)=>{const[a,b]=P.map(+u,+v);i?p.lineTo(a,b):p.moveTo(a,b);});sh.holes.push(p);});
    const e=+d.e||18,geo=new THREE.ExtrudeGeometry(sh,{depth:e,bevelEnabled:false,curveSegments:8});
    const m=/espuma|coj|tela/i.test((d.material||'')+d.capa)?[soft('#9aa6a9'),soft('#8b979a')]:[face,ply(e)];
    const mesh=new THREE.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;
    const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),new THREE.LineBasicMaterial({color:0x5a4630,transparent:true,opacity:.16}));
    const g=new THREE.Group();g.matrixAutoUpdate=false;g.add(mesh,edge);root.add(g);
    const A=P.rot.clone().setPosition(new THREE.Vector3(...(d.pos||[0,0,0]).map(Number)));geo.computeBoundingBox();
    const wb=geo.boundingBox.clone().applyMatrix4(A);box.union(wb);parts.push({d,g,A,wb});});
  const C=box.getCenter(new THREE.Vector3()),R=box.getSize(new THREE.Vector3()).length()/2||600;
  // girar alrededor del centro del mueble
  root.position.set(C.x,0,C.z);
  parts.forEach(p=>{p.A=new THREE.Matrix4().makeTranslation(-C.x,0,-C.z).multiply(p.A);
    const c=p.wb.getCenter(new THREE.Vector3());const ex=p.d.exp?new THREE.Vector3(...p.d.exp.map(Number)).multiplyScalar(1.3):c.sub(C).multiplyScalar(.8);
    p.E=p.A.clone();p.E.elements[12]+=ex.x;p.E.elements[13]+=ex.y+R*.18;p.E.elements[14]+=ex.z;p.cur=p.E.clone();p.g.matrix.copy(p.E);});
  const order=parts.slice().sort((a,b)=>a.wb.min.y-b.wb.min.y);order.forEach((p,i)=>p.delay=i/Math.max(1,order.length-1)*.45);
  key.position.set(C.x+R*1.4,R*3,C.z+R*2.2);key.target.position.set(C.x,0,C.z);Object.assign(key.shadow.camera,{left:-R*3,right:R*3,top:R*3,bottom:-R*3,near:10,far:R*12});
  const dir=new THREE.Vector3(.75,.42,1).normalize(),tgt=new THREE.Vector3(C.x,box.getSize(new THREE.Vector3()).y*.5,C.z);
  function fit(){const r=cv.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);cam.aspect=r.width/r.height;cam.updateProjectionMatrix();
    const vf=THREE.MathUtils.degToRad(cam.fov),hf=2*Math.atan(Math.tan(vf/2)*cam.aspect);const dist=R*1.12/Math.sin(Math.min(vf,hf)/2);
    cam.position.copy(tgt).addScaledVector(dir,dist);cam.lookAt(tgt);}
  new ResizeObserver(fit).observe(cv);fit();
  // estado
  let t=reduce?1:0,armando=false,vis=false,yaw=-.35,yawV=reduce?0:.12,tilt=0,tiltT=0,last=performance.now();
  const _p0=new THREE.Vector3(),_p1=new THREE.Vector3(),_q0=new THREE.Quaternion(),_q1=new THREE.Quaternion(),_s=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
  function pose(k){parts.forEach(p=>{const q=ease(Math.max(0,Math.min(1,(k-p.delay)/.55)));p.E.decompose(_p0,_q0,_s);p.A.decompose(_p1,_q1,_s);_p0.lerp(_p1,q);_q0.slerp(_q1,q);p.g.matrix.compose(_p0,_q0,one);p.g.matrixWorldNeedsUpdate=true;});}
  if(reduce)pose(1);
  el.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=el.getBoundingClientRect();tiltT=((e.clientX-r.left)/r.width-.5)*.9;});
  el.addEventListener('pointerleave',()=>{tiltT=0;});
  function loop(now){if(!vis){last=now;return;}const dt=Math.min(.05,(now-last)/1000);last=now;
    if(armando&&t<1){t=Math.min(1,t+dt/2.2);pose(t);}
    yaw+=yawV*dt;tilt+=(tiltT-tilt)*Math.min(1,dt*4);root.rotation.y=yaw+tilt;
    renderer.render(scene,cam);requestAnimationFrame(loop);}
  new IntersectionObserver(es=>es.forEach(e=>{const was=vis;vis=e.isIntersecting;if(e.intersectionRatio>.35)armando=true;if(vis&&!was){last=performance.now();requestAnimationFrame(loop);}}),{threshold:[0,.35,.6]}).observe(el);
  renderer.render(scene,cam);el.classList.add('ok');
}
document.querySelectorAll('[data-modelo]').forEach(el=>{fetch(el.dataset.modelo).then(r=>r.json()).then(M=>visor(el,M)).catch(()=>el.classList.add('nogl'));});
})();
