"use strict";

// Each entry specifies four independent, tileable stroke fields. Positions are
// in object space so the washes follow leaves, a rolling rock or a passing boat.
// name | nib | inclination in degrees | shadow half-tone light
const brushSets = [
  [ "苔雨积染 moss 23 2d3926 768042 bec66c", "湿岩斜皴 chisel 47 4c5859 8c8b76 e6dfbd", "枝蕨铺翠 leaf 64 183828 59752a d4d76d", "溪银碎线 wake -6 214443 80ada0 eff6dd" ],
  [ "林下腐叶 dab 18 674229 b48038 fcd67b", "桦皮断墨 bark -5 4d3832 bbad91 fcf2d9", "秋金点叶 dab 52 7f3820 e4942f fcdc6b", "松影沉蓝 wake 3 24415a 7392a4 e8e6d1" ],
  [ "潮泥水洇 cloud -9 705645 bb9c77 e8d8af", "虬根褐丝 bark 77 401d18 8b4b2d e89f5f", "厚叶叠青 leaf 36 193f2c 537a30 c7ce59", "滩涂回水 wake 16 236761 77beb2 e5f6d9" ],
  [ "朱砂石径 chisel 6 71302b b1815a e2bf88", "竹青留节 reed 86 254e38 6c7931 ced18b", "撇竹分锋 reed -48 184635 688340 d2ce74", "竹隙漏光 dab -37 6d6127 c6984c ffe3ac" ],

  [ "云脚轻染 cloud 7 85979d d3d5cd fdf7de", "花岗斧劈 chisel 69 495568 a5a09b f8edd7", "攒锋松针 needle 34 142b26 485a32 b9b963", "虬干枯锋 bark 26 402a1c 735235 caa273" ],
  [ "山脊勒坡 flint 52 565964 aaa593 e0dbca", "苍壁直皴 chisel 81 475672 999ea9 f4e6ce", "石隙短草 needle 72 4a4c25 8c8a37 e1c06c", "绸影飞白 reed -12 871c17 ca4120 f29962" ],
  [ "江渚嫩黄 cloud -14 425936 838949 d4cd86", "峰林竖皴 bark 79 536260 a1a28a e1d1ad", "林冠积点 moss 42 123729 506f3e c0b567", "竹筏清漪 wake -3 325c57 7ca798 e5dfb8" ],
  [ "洞底伏色 cloud 35 253744 635442 be966e", "石幔钟乳 reed 89 53453d b08959 f3d3a3", "洞口石衣 moss 28 303d2a 6b642c c4aa62", "滴水湛光 wake 9 0c2736 397477 dbd5ad" ],

  [ "钙华暖滩 dab -10 8c744c c8b885 fdf2c4", "水下银木 bark 13 53544a bdb599 f7e7ba", "枫影丹叶 leaf 33 8d231b dc4717 f7ad41", "海子蓝绿 wake -4 06505c 18948c b4efdc" ],
  [ "礁滩泼墨 flint -31 282a33 525565 a89578", "柱节冷锋 chisel 77 1c2534 555a63 c19066", "崖草风扫 needle -43 635331 a6954b ebd080", "碎浪刮白 wake 21 13405d 4d8a9c f4f3db" ],
  [ "沙脊侧染 dune -18 91432a e3a353 ffe298", "风砾细点 dab 27 77503a b78655 f6d491", "胡杨碎金 leaf 31 78401c d58a2b ffdb70", "风蚀木筋 bark 59 4a2c1b 8b694d dfc89e" ],
  [ "丹层平拖 stratum -22 833925 bf6642 f7bc75", "砾岩刮痕 flint 38 653730 9b7764 eacb9f", "荒草蓬尖 needle 67 684b28 b78a43 e6c485", "浅沟散砂 dab -7 714332 c49065 f5d49e" ],

  [ "田埂积土 chisel 22 564322 99813b cec76c", "旧桥横丝 bark 3 4f3924 916238 e2bd7d", "稻穗垂金 grain 63 8a6322 e4b634 ffdf64", "渠水细闪 wake -8 305a52 84a6a2 dae3bb" ],
  [ "田坎弧线 stratum -4 483d22 83712d c5b052", "茅屋编草 reed 59 5e3820 b38852 e4bf8f", "林梢粘翠 leaf 31 23412e 718239 c4c574", "云天沁蓝 cloud 5 535e85 98aabe f8cb9a" ],
  [ "毡绿缓坡 cloud 15 56692b 91a139 ced260", "牧栅木节 bark 41 513624 926a3d e7c893", "夏牧花甸 dab 69 3e5427 869b34 e3d958", "白毡绒边 needle 11 a48b77 d9c7ae fffbe3" ],
  [ "滩泥流银 cloud -19 61545b b08d75 eac39a", "竹竿剪影 reed 88 342f2b 836044 d1a273", "紫菜湿挂 bark 72 281e2c 4e423f 767562", "渔汛霞光 wake 2 3c5269 909eb1 f6b281" ],

  [ "石窟浮沙 dune -7 87572e c19660 e7c894", "砂岩横剥 flint 13 784128 b68253 e7bd83", "崖花点白 dab 54 3f5722 92833c fce5a3", "衣褶赭线 chisel 39 7f4e33 c69769 f5d69e" ],
  [ "阶前扫金 dab 29 715841 a89373 edbc55", "青瓦勾棱 reed 66 2e3443 6c6968 b7aa91", "秋树团黄 leaf -36 87522c e5a036 ffdf71", "殿柱朱髹 bark 87 501812 9b3821 cf7144" ],
  [ "桥基墨痕 chisel 12 555253 8f918a e7d4bd", "白墙洇墨 cloud 68 626b6d cdcbbf f9edcf", "春花散瓣 dab 49 933137 e99899 f9e2cb", "水巷淡青 wake 4 304e4b 749b91 d5dac4" ],
  [ "桔园落绿 moss 14 354522 7d853f b7aa56", "生土层夯 stratum 1 804225 b78047 e8b77a", "檐外橘叶 leaf -34 213721 546c2d a3a843", "山窗暖灯 dab 15 9c3923 e58129 fff1aa" ]
].map(set=>set.map(spec=>{
  const [name,tip,degrees,...inks]=spec.split(" ");
  return {name,tip,angle:Number(degrees)*Math.PI/180,inks:inks.map(rgb)};
}));

