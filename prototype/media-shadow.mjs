// Rasterise the native held-cat drop shadow into the shared GIF/canvas rectangle stream.
// Cache the blurred silhouette, not its position or the dashboard pixels beneath it.
const masks=new Map();
export function shadowCommands(actor,scale,width,height,background){
 const shadow=actor.shadow,key=JSON.stringify([actor.rows,actor.facing,scale,shadow.blur]);
 let mask=masks.get(key);
 if(!mask){
  const pad=Math.ceil(3*shadow.blur),size=24*scale+2*pad,n=Math.ceil(size),raw=new Float32Array(n*n);
  actor.rows.forEach((row,y)=>[...row].forEach((c,x)=>{if(c!=='.'){
   const left=Math.round(pad+(actor.facing<0?23-x:x)*scale),top=Math.round(pad+y*scale);
   for(let py=top;py<Math.round(top+scale);py++)for(let px=left;px<Math.round(left+scale);px++)raw[py*n+px]=1;
  }}));
  const radius=pad,weights=Array.from({length:2*radius+1},(_,i)=>Math.exp(-.5*((i-radius)/shadow.blur)**2)),sum=weights.reduce((a,b)=>a+b,0);
  const horizontal=new Float32Array(n*n),alpha=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let k=-radius;k<=radius;k++)if(x+k>=0&&x+k<n)horizontal[y*n+x]+=raw[y*n+x+k]*weights[k+radius]/sum;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let k=-radius;k<=radius;k++)if(y+k>=0&&y+k<n)alpha[y*n+x]+=horizontal[(y+k)*n+x]*weights[k+radius]/sum;
  mask={n,pad,alpha};if(masks.size>=32)masks.delete(masks.keys().next().value);masks.set(key,mask);
 }
 const pixels=new Uint8Array(width*height*3);
 for(const r of background){const rgb=[1,3,5].map(i=>parseInt(r.c.slice(i,i+2),16));for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)pixels.set(rgb,(y*width+x)*3);}
 const left=Math.round(actor.x+shadow.x-mask.pad),top=Math.round(actor.top+shadow.y-mask.pad),ops=[];
 for(let y=0;y<mask.n;y++){
  const py=top+y;if(py<0||py>=height)continue;
  let run;
  for(let x=0;x<mask.n;x++){
   const px=left+x;if(px<0||px>=width)continue;
   const alpha=Math.round(mask.alpha[y*mask.n+x]*shadow.opacity*50)/50;if(!alpha)continue;
   const i=(py*width+px)*3,c='#'+Array.from(pixels.slice(i,i+3),v=>Math.round(v*(1-alpha)).toString(16).padStart(2,'0')).join('');
   if(run&&run.c===c&&run.x+run.w===px)run.w++;else{run={x:px,y:py,w:1,h:1,c};ops.push(run);}
  }
 }
 return ops;
}
