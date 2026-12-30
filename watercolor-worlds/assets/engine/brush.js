"use strict";

// Brush atlas, surface relief and rigid-body operations shared with 溪岸水彩.
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const add = (a, b) => a.map((v, i) => v + b[i]);
const subtract = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = a => scale(a, 1 / (Math.hypot(...a) || 1));

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function hash2(x, y, seed = 0) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ Math.imul(seed, 2654435761);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy);
  return mix(
    mix(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), fx),
    mix(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), fx),
    fy
  );
}

const featuredStroke = {
  // In the rock's own XY plane, shared by the front pigment and the marker overlay.
  points: [[-.34, -.19], [-.10, -.04], [.43, .34]],
  widths: [.028, .135, .038],
  color: [131, 169, 163],
  strength: .90
};
const paintSize = 768;
const paintScale = .275;
const slatePigments = [
  [222, 214, 197], [196, 187, 171], [167, 146, 115], [205, 168, 118],
  [164, 162, 157], [132, 135, 151], [112, 128, 141], [84, 103, 119],
  [137, 158, 149], [179, 193, 186], [232, 224, 208]
];

function paintAtlas(seed, showFeatured) {
  const random = randomSequence(seed);
  const pixels = new Uint8Array(paintSize * paintSize * 4);
  for (let y = 0; y < paintSize; y++) {
    for (let x = 0; x < paintSize; x++) {
      const u=(x/paintSize-.5)/paintScale, v=(y/paintSize-.5)/paintScale;
      const line = v-u*.42+(noise2(u*2.4,v*2.2,seed)-.5)*.17;
      const ledge = .55+.22*Math.sin(line*4.14)+.105*Math.sin(line*9.29);
      const wash = noise2(x/115,y/82,seed)-.5;
      const granule = hash2(x,y,seed)-.5;
      const index = (y*paintSize+x)*4;
      pixels[index] = mix(138,199,ledge) + wash*18 + granule*6;
      pixels[index+1] = mix(148,191,ledge) + wash*16 + granule*6;
      pixels[index+2] = mix(157,176,ledge) + wash*13 + granule*5;
      pixels[index + 3] = 128;
    }
  }

  function sweep(stroke, salt) {
    const toPixel = coordinate => (coordinate * paintScale + .5) * paintSize;
    const points = stroke.points.map(point => point.map(toPixel));
    const widths = stroke.widths.map(width => width * paintScale * paintSize);
    const extent = Math.max(...widths) + 9;
    const left = Math.max(0, Math.floor(Math.min(...points.map(p => p[0])) - extent));
    const right = Math.min(paintSize - 1, Math.ceil(Math.max(...points.map(p => p[0])) + extent));
    const bottom = Math.max(0, Math.floor(Math.min(...points.map(p => p[1])) - extent));
    const top = Math.min(paintSize - 1, Math.ceil(Math.max(...points.map(p => p[1])) + extent));
    const angleToLight = 38 + hash2(salt, seed, 193) * 180;
    const segments = points.slice(0, -1).map(([x, y], i) => {
      const dx = points[i + 1][0] - x, dy = points[i + 1][1] - y;
      return { x, y, dx, dy, length2: dx * dx + dy * dy };
    });
    const axis = normalize(subtract(points[2], points[0]));
    for (let y = bottom; y <= top; y++) {
      for (let x = left; x <= right; x++) {
        let edge = -100;
        for (let i = 0; i < segments.length; i++) {
          const s = segments[i];
          const t = clamp(((x - s.x) * s.dx + (y - s.y) * s.dy) / s.length2);
          const radius = mix(widths[i], widths[i + 1], t);
          edge = Math.max(edge, radius - Math.hypot(x - s.x - s.dx * t, y - s.y - s.dy * t));
        }
        if (edge < -7) continue;
        const along = x * axis[0] + y * axis[1];
        const across = -x * axis[1] + y * axis[0];
        const dryEdge = (noise2(along / 7, across / 3, salt) - .5) * Math.min(12, 3 + extent / 3);
        const bristle = noise2(along / 33, across / 1.9, salt);
        const granule = hash2(x, y, salt);
        const shape = smooth(-1.7, 1.9, edge + dryEdge);
        const dryBrush = smooth(.12, .69, bristle);
        const settlement = noise2(along / 7.8, across / 6.2, salt + 97);
        const dryRim = 1-smooth(.4,4.1,edge);
        const drying = mix(.94,1,dryBrush)*mix(.64,1,dryBrush*dryRim+1-dryRim);
        const opacity = shape*stroke.strength*drying*mix(.87,1,settlement);
        const pigment = (granule-.5)*6+(bristle-.5)*3+(settlement-.5)*10;
        const index = (y * paintSize + x) * 4;
        for (let channel = 0; channel < 3; channel++) {
          pixels[index + channel] = mix(pixels[index + channel], stroke.color[channel] + pigment, opacity);
        }
        pixels[index + 3] = mix(pixels[index + 3], angleToLight, opacity);
      }
    }
  }

  function scatter(count,sizeRange,radiusRange,pressure,salt,coherence) {
    for (let i = 0; i < count; i++) {
      const x = mix(-1.85, 1.85, random()), y = mix(-1.55, 1.55, random());
      const angle = mix(.20,.76,random());
      const length = mix(...sizeRange, random());
      const radius = mix(...radiusRange, random());
      const dx = Math.cos(angle) * length, dy = Math.sin(angle) * length;
      const chosen = slatePigments[Math.floor(random()*slatePigments.length)];
      const cx = clamp(Math.round((x*paintScale+.5)*paintSize),0,paintSize-1);
      const cy = clamp(Math.round((y*paintScale+.5)*paintSize),0,paintSize-1);
      const at = (cy*paintSize+cx)*4;
      const color = chosen.map((value,channel)=>mix(value,pixels[at+channel],coherence));
      sweep({
        points: [[x - dx * .5, y - dy * .5], [x + dx * .04, y + dy * .14], [x + dx * .5, y + dy * .5]],
        widths: [radius * .28, radius, radius * .22],
        color, strength: pressure * mix(.48, 1, random())
      }, seed + salt + i);
    }
  }

  scatter(44,[.51,2.18],[.119,.349],.84,100,.30);
  scatter(100,[.13,.69],[.019,.089],.64,240,.58);
  if (showFeatured) {
    const strata = [
      [[[-1.28,-.49],[-.85,-.27],[-.33,-.04]],[.025,.13,.014],[111,107,112],.88],
      [[[-1.21,-.39],[-.77,-.19],[-.35,.08]],[.02,.13,.025],[196,161,117],.85],
      [[[-.97,.03],[-.61,.24],[-.05,.56]],[.031,.157,.025],[229,222,200],.92],
      [[[-.39,.13],[.05,.37],[.54,.57]],[.022,.124,.05],[111,130,146],.82],
      [[[.09,.39],[.45,.58],[.78,.73]],[.025,.117,.034],[191,189,183],.88],
      [[[.12,-.43],[.51,-.19],[1.04,.12]],[.04,.168,.058],[124,134,153],.84],
      [[[.53,-.12],[.84,.03],[1.16,.22]],[.024,.126,.026],[146,132,105],.57]
    ];
    strata.forEach(([points,widths,color,strength], i) => sweep({points,widths,color,strength}, 470 + i));
    sweep({
      points: [[-.54, -.36], [-.07, -.11], [.46, .32]], widths: [.02, .175, .034],
      color: [89, 115, 133], strength: .87
    }, 488);
    sweep(featuredStroke, 502);
    sweep({
      points: [[-.72, .08], [-.35, .30], [.04, .53]], widths: [.015, .105, .024],
      color: [221, 191, 147], strength: .84
    }, 549);
    const chips=[
      [[[-.88,-.12],[-.79,-.05],[-.68,-.045]],[.021,.047,.009],[121,139,144]],
      [[[-.72,-.23],[-.62,-.18],[-.56,-.09]],[.009,.036,.015],[133,142,145]],
      [[[-.19,.23],[-.12,.29],[-.025,.315]],[.009,.021,.013],[124,135,139]],
      [[[.05,-.25],[.14,-.21],[.28,-.12]],[.017,.042,.010],[104,128,141]],
      [[[.42,-.09],[.51,-.04],[.65,-.018]],[.009,.038,.014],[128,137,146]],
      [[[.57,.02],[.64,.047],[.74,.10]],[.009,.023,.004],[219,211,188]],
      [[[.65,.38],[.72,.44],[.84,.46]],[.010,.034,.008],[157,154,151]]
    ];
    chips.forEach(([points,widths,color],i)=>sweep({points,widths,color,strength:.58},582+i));
  }
  scatter(310,[.014,.145],[.004,.028],.53,710,.46);
  scatter(100,[.008,.036],[.004,.011],.48,1260,.39);
  return pixels;
}

