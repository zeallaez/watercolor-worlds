#!/usr/bin/env python3
"""Combine documented nature families into original offline dioramas.
Explicit codes take precedence over a small editable Chinese vocabulary.
For unrestricted language a host model supplies plan names and IDs.
"""
import sys, argparse, json, random, re, shutil, subprocess
from pathlib import Path
sys.dont_write_bytecode=True
import parametric as world,nature,waters
from nature import INDEX, lookup, vegetation, stone, cloud

# Each field is a limited spatial role. The short vocabulary is intentionally
# inspectable. It is not a claim to parse every phrase as a language model.
PLANS={
 "gate":("框景入院","月洞门|月门|院墙|粉墙|庭院|荷池","R65 T33 S46 G54 W02"),
 "bridge":("曲水过桥","石桥|拱桥|小桥|桥洞|桥头|河桥|石拱桥","R67 T39 S05 G63 W02"),
 "stream":("夹岸留溪","竹溪|山涧|溪流|溪水|一弯水|小溪|江南","R63 T69 S53 G58 W25"),
 "shoal":("滩潭相间","芦苇荡|湿地|苇塘|汀洲|浅滩|河漫滩|曲流|平原","L55 R64 T37 S12 G22 W29"),
 "cove":("岸石收湾","海岸|海岬|潮汐|海湾|海崖|岛礁|沙嘴|海浪|近海|离岸","L58 R57 T10 S50 G15 W55"),
 "fjord":("深谷借山","峡湾|冰蚀|冰川|雪峰|冰谷|融水河","L09 R61 T16 S58 G13 W35"),
 "karst":("峰隙留江","喀斯特|漓江|峰林|桂林|岩溶|峰丛","L03 R48 T69 S53 G22 W24"),
 "dune":("背风聚沙","沙漠|沙山|风蚀|荒漠|沙海|雅丹|沙丘","L06 R55 S65 G07"),
 "ridge":("远近叠岭","山岭|褶皱|山脊|山坡|山谷","L19 R33 T68 S58 G17"),
 "hollow":("洞口见水","钟乳|溶洞|洞穴|石笋|洞室","L01 W24")}
ALIASES={
 "峡湾":"L09","雅丹":"L08","新月沙丘":"L06","丹霞":"L04","红色砂岩":"R19","沙漠石":"R54","太湖石":"R65","风棱石":"R56",
 "石拱门":"R69","沉积页岩":"R22","花岗岩":"R01","玄武岩":"R06","卵石":"R63","河卵石":"R64","黄石":"R67","芦花":"G22",
 "银杏树":"T01","枫树":"T48","红枫":"T48","垂柳":"T39","竹林":"T69","竹子":"T69","老柳":"T39","老梅":"T59","落叶松":"T18","云杉":"T16","榉树":"T33",
 "紫珠":"S22","柽柳":"S65","杜鹃":"S63","绣球花":"S36","香蒲":"G44","草甸":"G26","水稻":"G66","青绿的稻田":"G66","稻穗":"G66",
 "薄云":"C01","卷云":"C01","积云":"C63","云海":"C45","荚状云":"C24","积雨云":"C71","雨幡":"C74","薄幕":"C20",
 "碎浪":"W55","急流":"W23","急滩":"W23","碧潭":"W24","细雨":"W17","潮汐":"W52","雨滴":"W17","镜面":"W01","长涌":"W14","浮冰":"W66"}
