// Graba las animaciones aprobadas, sin cambiarlas, para los videos de public/video/obras.
// MOTOR=carpeta con src/ y public/ar de la rama de realidad aumentada (rama claude/nice-ride-ixmqz7).
// MOTOR=/ruta/ node scripts/grabar-animaciones.cjs puerto id desde hasta fps ancho salida  → cuadros PNG del motor aprobado, vistos de frente con un vaivén corto
const http=require('http'),fs=require('fs'),A=process.env.MOTOR,R=require('path').join(__dirname,'../');const {chromium}=require('playwright');
const [,,port,id,t0,t1,fps,W,sal]=process.argv;fs.mkdirSync(sal,{recursive:true});
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u=='/')return r.end((r.setHeader('content-type','text/html'),`<script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><canvas id=c></canvas>`));
 try{const f=u.startsWith('/node_modules')?R+u.slice(1):u.startsWith('/ar/')?A+'public'+u:A+u.slice(1);const b=fs.readFileSync(f);r.setHeader('content-type',/js$/.test(u)?'text/javascript':'image/webp');r.end(b)}catch{r.statusCode=404;r.end()}}).listen(+port,async()=>{
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('console',m=>/error/i.test(m.text())&&console.log(m.text().slice(0,500)));p.on('pageerror',e=>console.log(e.stack));
 await p.exposeFunction('guardar',(n,d)=>fs.writeFileSync(`${sal}/${String(n).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')));
 await p.goto('http://localhost:'+port);const ini=Date.now();
 const r=await p.evaluate(async({id,t0,t1,fps,W})=>{const T=await import('three'),{crearEfecto}=await import('/src/lib/magic/taller/motor.js'),{CLASSIC_PIECES}=await import('/src/config/classic-pieces.js');
  const pz=CLASSIC_PIECES.find(x=>x.id==id),im=new Image();im.src=pz.artwork;await im.decode();const asp=pz.aspect,M=1.36;// margen para lo que sale del cuadro
  const H=Math.round(W*asp/2)*2;const r=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.setClearColor(0x000000);
  const s=new T.Scene(),fov=30,cam=new T.PerspectiveCamera(fov,W/H,.01,50),D=(asp*M/2)/Math.tan(fov*Math.PI/360);
  const e=crearEfecto({piece:pz,image:im,animacion:pz.animation});s.add(e.object);e.play();let t=0;const dt=1/fps;
  while(t<t0){e.update(.05);t+=.05}
  const n=Math.round((t1-t0)*fps);for(let i=0;i<n;i++){e.update(dt);const f=i/n*Math.PI*2;cam.position.set(0,0,D);cam.lookAt(0,0,0);r.render(s,cam);await guardar(i,r.domElement.toDataURL('image/jpeg',.93))}
  return {n,W,H,dur:pz.animation.duracion}},{id,t0:+t0,t1:+t1,fps:+fps,W:+W});
 console.log(id,JSON.stringify(r),'s',(Date.now()-ini)/1000);process.exit()});