// Radius, length, angular spread, curvature, dry gaps, count and pigment weight.
const nibs={
  cloud:   [.106,.43,.56,.18,.08, 58,.49],
  moss:    [.024,.072,2.06,.27,.47,685,.86],
  chisel:  [.040,.297,.32,.12,.26,132,.84],
  flint:   [.014,.143,.64,.14,.47,399,.82],
  leaf:    [.027,.106,1.26,.42,.24,417,.83],
  wake:    [.008,.268,.116,.18,.51,301,.72],
  dab:     [.018,.047,2.2,.31,.33,721,.94],
  bark:    [.022,.362,.22,.19,.65,237,.85],
  reed:    [.012,.238,.28,.35,.41,268,.88],
  needle:  [.005,.106,.76,.19,.52,682,.84],
  dune:    [.045,.613,.14,.47,.26,92,.44],
  grain:   [.012,.065,.45,.35,.30,620,.89],
  stratum: [.021,.556,.11,.21,.38,161,.76]
};

// Relative widths at contact, maximum pressure and lift-off, then the point of
// maximum pressure along the hairs. A reed is pulled from heel to tip. A grain
// nearly closes at both ends. Wet cloud washes pool at their leading edge.
const pressureProfiles={
  cloud:[.746,1.08,.564,.59],moss:[.341,1.16,.253,.51],
  chisel:[.767,.995,.368,.43],flint:[.678,.914,.144,.362],
  leaf:[.059,1.173,.017,.57],wake:[.089,.683,.083,.31],
  dab:[.491,1.126,.271,.585],bark:[.346,.918,.167,.39],
  reed:[.269,.894,.008,.26],needle:[.098,.741,.002,.182],
  dune:[.35,1.128,.058,.718],grain:[.168,1.316,.124,.464],
  stratum:[.636,1.01,.43,.517]
};