IDS="land stone tree shrub grass water cloud".split()
def select(text,plan=None,picks=()):
    found={}
    spans=[]
    hits=[]
    for id,r in INDEX.items():
        at=text.find(r["name"])
        if at>=0:hits.append((at,id,r["name"]))
    for name,id in ALIASES.items():
        at=text.find(name)
        if at>=0:hits.append((at,id,name))
    # The longest overlapping term wins. A simple exact name never
    # overrides a longer explicit code or the caller's selected type.
    for a,id,name in sorted(hits,key=lambda h:(-len(h[2]),h[0])):
        b=a+len(name)
        if any(a<hi and b>lo for lo,hi in spans):continue
        spans.append((a,b))
        if text[max(0,a-2):a].endswith(("不要","不放","不种","没有","去掉","无")):continue
        found.setdefault(INDEX[id]["group"],id)
    for id in re.findall(r"(?<![a-zA-Z0-9])[LRTSGWC]\d\d(?![a-zA-Z0-9])",text.upper()):
        found[lookup(id)["group"]]=id
    for key in picks:
        r=lookup(key);found[r["group"]]=r["id"]
    if not plan and (re.search(PLANS["hollow"][1],text) or ("land" in found and lookup(found["land"])["type"]=="chamber")):
        plan="hollow"
    if not plan:
        plan=next((k for k,(name,pattern,_) in PLANS.items() if re.search(pattern,text)),None)
    if not plan:
        land=found.get("land","")
        plan="ridge" if land else "stream"
    if plan in ("gate","bridge","stream") and "land" in found:
        if any(lookup(v)["group"]=="land" for v in picks):
            raise ValueError("院墙、拱桥和溪岸用各自的地形。指定独立山体请改用 ridge 或其他自然布局。")
        found.pop("land")
    sel={INDEX[i]["group"]:i for i in PLANS[plan][2].split()}
    sel.update(found)
    for pattern,g in [("无树|不长树|不要树|没有树|不种树|不放树|不种乔木","tree"),("无云|万里无云|不要云","cloud"),("不要灌木|无灌木","shrub"),("无草|不要草","grass"),("不要石头|无石","stone")]:
        if re.search(pattern,text):sel.pop(g,None)
    if "land" in found and plan not in ("gate","bridge","stream"):
        # Inland deserts and most cave interiors have their own constraints.
        r=lookup(found["land"])
        if r["type"] in ("dune","desert") and "water" not in found:sel.pop("water",None)
    return plan,sel

