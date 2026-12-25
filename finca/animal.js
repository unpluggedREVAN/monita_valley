import {tubes} from './articulaciones.js';
// Both meshes share the articulated gait. Proportions, markings and tails differ.
export function animalMesh(p,U,pose){
 const v=p.aboard,side=p.slot===0?-1:1;
 const heading=v?side*(Math.PI-.29):p.angle;
 const out=[],{sin,cos,PI}=Math,c=cos(heading),s=sin(heading),cat=p.cat,t=p.time;
 const cream=[1,.815,.574],ginger=[.91,.625,.365],white=[1,.973,.87],tan=[.786,.417,.161],
 pink=[.99,.55,.51],dark=[.105,.066,.063],fur=cat?cream:white,accent=cat?ginger:tan;
 const scale=U*(v?.quad?.90:cat?1.22:1.15);
 const bob=.014*sin(t*3)+.022*p.speed*Math.cos(p.phase*2)+.03*Math.sin(p.happy*8);
 let lift=0;
 const point=(x,y,z)=>{
  if(lift){const a=y-head,b=z-front;y=head+a*cos(lift)+b*sin(lift);z=front+b*cos(lift)-a*sin(lift);
   if(v){
    const yaw=side*(.77+.18*sin(t*1.24)),u=x,w=z-front;
    x=u*cos(yaw)+w*sin(yaw);z=front+w*cos(yaw)-u*sin(yaw);
   }
  }
  const X=(x*c+z*s)*scale,Y=y*scale,Z=(z*c-x*s)*scale;
  if(!v)return [X,Y,Z];
  const lateral=X+side*(v.quad?.247*U:3.52);
  const along=Z-(v.quad?.739*U:18.85);
  const above=Y+(v.quad?.868*U:11.84);
  return [0,1,2].map(i=>pose.right[i]*lateral+pose.up[i]*above+pose.forward[i]*along+(i===1?pose.height-v.height:0));
 };
 function tri(a,b,d,col){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
  const light=.84+.29*(-.58*X+.76*Y+.25*Z)/(Math.hypot(X,Y,Z)||1);
  for(const q of [a,b,d])out.push(q[0],q[1],q[2],col[0]*light,col[1]*light,col[2]*light);
 }
 const tube=tubes(point,tri);
 function oval(x,y,z,a,b,d,col,n=8){
  let prev;
  for(let j=0;j<=5;j++){
   const row=[],lat=PI*(j/5-.5);
   for(let i=0;i<n;i++){
    const ang=i*2*PI/n;
    row.push(point(x+a*sin(ang)*cos(lat),y+b*sin(lat),z+d*cos(ang)*cos(lat)));
   }
   if(prev)for(let i=0;i<n;i++){
    const k=(i+1)%n;
    if(j>1)tri(prev[i],prev[k],row[k],col);
    if(j<5)tri(prev[i],row[k],row[i],col);
   }
   prev=row;
  }
 }
 const back=v?(cat?.149:.119)+bob*.25:.267+bob;
 const head=v?(cat?.284:.26)+bob*.58:(cat?.438:.47)+bob,front=v?.169:.246;
 oval(0,back,-.026,cat?.179:.122,cat?.178:.139,.313,fur,10);
 if(!cat){
  oval(-.033,back+.057,-.147,.103,.096,.142,tan);
  oval(.072,back+.041,.024,.062,.093,.09,tan);
 }
 for(const side of [-1,1])for(const end of [-1,1]){
  if(v){
   const x=side*(cat?.084:.068),z=end>0?.236:-.117;
   tube([x,.049,z-.063],[x,.052,z],.038,.039,fur,6);
   oval(x,.044,z,cat?.053:.042,.041,.061,fur,6);
   continue;
  }
  const phase=p.phase+(side===end?0:PI),z=end*.166-.021,x=side*(cat?.094:.074);
  const ankle=z+.085*p.speed*sin(phase),y=.046+.063*p.speed*Math.max(0,cos(phase));
  tube([x,y,ankle],[x,back,z],cat?.045:.03,cat?.071:.048,fur,6);
  oval(x,y,ankle+.016,cat?.055:.039,.041,.066,fur,6);
 }
 let tail=[0,back,-.235];
 for(let j=1;j<=8;j++){
  const f=j/8,a=f*(cat?1.67:3.63),wag=sin(t*(p.happy?14:cat?2:6))*.17*f;
  const tip=v?[side*.165*sin(f*1.84),.091+.015*sin(t*2+f),-.219+.255*f]:[wag,back+(cat?.279:.16)*(1-cos(a)),-.235-(cat?.33:.163)*sin(a)];
  const R=k=>v?(cat?.056:.019):cat?.049+.043*sin(k*PI):.026-.012*k;
  tube(tail,tip,R(f-.125),R(f),cat&&j<7?ginger:fur,7);tail=tip;
 }
 oval(0,back+.057,.163,cat?.192:.119,.183,.133,fur);
 lift=v?.055+.055*sin(t*1.8):p.looking?.48:.16;
 if(cat)for(let j=0;j<11;j++){
  const a=j*2*PI/11;
  tube([.089*cos(a),head+.081*sin(a),front-.043],[.216*cos(a),head+.185*sin(a)-.041,front-.066],.067,.008,j%3?cream:ginger,5);
 }
 oval(0,head,front,cat?.181:.153,cat?.168:.15,.145,cat?cream:tan,10);
 if(!cat)oval(0,head+.026,front+.108,.044,.106,.041,white);
 for(const side of [-1,1]){
  const tip=[side*(cat?.155:.216),head+(cat?.206:.218)+.016*sin(t*4+side),front-.022];
  tube([side*.106,head+.069,front],tip,.082,.008,accent,5);
  tri(point(side*.066,head+.083,front+.072),point(side*.153,head+.07,front+.063),point(tip[0]*.94,tip[1]-.03,front+.013),pink);
  const x=side*.067,eye=head+.031;
  oval(x,eye,front+.128,.037,.042,.023,cat?[.82,.59,.187]:dark);
  oval(x,eye,front+.146,cat?.019:.03,.031,.015,dark,7);
  oval(x-.009,eye+.017,front+.16,.009,.009,.007,white,5);
  oval(side*.032,head-.028,front+.144,.055,.044,cat?.031:.06,cat?[1,.901,.72]:white);
  if(cat)for(let j=0;j<3;j++)tube([side*.055,head-.028,front+.168],[side*.214,head-.069+.03*j,front+.171],.004,.001,white,3);
 }
 oval(0,head-.012,front+(cat?.178:.206),cat?.024:.035,.022,.02,cat?pink:dark);
 if(!cat)oval(0,head-.075,front+.165,.023,.03,.016,pink);
 return new Float32Array(out);
}
