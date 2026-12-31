#!/usr/bin/env python3
"""Read, parameterize and preview the original field studies without network calls."""
import argparse, json, sys, math, re, random
from pathlib import Path
from urllib.parse import urlsplit,quote
sys.dont_write_bytecode=True
import parametric as world,landscapes,terrains

HOME=world.ASSETS/"nature"
GROUPS=world.read_json(HOME/"groups.json")
INDEX={}
TYPES={}
for g in GROUPS:
    rows=world.read_json(HOME/(g["key"]+".json"))
    assert len({r["name"] for r in rows})==len(rows)
    for r in rows:
        assert r["id"].startswith(g["prefix"]) and r["id"] not in INDEX
        assert r["type"] in g["types"] and urlsplit(r["source"]).scheme=="https"
        assert r["note"] and r["params"]
        INDEX[r["id"]]={"group":g["key"],**r}
        TYPES[r["id"]]=g["types"][r["type"]]
def lookup(key):
    k=key.upper()
    if k in INDEX:return INDEX[k]
    candidates=[v for v in INDEX.values() if v["name"]==key or v.get("latin","").lower()==key.lower()]
    if len(candidates)!=1:raise ValueError("样本名需要唯一，请查找后使用编号 "+key)
    return candidates[0]

def find(terms):
    for i,r in INDEX.items():
        line="  ".join([i,r["name"],TYPES[i],r.get("latin",""),r.get("alias",""),r["note"]])
        if all(v.casefold() in (line+" "+r["type"]+" "+r["group"]).casefold() for v in terms):print(line)

def base_study(row,seed):
    ident=row["id"];p=row["params"]
    q=world.read_json(world.EXAMPLES/"stone.json")
    q.pop("imprint",None)
    q.update(seed=seed,trees=[],rocks=[],life=[],props=[],stones=[],water=None,
        camera=dict(yaw=-12,pitch=19,span=3.64,target=[0,1.048,0],zoom=1.176),
        garden=dict(moss=.067,bamboo="grove",light=.208),chroma=dict(enabled=True,strength=1.076,span=38))
    q["terrain"].update(base=.102,roughness=.009,hills=[[0,0,1.47,.79,.06]],surface="earth",colors=["796752","a39876","bfb784"])
    q["plants"].update(gravel=0,grass=0,bushes=0,ferns=0,flowers=0)
    q["brushes"]=[dict(id=i,strength=s) for i,s in [(25,.669),(18,.721),(11,.731),(4,.79)]]
    return q

def vegetation(row,seed,at=(0,0),height=None,angle=0):
    p=row["params"].copy();k=row["type"];g=row["group"]
    c=p.pop("color")
    if g=="tree":
        base=dict(palm="broadleaf",spire="spruce",tiers="larch",column="spruce",curtain="willow",tables="pine",pine="pine",fan="ginkgo",birch="birch",bamboo="bamboo",flower="peach",vase="elm",irregular="plum").get(k,"camphor")
        return dict(kind=base,at=list(at),color=c,height=height or 2.19,
                    lean=(.284 if k in ("tables","irregular") else .071),seed=seed,figure=dict(type=k,**p))
    if p.get("accent")=="-":p.pop("accent")
    return dict(type=k,at=list(at),height=height or (1.018 if g=="shrub" else .912),color=c,angle=angle,seed=seed,**p)

def stone(r,seed,at=(0.,0.),size=1.0,angle=8):
    p=r["params"];kind=r["type"];surface=p["surface"]
    o=dict(kind="granite" if kind=="core" else kind,at=list(at),seed=seed,
           size=[round(p[k]*size/100,4) for k in "whd"],color=p["color"],tilt=p["tilt"],
           rotation=angle,weather=p["weather"]/100,roughness=round(.149-.113*p["weather"]/100,4),surface=surface)
    if kind=="core":o["form"]="core"
    if kind=="sandstone" and surface=="quartz":o["form"]="quartz"
    if kind=="taihu":o["form"]="window" if surface=="window" else "perforated"
    if surface=="coastal":o["form"]=surface
    if kind=="basalt":o["lean"]=.934*math.sin(p["tilt"]*math.pi/180)
    return o

def other(r,q,seed):
    g=r["group"];p=r["params"]
    if g=="land":return terrains.assemble(r,seed)
    if g=="cloud":return sky_plate(r,seed)
    if g=="water":
        from waters import basin
        return basin(r,q,seed,lambda code,*a:vegetation(lookup(code),*a))
    if g=="stone":
        q["terrain"].update(mount=[2.086,1.491],colors=["7d6b5f","aca688","bdb795"])
        item=stone(r,seed)
        q["rocks"]=[item]
        q["camera"].update(target=[.081,.152+.46*item["size"][1],0],zoom=1.388,pitch=21)
        if r["type"] in ("granite","core","schist","shale","basalt"):q["brushes"][1]["id"]=26
        q.pop("garden")
        return q
    raise ValueError(g)

def cloud(r,seed,at=(.135,-.472),base=1.259,span=5.121,bearing=-7):
    return dict(type=r["type"],at=list(at),base=base,span=span,bearing=bearing,seed=seed,**r["params"])

