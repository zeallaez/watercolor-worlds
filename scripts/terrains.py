"""Assembly rules for mountain, cave, coast, valley and desert families."""
import math
import random
import landscapes

def assemble(r,seed):
    ident=r["id"];code=r["params"]["model"]
    num=int(ident[1:]);height=r["params"]["rise"]
    if num<=len(landscapes.ROWS):
        assert landscapes.ROWS[num-1][0]==code
        q=landscapes.plate(num-1,seed)
        if q["terrain"].get("relief"):
            q["terrain"]["relief"].update(rise=height,bearing=r["params"]["bearing"],cut=r["params"]["cut"])
        return q
    def like(name):
        return landscapes.plate(next(i for i,q in enumerate(landscapes.ROWS) if q[0]==name),seed)
    rng=random.Random(seed);R=rng.uniform
    if code in ("straws","floor","curtain","flowstone","colonnade"):
        q=like("cave");c=q["rocks"][0]
        c.update(drips=r["params"]["count"],deposit=code)
        c["size"][1]*=height
        if code in ("floor","colonnade"):q["water"]=None
        q["camera"].update(yaw=-17 if code in ("curtain","flowstone") else -3,zoom=1.19)
        return q
    if code in ("conecluster","pinnacle","stonebridge"):
        q=like("cluster")
        if code=="conecluster":
            for v in q["rocks"]:v["size"][1]*=height
            q["rocks"].append(dict(kind="karst",form="peak",size=[.572,1.046,.521],at=[-.38,.087],color="858879"))
        elif code=="pinnacle":
            q["rocks"]=[]
            for j in range(4):
                for i in range(4):
                    x=(i-1.5)*.726+R(-.1,.1);z=(j-1.5)*.54-.461+R(-.118,.118)
                    w=R(.153,.273)
                    q["rocks"].append(dict(kind="granite",at=[x,z],size=[w,R(1.417,2.567)-j*.275,w*.79],
                        surface="flute",roughness=.12,weather=.56,tilt=R(-11,11),color="888882"))
            q["water"]=None
        else:
            q["rocks"]=[dict(kind="arch",form="coastal",at=[-.168,-.07],size=[1.699,2.16,.831],rotation=-13,tilt=-7,color="8f8c7b"),
                dict(kind="karst",at=[1.519,-.409],size=[.572,1.78,.613],color="7a816e",form="peak")]
            q["water"]=landscapes.water([[-.77,-3,.22],[-.411,-.706,.341],[-.34,.734,.449],[.416,3,.62]])
        return q
    if code in ("fin","hoodoo","alley","remnant","alcove","torstack"):
        q=like("danxia");q["rocks"]=[];q["plants"]["bushes"]=0
        def rock(x,z,w,h,d,shade="b3734e",kind="sandstone",**args):
            q["rocks"].append(dict(kind=kind,at=[x,z],size=[w,h,d],color=shade,**args))
        if code=="alley":
            q["water"]=landscapes.water([[-.781,-3,.423],[.129,-.981,.412],[-.261,.415,.434],[.435,3,.736]])
            for j in range(3):
                for i in (-1,1):rock(i*(1.128+.164*j),-1.096+.87*j,.696,2.413-.36*j+R(-.259,.236),.654,kind="danxia",tilt=5)
            q["camera"]["yaw"]=4
        elif code=="remnant":
            rock(-.69,-.37,.811,2.487,.722,kind="danxia",ledge=True)
            rock(.872,-.142,.716,.927,.491,kind="danxia")
        else:
            q["water"]=None
            if code=="hoodoo":
                for i in range(7):
                    x=(i-3)*.604+R(-.087,.063);z=R(-.729,.447);h=R(.863,2.18)
                    rock(x,z,R(.257,.351),h,.314,"bd7244",surface="undercut",roughness=.139,form="quartz",tilt=2)
                    # The large cap sits directly on the last surviving neck.
                    # A second ground-anchored block would cross the neck.
            elif code=="torstack":
                for i in range(6):
                    x=(i%3-1)*.818+R(-.155,.172);z=(i//3-.5)*.822
                    rock(x,z,.592,R(.797,1.828)-.316*(i//3),.609,"9d8878","granite",surface="joint",tilt=5,weather=.683)
            elif code=="alcove":
                for i in range(3):
                    rock((i-1)*1.121,-.457,.719,1.864+.318*(i%2),.571,surface="undercut",form="quartz",tilt=4)
            else:
                for i in range(5):
                    rock((i-2)*.733,R(-.643,.381),.275,R(1.234,2.513),R(.771,1.137),rotation=23,form="quartz",surface="joint",tilt=4)
                q["camera"].update(yaw=-29,pitch=29)
                q["terrain"]["hills"]=[[-1.02,-.14,1.261,1.006,.334],[1.01,-.184,.931,1.144,.243]]
        return q
    if code in ("lowyard","glacial","hanging","arete","tarn"):
        q=like(dict(lowyard="yardang",glacial="fjord",hanging="fjord",arete="horn",tarn="horn")[code])
        cfg=q["terrain"]["relief"];cfg.update(rise=height,cut=r["params"]["cut"],bearing=r["params"]["bearing"])
        if code=="lowyard":cfg["scale"]=.746
        if code=="arete":cfg["scale"]=.93
        if code=="glacial":
            # Small stream crossing an exposed glacial trough
            q["water"]=landscapes.water([[-.517,-3.61,.141],[.274,-.51,.173],[-.241,1.112,.181],[.837,3.06,.176]])
            cfg["scale"]=1.547
        if code=="tarn":
            cfg.update(at=[.074,-.52],scale=1.238)
            q["water"]=landscapes.water([[-.521,.514,.447],[.324,.481,.603],[.654,.812,.361]],"76b9ba 2f6167")
            q["terrain"]["hills"]=[[1.057,.475,.633,.736,.59],[-1.077,.603,.74,.967,.689]]
        return q
    q=like("sandsea");t=q["terrain"];cfg=t["relief"]
    cfg.update(kind=code,rise=height,scale=1.,bearing=r["params"]["bearing"],cut=r["params"]["cut"])
    if code in ("star","parabolic","reverse","longitudinal"):
        q["camera"].update(pitch=39,zoom=.957,target=[0,.444,0])
        return q
    t.update(roughness=.032,surface="graniteFloor",colors=["6b554b","b19470","c69a61"])
    if code in ("sinkhole","doline"):
        t["colors"]=["344337","626755","81955b"]
        q["camera"]["pitch"]=47
        q["plants"].update(grass=61,ferns=6)
        return q
    if code in ("cinder","caldera","lavaDome","esker","moraine"):
        t["colors"]=["555152","7f7164","70655d"]
        if code in ("moraine","esker"):q["plants"]["gravel"]=132
        if code=="caldera":q["camera"]["pitch"]=44
        return q
    if code in ("talus","fan","bajada","playa"):
        if code=="talus":
            cfg.update(kind="fault",at=[0,-.901],bearing=83,rise=1.609)
            for j in range(23):
                x=R(-1.97,1.91);z=R(-.659,.518)
                a=max(.071,R(.061,.241)*(1.-.64*z))
                q["rocks"].append(dict(kind="schist",surface="split",at=[x,z],size=[a,max(.069,.725*a),max(.076,.66*a)],tilt=R(-29,17),color="887164"))
            q["plants"]["gravel"]=59
        if code=="playa":
            q["water"]=landscapes.water([[-.528,.179,.346],[.673,-.16,.419]],"c4c5bc 96b8a6",.213)
            t["colors"]=["e3d8be","d5b789","b1875b"]
        return q
    return rivers(q,code,seed)
def rivers(q,code,seed):
    t=q["terrain"];t.pop("relief",None)
    t.update(base=.147,roughness=.014,colors=["8e7653","a1a05a","92a66a"],surface="earth")
    q["camera"].update(yaw=3,pitch=43,target=[0,.254,0])
    q["plants"].update(grass=96,gravel=13,bushes=4)
    stream=landscapes.water
    if code=="meander":
        q["water"]=stream([[-4,.113,.353],[-1.88,-1.592,.291],[-.624,-1.229,.33],[-.915,1.231,.294],[.364,1.511,.331],[1.072,-.810,.393],[1.768,-.796,.304],[3.831,1.103,.525]],"9db8a1 45776b")
    elif code=="oxbow":
        q["water"]=stream([[-3.47,1.737,.319],[-1.183,.933,.431],[.426,1.426,.389],[3.573,.426,.617]],"899f6b 456859")
        q["water"]["inlets"]=[[[-1.174,.113,.196],[-1.679,-.657,.249],[-.697,-1.46,.254],[.931,-1.427,.213],[1.392,-.629,.219],[.889,.173,.208]]]
    elif code=="braid":
        q["water"]=stream([[-4,.171,.416],[-1.135,.13,1.191],[1.116,-.261,1.276],[4,.123,.512]],"a8bb9f 4c8684")
        for i in range(6):
            x=(i%3-1)*1.353;z=(i//3-.5)*.719+.168*math.sin(i*3.753)
            q["water"].setdefault("bars",[]).append(dict(at=[x,z],radii=[.732+.084*math.sin(i),.187+.04*math.cos(i)],angle=-11+4*i))
    elif code=="wavecut":
        t.update(hills=[[-1,-1.251,1.375,.51,.902],[1.206,-1.19,1.08,.71,.555]],surface="graniteFloor")
        q["water"]=stream([[-4,1.513,1.19],[0,1.58,1.361],[4,1.113,1.125]])
        face=[(-1.936,-.441,.438,.691,.433),(-1.473,-.694,.655,1.071,.437),(-.697,-.838,.573,.793,.393),
              (-.402,-1.243,.493,.542,.376),(.652,-1.018,.364,.381,.271),(1.248,-.869,.649,.785,.387),
              (1.701,-.473,.411,.607,.318),(1.976,-.336,.246,.326,.311)]
        q["rocks"]=[dict(kind="reef",at=[x,z],size=[a,h,b],surface="undercut",color="837b69",tilt=7,rotation=(i%3)*12-17) for i,(x,z,a,h,b) in enumerate(face)]
    else:
        t.update(surface="sand",colors=["a08c74","d8c096","ebd9ad"])
        q["plants"].update(grass=37,bushes=0,gravel=4)
        if code=="barrier":
            q["water"]=stream([[-3.624,1.433,1.125],[.857,1.737,1.426],[4.44,1.512,1.361]],"86b7af 3f8387")
            q["water"]["inlets"]=[[[3.661,-1.936,.29],[1.827,-.787,.44],[-1.913,-.795,.467]]]
        elif code=="spit":
            q["water"]=stream([[-3.611,1.421,1.208],[.839,1.672,1.56],[2.359,-.643,1.286],[.16,-1.276,.586],[-1.831,-.816,.564]],"82c6c1 308497")
        elif code=="tombolo":
            q["water"]=stream([[-1.514,3.453,1.832],[-1.193,.052,1.042],[-2.758,-2.81,1.286],[-.11,-4.323,.529],[2.961,-2.824,1.739],[1.145,-.173,1.026],[1.651,3.172,1.329]],"80c8bd 317d98")
            t["hills"]=[[0,-1.326,.692,.54,.687]]
        elif code=="lagoon":
            q["water"]=stream([[-2.773,.299,.447],[-.783,.216,1.161],[.662,.139,1.217],[1.457,-.16,.865]],"84d8ca 2b9194")
        else:raise ValueError(code)
    return q
