// Original parametric trophy sculptures. Depth-buffered normals and studio reflections.
const PI=Math.PI, {sin,cos,pow,sqrt,abs,max,min}=Math, TAU=2*PI;
const cut=matchMedia('(prefers-reduced-motion: reduce)');
const canvas=document.querySelector('#art'), cx=canvas.getContext('2d');
const fabric=document.querySelector('#silk'), fabricCtx=fabric.getContext('2d');
let mx=0,my=0,mouseX=0,mouseY=0,progress=0,motion=true,last=-100,clock=0;
addEventListener('pointermove',e=>{mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5})
const unit=([x,y,z])=>{let f=1/Math.hypot(x,y,z);return [x*f,y*f,z*f]};
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub(a,b){return a.map((x,i)=>x-b[i])}
// Gold cup: turned brass shell, swept handles, enamel foot, engraved wordmark.
let goldMap,wordMap,yearMap;
function engraving(text,font,width){
 const c=document.createElement('canvas');c.width=640;c.height=180;
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.textAlign='center';ctx.font=font;
 ctx.translate(320,0);ctx.scale(width/ctx.measureText(text).width,1);
 ctx.fillText(text,0,128);
 return ctx.getImageData(0,0,c.width,c.height).data
}
function goldStudio(){
 // Studio softboxes are sampled in normal space, independently of the geometry.
 const map=new Uint8ClampedArray(512*512*4);
 const ramp=[[42,14,23],[100,42,10],[167,77,9],[206,121,15],[242,169,39],[255,203,76],[255,226,138],[255,242,188],[255,255,243]];
 const strip=(x,w)=>1/(1+(x/w)**4);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  let a=(x-255.5)/255.5,b=(y-255.5)/255.5;
  const z=sqrt(max(0,1-a*a-b*b)),X=2*a*z,Y=2*b*z,Z=2*z*z-1;
  const u=a-.08*b+.054*Y*Y,v=Y+.09*X-.09*Z;
  let val=.36-.20*b+.054*cos(13*u)+.13*cos(5*u+.36);
  val+=.57*strip(u+.54,.119)+.38*strip(u-.32,.133)+.54*strip(u-.79,.075);
  val+=.3*strip(u+.32,.023)+.38*strip(u-.61,.021);
  val-=.36*strip(u+.115,.076)+.28*strip(u-.505,.049)+.28*strip(u+.8,.052);
  val=val*(1-.75*strip(v-.52,.16))+.17*strip(v-.75,.1);
  val+=.33*strip(v+.58,.17)+.46*strip(v+.21,.024)+.4*strip(v-.32,.035);
  val+=.5*strip(z,.16);
  const l=min(7.999,max(.01,val*8)),p=Math.floor(l),i=(y*512+x)*4;
  const cool=strip(u-.91,.038),warm=strip(u+.905,.05);
  for(let j=0;j<3;j++)map[i+j]=ramp[p][j]+(ramp[p+1][j]-ramp[p][j])*(l-p)+(j===2?cool*110+warm*68:j===1?cool*47:0);
  map[i+3]=255
 }
 return map
}
function trophy(){
 vertices=[];faces=[];
 if(!goldMap){
  goldMap=goldStudio();
  wordMap=engraving('C:gnature','bold 133px Georgia,serif',610);
  yearMap=engraving('2 0 2 6','bold 127px Georgia,serif',580)
 }
 function strip(prev,now,count){
  for(let i=0;i<count;i++){
   let j=(i+1)%count;faces.push(prev+i,now+i,now+j,prev+i,now+j,prev+j)
  }
 }
 // Each [radius, height] cross-section is revolved about the vertical axis.
 function lathe(path,material=0,N=104){
  let base=vertices.length;
  path.forEach(([r,y],j)=>{
   let lo=path[max(0,j-1)],hi=path[min(path.length-1,j+1)];
   let dr=hi[0]-lo[0],dy=hi[1]-lo[1],d=Math.hypot(dr,dy);
   for(let i=0;i<N;i++){
    const u=TAU*i/N,x=sin(u),z=cos(u);
    vertices.push([x*r,y,z*r,x*dy/d,-dr/d,z*dy/d,0,0,0,0,0,0,material])
   }
   if(j)strip(base+(j-1)*N,base+j*N,N)
  })
 }
 function bead(r,y,w){
  let path=[];for(let j=0;j<=10;j++)path.push([r+w*cos(j*TAU/10),y+w*sin(j*TAU/10)]);
  lathe(path)
 }
 // Hollow, rolled rim, mirrored inner bowl.
 lathe([[0,-.04],[.18,-.11],[.316,-.21],[.391,-.37],[.424,-.55],[.453,-.708],[.46,-.778],[.477,-.805],[.49,-.811]],1);
 lathe([[.48,-.804],[.486,-.814],[.502,-.817],[.516,-.81],[.521,-.797],[.52,-.78],[.506,-.769],[.495,-.768],[.488,-.762],
 [.484,-.743],[.476,-.695],[.461,-.57],[.447,-.46],[.423,-.337],[.399,-.26],[.371,-.197],[.333,-.14],[.283,-.088],[.215,-.045],[.158,-.019],[.137,.003],[.127,.043],[.079,.056],[0,.056]],2);
 bead(.476,-.682,.008);bead(.473,-.659,.004);bead(.403,-.26,.006);
 lathe([[.09,-.008],[.161,.005],[.18,.02],[.176,.039],[.146,.06],[.118,.066],[.117,.085],[.108,.105],[.085,.14],[.073,.206],[.075,.294],[.09,.37],[.126,.423],[.175,.465],[.218,.482],[.224,.506],[.237,.527],[.27,.54],[.28,.558],[.28,.571],[0,.571]]);
 bead(.131,.072,.015);bead(.224,.503,.012);
 lathe([[0,.557],[.267,.557],[.30,.57],[.312,.59],[.329,.766],[.332,.783],[.345,.79],[.348,.82],[0,.82]],3);
 bead(.303,.584,.01);bead(.328,.76,.007);
 lathe([[0,.77],[.324,.77],[.346,.78],[.356,.795],[.36,.827],[.351,.85],[.34,.855],[0,.855]]);
 // Looped handles, with curling ends and a broad polished outer edge.
 const path=[[.435,-.577],[.52,-.596],[.565,-.699],[.669,-.736],[.761,-.683],[.784,-.565],[.731,-.426],[.631,-.318],[.489,-.224],[.369,-.161],[.285,-.14]];
 function curve(t){
  let i=min(path.length-2,max(0,Math.floor(t))),q=t-i;
  let a=path[max(i-1,0)],b=path[i],c=path[i+1],d=path[min(path.length-1,i+2)];
  return b.map((v,j)=>v+.5*q*(c[j]-a[j]+q*(2*a[j]-5*v+4*c[j]-d[j]+q*(-a[j]+3*v-3*c[j]+d[j]))))
 }
 for(let sign of [-1,1]){
  let base=vertices.length;
  for(let j=0;j<=80;j++){
   let t=j/8,[x,y]=curve(t),[dx,dy]=unit([...sub(curve(t+.001),curve(t-.001)),0]);
   let r=.039+.009*cos(t*.56-.7);
   for(let i=0;i<24;i++){
    let a=i*TAU/24,h=cos(a),g=sin(a);
    let n=unit([sign*h*dy,-h*dx,g*.73]);
    vertices.push([sign*(x+r*dy*h),y-r*dx*h,r*1.36*g,...n,0,0,0,0,0,0,0])
   }
   if(j)strip(base+24*(j-1),base+24*j,24)
  }
 }
}
function meshPoint(u,v){
 const d=.5+.5*cos(4*u),r=.39+.535*pow(d,3.2),a=u+.105*sin(v);
 const p=r*(.67+.33*cos(v)),z=.167*sin(v)*(.94-.19*cos(4*u))+.055*sin(2*u);
 return [p*cos(a),p*sin(a),z];
}
let vertices=[],faces=[],side,zbuf,frameData;
function makeMesh(rose){
 if(!rose)return trophy();
 const U=184,V=56;
 vertices=[];faces=[];
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){
  let u=TAU*i/U,v=TAU*j/V;
  let P=meshPoint(u,v,rose),N=unit(cross(sub(meshPoint(u+.001,v,rose),P),sub(meshPoint(u,v+.001,rose),P)));
  vertices.push([...P,...N,0,0,0,0,0,0]);
  let a=i*V+j,b=(i+1)%U*V+j,c=(i+1)%U*V+(j+1)%V,d=i*V+(j+1)%V;
  faces.push(a,b,c,a,c,d)
 }
}
function renderObject(time,rose){
 const s=side, data=frameData.data;
 zbuf.fill(-999);data.fill(0);
 const ax=rose?.24*sin(time*.71)+my*.6+progress*1.1+.05:-.305+.05*sin(time*.83)+my*.17+progress*.23;
 const ay=rose?.47*sin(time*.68+.4)+mx*.97+progress*3.9:.32*sin(time*.78-.26)+mx*.38+progress*TAU;
 const az=rose?-.21+.16*sin(time*.39)+progress*1.55:.145+.048*sin(time*.84)+mx*.06-progress*.17;
 const hover=rose?0:sin(time*1.38)*s*.014,shift=.10*sin(time*.9)+.5*mx;
 let A=cos(ax),B=sin(ax),C=cos(ay),D=sin(ay),E=cos(az),F=sin(az);
 for(let p of vertices){
  for(let i=0;i<6;i+=3){
   let x=p[i]*C+p[i+2]*D,z=p[i+2]*C-p[i]*D,y=p[i+1]*A-z*B;
   z=p[i+1]*B+z*A;
   let scale=i?1:s*.51/(1-(rose?.22:.095)*z);
   p[i+6]=(x*E-y*F)*scale+(i?0:s/2);p[i+7]=(x*F+y*E)*scale+(i?0:s/2+hover);p[i+8]=z;
  }
 }
 for(let n=0;n<faces.length;n+=3){
  let a=vertices[faces[n]],b=vertices[faces[n+1]],c=vertices[faces[n+2]],ax=a[6],ay=a[7],bx=b[6],by=b[7],cx=c[6],cy=c[7];
  let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(det)<.0001)continue;
  let l=max(0,Math.ceil(min(ax,bx,cx))),r=min(s-1,max(ax,bx,cx)),top=max(0,Math.ceil(min(ay,by,cy))),bot=min(s-1,max(ay,by,cy));
  let dx=(by-cy)/det,dy=(cy-ay)/det;
  for(let y=top;y<=bot;y++){
   let i=(l-cx)*dx+(cx-bx)*(y-cy)/det,j=(l-cx)*dy+(ax-cx)*(y-cy)/det;
   for(let x=l;x<=r;x++,i+=dx,j+=dy){
    let k=1-i-j;if(i<-.00001||j<-.00001||k<-.00001)continue;
    let id=y*s+x,z=a[8]*i+b[8]*j+c[8]*k;if(z<zbuf[id])continue;
    zbuf[id]=z;
    let nx=a[9]*i+b[9]*j+c[9]*k,ny=a[10]*i+b[10]*j+c[10]*k,nz=a[11]*i+b[11]*j+c[11]*k;
    if(!rose){
     let sign=nz<0?-1:1;
     let px=min(511,max(0,(256+255*sign*nx+shift*122*nz*nz)|0)),py=min(511,max(0,(256+255*sign*ny)|0));
     let m=(py*512+px)*4;
     let R=goldMap[m],G=goldMap[m+1],L=goldMap[m+2],mat=a[12];
     if(mat===1){
      let fade=.28+.60*min(1,max(0,(-(i*a[1]+j*b[1]+k*c[1])-.56)*4.2));
      R*=fade;G*=fade*.83;L*=fade*.74
     }
     if(mat===3||mat===2){
      let U=a[0]*i+b[0]*j+c[0]*k,V=a[1]*i+b[1]*j+c[1]*k;
      let u=(320+U*(mat===2?1030:1800))|0,v=(90+(V+(mat===2?.464:-.673))*(mat===2?1160:1670))|0;
      let ink=0;
      if(u>=0&&u<640&&v>=0&&v<180&&a[2]>.15)ink=(mat===2?wordMap:yearMap)[(v*640+u)*4+3]/255;
      if(mat===3){
       const f=G/255;
       R=(22+f*f*52)*(1-ink)+255*ink;G=(9+f*f*26)*(1-ink)+220*ink;L=(38+f*f*80)*(1-ink)+139*ink
      }else if(a[2]>.15&&u>=0&&u<640&&v>=3&&v<180){
       const bevel=max(0,wordMap[((v-3)*640+u)*4+3]/255-ink);
       R=R*(1-ink*.86)+bevel*102;G=G*(1-ink*.91)+bevel*85;L=L*(1-ink*.65)+bevel*61
      }
     }
     id*=4;data[id]=R;data[id+1]=G;data[id+2]=L;data[id+3]=255;
     continue
    }
    let f=2*nz/(nx*nx+ny*ny+nz*nz),X=nx*f,Y=ny*f,Z=nz*f-1;
    let h=Y+.23*X+.16*Z+.12*X*X,band=abs(h+.32),glow=abs(X*.84+Z*.55-.37);
    let light=.52-.34*Y+.16*X+.1*z;
    if(h>-.17&&h<.24) light*=.13+.62*(h+.17);
    if(h>.58) light=.18+.68*(h-.58)*2.25;
    light+=max(0,1-band*8)*.56+max(0,1-glow*6)*.49+max(0,1-abs(h-.26)*68)*.98+max(0,1-abs(X+.77)*17)*.6;
    light+=.49*pow(1-abs(nz),3);
    let v=light*228;
    id*=4;
    data[id]=66+v*1.1;data[id+1]=17+v*.96;data[id+2]=18+v*.85+max(0,light-.76)*79;
    data[id+3]=255
   }
  }
 }
 cx.putImageData(frameData,0,0)
 if(theme===2){
  cx.save();
  for(let i=0;i<86;i++){
   let [a,b,r,k]=motes[i],x=s*a,y=s*((b+1-time*.015*k%1)%1);
   if(zbuf[(y|0)*s+(x|0)]>-100)continue;
   cx.globalAlpha=(.47+.35*cos(time*1.2+k*50))*r;
   cx.beginPath();cx.arc(x,y,(.7+1.8*r*r)*s/550,0,TAU);cx.fillStyle=i%3?'#fff4c9':'#bdf3ff';cx.fill()
  }
  cx.restore()
 }
}
let seed=81;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const motes=Array.from({length:490},()=>[rand(),rand(),rand(),rand()]);
function silk(t){
 const cx=fabricCtx,w=fabric.width,h=fabric.height;
 cx.clearRect(0,0,w,h);cx.save();cx.scale(w/1500,h/900);
 cx.translate(750,450);cx.scale(1+progress*.68,1+progress*.68);cx.translate(-750+mx*38,-450+my*27);
 cx.globalCompositeOperation='lighter';
 for(let layer=0;layer<4;layer++){
  cx.save();if(layer%2){cx.translate(1500,900);cx.rotate(PI)}
  let u=t*.42+layer*1.52,turn=sin(u)*57,sh=cos(u)*56;
  if(layer>=2){cx.translate(-99,114);cx.scale(1.11,.92)}
  let grad=cx.createLinearGradient(0,0,960,604);
  for(let [p,c] of [[0,'#281e0d'],[.13,'#ffdf98'],[.25,'#8e5426'],[.36,'#452308'],[.48,'#ffe7b3'],[.56,'#b47b35'],[.67,'#6d390f'],[.82,'#fed48a'],[1,'#492404']])grad.addColorStop(p,c);
  cx.strokeStyle=grad;
  for(let i=0;i<164;i++){
   let q=i/163;
   cx.beginPath();cx.moveTo(-125,100+q*625+turn);
   cx.bezierCurveTo(205+turn,202+q*452,72+q*147,725+sh-q*310,346+q*120,786+sh-q*87);
   cx.bezierCurveTo(570+q*230,849+sh+q*99,725+turn+q*379,585+q*480,1370,1030+turn-q*85);
   cx.globalAlpha=(.04+.23*pow(.5+.5*sin(q*13+u),3)+.43*pow(q,11))*(layer>=2?.6:1);
   cx.lineWidth=i%17===0?1.7:.84;cx.stroke()
  }
  cx.restore()
 }
 for(let [a,b,r,k] of motes){
  let x=a*1540-20+sin(t*.29+k*18)*24,y=((b*930-t*(2+8*k))%930+930)%930-15;
  cx.globalAlpha=(.52+.45*sin(k*62+t*.85))*(abs(x-750)<385&&y>217&&y<675?.25:1);
  cx.fillStyle='#ffe0a3';let size=.4+r*r*1.18;cx.beginPath();cx.arc(x,y,size,0,TAU);cx.fill();
 }
 cx.restore()
}
function resizeArt(){
 const size=theme!==1?min(900,Math.ceil(canvas.clientWidth*(canvas.clientWidth<440?1.85:1.36))):min(700,Math.ceil(canvas.clientWidth*min(1.5,devicePixelRatio)));
 side=max(280,size);canvas.width=canvas.height=side;zbuf=new Float32Array(side*side);frameData=cx.createImageData(side,side)
 last=-100;
}
function setupArt(){makeMesh(theme===1);resizeArt();clock=0;paint(0)}
function paint(t){if(theme===0)silk(t);renderObject(t,theme===1)}
function tick(now){
 requestAnimationFrame(tick);
 if(document.hidden||stage!=='home'||scrollY>innerHeight*1.26||!motion||cut.matches||now-last<33)return;
 clock+=min(55,now-last)/1000;last=now;mx+=(mouseX-mx)*.09;my+=(mouseY-my)*.09;
 progress+=((min(1,scrollY/innerHeight))-progress)*.16;
 paint(clock)
}
addEventListener('resize',()=>{resizeArt();paint(clock)});
requestAnimationFrame(tick);
