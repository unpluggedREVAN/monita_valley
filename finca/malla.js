// Cache the same height samples for the zoomed camera and the overview.
let relief,coarse;
function drawDebug(scale){
 if(!relief){
  relief=new Path2D();coarse=new Path2D();
  // The corners of the orthographic image extend beyond the drivable area.
  for(let i=-450;i<=450;i+=3){
   for(const horizontal of [true,false]){
    let last=null;
    for(let j=-450;j<=450;j+=1.5){
     const x=(horizontal?j:i)*U,z=(horizontal?i:j)*U;
     const q=project(x,surfaceAt(x,z).height,z);
     if(q.x< -60||q.x>MAP.width+60||q.y< -60||q.y>MAP.height+60){last=null;continue}
     if(last)relief.lineTo(q.x,q.y);else relief.moveTo(q.x,q.y);
     if(i%12===0){if(last)coarse.lineTo(q.x,q.y);else coarse.moveTo(q.x,q.y)}
     last=q;
    }
   }
  }
 }
 ctx.save();
 ctx.beginPath();ctx.rect(0,0,MAP.width,MAP.height);ctx.clip();
 ctx.lineWidth=(scale<.32?.8:1.15)/scale;ctx.strokeStyle='#ffe296ba';ctx.stroke(scale<.32?coarse:relief);
 ctx.lineWidth=(scale<.32?.8:1.45)/scale;
 for(const o of [...solids,...[truck,quad].map(v=>({...v,c:Math.cos(v.angle),s:Math.sin(v.angle)}))]){
  ctx.beginPath();
  for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const a=o.x+x*o.w*o.c+z*o.l*o.s,b=o.z-x*o.w*o.s+z*o.l*o.c;
   const q=project(a,surfaceAt(a,b).height,b);ctx.lineTo(q.x,q.y);
  }
  ctx.closePath();ctx.strokeStyle=o.kind?'#ff9576':'#68ffff';ctx.stroke();
 }
 for(const v of [truck,quad])for(const wheel of v.wheels){
  const p=wheelPoint(v,wheel.x,wheel.z),q=project(p.x,wheel.height+2,p.z);
  ctx.fillStyle='#ffb34e';ctx.beginPath();ctx.arc(q.x,q.y,3/scale,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
