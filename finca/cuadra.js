import {tubes} from './articulaciones.js';
export function quadMesh(q,U,pose,ground){
 const {sin,cos,PI}=Math,out=[];
 const red=[.84,.056,.054],edge=[.54,.026,.034],black=[.075,.086,.095],rubber=[.14,.144,.15],steel=[.44,.47,.47],silver=[.74,.76,.73],seat=[.165,.154,.166];
 const project=(p,x,y,z)=>[0,1,2].map(i=>U*(x*p.right[i]+y*p.up[i]+z*p.forward[i])+(i===1?p.height-q.height:0));
 const point=(x,y,z)=>project(pose,x,y,z);
 function tri(a,b,c,col){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;
  const k=.81+.32*(-.62*X+.76*Y+.2*Z)/(Math.hypot(X,Y,Z)||1);
  for(const p of [a,b,c])out.push(p[0],p[1],p[2],col[0]*k,col[1]*k,col[2]*k);
 }
 const tube=tubes(point,tri);
 function box(x,y,z,w,h,l,col,P=point){
  const pts=[];
  for(let i=0;i<8;i++)pts.push(P(x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*l));
  for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[2,6,7,3],[0,1,5,4]]){
   tri(pts[a],pts[b],pts[c],col);tri(pts[c],pts[d],pts[a],col);
  }
 }
 // Moulded plastics, saddle, frame and skid plate.
 box(0,.376,0,.45,.28,1.42,black);
 box(0,.56,0,.49,.38,.64,edge);
 box(0,.678,.326,.52,.29,.48,red);
 box(0,.766,-.184,.382,.16,.74,seat);
 box(0,.817,-.2,.342,.073,.658,seat);
 box(0,.62,-.705,.73,.2,.486,edge);
 box(0,.641,.724,.67,.19,.39,red);
 box(0,.558,.921,.44,.16,.06,black);
 for(let j=0;j<4;j++)box(0,.51+j*.036,.955,.36,.011,.01,steel);
 for(const side of [-1,1]){
  box(side*.35,.305,0,.28,.052,.595,black);
  for(let j=-3;j<=3;j++)box(side*.36,.337,j*.068,.216,.015,.018,steel);
  tube([side*.39,.31,-.29],[side*.39,.628,-.44],.038,.038,black);
  tube([side*.21,.46,0],[side*.284,.46,0],.156,.156,steel,12);
  for(let j=0;j<4;j++)box(side*.237,.51+.038*j,.097,.086,.014,.22,silver);
  for(const end of [-1,1]){
   const x=.413*side;
   // Taper the mudguards at both ends and roll the lip over the tyre.
   const fender=(a,b,d)=>{
    const taper=Math.max(0,(Math.abs(d)-.19)/.13);
    return point(a-side*(taper*.038),b-.075*taper-.065*Math.max(0,(side*(a-x)-.13)/.068),end*.664+d);
   };
   for(const [lo,hi] of [[-.32,-.19],[-.19,.19],[.19,.32]]){
    for(const [i,j] of [[-.19,.13],[.13,.196]]){
     const mid=x+side*(i+j)/2;
     box(mid,.701,(lo+hi)/2,j-i,.085,hi-lo,red,fender);
     box(mid,.64,(lo+hi)/2,j-i,.038,hi-lo,black,fender);
    }
   }
   tube([x,.653,end*.398],[x,.47,end*.31],.074,.05,edge);
   box(x-side*.028,.587,end*.951,.326,.104,.074,edge);
   box(x-side*.027,.597,end*.993,.184,.062,.024,end>0?[1,.94,.72]:[1,.105,.028]);
   tube([x*.42,.42,end*.52],[x,.32,end*.65],.038,.038,steel);
   tube([x,.69,end*.68],[x,.79,end*.68],.019,.019,black);
  }
 }
 // Tubular racks, nose guard and tow hook.
 for(const end of [-1,1]){
  const y=end===1?.797:.836;
  if(end>0){
   for(let j=-3;j<=3;j++)tube([j*.144,y,.55],[j*.144,y,.934],.014,.014,black);
   for(const z of [.55,.752,.934])tube([-.454,y,z],[.454,y,z],.019,.019,black);
  }else{
   // Rear cargo basket, with a shallow lip around the two resting places.
   box(0,y,-.77,1.07,.044,.59,black);
   for(let j=-4;j<=4;j++)tube([j*.126,y+.02,-.49],[j*.126,y+.02,-1.05],.013,.013,rubber);
   for(const side of [-1,1]){
    const x=side*.526;
    for(const z of [-.49,-1.05])tube([x,y,z],[x,y+.109,z],.016,.016,black);
    tube([x,y+.109,-.49],[x,y+.109,-1.05],.016,.016,black);
   }
   for(const z of [-.49,-1.05])tube([-.526,y+.109,z],[.526,y+.109,z],.016,.016,black);
  }
  for(const side of [-1,1])tube([side*.278,.304,end*.876],[side*.318,.54,end*1.034],.027,.027,black);
  tube([-.336,.54,end*1.034],[.336,.54,end*1.034],.027,.027,black);
 }
 tube([0,.31,-.914],[0,.31,-1.065],.036,.036,steel);
 const turn=(q.wheels[0].turn+q.wheels[1].turn)/2;
 const bar=(x,y,z)=>[x*cos(turn)+z*sin(turn),y,.468+z*cos(turn)-x*sin(turn)];
 tube([0,.78,.34],bar(0,1.017,0),.044,.036,black);
 box(0,.983,.46,.203,.132,.165,black);
 const grips=[];
 for(const side of [-1,1]){
  const p=bar(.298*side,1.112,-.046),g=bar(.365*side,1.112,-.046);
  tube(bar(0,1.017,0),p,.022,.021,silver);
  tube(p,bar(.44*side,1.112,-.046),.028,.028,black);
  grips.push([g[0],g[1],g[2]+.11]);
 }
 for(const w of q.wheels){
  const cy=.31+(w.height-q.height-q.pitch*w.z-q.roll*w.x)/U;
  const P=(x,y,z)=>project(ground,w.x/U+cos(w.turn)*x+sin(w.turn)*z,cy+y,w.z/U+cos(w.turn)*z-sin(w.turn)*x);
  const tire=tubes(P,tri),side=Math.sign(w.x);
  tire([-.118,0,0],[.118,0,0],.292,.292,black,18,w.spin);
  tire([side*.114,0,0],[side*.144,0,0],.275,.207,rubber,18,w.spin);
  for(const [x,r,col] of [[.146,.159,steel],[.15,.132,black],[.16,.065,steel]])
   tire([side*(x-.012),0,0],[side*x,0,0],r,r,col,12,w.spin);
  for(let i=0;i<16;i++){
   const a=w.spin+i*PI/8,C=cos(a),S=sin(a);
   box(0,.293,0,.257,.039,.069,rubber,(x,y,z)=>P(x,y*C-(z+.19*x)*S,y*S+(z+.19*x)*C));
   if(i%4===0)tire([side*.148,.09*C,.09*S],[side*.163,.09*C,.09*S],.017,.017,silver,5);
  }
 }
 return {mesh:new Float32Array(out),ride:{turn,grips,point}};
}
