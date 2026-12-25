import { surfaceAt } from './terrain.js';
import { solids, fences, bridgeRails } from './world.js';
// Carro rígido 3D: vértices, caras y ruedas se rasterizan en WebGL.
// La cámara usa exactamente la proyección de terrain.js / render-map.js.
const VS=`attribute vec3 a_pos;attribute vec3 a_color;varying vec3 v_color;
uniform float u_shadow;uniform vec3 u_center,u_right,u_up,u_forward;uniform vec2 u_view,u_offset;uniform float u_scale;
uniform vec4 u_wheel;
uniform float u_turn;
uniform vec2 u_origin;
uniform vec3 u_projection;
varying highp vec3 v_map;
void main(){
  vec3 p=a_pos;
  if(u_wheel.x!=0.0){
    float c=cos(u_wheel.w),s=sin(u_wheel.w);
    p.yz=mat2(c,s,-s,c)*p.yz;
    c=cos(u_turn);s=sin(u_turn);
    p.xz=mat2(c,-s,s,c)*p.xz;
    p+=u_wheel.xyz;
  }
  vec3 w=u_center+u_right*p.x+u_up*p.y+u_forward*p.z;
  if(u_shadow>0.0){
    vec3 ray=vec3(0.8,-1.0,-0.2);
    w+=ray*p.y/max(.4,-dot(ray,u_up));
  }
  vec2 map=u_origin+vec2((w.x-w.z)*u_projection.x,(w.x+w.z)*u_projection.y-w.y*u_projection.z);
  v_map=vec3(map/(2.0*u_origin),w.x+w.z+w.y*1.28);
  vec2 pixel=map*u_scale+u_offset;
  float depth=-(w.x+w.z+w.y*1.28)/8000.0;
  gl_Position=vec4(pixel.x/u_view.x*2.0-1.0,1.0-pixel.y/u_view.y*2.0,depth,1.0);
  float shine = 0.0;
  if(a_color.b>a_color.r*1.48 && a_color.b>.17){
    shine=.115*pow(abs(u_forward.x),4.0)*smoothstep(13.,20.,p.y);
  }
  v_color=a_color+vec3(shine*.68,shine*.88,shine);
}`;
const FS=`precision mediump float;uniform highp float u_shadow;varying vec3 v_color;
varying highp vec3 v_map;
uniform highp float u_depthUnits;
uniform highp sampler2D u_depth;
void main(){
  if(u_depthUnits>0.0){
    highp vec4 value=texture2D(u_depth,v_map.xy);
    highp float depth=(value.a*65280.0+value.r*255.0-32768.0)*u_depthUnits;
    if(depth>v_map.z+0.3)discard;
  }
  gl_FragColor=u_shadow>0.0?vec4(.045,.08,.06,.32):vec4(v_color,1.0);}`;

