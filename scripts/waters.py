"""Surface studies. Values are studio controls, not physical measurements."""
import math
import landscapes

def appearance(r):
    p=r["params"];i=int(r["id"][1:])
    features={19:"glint",24:"pool",41:"vortex",58:"jet",63:"frazil",65:"pancake",66:"lead",67:"polynya"}
    look={"type":r["type"],"feature":features.get(i,"plain"),**{k:p[k] for k in ("mirror","foam","veil")}}
    return dict(look=look,chop=round(.0144*p["chop"],3),drift=round(.0148*p["drift"],3),
                colors=[p["shore"],p["deep"]])

def basin(r,q,seed,plants):
    i=int(r["id"][1:]);typ=r["type"]
    q.pop("garden",None)
    t=q["terrain"]
    t.update(roughness=.024,base=.142,hills=[[-1.23,-1.19,.93,.74,.243],[1.461,-.685,.83,.52,.132]],colors="a69372 bdaa7c 81905d".split())
    q["camera"].update(pitch=34,yaw=12,target=[0,.142,0],zoom=.834)
    q["brushes"][-1].update(id=8,strength=.483)
    q["plants"].update(grass=83,gravel=54)
    water=landscapes.water([[-1.09,.22,1.136],[-.357,-.034,1.393],[.588,.376,1.279],[1.224,.179,.821]],depth=.501)
    water.update(appearance(r)); q["water"]=water
    def rock(x,z,size,rotation=0,c="77766d",kind="slab"):
        q["rocks"].append(dict(kind=kind,at=[x,z],size=size,color=c,rotation=rotation,roughness=.094,seed=seed%99999001+len(q["rocks"])+3))
    def bar(x,z,rx,rz,a):
        water.setdefault("bars",[]).append(dict(at=[x,z],radii=[rx,rz],angle=a))
    def plant(g,id,x,z,h):
        q.setdefault(g,[]).append(plants(id,seed%99999001+len(q[g])+113,[x,z],h))
    def edge():
        rock(-1.15,-1.086,[.482,.367,.307],13)
        rock(-1.652,-.851,[.243,.227,.198],13,"999381","round")
        rock(1.852,.723,[.351,.267,.235],-35,"867966","round")
    if typ in ("swell","breeze","breaker") or i in (19,20,40,41,60,61,62,63,64,65,66,67):
        water.update(path=[[-2.81,.697,1.836],[-.168,.65,2.143],[2.55,.285,1.973]],depth=.656,bank=.56)
        q["camera"].update(yaw=10,pitch=29,target=[0,.047,.149],zoom=.801)
        t["colors"]="947f66 ccb180 b4a573".split()
        t["base"]=.097
        q["plants"].update(grass=17,gravel=44)
        if typ=="breaker":
            # Incoming crests travel from the back of the study to the sand.
            water.update(path=[[-2.63,-.86,1.92],[-.051,-.55,1.786],[2.9,-.86,1.816]],bank={55:.897,56:.317,57:.109,58:.426,59:.812}[i],depth=.323)
            t.update(hills=[[1.519,1.651,.423,.367,.073]],base=.093)
            rock(1.907,.936,[.401,.181,.208],11)
            rock(1.51,.863,[.227,.09,.145],7,"937e69","round")
        elif typ=="ice":
            water.update(bank=.412,depth=.69)
            t["colors"]="546477 889299 dfdcd6".split()
            q["plants"].update(grass=0,gravel=0)
            rock(1.04,-1.53,[.595,.469,.351],-15,"586777")
            rock(1.55,-1.39,[.311,.695,.409],-25,"8f9394")
        elif i in (60,61,62):
            water.update(depth=.497,bank=.443)
            arcs=range(15) if i==62 else range(3,12)
            for j in arcs:
                a=2*math.pi*j/16.
                bar(round(1.704*math.cos(a),4),round(1.12*math.sin(a),4),.317,.117,(22.5*j+90)%360)
            t.update(base=.051,roughness=.009,colors="c8b384 d8c990 97a55c".split())
        else:
            rock(-1.353,-1.227,[.518,.317,.433],13)
            rock(-1.886,-1.144,[.31,.25,.218],23,"645f59")
            rock(-1.035,-.981,[.257,.179,.151],38,"857e6c","round")
            if i==19:q["light"]["start"]=.53
            if i==40:water["path"][0]=[-2.68,.312,.366]
    elif i in (17,18,1,24,31,38,39):
        if i==31:
            water.update(path=[[-1.064,.86,.347],[-1.629,.028,.402],[-1.173,-1.019,.488],[.05,-1.21,.431],[1.344,-.824,.474],[1.63,.116,.369],[.918,1.059,.331]])
        elif i==24:water["depth"]=.814
        edge()
        plant("trees","T39" if i!=24 else "T25",-1.812,-.666,1.194)
        plant("herbs","G58",1.977,-.231,.342)
        q["camera"].update(pitch=28,target=[0,.342,0])
    elif i in (32,33,35):
        t["colors"]="564f49 807b73 87806f".split()
        t.update(hills=[[-1.87,-.471,.985,.883,.776],[1.379,-.94,.992,.683,.559]])
        if i==35:
            water.update(path=[[-.126,-3,.658],[-.317,-.871,.681],[.207,.411,.709],[.478,3,1.181]],depth=.808)
            q["camera"].update(yaw=4)
        for j in range(6):
            a=(j+1)*.85
            x,z=round(2.133*math.cos(a),4),round(-1.36*math.sin(a),4)
            if i==35 and abs(x)<.82:continue
            rock(x,z,[.698,.938-.112*(j%4),.41],12+j*23,"646671" if j%2 else "767884","granite")
            if i!=35 and j==2:break
        q["camera"].update(target=[0,.482,0],zoom=.775)
    elif typ=="marsh":
        t.update(base=.115,colors="695d3e 83733d 8e9b52".split())
        water.update(path=[[-2.83,.79,.475],[-1.237,-.499,.888],[.238,.787,.727],[1.281,-.396,.916],[2.818,-.16,.456]],depth=.164,bank=.133)
        for v in [[-.959,-.489,.417,.217,23],[.679,.128,.17,.499,-34],[1.829,-.513,.363,.296,29]]:
            bar(*v)
        if i==42:
            plant("trees","T04",-1.649,-1.047,1.231)
            plant("trees","T03",-.936,-.517,1.432)
            plant("trees","T04",1.645,-1.01,.965)
        for j,(x,z) in enumerate([[-1.572,.877],[-1.793,.798],[-1.254,.698],[-1.143,.559],[.43,-.938],[.732,-.959],[1.763,.43],[1.251,.836],[1.376,.71],[.872,1.312]]):
            plant("herbs",["G43","G44","G49","G58","G22"][i-42],x,z,(.394+.067*(j%3))*(.483 if i==45 else 1))
        q["plants"]["grass"]=421
    elif typ=="thermal":
        t.update(hills=[],base=.091,roughness=.019,colors="bc8740 d7b567 d7c392".split() if i==48 else "b99f83 d0ba94 ddcbac".split())
        water.update(path=[[-.61,-.173,.807],[.153,.121,1.29],[.69,.052,.842]],depth=.661 if i<49 else .271,bank=.548)
        q["plants"].update(grass=0,gravel=19)
        if i==49:
            water.update(path=[[-1.327,-.137,.795],[-.191,.085,.866],[1.136,.04,.877]])
            for x in [-.594,.426]:bar(x,0,.131,.886,4)
        elif i==48:water.update(bank=1.017)
        for x,z,s in [[-1.152,-1.061,.39],[1.463,.128,.275],[1.267,-.629,.421]]:
            rock(x,z,[s,.143,.196],36,"c6ae7a","round")
        q["camera"].update(pitch=43,zoom=1.019)
    elif typ=="tide":
        water.update(path=[[-.71,3.25,2.45],[-.322,1.044,1.22],[.144,.286,.57],[-.465,-.813,1.029],[-.159,-2.68,.894]],bank=.478,depth=.436)
        edge()
    else:
        q["camera"].update(pitch=43,yaw=14,zoom=.823)
        water.update(path=[[-.523,-3,.642],[.29,-1.179,.791],[-.592,.353,.806],[.361,1.373,.727],[.527,3,.83]],depth=.329,bank=.191)
        if typ=="rapid":
            water.update(depth=.177 if i==23 else .296)
            for j,(x,z) in enumerate([[-.792,.179],[.63,.392],[.655,-.798],[-.551,-1.079],[.907,1.04],[-1.186,.373]]):
                rock(x,z,[.293,.217+j%3*.056,.239],11+j*21,"7a7262","round" if i!=27 else "slab")
            if i==27:
                water.update(path=[[.14,-3,.392],[-.307,-.436,.468],[.19,.876,.397],[-.058,3,.595]])
                for x in [-1.237,1.132]:rock(x,-.51,[.659,.699,.881],-13,"665f55","granite")
            if i in (21,22,23,69):
                for j in range(2 if i!=23 else 3):
                    for k in range(3):
                        x=round(.343*k-.378-(j%2)*.328,3);z=round(-1.231+.81*j+.059*k,3)
                        rock(x,z,[.214,.222 if i!=23 else .142,.156],12,"8b7d67","round")
            if i>=68:
                q["camera"].update(pitch=24,yaw=15,target=[0,.328,0],zoom=.97)
                water.update(path=[[.043,-.99,.61],[.057,-.016,1.127],[.14,.647,1.164],[-.332,3,.631]],depth=.38)
                rock(-.115,-.854,[.743,1.191,.496],1,"68625b","granite")
                rock(-.852,-1.123,[.574,.927,.423],12,"777363","granite")
                water["falls"]=[dict(lip=[-.128,-.76],foot=[-.112,.02],width=.217 if i==70 else .527)]
                if i==69:
                    rock(.517,-.929,[.344,.717,.383],-10,"6c726f","granite")
                    water["falls"].append(dict(lip=[.491,-.755],foot=[.412,.047],width=.234))
                if i==70:water["falls"][0].update(lip=[.019,-.713],foot=[.094,-.058])
        elif i in (28,29,30,34,36,37):
            water.update(path=[[-1.937,-2.479,.517],[-.176,-1.43,.897],[1.351,-.439,.953],[.918,.119,.934],[-1.418,.937,.891],[-.59,2.434,.747]],depth=.516 if i!=29 else .273)
            if i in (30,34):
                bar(.67,-.662,.59,.159,33)
                bar(-.177,.539,.638,.184,-19)
                bar(-.927,1.236,.413,.117,64)
            if i==37:plant("trees","T37",-1.34,-.379,1.371)
            t["colors"]="966e45 c19f62 a8a760".split()
        else:
            if i==26:water.update(path=[[-.45,-3,.36],[.47,-1.317,.569],[-.46,-.395,1.297],[-.582,.32,.231],[.279,1.125,1.004],[.211,3,.364]])
            edge()
    q["camera"]["zoom"]=round(min(1.267,q["camera"]["zoom"]*1.354),3)
    return q