function createNormalTexture() {
  const side = 256;
  const relief = new Float32Array(side * side);
  const pixels = new Uint8ClampedArray(side * side * 4);
  function wrappedNoise(x,y,cells,seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(0,1,x-ix), fy = smooth(0,1,y-iy);
    const wrap = n => (n % cells + cells) % cells;
    const at = (a,b) => hash2(wrap(a),wrap(b),seed);
    return mix(mix(at(ix,iy),at(ix+1,iy),fx),mix(at(ix,iy+1),at(ix+1,iy+1),fx),fy);
  }
  for (let y=0; y<side; y++) {
    for (let x=0; x<side; x++) {
      const u = x / side, v = y / side;
      const broad=wrappedNoise(u*7,v*7,7,119);
      const cleavage=wrappedNoise(u*15,v*15,15,159);
      const weather=wrappedNoise(u*28,v*28,28,177);
      const grain=wrappedNoise(u*48,v*48,48,211);
      const pits=wrappedNoise(u*91,v*91,91,223);
      const fold=.5+.5*Math.sin(6.283185*(v*8-u*5+cleavage*.64+weather*.18));
      const strata=fold**8*smooth(.22,.67,broad);
      const finePit=smooth(.10,.49,pits)*(1-smooth(.18,.80,weather));
      relief[y*side+x]=broad*.33+weather*.22+grain*.18+strata*.10+finePit*.068;
    }
  }
  const at = (x,y) => relief[(y + side) % side * side + (x + side) % side];
  for (let y=0; y<side; y++) {
    for (let x=0; x<side; x++) {
      const i = (y*side+x)*4;
      pixels[i] = 128 + (at(x+1,y)-at(x-1,y))*610;
      pixels[i+1] = 128 + (at(x,y+1)-at(x,y-1))*610;
      pixels[i+2]=relief[y*side+x]*285;
      pixels[i+3]=255;
    }
  }
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

function createPaintTexture(seed, showFeatured) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, paintSize, paintSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, paintAtlas(seed, showFeatured));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

