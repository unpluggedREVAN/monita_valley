// Periodic low-poly ridges. Each band is drawn once, then moved by the odometer.
function makeValley(){
 const W=2400,H=900,TAU=Math.PI*2;
 let seed=729;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const layers=[];
 function band(speed){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  layers.push({canvas,speed});return canvas.getContext('2d');
 }
 let g=band(.22);
 function face(color,...points){
  g.fillStyle=g.strokeStyle=color;g.lineWidth=.65;g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.closePath();g.fill();g.stroke();
 }
 function ellipse(x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);g.fill();
 }
 function wrap(x,paint){
  paint(x);if(x<270)paint(x+W);if(x>W-270)paint(x-W);
 }
 const sky=g.createLinearGradient(0,0,0,325);
 sky.addColorStop(0,'#83cbd6');sky.addColorStop(.53,'#d1e5d7');sky.addColorStop(1,'#ffe0a1');
 g.fillStyle=sky;g.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){
  const x=rnd()*W,y=36+rnd()*135,r=35+rnd()*74;
  wrap(x,u=>{
   face('#fff1d2',[u-r*1.6,y],[u-r*.6,y-9],[u-r*.32,y-r*.28],[u+r*.1,y-r*.34],[u+r*.46,y-11],[u+r,y-9],[u+1.55*r,y]);
   face('#feffea',[u-r*.6,y-9],[u-r*.32,y-r*.28],[u+r*.1,y-r*.34],[u+r*.35,y-16],[u-r*.15,y-19]);
  });
 }
 function tree(x,y,r,light){
  const palette=light?['#3c653b','#578040','#789b48','#99af50']:['#234d43','#316344','#447949','#639044'];
  g.fillStyle='#4c5131';g.fillRect(x-r*.08,y-r,r*.16,r);
  const crown=(a,b,k)=>{
   const top=[a-.2*k,b-k],left=[a-k,b-.25*k],right=[a+.95*k,b-.19*k],low=[a+.08*k,b+.73*k],center=[a+.19*k,b];
   face(palette[0],left,center,low,[a-.74*k,b+.45*k]);
   face(palette[1],left,top,center);
   face(palette[2],top,[a+.52*k,b-.8*k],right,center);
   face(palette[1],right,center,low);
   face(palette[3],top,[a+.52*k,b-.8*k],center);
  };
  crown(x-r*.45,y-r,r*.62);crown(x+r*.42,y-r*.97,r*.68);crown(x,y-r*1.58,r*.71);
 }
 function cottage(x,y){
  ellipse(x-6,y,43,9,'#496b35');
  face('#e7dbb6',[x-26,y-17],[x+11,y-13],[x+11,y+4],[x-26,y]);
  face('#a7946b',[x+11,y-13],[x+27,y-20],[x+27,y-3],[x+11,y+4]);
  face('#a04230',[x-33,y-17],[x-16,y-31],[x+20,y-27],[x+12,y-12]);
  face('#e0804e',[x+12,y-12],[x+20,y-27],[x+33,y-20]);
  g.fillStyle='#345048';g.fillRect(x-13,y-10,8,12);g.fillRect(x,y-9,6,6);g.fillRect(x-23,y-12,6,6);
 }
 const hills=[
  [1,202,51,['#85b6bb','#92c2bd','#a3c9c0','#8bb9be']],
  [2,271,60,['#598f99','#6ca2a3','#83b4a9','#639899']],
  [4.8,345,70,['#40796e','#578e72','#75a078','#467f70']],
  [9,438,75,['#648b44','#80a64f','#a4bc59','#709748']],
  [16,626,93,['#486e36','#668f3f','#89ab49','#547e39']]
 ];
 hills.forEach(([speed,base,amp,palette],layer)=>{
  g=band(speed);
  const n=68,rows=[];
  for(let j=0;j<10;j++){
   const row=[];
   for(let i=0;i<n;i++){
    const x=i*W/n+22*(rnd()-.5),t=x/W*TAU;
    const y=base+j*82+amp*(.6*Math.sin(t*3+layer*3+j*.48)+.37*Math.cos(t*6+j*.5+layer)+.14*Math.sin(12*t+j*.32)+.23*(rnd()-.5));
    row.push([x,y]);
   }
   row.push([row[0][0]+W,row[0][1]]);rows.push(row);
  }
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
   const a=rows[j-1][i],b=rows[j-1][i+1],c=rows[j][i],d=rows[j][i+1];
   const shade=(a,b)=>palette[Math.max(0,Math.min(3,Math.floor(1.5+(b[1]-a[1])/23+rnd()*.75)))];
   const u=shade(a,b),v=shade(c,d);
   for(const shift of i===0?[0,W]:i===n-1?[0,-W]:[0]){
    g.save();g.translate(shift,0);face(u,a,b,c);face(v,c,d,b);g.restore();
   }
  }
  if(layer<2)return;
  const ridge=x=>{
   const a=rows[0],i=Math.min(n-1,Math.max(0,a.findIndex(p=>p[0]>x)-1));
   return a[i][1]+(x-a[i][0])*(a[i+1][1]-a[i][1])/(a[i+1][0]-a[i][0]);
  };
  if(layer===2){
   for(let i=0;i<14000;i++){
    const x=rnd()*W;g.fillStyle=i%2?'#13462222':'#fdf6a21e';g.fillRect(x,ridge(x)+rnd()*190,rnd()*4,1.4);
   }
  }
  if(layer===3){
   for(let i=0;i<13000;i++){
    const x=rnd()*W;g.fillStyle=i%2?'#23492020':'#faf59630';g.fillRect(x,ridge(x)+rnd()*240,rnd()*5,1);
   }
   g.strokeStyle='#d5b97e';g.lineWidth=6;g.beginPath();
   for(let x=0;x<=W;x+=5)g.lineTo(x,524+25*Math.sin(x*TAU/480)+14*Math.cos(x*TAU/800));
   g.stroke();
   for(const x of [370,749,1330,1880,2110]){
    const y=Math.max(ridge(x)+22,499);tree(x-43,y-1,21,false);cottage(x,y);tree(x+34,y+6,12,true);
   }
  }
  for(let i=0;i<560;i++){
   const x=rnd()*W;
   if(layer===3&&Math.sin(x*.023)<.1)continue;
   const r=(layer-1)*(3+rnd()*7),y=ridge(x)+rnd()*(layer===3?31:88);
   wrap(x,u=>tree(u,y,r,i%5===0));
  }
  if(layer===3){
   for(const x of [630,1300,1950]){
    const y=ridge(x)+25;
    tree(x-42,y,21,false);cottage(x,y);tree(x+32,y+7,13,true);
   }
  }
 });
 return function(ctx,w,h,travel){
  const scale=Math.max(h/H,w/1800),width=W*scale;
  for(const {canvas,speed} of layers){
   const x=-((travel*speed*scale)%width);
   ctx.drawImage(canvas,x,0,width+.6,H*scale);
   if(x+width<w)ctx.drawImage(canvas,x+width,0,width+.6,H*scale);
  }
 };
}
