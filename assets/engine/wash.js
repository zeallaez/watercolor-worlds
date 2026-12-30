"use strict";

// Trial pigments live in brush space. A single stamp can be moved, replayed
// after undo, saved with alpha or used on an inclined stone without the paper.
// Negative water picks out the bristles. Positive water spreads the pigment
// into two capillary bands and leaves a deposit at the drying perimeter.
function paperPigment(mask,spec,seed,shade,water=0) {
  const tile=document.createElement("canvas"),n=mask.width;
  tile.width=tile.height=n;
  const c=tile.getContext("2d",{willReadFrequently:water!==0});
  c.drawImage(mask,0,0);
  const ink=spec.inks[shade];
  if(!water){
    c.globalCompositeOperation="source-in";
    c.fillStyle=rgbStyle(ink);c.fillRect(0,0,n,n);
    return tile;
  }
  const pic=c.getImageData(0,0,n,n),rgba=pic.data;
  const base=new Float32Array(n*n);
  for(let i=0;i<base.length;i++)base[i]=rgba[4*i+3]/255;

  // Separable running sums preserve the tiny holes in dry paper at fine
  // scales. The transparent margin around the nib absorbs the whole halo.
  function spread(src,radius) {
    const tmp=new Float32Array(n*n),dst=new Float32Array(n*n);
    const inv=1/(radius*2+1);
    function pass(a,b,step,line) {
      for(let y=0;y<n;y++){
        const row=line*y;
        let value=0;
        for(let x=0;x<radius;x++)value+=a[row+x*step];
        for(let x=0;x<n;x++){
          if(x+radius<n)value+=a[row+(x+radius)*step];
          if(x>radius)value-=a[row+(x-radius-1)*step];
          b[row+x*step]=value*inv;
        }
      }
    }
    pass(src,tmp,1,n);pass(tmp,dst,n,1);
    return dst;
  }
  const coarse=["cloud","moss","leaf","stratum","dune","dab"].includes(spec.tip);
  const damp=water>0;
  const near=damp&&spread(base,coarse?3:2);
  const far=damp&&spread(spread(near,coarse?6:4),coarse?7:5);
  const sx=cos(spec.angle),sy=sin(spec.angle);
  const pale=shade<2?spec.inks[shade+1]:[1,.984,.92];
  const deep=shade>0?spec.inks[shade-1]:scale(ink,.45);
  const dryness=nibs[spec.tip][4];
  const curl=nibs[spec.tip][3]*((seed&1)?1:-1);
  const delicate=["needle","grain","leaf","reed"].includes(spec.tip);
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++){
      const i=y*n+x,alpha=base[i];
      if(!alpha && !(damp && far[i]>.001))continue;
      const grain=hash2(x,y,seed+89);
      const pool=noise2(x*.024,y*.024,seed+1)-.5;
      let a,tone;
      if(damp){
        // A low-frequency displacement disturbs the fluid front, leaving some
        // hairs sharp. Do not blur the silhouette of the entire printed rock.
        const strength=(coarse?10.7:6.1)*(delicate?.82:1);
        const dx=Math.round((noise2(x*.067,y*.067,seed+12)-.5+pool*.51)*strength);
        const dy=Math.round((noise2(x*.066,y*.066,seed+41)-.5-pool*.47)*strength);
        const at=clamp(y+dy,0,n-1)*n+clamp(x+dx,0,n-1);
        const f=far[at],inner=near[at];
        const stain=smooth(.002,.109,f);
        const rim=stain*(1-smooth(.156,.4,f));
        const tide=.80*pool+.37*(noise2(x*.128,y*.128,seed+124)-.5)+.42*(grain-.5);
        const focus=delicate?.51:.343;
        a=(alpha*focus+inner*.226+f*(.685-focus)+rim*.278)*(.871+.38*tide)+stain*.038;
        tone=.074+.57*tide-.59*rim+.21*(inner-f);
      }else{
        // Streaks run along the authored stroke axis, with a slow lateral
        // bend. The paper tooth breaks individual hairs at shorter intervals.
        const u=(x-.5*n)*sx+(y-.5*n)*sy;
        const v=y*sx-x*sy+pool*6.9+curl*.0019*u*u;
        const thread=noise2(u*.038,v*.584,seed+3);
        const gaps=noise2(u*.073,v*.247,seed+33);
        const deposit=noise2(x*.011,y*.011,seed+75);
        const fibers=thread*.44+gaps*.22+grain*.25+pool*.19+deposit*.09;
        const inked=smooth(.252+dryness*.115,.539,fibers);
        const puddle=smooth(.41,.88,deposit);
        a=alpha*mix(.045+1.08*inked,.92,puddle*.66)*(.747+grain*.32);
        tone=(.55-thread)*.42+pool*.247-.135;
      }
      const dye=tone<0?deep:pale;
      for(let k=0;k<3;k++)rgba[4*i+k]=255*mix(ink[k],dye[k],clamp(abs(tone)));
      rgba[4*i+3]=255*clamp(a);
    }
  }
  c.putImageData(pic,0,0);
  return tile;
}