const identityRotation = [0,0,0,1];

function rotateVector(p,q) {
  const axis = q.slice(0,3);
  return add(p,scale(cross(axis,add(cross(axis,p),scale(p,q[3]))),2));
}

function advanceRotation(q, spin, duration) {
  const speed = Math.hypot(...spin);
  if (speed < .001) return q;
  const angle = speed * duration * .5;
  const axis = scale(spin,Math.sin(angle)/speed);
  const vector = q.slice(0,3);
  const w = Math.cos(angle);
  return normalize([...add(add(scale(vector,w),scale(axis,q[3])),cross(axis,vector)),w*q[3]-dot(axis,vector)]);
}

function stoneSupport(stone) {
  if(stone.support?.rotation===stone.rotation)return stone.support;
  const rotated=stone.corners.map(p=>rotateVector(p,stone.rotation));
  const height=rotated.map(p=>p[1]);
  const bottom=Math.min(...height),top=Math.max(...height);
  const spanX=Math.max(...rotated.map(p=>Math.abs(p[0])));
  const spanZ=Math.max(...rotated.map(p=>Math.abs(p[2])));
  const band=.010+stone.radius*.034;
  const contacts=rotated.filter(p=>p[1]<bottom+band);
  const span=axes=>[Math.min(...axes),Math.max(...axes)];
  const x=span(contacts.map(p=>p[0]));
  const z=span(contacts.map(p=>p[2]));
  const lean=(a,b)=>a>0?a:b<0?b:0;
  const fulcrum=[lean(...x),bottom,lean(...z)];
  const result={bottom,top,spanX,spanZ,arm:fulcrum,rotation:stone.rotation,rotated};
  stone.support=result;
  return result;
}