def shape(text,seed,plan=None,picks=(),title=None):
    if not 1<=seed<=99999999:raise ValueError("种子范围 1 至 99999999")
    plan,choices=select(text,plan,picks);label=PLANS[plan][0]
    items={k:lookup(v) for k,v in choices.items()}
    rng=random.Random(seed)
    def nextseed():return rng.randrange(1,99999999)
    if plan in ("gate","bridge","stream"):
        ex={"gate":"courtyard","bridge":"willow","stream":"jiangnan"}[plan]
        q=world.read_json(world.EXAMPLES/(ex+".json"))
        nature.variation(q,seed)
        q.pop("imprint",None);q.pop("shrubs",None);q.pop("herbs",None)
        q["trees"]=[]
        for r in q["rocks"]:
            if "seed" not in r:r["seed"]=nextseed()
        if "stone" in items:
            entry=items["stone"]
            a=q["rocks"][0]
            h=.738 if plan=="bridge" else 1.445 if plan=="gate" else .51
            if entry["type"] in ("taihu","arch"):h*=1.054
            scale=min(h/entry["params"]["h"],(.59 if plan=="gate" else .433)/entry["params"]["w"])*100
            q["rocks"][0]=stone(entry,nextseed(),a["at"],scale,-34 if plan=="gate" else 22)
        else:q.update(rocks=[],stones=[])
        q["plants"].update(grass=136,gravel=41,ferns=8,bushes=3,flowers=9)
        if "grass" not in items:
            q["garden"].update(bank=0,beds=[])
        if plan=="gate":
            q["garden"]["quiet"]=[[.46,.231,.389,.576],[1.496,1.105,.527,.242],[-1.167,1.073,.691,.467]]
            q["camera"].update(yaw=-17,pitch=21,zoom=1.067)
        if plan=="stream":
            q["garden"]["bamboo"]="grove"
    else:
        q=nature.specimen(choices["land"],seed)
        if not q.get("water") and "water" in items:
            if any(lookup(v)["group"]=="water" for v in picks) or items["water"]["name"] in text or items["water"]["id"] in text.upper():
                raise ValueError("这类地貌没有水面，请另行设定 water.path 或选择有水的地貌。")
            del items["water"];del choices["water"]
        q["garden"]={"light":.256,"moss":.25,"clearWater":.223,"haze":.424,"bamboo":"grove"}
        if plan=="dune":
            q["garden"].update(moss=0,light=.074)
            q["terrain"]["colors"]="9a6043 c9874b f5cd86".split()
            q["plants"].update(grass=0,ferns=0,bushes=0,flowers=0,gravel=14)
            q["camera"].update(yaw=-15,pitch=27,zoom=1.093,target=[0,.617,0])
        elif plan=="hollow":
            q["plants"].update(ferns=7,bushes=0,flowers=0,grass=48)
        else:
            q["plants"].update(grass=163,ferns=2,bushes=3,flowers=6,gravel=41)
            q["plants"].update(greens="3b5437 5c734d 999648 826336".split(),blooms="e8b766 d19864 b66051".split())
        if plan=="shoal":
            q["terrain"].update(hills=[[-1.64,-.438,.752,.817,.377],[1.942,.683,.919,.952,.204]])
            q["garden"].update(bank=.437,moss=.547,clearWater=.592)
            q["camera"].update(yaw=7,pitch=33,zoom=1.012,target=[0,.672,0])
        if plan=="fjord":
            q["camera"].update(yaw=-13,pitch=26,zoom=1.026,target=[0,.95,0])
            q["garden"].update(light=.174,haze=.563)
        if plan=="cove":
            q["camera"].update(yaw=-22,pitch=22,zoom=.996,target=[0,.834,0])
            q["garden"].update(light=.187,moss=.076)
        if plan=="ridge":
            if q["terrain"].get("relief",{}).get("kind")=="fold":
                q["terrain"].update(colors="4d5555 6c7964 647954".split())
                q["terrain"]["relief"].update(bearing=56,rise=1.753,cut=.482,scale=1.18)
                q["camera"].update(pitch=25,yaw=17,zoom=1.041,target=[0,1.211,0])
                q["garden"].update(moss=.538,haze=.48)
        if plan=="karst":
            q["garden"].update(bank=.239,moss=.568,haze=.49)
            if choices["land"]=="L03":
                q["rocks"][0].update(at=[-1.878,-.346],size=[.479,1.543,.416])
                q["rocks"][1].update(at=[-.958,-1.041],size=[.571,2.263,.453])
                q["rocks"][2].update(at=[.897,-1.162],size=[.691,1.934,.581])
                q["rocks"][3].update(at=[1.584,.125],size=[.594,1.153,.476])
                q["terrain"]["colors"]="485c46 819752 96a654".split()
                q["water"].update(path=[[-.261,-3,.268],[-.189,-1.187,.351],[.172,.011,.489],[-.835,.724,.461],[-.251,1.2,.623],[1.455,1.298,.536],[3.423,.642,.641]])
                q["camera"].update(yaw=-14,pitch=25,target=[0,.948,0])
        if plan=="hollow":q["camera"].update(yaw=3,pitch=12,target=[0,1.028,0],zoom=1.254)
        if "stone" in items:
            x,z,scale={"dune":(-1.295,.449,.328),"fjord":(.764,.914,.414),
                "karst":(-1.16,.972,.357),"shoal":(-1.197,.428,.294),"cove":(1.202,.393,.442)}.get(plan,(1.21,.92,.399))
            entry=items["stone"]
            for j,(u,v,ratio) in enumerate([(x,z,1),(x+.341,z-.057,.609),(x+.529,z+.104,.351)]):
                if len(q["rocks"])>=32:break
                a=stone(entry,nextseed(),[u,v],scale*ratio,rng.randint(-32,34))
                a["size"]=[max(.077,v) for v in a["size"]]
                q["rocks"].append(a)
                if entry["type"] in ("arch","taihu"):break
    if "grass" not in items:q["plants"].update(grass=0,ferns=0,flowers=0)
    if "shrub" not in items:q["plants"]["bushes"]=0
    if "water" in items and q.get("water"):
        q["water"].update(waters.appearance(items["water"]))
    if re.search("傍晚|夕阳|暮色|黄昏|晚霞|暮光|落日|斜阳",text):q["light"]["start"]=.718
    if re.search("积雪|初雪|残雪",text):q["garden"]["snow"]=.561
    if "cloud" in items:
        a=items["cloud"];heavy=a["params"]["depth"]>68 and a["type"] in ("anvil","rain","cumulus")
        y=1.451 if plan in ("shoal","dune") else 1.946 if plan in ("cove","fjord") else 2.134
        x=.427 if plan!="cove" else -.56
        q["cloud"]=cloud(a,nextseed(),[x,-1.14],y,3.644 if heavy else 4.24,12)
        q["camera"]["target"][1]=max(q["camera"]["target"][1],y*.717+(.289 if heavy else .103))
        q["camera"]["pitch"]=min(q["camera"]["pitch"],21)
        q["camera"]["zoom"]=min(q["camera"]["zoom"],1.053)
        if plan=="fjord":q["cloud"].update(base=2.221,at=[-.434,-1.1])
        if plan=="cove":q["cloud"].update(base=2.21,at=[.54,-1.1],span=3.551)
    q.update(title=title or label,region="选形试景 · "+label,story=text,seed=seed,
             study=dict(input="text",intent=text,decision="保留"+label+"的主次关系。落点受水位、根圈、道路和视线约束。",avoid="临水的草木退让主景，路上不压石。",anchors=[]))
    q["chroma"]=dict(enabled=True,strength=1.09,span=39,shadow=True,transition=True,foliage=True)
    q["sources"]=[dict(label=r["id"]+" · "+r["name"],url=r["source"],use=r["note"]) for r in items.values()]
    # First establish the principal masses, then smaller echoes. A group
    # has shared growth traits with small individual offsets and unique seeds.
    anchor={
      "gate":([[-.648,-1.443,2.363],[1.011,-1.459,1.168]],[1.754,.332],[-1.837,.202]),
      "bridge":([[1.539,-1.027,2.311],[-1.726,-.956,1.195]],[1.617,.826],[-1.277,1.238]),
      "stream":([[-1.426,-.862,2.332],[-1.843,-.681,1.932],[1.512,-.919,1.361]],[1.182,.34],[-1.273,.952]),
      "shoal":([[-1.782,.147,1.94],[1.621,-.938,1.044]],[1.762,.58],[-.223,-.436]),
      "fjord":([[1.762,-.922,1.032],[1.436,-.587,.763],[-1.82,.927,.654]],[-1.79,.343],[.343,1.487]),
      "ridge":([[-1.212,.539,1.615],[-.821,.198,.971]],[1.123,.476],[-.863,1.247]),
      "dune":([[1.367,-.614,1.012]],[-1.541,.812],[-.961,.71]),
      "cove":([[-.118,-.304,1.74],[-1.624,-1.118,.932]],[1.483,.063],[1.17,-.42]),
      "karst":([[-1.726,.466,1.278],[-1.994,.649,.996]],[.779,.155],[.724,.556]),
      "hollow":([[1.511,.562,.819]],[-1.914,.871],[-1.118,.72])}[plan]
    actors=[]
    def subject(cat,x,z,h,role):
        row=items[cat];u=vegetation(row,nextseed(),[x,z],round(h,4),rng.randint(-129,129))
        if cat=="tree":
            u["lean"]=round((.172 if x<0 else -.166)*h*(.23 if row["type"] in ("tiers","spire","column") else .831),4)
            if "秋" in text and row["type"] in ("globe","oval","spread","vase","birch","fan"):
                u["color"]=rng.choice(["ce873a","ca592c","d0a634"])
            if "红枫" in text and row["id"]=="T48":u["color"]="be4228"
        actors.append(dict(code=row["id"],item=u,group={"tree":"trees","shrub":"shrubs","grass":"herbs"}[cat],role=role))
    if "tree" in items:
        for i,(x,z,h) in enumerate(anchor[0]):
            if i and re.search("一株|一棵|独树|孤松",text):continue
            subject("tree",x,z,h,"主树" if i==0 else "伴树")
    if "shrub" in items:
        a,b=anchor[1]
        for j in range(2 if plan not in ("gate","karst","bridge") else 1):
            subject("shrub",a+.298*j,b+.053*j,(.618 if not j else .376)*(.761 if plan in ("dune","fjord","karst") else 1.),"辅景")
    if "grass" in items:
        a,b=anchor[2]
        for j in range(4 if plan not in ("karst","hollow","gate","bridge") else 2):
            h=(.651 if plan in ("shoal","cove") else .286)*rng.uniform(.671,1.131)
            subject("grass",a+.143*j,b+.11*(j%2),h,"临水" if plan in ("stream","shoal","bridge","gate") else "低丛")
    if re.search("飞鸟|燕子|雨燕|海鸥|群鸟",text):
        q["life"].append(dict(kind="gull" if "海鸥" in text else "swift",at=[.976,.172],range=[.876,.429],scale=.244,phase=2.19,height=1.314))
    if re.search("无动物|不要动物|没有动物",text):q["life"]=[]
    if not q["life"] and not q["props"]:q["focus"]=label
    return {"scene":world.validate(q),"subjects":actors,"selection":choices,"plan":plan}

