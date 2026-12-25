import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync('vehicle.js','utf8').replace(/^import .*;$/gm,'').replaceAll('export ','');
for(const quad of [false,true])for(const type of ['grass','road']){
 const drive=Function('surfaceAt','contact','MAP',source+';return advanceVehicle')(()=>({height:0,type}),()=>null,{maxX:5000,maxZ:5000});
 const results=[];
 for(const fps of [30,60,120]){
  const v={quad,speed:82,x:0,z:0,angle:0};
  for(let j=0;j<fps*.3;j++)drive(v,{handbrake:true,left:true},1/fps);
  assert(v.speed>10&&v.speed<82);
  assert(v.slide<-10);
  assert(v.wheels[0].spin!==0&&v.wheels[2].spin===0);
  results.push(v.x);
  for(let j=0;j<fps;j++)drive(v,{gas:true},1/fps);
  assert(Math.abs(v.slide)<.2&&v.speed>50);
  for(let j=0;j<fps*4;j++)drive(v,{handbrake:true},1/fps);
  assert(v.slide===0&&v.speed===0);
 }
 assert(Math.max(...results)-Math.min(...results)<.01);
 console.log(quad?'Cuadra':'Carro',type,'OK');
}