function resolveStoneCollision(a,b) {
  if (!a.active && !b.active && !a.held && !b.held) return;
  const imA = a.held ? 0 : 1/a.mass, imB = b.held ? 0 : 1/b.mass;
  const mobility = imA + imB;
  if (mobility === 0) return;
  const between = subtract(b.position,a.position);
  const A = stoneSupport(a), B = stoneSupport(b);
  const limits = [A.spanX+B.spanX,between[1]>=0 ? A.top-B.bottom : B.top-A.bottom,A.spanZ+B.spanZ]
    .map((v,i)=>v*[.949,.978,.951][i]);
  const relative = between.map((v,i) => v / limits[i]);
  const distance = Math.hypot(...relative);
  if (distance >= 1) return;

  let normal=distance>.0001?normalize(relative.map((v,i)=>v/limits[i])):[1,0,0];
  // A nearly centred drop is unstable on two rough convex surfaces. Use a
  // small eccentric contact so it can roll off instead of balancing forever.
  if(abs(normal[1])>.989 && a.grounded!==b.grounded)normal=normalize(add(normal,[.137,0,-.073]));
  if(a.grounded && b.grounded && Math.hypot(normal[0],normal[2])>.20) {
    normal=normalize([normal[0],0,normal[2]]);
  }
  const depth = (1-distance) * Math.hypot(...normal.map((v,i)=>v*limits[i]));
  const correction = scale(normal,Math.max(0,depth-.005)*.61/mobility);
  if (imA) a.position = subtract(a.position,scale(correction,imA));
  if (imB) b.position = add(b.position,scale(correction,imB));

  const approach = dot(subtract(b.velocity,a.velocity),normal);
  if (approach > -.018) {
    if (depth > .023 && imA) a.active = true;
    if (depth > .023 && imB) b.active = true;
    return;
  }

  const impulse = scale(normal,-approach*1.31/mobility);
  if (imA) {
    a.velocity = subtract(a.velocity,scale(impulse,imA));
    a.spin = add(a.spin,scale([normal[2],0,-normal[0]],approach *.33));
    a.active = true;
    a.still = 0;
  }
  if (imB) {
    b.velocity = add(b.velocity,scale(impulse,imB));
    b.spin = add(b.spin,scale([normal[2],0,-normal[0]],-approach *.38));
    b.active = true;
    b.still = 0;
  }
}

function hitTriangle(origin, direction, a, b, c) {
  const edgeA = subtract(b,a), edgeB = subtract(c,a);
  const perpendicular = cross(direction,edgeB);
  const determinant = dot(edgeA,perpendicular);
  if (Math.abs(determinant) < .0000001) return Infinity;
  const local = subtract(origin,a);
  const u = dot(local,perpendicular) / determinant;
  if (u < 0 || u > 1) return Infinity;
  const across = cross(local,edgeA);
  const v = dot(direction,across) / determinant;
  if (v < 0 || u + v > 1) return Infinity;
  const distance = dot(edgeB,across) / determinant;
  return distance >= 0 ? distance : Infinity;
}