def create(text,seed=71201,plan=None,picks=(),title=None):
    src=shape(text,seed,plan,picks,title)
    exe=shutil.which("node")
    if not exe:raise ValueError("智能选位需要 Node。可以用 nature.py recipe 单独选形、手工定位后用 paint.py build 构建。")
    result=subprocess.run([exe,str(Path(__file__).with_name("arrange.cjs"))],
        input=json.dumps(src,ensure_ascii=False),capture_output=True,text=True,encoding="utf-8",timeout=90)
    if result.returncode:raise ValueError(result.stderr.strip()[:680])
    response=json.loads(result.stdout)
    return world.validate(response["scene"]),dict(plan=src["plan"],selection=src["selection"],**response["report"])
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("output",help="new folder, or - for recipe JSON on stdout")
    p.add_argument("--prompt",required=True);p.add_argument("--title")
    p.add_argument("--plan",choices=PLANS);p.add_argument("--seed",type=int,default=71201)
    p.add_argument("--use",nargs="+",default=[],help="Sample IDs or exact Chinese names")
    p.add_argument("--select",action="store_true",help="Only explain selected codes, no building")
    opt=p.parse_args()
    if opt.select:
        print(json.dumps(select(opt.prompt,opt.plan,opt.use),ensure_ascii=False,indent=2));return
    path=None if opt.output=="-" else world.project(opt.output)
    if path:world.check(not path.exists() or (path.is_dir() and not any(path.iterdir())),"请选择空的作品目录")
    q,notes=create(opt.prompt,opt.seed,opt.plan,opt.use,opt.title)
    if not path:return print(world.pretty(q))
    world.save(path/"scene.json",world.pretty(q))
    world.save(path/"concept.txt",opt.prompt+"\n")
    world.save(path/"layout.json",world.pretty(notes))
    world.build(path)
if __name__=="__main__":
    try:main()
    except (OSError,ValueError,TypeError,KeyError,OverflowError,subprocess.TimeoutExpired) as exc:sys.exit("design: "+str(exc))