function makeMesh(staticPass=false,wheelOnly=false){
  const data=[];
  function tri(a,b,c,color,light=1){for(const v of [a,b,c])data.push(...v,...color.map(t=>Math.min(1,t*light)))}
  function quad(a,b,c,d,color,light=1){tri(a,b,c,color,light);tri(a,c,d,color,light)}
  function box(x1,x2,y1,y2,z1,z2,col){
    quad([x1,y2,z1],[x2,y2,z1],[x2,y2,z2],[x1,y2,z2],col,1.12);
    quad([x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2],col,.95);
    quad([x2,y1,z1],[x1,y1,z1],[x1,y2,z1],[x2,y2,z1],col,.67);
    quad([x2,y1,z2],[x2,y1,z1],[x2,y2,z1],[x2,y2,z2],col,.8);
    quad([x1,y1,z1],[x1,y1,z2],[x1,y2,z2],[x1,y2,z1],col,.9);
    quad([x1,y1,z1],[x2,y1,z1],[x2,y1,z2],[x1,y1,z2],col,.55);
  }
  if(staticPass){
    const blank=[0,0,0];
    for(const o of solids){
      if(o.kind==='CERCA')continue;
      const y=surfaceAt(o.x,o.z).height;
      box(o.x-o.w,o.x+o.w,y,y+o.height*(o.kind==='CASA'?1:.65),o.z-o.l,o.z+o.l,blank);
    }
    for(const f of [...bridgeRails,...fences]){
      const a=surfaceAt(f.x1,f.z1).height,b=surfaceAt(f.x2,f.z2).height;
      const top=bridgeRails.includes(f)?12:15;
      for(const height of [6,top])quad([f.x1,a+height-1.5,f.z1],[f.x2,b+height-1.5,f.z2],
        [f.x2,b+height+1.5,f.z2],[f.x1,a+height+1.5,f.z1],blank);
      box(f.x1-1.3,f.x1+1.3,a,a+top+2,f.z1-1.3,f.z1+1.3,blank);
    }
    return new Float32Array(data);
  }
  const pearl=[.96,.964,.95],snow=[1,1,.99],steel=[.6,.68,.74],chrome=[.82,.88,.9],
    rubber=[.083,.094,.111],ink=[.037,.05,.064],glass=[.112,.2,.267],red=[.87,.06,.041],amber=[1,.55,.08];
  if(wheelOnly){
    const point=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)];
    function band(x,r,X,R,a,b,color,light=1){
      quad(point(x,r,a),point(x,r,b),point(X,R,b),point(X,R,a),color,light);
    }
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18,b=a+Math.PI/18;
      band(-1.23,4.35,1.23,4.35,a,b,rubber,i%2?.92:1.23);
      for(const k of [-1,1]){
        band(k*1.23,4.35,k*1.56,3.98,a,b,rubber,i%2?1.5:1);
        band(k*1.56,3.98,k*1.64,3.7,a,b,rubber,1.35);
        band(k*1.64,3.7,k*1.6,2.39,a,b,rubber);
        band(k*1.6,2.39,k*1.69,2.12,a,b,chrome);
        band(k*1.58,2.16,k*1.58,0,a,b,ink);
        band(k*1.74,.94,k*1.74,0,a,b,steel);
        band(k*1.8,.46,k*1.8,0,a,b,ink);
        if(i%6===0){
          band(k*1.73,.8,k*1.68,2.2,a-.28,a+.28,chrome);
          band(k*1.79,.59,k*1.79,.84,a-.14,a+.14,ink);
        }
      }
    }
    return new Float32Array(data);
  }
  // Interpolate over a panel for trim that follows the rake of the glass.
  function panel(a,b,c,d,normal=[0,0,1]){
    let layer=0;
    return (u,v,U,V,col,light=1)=>{
      const depth=layer++*.032;
      const at=(x,y)=>a.map((n,i)=>(n*(1-x)+b[i]*x)*(1-y)+(d[i]*(1-x)+c[i]*x)*y+normal[i]*depth);
      quad(at(u,v),at(U,v),at(U,V),at(u,V),col,light);
    };
  }
  box(-6.1,6.1,3.1,8,-27,27,ink);
  box(-10,10,5,11,-11,11,pearl);
  box(-10,10,9.95,11.6,-28,25.96,pearl);
  box(-10,10,5,10,-28,-23,pearl);
  box(-10,10,5,10,23,26,pearl);
  // Bed liner, embossed floor, recessed tailgate and step bumper.
  box(-9.3,9.3,10,11.67,-27.4,-10,ink);
  for(let x=-8;x<=8;x+=1.24)box(x,x+.48,11.67,11.83,-26.7,-11,rubber);
  box(-10,10,6,13.3,-28.2,-27,pearl);
  box(-8.92,8.92,11.65,13.28,-27,-26.94,rubber);
  box(-8.95,8.95,11.65,13.38,-10.31,-10.08,ink);
  box(-9.9,9.9,13.3,13.51,-28.2,-26.9,rubber);
  box(-8,8,5.1,13.2,-28.33,-28.2,chrome);
  box(-7.8,7.8,5.35,13,-28.42,-28.3,pearl);
  box(-2,2,11.35,12.3,-28.55,-28.4,ink);
  box(-10,10,3.8,5.45,-29.4,-26,steel);
  box(-6,6,4.1,5.6,-29.51,-28.5,ink);
  box(-1.95,1.95,4.22,5.48,-29.6,-29.5,snow);
  // Cab, rounded shoulder and sculpted bonnet.
  box(-9.6,9.6,10.3,13.6,-10.1,15,pearl);
  const hood=[[14,9.55,13.65],[21,9.42,13.16],[26,8.85,12.2],[28,5.3,11.56]];
  for(let i=1;i<hood.length;i++){
    const [z,w,y]=hood[i-1],[Z,W,Y]=hood[i];
    for(const k of [-1,1]){
      quad([0,y+.29,z],[k*(w-1),y,z],[k*(W-1),Y,Z],[0,Y+.29,Z],pearl);
      quad([k*(w-1),y,z],[k*w,y-.23,z],[k*W,Y-.23,Z],[k*(W-1),Y,Z],snow);
      quad([k*w,y-.23,z],[k*10,11.5,z],[k*(Z===28?6:10),11.5,Z],[k*W,Y-.23,Z],pearl,.9);
    }
  }
  const wind=panel([-9.58,13.59,15],[9.58,13.59,15],[8,20,7.6],[-8,20,7.6]);
  wind(0,0,1,1,ink);wind(.034,.047,.966,.96,glass);wind(.034,.69,.966,.96,[.23,.36,.45]);
  wind(.06,.067,.47,.089,ink);wind(.51,.067,.92,.089,ink);
  const rear=panel([-9.6,13.6,-10.1],[9.6,13.6,-10.1],[8,20,-7.8],[-8,20,-7.8],[0,0,-1]);
  rear(0,0,1,1,pearl,.74);rear(.09,.11,.91,.9,ink);rear(.12,.16,.88,.85,glass,.72);
  rear(.4,.91,.6,.99,red);
  box(-7.55,7.55,19.99,20.55,-7.5,7.3,pearl);
  for(const k of [-1,1]){
    function sideBox(x,X,y,Y,z,Z,color){box(k>0?x:-X,k>0?X:-x,y,Y,z,Z,color)}
    sideBox(9.96,10.04,5.2,13.31,-10.46,-10.24,steel);
    sideBox(6.78,8.95,11.61,12.28,-21,-13,rubber);
    sideBox(8.88,10,11.5,13.35,-28,-10.3,pearl);
    sideBox(8.8,10.06,13.35,13.53,-28,-10.3,rubber);
    sideBox(8.72,8.89,11.65,13.34,-27,-10.3,rubber);
    sideBox(8.14,9.94,6.1,12.86,-28.5,-28.2,red);
    sideBox(8.13,9.95,8.1,9.53,-28.55,-28.5,chrome);
    sideBox(8.13,9.95,9.53,10,-28.55,-28.5,amber);
    sideBox(9.88,10.09,6.1,12.85,-28.3,-26.98,red);
    sideBox(8,10.07,1.8,5.3,-23.35,-23.01,rubber);
    sideBox(9.5,11.13,3.56,4.29,-11.6,11.6,steel);
    sideBox(9.6,11.1,4.29,4.46,-10.8,10.8,ink);
    for(const z of [-17,17]){
      // Wheel well lining and flared painted lip.
      for(let j=0;j<16;j++){
        const arch=(n,x,r)=>[k*x,4.65+Math.sin(n*Math.PI/16)*r,z+Math.cos(n*Math.PI/16)*r];
        const top=n=>[k*10,11.58,arch(n,10,6.1)[2]];
        quad(arch(j,10,6.1),arch(j+1,10,6.1),top(j+1),top(j),pearl,k>0?.81:.93);
        quad(arch(j,10,6.1),arch(j+1,10,6.1),arch(j+1,11,5.48),arch(j,11,5.48),pearl,.78+.22*Math.sin(j*Math.PI/16));
        quad(arch(j,11,5.48),arch(j+1,11,5.48),arch(j+1,6,5.48),arch(j,6,5.48),rubber);
      }
    }
    quad([k*10,11.58,-10.1],[k*10,11.58,15],[k*9.6,13.6,15],[k*9.6,13.6,-10.1],pearl,.94);
    const side=panel([k*9.6,13.6,-10.1],[k*9.6,13.6,15],[k*8,20,7.6],[k*8,20,-7.8],[k,0,0]);
    side(0,0,1,1,pearl,.92);
    side(.103,.026,.961,.926,ink);
    for(const [u,U] of [[.13,.45],[.51,.93]]){
      side(u,.086,U,.865,glass,.77);
      side(u,.69,U,.865,glass,1.22);
    }
    side(.104,.71,.157,.926,pearl,.92);
    side(.103,.026,.151,.15,pearl,.92);
    side(.208,.07,.225,.89,ink);
    sideBox(10,10.09,5,11.65,1.13,1.29,steel);
    sideBox(10,10.1,5,11.64,10.64,10.79,steel);
    sideBox(10,10.09,5.28,5.5,-9,10.7,steel);
    for(const z of [-7,2.44]){
      sideBox(9.93,10.14,11.64,12.31,z,z+2.31,rubber);
      sideBox(10.14,10.36,11.87,12.32,z,z+2.22,chrome);
    }
    sideBox(9,11.3,13.88,14.45,11,12,ink);
    sideBox(10.48,12.64,14,15.64,10.66,11.93,rubber);
    sideBox(10.54,12.57,14.45,15.74,11.1,12.05,pearl);
    sideBox(10.67,12.42,14.27,15.49,10.61,10.66,steel);
    quad([k*8,20,-7.8],[k*8,20,7.6],[k*7.55,20.55,7.3],[k*7.55,20.55,-7.5],pearl,.94);
    sideBox(6.88,7.04,20.54,20.59,-6.99,6.96,steel);
    // Wraparound headlights and two halves of the grille.
    const lamp=panel([k*4.6,8.56,28.21],[k*10,9.58,26.06],[k*10,11.6,26.06],[k*5.22,11.56,28.21],[k*.55,0,1]);
    lamp(0,0,1,1,rubber);lamp(.05,.08,.97,.91,steel);
    lamp(.1,.24,.51,.82,snow);lamp(.56,.3,.79,.86,chrome);lamp(.82,.11,.97,.78,amber);
    const grille=panel([k*.38,7.77,28.45],[k*3.66,7.77,28.45],[k*5.35,11.58,28.14],[k*.38,11.58,28.14]);
    grille(0,0,1,1,steel);grille(.04,.06,.93,.93,ink);
    for(const v of [.3,.54,.78])grille(.05,v,.93,v+.049,steel);
    quad([k*10,5,26],[k*8.8,5,28.7],[k*8.8,9,28.7],[k*10,9.7,26],pearl,.83);
    quad([k*8.8,8.99,28.7],[k*10,9.7,26],[k*4.6,8.56,28.21],[k*4.2,7.77,28.7],pearl);
    quad([k*8.8,4.61,28.7],[k*8.8,8.99,28.7],[k*4.18,8.56,28.31],[k*4.18,4.61,28.7],pearl,.94);
    sideBox(6,8.1,5.42,7.41,28.7,28.86,rubber);
    sideBox(6.48,7.68,5.8,7.02,28.86,28.94,chrome);
  }
  for(const k of [-1,1])quad([-8,20,k>0?7.6:-7.8],[8,20,k>0?7.6:-7.8],[7.55,20.55,k>0?7.3:-7.5],[-7.55,20.55,k>0?7.3:-7.5],pearl);
  for(const x of [-8.79,4.12])box(x,x+4.67,7.76,8.8,26,28.28,pearl);
  box(-.38,.38,7.61,11.57,28.05,28.47,pearl);
  box(-5.34,5.34,7.4,11.52,26,28.1,pearl);
  box(-8.8,8.8,4.6,7.77,26,28.7,pearl);
  box(-4.55,4.55,4.75,7.63,28.7,28.85,ink);
  box(-2.28,2.28,5.76,7.21,28.86,29,chrome);
  box(-6,6,3.9,4.65,26,28.6,rubber);
  for(const [y,z,r] of [[9.96,28.52,1.21],[9.35,-28.56,.98]]){
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3;
      const p=(u,v)=>[r*(Math.cos(a)*u+Math.sin(a)*v),y+r*(Math.cos(a)*v-Math.sin(a)*u),z];
      quad(p(0,0),p(-.39,.64),p(0,1.28),p(.39,.64),z>0?red:steel);
    }
  }
  return new Float32Array(data);
}