def sky_plate(r,seed):
    q=base_study(r,seed);q.pop("garden")
    thick=r["type"] in ("cumulus","anvil","rain") and r["params"]["depth"]>=71
    base=.837 if thick else 1.229 if r["type"]=="rain" else 1.557
    q["cloud"]=cloud(r,seed,base=base)
    q["camera"].update(pitch=18 if r["type"] in ("wisps","ripples") else 13,yaw=11,target=[0,1.971 if thick else 1.65 if r["type"]=="rain" else 1.48,0],zoom=1.039 if thick else 1.06)
    q["terrain"].update(base=.08,hills=[[-1.43,-.984,.941,.882,.647],[1.662,-.95,.812,.825,.414],[.765,-1.114,.636,.692,.314]],colors=["85795f","807c5b","64765e"],roughness=.049)
    q["water"]=landscapes.water([[-.911,-2.376,.178],[.442,-.837,.491],[-.236,.044,.672],[-.411,1.446,1.241],[.391,2.39,1.124]],depth=.32)
    q["plants"].update(grass=116,bushes=9,gravel=29)
    return q

def specimen(entry,seed=None):
    r=lookup(entry);g=r["group"];k=r["type"];p=r["params"]
    child=seed
    seed=19029 if r["id"] in ("L09","L10") else 14671+int(r["id"][1:])*271
    if not 1<=seed<=99999999:raise ValueError("seed 取 1 至 99999999")
    q=base_study(r,seed);cam=q["camera"]
    if g in ("tree","shrub","grass"):
        obj=vegetation(r,seed)
        q[{"tree":"trees","shrub":"shrubs","grass":"herbs"}[g]]=[obj]
        q["terrain"].update(mount=[1.883,1.269] if g=="tree" else [1.294,.841] if g=="shrub" else [1.127,.681],colors=["8c8065","b3ad92","b4b28a"])
        if g=="tree":
            cam.update(target=[.085,1.219,0],zoom=1.242)
            if k in ("pine","tiers","tables","column","spire"):q["brushes"][2]["id"]=19
            elif k in ("fan","birch"):q["brushes"][2]["id"]=7
            elif k in ("flower","irregular"):q["brushes"][2]["id"]=35
            q["plants"].update(grass=17)
            cam["zoom"]=1.416
        elif g=="shrub":
            cam.update(target=[0,.742 if k!="carpet" else .327,0],zoom=2.394 if k!="carpet" else 2.12,pitch=16 if k!="carpet" else 27)
        else:
            cam.update(target=[.077,.626,0],zoom=2.683,pitch=12)
            if k=="sod":
                q["terrain"].update(mount=[1.866,1.333])
                cam.update(zoom=1.786,pitch=31)
            q["brushes"][2]["id"]=3
    else:q=other(r,q,seed)
    q.update(title=r["name"],seed=seed,region=r["id"]+" · "+TYPES[r["id"]],story=r["note"]+"。",focus=TYPES[r["id"]],
             sources=[dict(label=r.get("latin") or "形态依据 · "+r["name"],url=r["source"],use=r["note"])],
             study=dict(input="text",intent="观察"+r["name"]+"的主要形态。",decision=r["note"]+"。轮廓和笔触按箱庭尺度取舍。",avoid="保留主体和负形，用种子改变局部。",anchors=[]))
    if child is not None:variation(q,child)
    return world.validate(q)

def variation(q,seed):
    if not 1<=seed<=99999999:raise ValueError("seed 取 1 至 99999999")
    if seed==q["seed"]:return q
    old=q["seed"]
    for field in ("trees","rocks","shrubs","herbs"):
        for item in q.get(field,[]):
            if "seed" in item:item["seed"]=1+(item["seed"]-old+seed-1)%99999999
    if q.get("cloud"):q["cloud"]["seed"]=seed
    if q["terrain"].get("relief"):q["terrain"]["relief"]["seed"]=seed
    q["seed"]=seed
    return q

def all_samples(entries,seed):
    for i in entries:yield specimen(i,seed)

def choose(keys):
    if not keys:return list(INDEX)
    result=[]
    for k in keys:
        items=[i for i,r in INDEX.items() if r["group"]==k]
        result.extend(items or [lookup(k)["id"]])
    return list(dict.fromkeys(result))

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    actions=parser.add_subparsers(dest="what",required=True)
    g=actions.add_parser("find");g.add_argument("terms",nargs="*")
    g=actions.add_parser("show");g.add_argument("entry")
    g=actions.add_parser("plates",help="Export a list of recipes as JSON")
    g.add_argument("output");g.add_argument("entries",nargs="*");g.add_argument("--seed",type=int)
    for what in ["recipe","build"]:
        g=actions.add_parser(what);g.add_argument("entry")
        g.add_argument("output",nargs="?" if what=="recipe" else None,default="-")
        g.add_argument("--seed",type=int)
    opt=parser.parse_args()
    if opt.what in ("recipe","build"):
        q=specimen(opt.entry,opt.seed)
        if opt.what=="build":return world.write_page(opt.output,q)
        if opt.output=="-":return print(world.pretty(q))
        return world.save(world.project(opt.output)/"scene.json",world.pretty(q))
    if opt.what=="plates":
        items=list(all_samples(choose(opt.entries),opt.seed))
        if opt.output=="-":return print(json.dumps(items,ensure_ascii=False))
        path=world.project(opt.output)
        world.check(path.suffix.lower()==".json","批量配方请选择 .json 文件")
        return world.save(path,world.pretty(items))
    if opt.what=="find":return find(opt.terms)
    if opt.what=="show":print(world.pretty(lookup(opt.entry)))

if __name__=="__main__":
    try:main()
    except (OSError,KeyError,ValueError,TypeError,OverflowError) as e:sys.exit("nature: "+str(e))