// A small periodic pigment field makes dark deposits at drying edges and
// leaves ivory pinholes in a dry stroke. All filtering wraps across the tile.
function pigmentFlow(ctx,side,spec,seed,water=0){
  const image=ctx.getImageData(0,0,side,side),dst=image.data,src=dst.slice();
  const seedSeq=randomSequence(seed*73+93),dry=brushDryness(spec,water);
  const clear=spec.tip==="cloud"||spec.tip==="dune";
  const unit=(x,y)=>4*((y+side)%side*side+(x+side)%side);
  const jitter=randomSequence(seed+2932);
  const capillary=water>0?.66:water<0?.08:clear?.328:.162;
  const depth=(clear?.62:.89)*(water>0?.62:water<0?1.18:1);
  const n=21,field=Float32Array.from({length:n*n},()=>jitter()-.5);
  const cell=(x,y)=>field[(x+n)%n+(y+n)%n*n];
  const scale=n/side;
  for(let y=0;y<side;y++){
    const v=y*scale,b=floor(v),dv=v-b;
    for(let x=0;x<side;x++){
      const u=x*scale,a=floor(u),du=u-a;
      const tide=mix(mix(cell(a,b),cell(a+1,b),du),mix(cell(a,b+1),cell(a+1,b+1),du),dv);
      const i=unit(x,y),j=unit(x+1,y),k=unit(x,y+1),l=unit(x-1,y),m=unit(x,y-1);
      const deep=unit(x+2,y+1),pore=seedSeq();
      const edge=abs(src[j+1]-src[l+1])+abs(src[k+1]-src[m+1]);
      const washOut=(1.-dry)*max(0,pore-.941)*119;
      const rim=min(19,edge*.18)*(.54+jitter()*.71)*(water>0?1.27:1);
      const dryTooth=smooth(.965-dry*.12,1.,pore)*dry;
      const grain=(pore-.52)*13+(jitter()-.5)*7+tide*18-rim+washOut;
      for(let k0=0;k0<3;k0++){
        const diffuse=(src[j+k0]+src[k+k0]+src[l+k0]+src[m+k0])*.25;
        const pigment=mix(src[i+k0],diffuse,capillary);
        const bleed=k0===2?max(0,src[deep+2]-src[i+2])*.068:0;
        dst[i+k0]=mix(pigment+grain*depth+bleed,244-k0*7,dryTooth*.224);
      }
    }
  }
  ctx.putImageData(image,0,0);
  return image.data;
}

// Paint three pressure points along a bent path, then draw the separated bristles
// into the same field. Copy wraps into the adjacent tile for continuous mapping.
const brushResolution=512;
const tipNames={cloud:"湿染",moss:"攒苔",chisel:"斧劈",flint:"刮石",leaf:"点叶",wake:"水纹",dab:"散点",bark:"枯丝",
  reed:"长撇",needle:"攒针",dune:"侧锋",grain:"穗粒",stratum:"叠层"};
const pigmentAt=(s,t)=>t<.5?tint(s.inks[0],s.inks[1],t*2):tint(s.inks[1],s.inks[2],t*2-1);
const rgbStyle=rgb=>"#"+rgb.map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,"0")).join("");
const nibSeed=(id,j)=>id*8453+j*263+71;

// The mask exported to the artist is also the mask used by the renderer.
// Pre-tint it once at a set of intensities. This keeps per-dab compositing
// local and avoids tinting the previously laid pigment as a side effect.
const inksAcross=17;
function inkStrip(spec,mask) {
  const strip=document.createElement("canvas");
  const d=spec.tip==="cloud"||spec.tip==="stratum"||spec.tip==="dune"?192:128;
  strip.width=d*inksAcross;
  strip.height=2*d;
  const c=strip.getContext("2d",{willReadFrequently:true});
  c.imageSmoothingQuality="high";
  for(let j=0;j<inksAcross;j++){
    c.drawImage(mask,j*d,0,d,d);
    c.drawImage(mask,j*d,d,d,d);
  }
  c.globalCompositeOperation="source-in";
  // A single fill per row, with hard steps at the transparent gutters.
  for(let row=0;row<2;row++){
    c.save(); c.beginPath();c.rect(0,row*d,strip.width,d);c.clip();
    const gradient=c.createLinearGradient(0,0,strip.width,0);
    for(let j=0;j<inksAcross;j++){
      const t=j/(inksAcross-1);
      const tone=rgbStyle(row?[t,t,t]:pigmentAt(spec,t));
      gradient.addColorStop(j/inksAcross,tone);
      gradient.addColorStop((j+1)/inksAcross,tone);
    }
    c.fillStyle=gradient;c.fillRect(0,row*d,strip.width,d);c.restore();
  }
  return strip;
}