export class CarRenderer{
  constructor(canvas,config=null){
    this.canvas=canvas;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
    if(!gl){this.available=false;return}
    this.available=true;this.gl=gl;
    const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
    const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,VS));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);this.program=program;
    const body=makeMesh(),mask=config?new Float32Array():makeMesh(true),wheel=makeMesh(false,true);
    const data=new Float32Array(body.length+mask.length+wheel.length);
    data.set(wheel,body.length+mask.length);this.wheelCount=wheel.length/6;
    data.set(body);data.set(mask,body.length);this.count=body.length/6;this.maskCount=mask.length/6;
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    this.staticBuffer=buffer;this.actorBuffer=gl.createBuffer();
    for(const [name,offset] of [['a_pos',0],['a_color',12]]){
      const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,offset);
    }
    this.uniform={};for(const name of ['u_wheel','u_turn','u_shadow','u_center','u_right','u_up','u_forward','u_view','u_offset','u_scale'])this.uniform[name]=gl.getUniformLocation(program,name);
    gl.uniform2fv(gl.getUniformLocation(program,'u_origin'),config?.origin??[1700,1100]);
    gl.uniform3fv(gl.getUniformLocation(program,'u_projection'),config?.projection??[.82,.55,.86]);
    this.depthLocation=gl.getUniformLocation(program,'u_depthUnits');
    this.depthUnits=config?.units??0;
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,config?.width??1,config?.height??1,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,config?.bytes??null);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
  }
  actor(vertices,person,ground){
    if(!this.available)return;
    const gl=this.gl,u=this.uniform;
    const bind=buffer=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for(const [name,offset] of [['a_pos',0],['a_color',12]]){
        gl.vertexAttribPointer(gl.getAttribLocation(this.program,name),3,gl.FLOAT,false,24,offset);
      }
    };
    bind(this.actorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
    gl.uniform3f(u.u_right,1,0,0);gl.uniform3f(u.u_up,0,1,0);gl.uniform3f(u.u_forward,0,0,1);
    gl.uniform4f(u.u_wheel,0,0,0,0);
    for(const shadow of [1,0]){
      gl.depthMask(!shadow);gl.uniform1f(u.u_shadow,shadow);
      const lift=shadow?(person.height-ground):0;
      gl.uniform3f(u.u_center,person.x+.8*lift,person.height-lift,person.z-.2*lift);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
    }
    bind(this.staticBuffer);
  }
  draw(car,groundPose,bodyPose,view){
    if(!this.available)return;
    const gl=this.gl,ratio=Math.min(window.devicePixelRatio||1,2),w=Math.round(view.width*ratio),h=Math.round(view.height*ratio);
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;gl.viewport(0,0,w,h)}
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.uniform.u_view,view.width,view.height);
    gl.uniform2f(this.uniform.u_offset,view.offsetX,view.offsetY);
    gl.uniform1f(this.uniform.u_scale,view.scale);
    gl.uniform1f(this.depthLocation,view.landscape?0:this.depthUnits);
    if(view.landscape)return;
    gl.uniform3f(this.uniform.u_center,0,0,0);
    gl.uniform3f(this.uniform.u_right,1,0,0);
    gl.uniform3f(this.uniform.u_up,0,1,0);
    gl.uniform3f(this.uniform.u_forward,0,0,1);
    gl.uniform4f(this.uniform.u_wheel,0,0,0,0);
    gl.colorMask(false,false,false,false);
    gl.drawArrays(gl.TRIANGLES,this.count,this.maskCount);
    gl.colorMask(true,true,true,true);
    const setPose=pose=>{
      gl.uniform3f(this.uniform.u_center,car.x,pose.height,car.z);
      gl.uniform3fv(this.uniform.u_right,pose.right);
      gl.uniform3fv(this.uniform.u_up,pose.up);
      gl.uniform3fv(this.uniform.u_forward,pose.forward);
    };
    for(const shadow of [1,0]){
      gl.uniform1f(this.uniform.u_shadow,shadow);
      gl.depthMask(!shadow);
      gl.uniform4f(this.uniform.u_wheel,0,0,0,0);
      setPose(bodyPose);
      gl.drawArrays(gl.TRIANGLES,0,this.count);
      setPose(groundPose);
      for(const w of car.wheels){
        const residual=w.height-car.height-car.pitch*w.z-car.roll*w.x;
        gl.uniform4f(this.uniform.u_wheel,w.x,4.35+residual*groundPose.up[1],w.z,w.spin);
        gl.uniform1f(this.uniform.u_turn,w.turn);
        gl.drawArrays(gl.TRIANGLES,this.count+this.maskCount,this.wheelCount);
      }
    }
  }
}
