// Stateless eased Bézier paths for a scripted pointer, sampled in any order.
export function mediaPath(points,progress){
 if(!Array.isArray(points)||points.length<2||points.length>4||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('Media path needs 2–4 finite points');
 const p=Math.max(0,Math.min(1,progress)),u=p*p*(3-2*p);let row=points;
 while(row.length>1)row=row.slice(1).map((b,i)=>({x:row[i].x+(b.x-row[i].x)*u,y:row[i].y+(b.y-row[i].y)*u}));
 return row[0];
}
