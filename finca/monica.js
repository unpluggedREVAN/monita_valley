import {tubes,hinge,mix3} from './articulaciones.js';
// Articulated low-poly character. All dimensions in metres, +Z faces forward.
export function monicaMesh(m,U,surfaceAt){
 const out=[],{sin,cos,PI}=Math,s=sin(m.angle),c=cos(m.angle);
 const dad=m.role==='papa',mom=m.role==='mama',gran=m.role==='abuela';
 U*=m.size||1;
 const skin=dad?[.64,.378,.225]:[.96,.69,.49],hair=dad?[.122,.094,.077]:[.21,.112,.088],lock=[.28,.155,.107],cap=[.16,.15,.21],
 shirt=dad?[.22,.51,.46]:mom?[1,.52,.69]:gran?[.66,.52,.8]:[.96,.96,.89],
 trim=dad?[.13,.34,.31]:mom?[.89,.37,.56]:gran?[.51,.34,.62]:[.5,.81,.82],
 jean=dad?[.42,.36,.24]:mom?[.17,.31,.49]:gran?[.24,.225,.34]:[.19,.25,.36],boot=gran?[.39,.208,.148]:[.12,.205,.2],sole=[.093,.113,.136];
 function point(x,y,z){if(m.ride)return m.ride.point(x,y,z-.11);return [(x*c+z*s)*U,y*U,(z*c-x*s)*U]}
 function tri(a,b,d,col){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  const light=.78+.31*(-.62*x+.77*y+.2*z)/(Math.hypot(x,y,z)||1);
  for(const v of [a,b,d])out.push(...v,col[0]*light,col[1]*light,col[2]*light);
 }
 // Elliptic profiles from bottom to top, with per-ring offsets.
 function form(col,rings,n=9){
  let prev;
  for(const [x,y,z,w,d] of rings){
   const row=[];
   for(let i=0;i<n;i++){const a=2*PI*i/n;row.push(point(x+w*sin(a),y,z+d*cos(a)))}
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    tri(prev[i],prev[j],row[j],col);tri(prev[i],row[j],row[i],col);
   }else for(let i=2;i<n;i++)tri(row[0],row[i],row[i-1],col);
   prev=row;
  }
  for(let i=2;i<n;i++)tri(prev[0],prev[i-1],prev[i],col);
 }
 const tube=tubes(point,tri);
 const stroke=m.stroke||0,ride=m.ride,run=m.stride,air=m.air,t=m.phase,breath=sin(m.time*2.8)*.009;
 const dip=m.jump?Math.max(0,1-Math.abs(m.jump.t-.1)*10):m.land;
 const L=.38;
 let waist=ride?.958:.855-.038*run*sin(t)**2-.105*dip-.055*air-.29*stroke;
 const tilt=ride?.15:.065*run+.123*air+.07*dip+.26*stroke;
 const sway=ride?.064*ride.turn:.026*run*sin(t);
 const legs=[];
 for(const side of [-1,1]){
  const x=side*(.103+.018*(1-run)),swing=side*sin(t)*run;
  let foot;
  if(ride)foot=[side*.344,.435,.215];
  else if(m.jump){
   const a=.43*dip+air*(side===1?1.24:.65),b=a-.12-.86*dip-air*1.39;
   foot=[x,Math.max(.105,waist-L*(cos(a)+cos(b))),L*(sin(a)+sin(b))];
  }else{
   const ground=z=>(surfaceAt(m.x+(x*c+z*s)*U,m.z+(z*c-x*s)*U).height-m.height)/U;
   const slope=(ground(.27)-ground(-.27))/.54;
   const z=(.30*swing+.043*side*(1-run))/Math.hypot(1,slope*1.6);
   const y=.105+ground(z)+.205*run*Math.max(0,side*cos(t));
   waist=Math.min(waist,y+Math.sqrt(4*L*L-z*z)-.006);
   foot=[x,y,z];
  }
  legs.push({side,x,foot,swing});
 }
 const top=waist+.505+breath-.083*stroke,head=top+.195+.012*(m.talk||0)*sin(m.time*8);
 for(const {side,x,foot,swing} of legs){
  const hip=[x,waist,0],knee=hinge(hip,foot,ride?[side*.44,0,1]:[0,0,1],L);
  if(m.inspect)m.inspect(hip,knee,foot);
  const thigh=k=>mix3(hip,knee,k),leg=k=>mix3(foot,knee,k);
  if(m.role){
   tube(hip,thigh(1.04),.12,.094,jean,10);
   tube(leg(1.06),leg(gran?.04:.66),.094,.087,jean,10);
   if(!gran){
    tube(foot,leg(.73),.081,.098,boot);
    tube(leg(.72),leg(.81),.102,.103,[.19,.29,.25]);
   }
  }else{
  tube(hip,thigh(.44),.114,.107,jean,10);
  tube(thigh(.425),thigh(.505),.11,.107,[.35,.43,.55],10);
  tube(thigh(.48),knee,.089,.072,skin);
  tube(knee,leg(.68),.072,.067,skin);
  form(skin,[[knee[0],knee[1]-.066,knee[2],.029,.03],[...knee,.072,.073],[knee[0],knee[1]+.056,knee[2],.04,.04]]);
  tube(foot,leg(.28),.076,.074,boot);
  tube(leg(.26),leg(.755),.074,.091,boot);
  tube(leg(.74),leg(.818),.094,.095,[.25,.38,.33]);
  }
  const [fx,ay,az]=foot;
  form(boot,[[fx,ay-.078,az+.058,.092,.155],[fx,ay-.015,az+.063,.091,.149],[fx,ay+.043,az,.078,.077]]);
  form(sole,[[fx,ay-.104,az+.055,.095,.16],[fx,ay-.069,az+.055,.095,.16]]);
  const shoulder=[side*(dad?.213:mom?.193:.177)+sway,top-.038,tilt];
  let elbow,hand;
  if(ride){
   hand=ride.grips[side===1?1:0];
   elbow=hinge(shoulder,hand,[side*.62,-1,-.24],.285);
  }else{
   const a=-.69*swing-.11-.3*run+.14*air,b=a+.25+.95*run+.83*air;
   const limb=(p,angle,out,len)=>[p[0]+side*len*sin(out),p[1]-len*cos(angle)*cos(out),p[2]+len*sin(angle)*cos(out)];
   elbow=limb(shoulder,a,.273+.63*air,.265);
   hand=limb(elbow,b,.047+.56*air,.26);
  }
  if(stroke&&side===1){
   hand=mix3(hand,[.06,.51+.052*sin(m.time*13),.584],stroke);
   elbow=hinge(shoulder,hand,[1,-.5,-.25],.282);
  }
  if(m.talk&&side===1){
   hand=mix3(hand,[.36,top-.19+.055*sin(6*m.time),.32],m.talk);
   elbow=hinge(shoulder,hand,[1,-1,0],.266);
  }
  const wrist=mix3(elbow,hand,.85);
  tube(shoulder,elbow,.067,.049,skin);
  tube(mix3(shoulder,elbow,.96),wrist,.051,.034,skin);
  tube(wrist,hand,.035,.046,skin);
  tube(hand,mix3(elbow,hand,1.18),.046,.026,skin);
  tube(mix3(shoulder,elbow,-.08),mix3(shoulder,elbow,dad?.55:m.role?.68:.46),m.role?.093:.075,m.role?.094:.083,shirt);
  if(dad){
   const sleeve=[.077,.115,.167];
   tube(mix3(shoulder,elbow,.48),elbow,.074,.062,sleeve);
   tube(mix3(shoulder,elbow,.92),wrist,.063,.043,sleeve);
   tube(mix3(elbow,hand,.76),wrist,.046,.046,[.135,.17,.212]);
   tube(mix3(shoulder,elbow,.48),mix3(shoulder,elbow,.56),.095,.096,trim);
  }
 }
 form(jean,[[0,waist-.1,0,.212,.135],[0,waist+.06,0,.198,.128]]);
 if(m.role){
  const w=dad?.243:mom?.225:.214;
  form(shirt,[[0,waist,0,w,.157],[0,waist+.21,tilt*.4,w-.008,.158],[sway,top-.117,tilt,w,.154],[sway,top-.013,tilt,w,.123],[sway,top+.044,tilt,.091,.091]],12);
  form(trim,[[0,waist-.018,0,w+.002,.159],[0,waist+.024,0,w+.002,.159]],12);
  {
   form(trim,[[sway,top+.022,tilt,.119,.11],[sway,top+.045,tilt,.093,.096]]);
   if(gran)for(let i=1;i<=4;i++)tube([0,top-i*.086,tilt+.135],[0,top-i*.086,tilt+.166],.014,.014,[1,.9,.71]);
  }
 }else{
 form(shirt,[[0,waist+.007,0,.198,.138],[0,waist+.16,tilt*.28,.162,.109],[sway,top-.146,tilt+.012,.204,.14],[sway,top-.006,tilt,.207,.108],[sway,top+.039,tilt,.082,.084]],12);
 form(trim,[[0,waist+.008,0,.2,.14],[0,waist+.043,tilt*.05,.195,.136]]);
 }
 form(skin,[[sway,top+.019,tilt,.08,.08],[sway,head-.065,tilt,.071,.07]]);
 if(!m.role){
 const flow=.023*sin(3*m.time)+.047*run*sin(t);
 form(hair,[[sway+.142+flow,top-.367,tilt+.164,.024,.025],[sway+.13+flow,top-.22,tilt+.155,.047,.033],[sway+.129,top-.035,tilt+.105,.055,.05],[sway+.136,head-.045,tilt+.022,.052,.096],[sway+.10,head+.066,tilt,.054,.092]]);
 form(lock,[[sway-.195+flow,top-.365,tilt-.105,.043,.044],[sway-.158,top+.038,tilt-.03,.051,.072],[sway-.11,head+.055,tilt,.064,.106]]);
 }
 const faceZ=tilt+.048;
 form(skin,[[sway,head-.141,faceZ+.038,.071,.08],[sway,head-.038,faceZ,.137,.139],[sway,head+.044,faceZ-.017,.136,.126]]);
 if(m.role){
  const shade=gran?[.995,.98,.93]:hair;
  if(dad||gran){
   const r=gran?.16:.145;
   form(shade,[[sway,head-.056,tilt-.073,.111,.075],[sway,head+.009,tilt-.023,r,.133],[sway,head+.056,tilt+.015,r+.006,.155],[sway,head+.113,tilt+.014,r*.79,.113],[sway,head+(gran?.162:.143),tilt+.014,.051,.051]],12);
  }else form(shade,[[sway,head-.103,tilt-.058,.117,.084],[sway,head+.012,tilt-.038,.157,.133],[sway,head+.1,tilt+.009,.161,.169],[sway,head+.174,tilt,.108,.114],[sway,head+.196,tilt,.048,.052]],12);
  if(mom){
   form(hair,[[sway,head+.027,tilt-.16,.065,.07],[sway,head+.119,tilt-.188,.104,.102],[sway,head+.201,tilt-.167,.059,.06]]);
   for(const side of [-1,1])tube([sway+side*.129,head+.03,tilt+.067],[sway+side*.124,head-.046,tilt+.063],.038,.015,hair);
  }
  if(gran)for(let j=0;j<9;j++){
   const a=j*2*PI/9,x=sway+.12*sin(a),z=tilt+.118*cos(a);
   const base=head+.035+.024*cos(a);
   form(j%2?shade:[.91,.92,.94],[[x,base-.047,z,.029,.029],[x,base+.018,z,.047,.044],[x,base+.062,z,.034,.035]],7);
  }
 }else{
 for(let j=-1;j<=1;j+=2){
  const x=sway+j*.064,flop=.064*run*cos(t)+.15*air;
  form(j<0?hair:lock,[[x+.04*sin(m.time*3+j),top-.34+.05*j+flop*.45,tilt-.177-flop,.027,.032],[x,top-.18,tilt-.156-flop,.066,.052],[x,top+.045,tilt-.12,.079,.077],[x,head+.064,tilt-.058,.075,.107]]);
 }
 }
 if(!m.role){
 form(cap,[[sway,head+.012,tilt+.012,.177,.19],[sway,head+.115,tilt,.171,.165],[sway,head+.19,tilt,.104,.104],[sway,head+.206,tilt,.03,.033]],12);
 form(cap,[[sway,head+.019,tilt+.147,.151,.112],[sway,head+.043,tilt+.15,.156,.11]],12);
 form(cap,[[sway,head+.201,tilt,.023,.023],[sway,head+.218,tilt,.014,.014]],8);
 }
 return new Float32Array(out);
}
