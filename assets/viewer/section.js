"use strict";
// Intersection is evaluated on the triangles used to draw the landscape.
// x samples are scan lines. Each solid group contributes paired y crossings.
// The lower strip is an illustrative section base, never collision geometry.
function sectionMesh(w,z){
  const m=new Mesh(15000),half=3.58,N=856,dx=2*half/N;
  const columns=Array.from({length:N},()=>[]),offset=z-.00031;
  const px=i=>i*dx-half;
  const shade=(i,b0,b1,t0,t1,c,mat,depth=0)=>{
    const d=offset-depth;
    if(max(t0-b0,t1-b1)<.00001)return;
    m.quad([px(i),b0,d],[px(i+1),b1,d],[px(i+1),t1,d],[px(i),t0,d],c,mat);
  };
  function scan(mesh,start,end,group,color){
    const p=mesh.data,L=STRIDE;
    for(let i=start*L;i<end*L;i+=L*3){
      const u=p[i+2],v=p[i+L+2],r=p[i+2*L+2];
      if(z<min(u,v,r)||z>=max(u,v,r))continue;
      if(![1,7,8,10,22,25,26,28].includes(p[i+9]))continue;
      let a,b;
      function crossAt(j,k){
        const pz=p[j+2],qz=p[k+2];
        if((z>=pz)===(z>=qz))return;
        const t=(z-pz)/(qz-pz);
        const hit=[mix(p[j],p[k],t),mix(p[j+1],p[k+1],t)];
        if(!a)a=hit;else b=hit;
      }
      crossAt(i,i+L);crossAt(i+L,i+2*L);crossAt(i+2*L,i);
      if(!a||!b||abs(a[0]-b[0])<1e-7)continue;
      if(a[0]>b[0])[a,b]=[b,a];
      const c=color||[p[i+6],p[i+7],p[i+8]];
      const first=max(0,Math.ceil((a[0]+half)/dx-.5)),last=min(N,Math.ceil((b[0]+half)/dx-.5));
      for(let col=first;col<last;col++){
        const left=px(col),y=x=>mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])));
        const mid=y(left+dx*.5);
        columns[col].push([mid,y(left),y(left+dx),group,c]);
      }
    }
  }
  if(!w.hideRock){
    let last=0;
    for(const [j,r] of (w.rockSections||[]).entries()){
      scan(w.solid,r.start,r.end,j+1,r.color);last=r.end;
    }
    scan(w.solid,last,w.solid.count,0);
  }
  let groundMin=-.09;const top=[];
  for(let i=0;i<=N;i++){
    const h=w.soilAt(px(i),z);
    top.push(h);groundMin=min(groundMin,h);
  }
  const base=groundMin-.276;
  for(let i=0;i<N;i++){
    const x=px(i)+dx*.5;
    if(w.radius(x,z)>.961)continue;
    const y0=top[i],y1=top[i+1],y=(y0+y1)*.5;
    const fade=1-smooth(.875,.966,w.radius(x,z));
    const low=mix(y,base,fade);
    const soil=tint(w.color(x,z,y),"9d664c",.41);
    shade(i,low,low,y0,y1,soil,46,.00028);
    shade(i,max(low,y0-.016),max(low,y1-.016),y0,y1,"5d4535",49);
    const water=waterLevel(w,x,z);
    if(!w.hideWater&&water!==null&&y<water){
      shade(i,y0,y1,water,water,tint(w.waterTint?.[0]||"7eada1","316965",.44),47,.00024);
      shade(i,water-.008,water-.008,water,water,"ddede5",49,.00035);
    }
    const hits=columns[i].sort((a,b)=>a[3]-b[3]||a[0]-b[0]);
    const spans=[];
    for(let j=0;j+1<hits.length;j++){
      const a=hits[j],b=hits[j+1];
      if(a[3]!==b[3])continue;
      j++;
      const mid=max(y,a[0]);
      if(b[0]<=mid+.001)continue;
      spans.push({low:mid,lo:[max(y0,a[1]),max(y1,a[2])],hi:b[0],top:[b[1],b[2]],c:b[4]});
    }
    const merged=[];
    for(const row of spans.sort((a,b)=>a.low-b.low)){
      const prev=merged.at(-1);
      if(!prev||prev.hi<row.low-.003)merged.push(row);
      else if(row.hi>prev.hi)Object.assign(prev,{hi:row.hi,top:row.top,c:row.c});
    }
    for(const r of merged){
      shade(i,...r.lo,...r.top,r.c,48,.00003);
      shade(i,r.top[0]-.011,r.top[1]-.011,...r.top,"5e4238",49);
    }
  }
  return m.trim();
}
