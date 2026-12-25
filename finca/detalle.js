// Map coordinates remain 6144 by 4608, each region has 1.5x linear resolution.
const loaded=new Map();
function drawDetail(ctx,ox,oy,scale,width,height){
 const left=Math.max(0,Math.floor(-ox/scale/1024)),right=Math.min(5,Math.floor((width-ox)/scale/1024));
 const top=Math.max(0,Math.floor(-oy/scale/768)),bottom=Math.min(5,Math.floor((height-oy)/scale/768));
 const active=new Set();
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  const key=x+6*y;active.add(key);
  if(!loaded.has(key)){
   const im=new Image();im.decoding='async';im.src=tiles[key];loaded.set(key,im);
  }
  const im=loaded.get(key);
  if(im.complete&&im.naturalWidth)ctx.drawImage(im,x*1024,y*768,1024,768);
 }
 for(const key of loaded.keys()){
  if(loaded.size<=10)break;
  if(!active.has(key))loaded.delete(key);
 }
}
