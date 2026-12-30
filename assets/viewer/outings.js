"use strict";
// Three optional studies. Keep their state separate from the painting itself.
// A new tap is the only thing that can start sound. For an edited film the
// camera director can read the same contacts without opening an audio device.
const PaperOuting=(()=>{
  const kinds={1:"听啄木鸟",2:"送蟹回家",18:"走近桥洞"};
  function bridge(narrow=false){
    return {yaw:.087,pitch:.078,zoom:narrow?2.15:3.827,center:[.018,.573,-.14]};
  }
  function bird(w,narrow=false){
    return {yaw:-.079,pitch:.159,center:blend3(w.animal.body.p,w.animal.hole,.296),zoom:narrow?5.49:8.804};
  }
  const crabView=(narrow=false)=>({yaw:.048,pitch:.553,center:[-.289,.201,1.649],zoom:narrow?3.518:5.646});
  function listen(w){
    if(w.animal?.species!=="woodpecker")throw Error("需要啄木鸟所在的场景");
    w.stirTime=-99;w.time=.382;w.update(0,0);
    let contact=false,runs=0;
    function step(){
      const next=w.animal.contact>.457;
      const newTap=next&&!contact;
      if(newTap)runs++;
      contact=next;
      return newTap;
    }
    return {step,get taps(){return runs;}};
  }
  // A short noise burst and two damped wood resonances, no samples or files.
  function knock(i,sr){
    const samples=new Float32Array(Math.round(.134*sr)),random=randomSequence(i*177+3181);
    const scale=1+.077*sin(i*5.21);
    let body=0;
    for(let j=0;j<samples.length;j++){
      const t=j/sr;
      body=.713*body+.287*(2*random()-1);
      const edge=body*3.467*exp(-t*301);
      const pulse=(.38*sin(2413*t*scale)+.296*sin(6043*t*scale))*exp(-t*62)+.219*sin(11406*t)*exp(-t*167);
      samples[j]=clamp((pulse+edge)*(1-exp(-t*4118)),-1,1)*(.657+.067*cos(i*8.15));
    }
    return samples;
  }
  function crossing(w){
    if(w.id!==2)throw Error("需要红树林");
    const home=[-.655,1.726],start=[.079,1.702];
    const find=x=>w.actors.find(a=>abs(a.origin[0]-x)<.0001&&abs(a.origin[2]-1.66)<.029);
    const leader=find(-.77),child=find(.19);
    if(!leader||!child)throw Error("找不到招潮蟹");
    const mark=w.stones[3],old=saveStones(w),savedRings=w.rings.slice();
    const base=leader.animate,follow=child.animate;
    stonesHome(w);
    Object.assign(mark,{position:[-.307,.313,1.659]});
    mark.position[1]=rockRestY(w,mark,stoneSupport(mark));
    let elapsed=0,clear=false,reached=false;
    leader.animate=(self,t)=>{
      // Legs keep their alternation; the body moves sideways and then settles
      // at the real burrow drawn in tidalRoots, beside the other little crab.
      base(self,t,99);
      const progress=smooth(0,1.566,elapsed),step=sin(elapsed*24.22);
      const dip=smooth(1.594,2.214,elapsed);
      const x=mix(start[0],home[0],progress)+(1-progress)*.021*sin(t*3.63);
      const z=mix(start[1],home[1],progress)-.033*dip+.021*sin(progress*TAU);
      self.p=w.at(x,z,.003+.008*abs(step)*sin(progress*Math.PI));
      self.yaw-=.488*dip;self.roll+=.054*dip;
      self.beat+=sin(progress*Math.PI)*.631*step;
    };
    child.animate=(self,t)=>{
      follow(self,t,99);
      self.p=w.at(.71+.039*sin(t*1.56),1.523,.003);
    };
    w.update(0,0);
    function step(dt){
      const threshold=leader.p[0]+.032;
      clear=!mark.held&&!w.stones.some(s=>{
        const [x,y,z]=s.position;
        if(y>.56&&s.held)return false;
        return hypot(x-clamp(x,home[0],threshold),z-home[1])<s.radius+.199;
      });
      if(clear&&!reached)elapsed+=dt;
      if(elapsed>=2.228)reached=true;
      leader.animate(leader,w.time);
    }
    function end(){
      leader.animate=base;child.animate=follow;
      resumeStones(w,old);w.rings=savedRings;w.update(0,0);
    }
    return {mark,leader,step,end,get elapsed(){return elapsed;},get clear(){return clear;},get home(){return reached;}};
  }
  return {kinds,bridge,crabView,bird,listen,knock,crossing};
})();