function brushDryness(spec,water) {
  const d=nibs[spec.tip][4];
  return water<0?mix(d,.99,.64):water>0?d*.225:d;
}
function renderBrush(spec,seed,side=brushResolution,stampOnly=false,water=0,baseMask=null) {
  let mask=baseMask||makeTip(spec,seed,side);
  if(water){
    mask=paperPigment(mask,spec,seed,1,water);
    const m=mask.getContext("2d");
    // Keep alpha identical to the trial dab. Tones will come from inkStrip.
    m.globalCompositeOperation="source-in";m.fillStyle="#000";
    m.fillRect(0,0,side,side);m.globalCompositeOperation="source-over";
  }
  if(stampOnly)return mask;
  const strip=inkStrip(spec,mask);
  const d=strip.height/2;
  const tile=document.createElement("canvas");
  tile.width=tile.height=side;
  tile.nib=mask;
  const ctx=tile.getContext("2d",{willReadFrequently:true});
  const random=randomSequence(seed);
  const [width,length,spread,curve,,count,weight]=nibs[spec.tip];
  const dry=brushDryness(spec,water);
  ctx.fillStyle=rgbStyle(spec.inks[1]);
  ctx.fillRect(0,0,side,side);
  // A separate grayscale field stores relative inclination for variable light.
  // Keep the visible texture opaque. Its GPU copy packs direction into alpha.
  const inclination=document.createElement("canvas");
  inclination.width=inclination.height=side;
  const tilt=inclination.getContext("2d",{willReadFrequently:true});
  tilt.fillStyle="#808080";tilt.fillRect(0,0,side,side);
  const bearing=randomSequence(seed*47+3503);
  const sn=sin(spec.angle),cs=cos(spec.angle);
  const clustered=["dab","moss","grain","needle"].includes(spec.tip);
  const broad=spec.tip==="cloud";

  // Initial broad wash and individual dry guide hairs use the same pressure
  // profile as the tip. More saturated middle passes are the actual stamps.
  function lay(x,y,r,l,a,arch,pressure,t,layer,stamp){
    const direction=a-spec.angle+(bearing()-.5)*(.91+dry*.43);
    const slant=clamp(.5+direction*.313);
    let path=null;
    const s=sin(a),c=cos(a);
    let ax=c*l,ay=s*l,bx=-s*r,by=c*r,bound;
    if(stamp){
      const span=min(.93,l*(clustered?1.98:1.39));
      const narrow=clamp((width/length)*4.11,.382,1.12);
      const height=span*mix(narrow,1,clustered?.74:.11)*(.82+bearing()*.36);
      // R(direction) * Scale * R(-recipe.angle) preserves local proportions.
      ax=c*span*cs+s*height*sn; ay=s*span*cs-c*height*sn;
      bx=c*span*sn-s*height*cs; by=s*span*sn+c*height*cs;
      bound=.724*max(span,height);
    }else{
      const [left,peak,right,where]=pressureProfiles[layer===0?"cloud":spec.tip];
      const pivot=where-.5+(random()-.5)*.123;
      const up=peak*(.89+random()*.26);
      const curve=arch/r;
      path=new Path2D();
      path.moveTo(-.5,-left);
      path.quadraticCurveTo(-.26+pivot*.42,curve-up,pivot,curve-up);
      path.quadraticCurveTo(.3+pivot*.48,curve-peak*.926,.5,-right);
      path.lineTo(.465,right);
      path.quadraticCurveTo(.29+pivot*.51,curve+peak,pivot,curve+peak);
      path.quadraticCurveTo(-.27+pivot*.43,curve+peak*.96,-.454,left);
      path.closePath();
      ctx.fillStyle=rgbStyle(pigmentAt(spec,t));
      tilt.fillStyle=rgbStyle([slant,slant,slant]);
      bound=l*.72+r*1.43+abs(arch);
    }
    const pigment=Math.round(t*(inksAcross-1)),angle=Math.round(slant*(inksAcross-1));
    ctx.globalAlpha=clamp(pressure*(stamp?1.29:1.-dry*.43));
    tilt.globalAlpha=clamp(pressure*(stamp?1.54:1.02));
    // Every stroke crossing a tile boundary is repeated on the opposite side.
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(x+i< -bound||y+j< -bound||x+i>1+bound||y+j>1+bound)continue;
      ctx.setTransform(ax*side,ay*side,bx*side,by*side,(x+i)*side,(y+j)*side);
      tilt.setTransform(ax*side,ay*side,bx*side,by*side,(x+i)*side,(y+j)*side);
      if(stamp){
        ctx.drawImage(strip,pigment*d,0,d,d,-.5,-.5,1,1);
        tilt.drawImage(strip,angle*d,d,d,d,-.5,-.5,1,1);
      }else{
        ctx.fill(path);tilt.fill(path);
      }
    }
  }
  for(let layer=0;layer<3;layer++){
    const strokes=layer===0?47:layer===1?count:floor(count*(water>0?.27:.68));
    for(let i=0;i<strokes;i++){
      const x=random(),y=random();
      const area=noise2(x*4.1,y*4.1,seed);
      const t=clamp(((random()-.5)*(broad?.88:.69)+(area-.5)*.31)*(water>0?.847:water<0?1.23:1)+.5);
      const angle=spec.angle+(random()-.5)*spread+(area-.5)*.66;
      const k=(.43+random()*.94)*(layer===2?.39:1.);
      const r=(layer===0?.137*k:width*k)*(water>0?1.34:water<0?.76:1),l=layer===0?.54*k:length*k;
      const bend=(random()-.5)*curve*l;
      const pressure=(layer===0?(broad?.397:.419):(broad?.655:weight))*(.37+.63*random());
      const stamp=broad||(layer===1 && i%6!==0)||(layer===2 && i%4===1);
      lay(x,y,r,l,angle,bend,pressure,t,layer,stamp);
    }
  }
  if(water<0){
    // Separate hairs skip the tooth of the paper. Keep the fans irregular
    // and a little curved, even on the long bamboo and stratified strokes.
    const bunches=clustered?79:45;
    for(let i=0;i<bunches;i++){
      const x=random(),y=random(),a=spec.angle+(random()-.5)*spread*.98;
      const lift=random()>.42;
      const l=clamp((.10+length*.88)*(.51+random()*.61),.084,.421);
      const scythe=(random()-.5)*l*curve*.61;
      const hairs=5+floor(random()*9);
      for(let hair=0;hair<hairs;hair++){
        const gap=(hair-hairs*.5+random()*.4)*.004;
        const off=(random()-.5)*l*.39;
        const X=x+off*cos(a)-gap*sin(a),Y=y+gap*cos(a)+off*sin(a);
        const tone=lift?.884+.116*random():.17*random();
        lay(X-floor(X),Y-floor(Y),.00091+.0021*random(),l*(.55+.45*random()),a+(random()-.5)*.052,
          scythe,.38+.48*random(),tone,2,false);
      }
    }
  }else if(water>0){
    // A larger pass of the same saturated nib pools over several original
    // marks. Shallow and deep glazes overlap without displacing the subject.
    for(let i=0;i<(clustered?39:22);i++){
      const x=random(),y=random(),angle=spec.angle+(random()-.5)*spread;
      const length=(clustered?.14:.31)*(.82+random()*.96);
      const v=random()<.54?.089:.94;
      lay(x,y,length*.32,length,angle,0,.327+random()*.354,v,1,true);
    }
  }
  const rgba=pigmentFlow(ctx,side,spec,seed,water);
  const directions=tilt.getImageData(0,0,side,side).data;
  for(let i=3;i<rgba.length;i+=4)rgba[i]=directions[i-3];
  tile.glPigment=new Uint8Array(rgba.buffer);
  return tile;
}
function studyBrushes(id,tips=false) {
  return {swatches:brushSets[id].map((spec,j)=>renderBrush(spec,nibSeed(id,j),brushResolution,tips))};
}
