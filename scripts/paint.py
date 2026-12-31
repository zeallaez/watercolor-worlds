#!/usr/bin/env python3
"""One artwork, one standalone WebGL 2 page. Python standard library only.

The host interprets the brief or the composition, then writes an art direction
and a scene. Only an independently made watercolor may accompany the scene.
There is intentionally no photo input, pixel sampler or remote request here.
"""
import argparse
import copy
import hashlib
import html
import json
import math
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
import garden
import play
from world import (ASSETS, ENGINE, MARK, VIEW, atlas_script, swatches, check, check_integrity, image_uri,
                   js_data, project, read_json, save, script, text_file, validate)

ART = ASSETS / "painting"
KINDS = {"prism", "rail", "lathe", "loft", "sweep", "box", "ellipsoid", "spoon", "steam",
         "bridge", "house", "lantern", "petals", "snag", "basalt", "granite", "reed",
         "landing", "yurt", "stilt", "frog", "leiothrix", "taper", "steps", "ribbon", "moonGate", "pavilion", "screen", "skiff", "grotto", "cascade"}
MEDIA = {"limewash", "glass", "beacon", "glaze", "metal", "tea", "paper", "pigment", "wood", "tile", "rock",
         "bark", "stonework", "plaster", "cloth", "sand", "granite", "bloom"}
BRIEF = {"composition", "elements", "mood"}
DIRECTION = {"light", "lost", "found", "reserve", "motion", "omit"}
TOP = {"title", "input", "brief", "art", "style", "stage", "region", "seed",
       "focus", "garden", "mist", "imprint", "sketch", "shadow", "game", "camera", "light", "terrain", "water", "inlets", "rocks", "trees", "plants",
       "stones", "props", "life", "brushes", "objects", "detail", "story", "sources"}
FIELDS = {
    "prism":{"profile","depth"}, "rail":{"radius","height","count","tip"},
    "landing":{"width","depth","count"},
    "grotto":{"width","height","depth","radius"},"cascade":{"end","width","count"},"skiff":{"hood"}, "moonGate":{"width","height","radius"}, "screen":{"width","height"}, "pavilion":set(),
    "lathe":{"profile","steps"}, "loft":{"profile","steps"}, "sweep":{"path","steps"},
    "ellipsoid":{"size"}, "box":{"size"}, "spoon":set(), "steam":{"height"},
    "bridge":{"width"}, "house":{"height"}, "lantern":set(), "petals":{"count","spread","height"},
    "snag":{"height"}, "granite":{"height","radius","lean"}, "basalt":{"height","radius"}, "reed":{"height"},
    "yurt":set(), "stilt":set(), "frog":set(), "leiothrix":set(),
    "taper":{"end","radius","tip"}, "steps":{"end","width","count","foot"},
    "ribbon":{"path","steps","curve"}
}
SPECIAL = {"landing","pavilion","moonGate","screen","grotto","cascade","bridge","house","skiff","snag","basalt","granite","reed","lantern","yurt","stilt","frog","leiothrix","petals","steam"}

def string(s, where, limit=500):
    validate(s, {"type":"string","maxLength":limit}, where)

def obj(d, keys, at, all_keys=False):
    check(type(d) is dict, at+" 需要一个 JSON 对象")
    check(not (set(d)-keys), at+" 未知字段 "+", ".join(sorted(set(d)-keys)))
    if all_keys:
        check(keys==set(d), at+" 缺少 "+", ".join(sorted(keys-set(d))))

def number(x, lo, hi, name, integer=False):
    check((type(x) is int or (not integer and type(x) is float)) and lo<=x<=hi and math.isfinite(x),
          f"{name} 应在 {lo} 到 {hi} 之间"+("，使用整数" if integer else ""))

def vector(v, count, where, lo=-8.0, hi=8.0):
    check(type(v) is list and len(v)==count, f"{where} 需要 {count} 个数")
    for x in v:
        number(x,lo,hi,where)

def palette(style):
    # The renderer and the authoring guide share the same 80 physical brushes.
    text=text_file(ASSETS/"engine"/"palettes.js")
    matches=re.findall(r'"([^"\s]+) ([a-z]+) (-?\d+) ([0-9a-f]{6}) ([0-9a-f]{6}) ([0-9a-f]{6})"',text)
    check(len(matches)==80,"笔刷索引与引擎不同步")
    return matches[4*style-4:4*style]

def direction(plan):
    obj(plan,TOP,"plan")
    for k in ("title","input","brief","art","style"):
        check(k in plan,"plan 缺少 "+k)
    string(plan["title"],"title",60)
    check(plan["input"] in ("text","image","watercolor"),"input 使用 text / image / watercolor")
    number(plan["style"],1,20,"style",True)
    if "seed" in plan:
        number(plan["seed"],1,2147483646,"seed",True)
    obj(plan["brief"],BRIEF,"brief",True)
    for k in ("composition","mood"):
        string(plan["brief"][k],"brief."+k,300)
    elements=plan["brief"]["elements"]
    check(type(elements) is list and 1<=len(elements)<=14,"brief.elements 需要 1 至 14 个元素")
    for e in elements:
        string(e,"brief.elements",90)
    obj(plan["art"],DIRECTION,"art",True)
    for k in DIRECTION:
        string(plan["art"][k],"art."+k,400)
    garden.validate(plan.get("garden"))
    check_sketch(plan.get("sketch",[]))
    return palette(plan["style"])

def check_sketch(rows):
    check(type(rows) is list and len(rows)<=240,"sketch 最多 240 层")
    tiles=set()
    count=0
    for row in rows:
        check(type(row) is list and len(row)==5,"sketch 格式为 [笔号或画法,颜色,透明度,干湿或宽度,路径]")
        mode,tint,alpha,width,path=row
        number(alpha,0,1,"sketch.alpha")
        flat=mode in ("wash","line")
        if flat:
            check(type(tint) is str and re.fullmatch("[a-fA-F0-9]{6}",tint),"sketch 使用六位色号")
            number(width,.04,38,"sketch.width")
        else:
            number(mode,1,80,"sketch.笔号",True)
            number(tint,0,2,"sketch.深中浅色",True)
            number(width,-1,1,"sketch.干湿",True)
            tiles.add((mode,tint,width))
        check(type(path) is list and len(path)>=(3 if mode=="wash" else 2 if flat else 1),"sketch 笔迹落点不足")
        for pt in path:
            vector(pt,2 if flat else 4,"sketch.point",-1200,2400)
            if not flat:
                number(pt[2],1,1500,"sketch.直径")
        count+=len(path)
    check(count<=3000 and len(tiles)<=48,"sketch 请少于 3000 个点，控制在 48 种组合内")

def art_seed(plan):
    if "seed" in plan:
        return plan["seed"]
    return int(hashlib.sha256(plan["title"].encode()).hexdigest()[:8],16)%2147483645+1

def draft(plan):
    direction(plan)
    check(plan.get("sketch"),"纸上试稿需要 sketch 中的用笔记录")
    sources=[ASSETS/"engine"/(k+".js") for k in ("brush","shape","palettes","nibs","wash")]+[ART/"ink.js"]
    js="\n".join(script(s) for s in sources)
    return (f'<!doctype html>{MARK}<!-- study-only --><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{html.escape(plan["title"])}</title>'
            '<style>body{margin:0;display:grid;place-items:center;min-height:100dvh;background:#fbf6ec}'
            'canvas{display:block;max-width:100%;max-height:100dvh}</style><body>'
            f'{js}<script>document.body.append(PaperInk.sheet({js_data(plan["sketch"])},{art_seed(plan)}))</script>')

def prompt(plan):
    inks=direction(plan)
    b,a=plan["brief"],plan["art"]
    names=" / ".join(f"{name} ({shadow}, {wash}, {high})" for name,_,_,shadow,wash,high in inks)
    return garden.clean(f"画一张独立完整的透明水彩小品，纸面四周自然留白。只画一幅，画面中不写字。\n"
            f"{b['composition']}。保留{'、'.join(b['elements'])}。{b['mood']}。\n"
            f"{garden.suggestion(plan)}\n"
            f"{a['light']}。参照这组笔刷试色，从暗到亮分别为 {names}。\n"
            f"先定光源与整片影子的明度。顺着承影面留出本色，朝天收一点天光，面水接一点水色，近暖墙时才接暖色。趁湿接入相邻反光，接触处收紧，远投影断续化开。阴中更深处仍有色，避免灰黑平涂和无依据的彩斑。\n"
            f"把画面归纳成纸白、透明中间色、连通暗部三组。在{a['reserve']}保留纸白。"
            f"第一遍湿接湿，让{a['lost']}。等纸半干，留几段错开的积色水线。最后用少量干笔提实{a['found']}。\n"
            f"只暗示这一瞬间。{a['motion']}。省略{a['omit']}。笔触跟随体积和生长方向。"
            "避免黑描边、全画面等量细节、满纸噪点、塑料高光和相机景深。只给绘画模型这段文字。\n")

def check_objects(items):
    check(type(items) is list and len(items)<=240,"objects 最多 240 项")
    cost=0
    for i,v in enumerate(items):
        key=f"objects[{i}]"
        k=v.get("kind") if type(v) is dict else None
        check(type(k) is str and k in KINDS, key+" 造型未知")
        allowed={"kind","at","scale","angle","color"}|FIELDS[k]
        if k not in SPECIAL:
            allowed|={"material","pitch","roll","motion","phase","strength"}
        obj(v,allowed,key)
        vector(v.get("at"),3,key+".at")
        if "color" in v:
            check(isinstance(v["color"],str) and re.fullmatch("[a-fA-F0-9]{6}",v["color"]),key+".color 使用六位色号")
        check(v.get("material","pigment") in MEDIA,key+".material 未知")
        check(v.get("motion","still") in ("still","bob","pendant","sway","turn","breathe"),key+".motion 未知")
        for field,lo,hi in (("scale",.005,5),("angle",-720,720),("pitch",-360,360),("roll",-360,360),
                            ("foot",-4,0),("height",.01,6),("depth",.001,4),("width",.02,4),("radius",.001,3),("tip",.0001,3),
                            ("lean",-.85,.85),("spread",.015,4),("count",1,60),("phase",-64,64),("strength",0,3),
                            ("steps",1,14),("curve",-2,2)):
            if field in v:
                number(v[field],lo,hi,key+"."+field,field in ("count","steps"))
        if k=="prism":
            pts=v.get("profile")
            check(type(pts) is list and 3<=len(pts)<=80,key+" 使用凸多边形，不重复起点")
            turns=[]
            for pt in pts:
                vector(pt,2,key+".profile")
            for j,(x,y) in enumerate(pts):
                a,b=pts[j-1]
                ux,uy=x-a,y-b
                check(math.hypot(ux,uy)>1e-6,key+" 轮廓线段长度为零")
                turns.extend(ux*(v1-b)-uy*(u1-a) for u1,v1 in pts)
            check((min(turns)>=-1e-7 and max(turns)>1e-7) or (max(turns)<=1e-7 and min(turns)<-1e-7),
                  key+" 轮廓须为有面积的有序凸多边形")
        if k=="rail":
            check(v.get("count",12)>=3 and v.get("radius",.4)>.033 and v.get("tip",.006)<.4*v.get("radius",.4),
                  key+" 栏柱需足够细，至少三根")
        if k=="grotto":
            check(v.get("depth",1.84)>=.2,key+" 洞室太浅")
            require_width=v.get("width",2.56)
            check(.62<=require_width and .71<=v.get("height",1.814) and .15<=v.get("radius",.661)<require_width*.397,
                  key+" 洞室最窄处还需留出石壁")
        if k=="landing":
            check(v.get("width",.47)>=.18 and v.get("depth",1.25)>=.43 and v.get("count",10)>=3,key+" 埠头需要足够的踏板和进深")
        if k=="skiff":
            check(v.get("hood","none") in ("none","raft","covered"),key+" 船篷未知")
        if k in ("moonGate","screen"):
            width,height=v.get("width",3.12),v.get("height",1.846)
            check(width>=.84 and height>=.55,key+" 墙面太小")
            if k=="moonGate":
                r=v.get("radius",.721)
                check(r>.17 and r*2+.19<min(width,height),key+" 门洞与墙体需要留出厚度")
        if k in ("box","ellipsoid"):
            vector(v.get("size"),3,key+".size",.001,6)
        if k in ("steps","taper","cascade"):
            vector(v.get("end"),3,key+".end")
            check(math.dist(v["end"],[0,0,0])>.001,key+".end 需要离开起点")
            if k=="steps":
                check(math.hypot(v["end"][0],v["end"][2])>.04,key+" 楼梯需要水平进深")
        if k in ("lathe","loft","sweep","ribbon"):
            field="profile" if k in ("lathe","loft") else "path"
            pts=v.get(field)
            check(type(pts) is list and 2<=len(pts)<=72,key+"."+field+" 需要 2 至 72 个点")
            for j,pt in enumerate(pts):
                n={"lathe":2,"loft":5,"sweep":4,"ribbon":4}[k]
                vector(pt,n,f"{key}.{field}[{j}]")
                check(pt[-1]>=0 and (k!="loft" or pt[3]>=0),key+" 半径不可为负")
                if j:
                    check(math.dist(pt if k=="lathe" else pt[:3],pts[j-1] if k=="lathe" else pts[j-1][:3])>1e-6,
                          key+" 相邻控制点重合")
            cost+=len(pts)*v.get("steps",4)*{"lathe":116,"loft":96,"sweep":32,"ribbon":14}[k]
        else:
            cost+={"rail":19400,"landing":6300,"grotto":86000,"cascade":5600,"moonGate":22000,"pavilion":38000,"screen":18000,"house":96000,"bridge":27000,"yurt":36000,"stilt":48000,
                   "leiothrix":80000,"frog":50000,"lantern":800,"spoon":19000,"steam":2600,
                   "snag":7600,"basalt":6100,"petals":5000}.get(k,1500)
    check(cost<=680000,"造型数量较多，请先归纳远景或减小非主体的 steps")

def compile_plan(plan):
    ink=direction(plan)
    style=plan["style"]
    stage=plan.get("stage","land")
    check(stage in ("land","paper","table"),"stage 使用 land / table / paper")
    nature=stage=="land"
    objects=plan.get("objects",[])
    check_objects(objects)
    if "detail" in plan:
        point=plan["detail"]
        vector(point,4,"detail")
        number(point[3],1,8,"detail.zoom")
    mist=plan.get("mist",.29 if nature else 0.)
    number(mist,0,1,"mist")
    game=play.validate(plan.get("game"))
    shadow=plan.get("shadow",{})
    obj(shadow,{"sky","dusk","strength"},"shadow")
    for key in ("sky","dusk"):
        if key in shadow:
            check(type(shadow[key]) is str and bool(re.fullmatch("[a-fA-F0-9]{6}",shadow[key])),"shadow."+key+" 需要六位色号")
    number(shadow.get("strength",1),0,1,"shadow.strength")
    s=art_seed(plan)
    b,a=plan["brief"],plan["art"]
    d={
      "version":1,"seed":s,"title":plan["title"],"region":plan.get("region","纸上小景"),
      "story":plan.get("story",b["mood"]),"focus":plan.get("focus","近观"),"sources":plan.get("sources",[]),
      "study":{"intent":a["found"],"decision":a["lost"],"avoid":a["omit"],"anchors":[]},
      "camera":{"yaw":0,"pitch":29,"span":3.45,"target":[0,1.02,0],"zoom":1.04},
      "light":{"day":[-.7,.93,.51],"dusk":[.92,.32,-.24],"start":0},
      "terrain":{"base":.145 if nature else .035,"roughness":.035 if nature else 0,"frequency":1.53,
                 "surface":"earth","colors":[ink[0][3],ink[0][4],ink[0][5]],"hills":[]},
      "plants":{"grass":0,"bushes":0,"ferns":0,"flowers":0,"gravel":0,
                "greens":["475c36","697f41","929649","608047"],"blooms":["f0cc88","ece1cb","b98661"]},
      "rocks":[],"trees":[],"life":[],"props":[],"water":None,"stones":[],
      "brushes":[{"id":(style-1)*4+j+1,"water":[16,7,28,14][j]} for j in range(4)]
    }
    for key in ("camera","light","terrain","plants"):
        if key in plan:
            check(type(plan[key]) is dict,key+" 应为对象")
            d[key].update(plan[key])
    for key in ("rocks","trees","life","props","stones","brushes"):
        if key in plan:
            check(type(plan[key]) is list,key+" 应为数组")
            d[key]=copy.deepcopy(plan[key])
    if plan.get("water") is not None:
        check(nature and type(plan["water"]) is dict,"水道只用于 land")
        d["water"]={"depth":.44,"bank":.28,"colors":[ink[3][4],ink[3][3]],"chop":.39,"drift":.38,**plan["water"]}
    if not nature:
        check(not any((d["terrain"]["roughness"],d["terrain"]["hills"],d["stones"],d["trees"])),
              "table 和 paper 需要平面，请在 land 上布置树和可拾取的石子")
    for i,r in enumerate(d["rocks"]):
        check(type(r) is dict,"rocks 需要对象数组")
        r.setdefault("color",ink[1][4])
    for i,t in enumerate(d["trees"]):
        check(type(t) is dict,"trees 需要对象数组")
        t.setdefault("color",ink[2][4])
    for i,v in enumerate(d["brushes"]):
        if type(v) is int:
            d["brushes"][i]={"id":v}
    if "imprint" in plan:
        d["imprint"]=plan["imprint"]
    validate(d)
    inlets=plan.get("inlets",[])
    check(type(inlets) is list and len(inlets)<=6 and (not inlets or d["water"] is not None),"inlets 需要主水面，最多 6 条")
    for line in inlets:
        validate({**d,"water":{**d["water"],"path":line}})
    if any(p["kind"] in ("skiff","cascade") for p in objects):
        check(d["water"] is not None,"船和瀑布需要水面")
    check(any((d["water"],d["rocks"],d["trees"],d["life"],d["stones"],objects,d["plants"]["flowers"],d["terrain"]["hills"])),
          "还没有主体，请从构图中建立物体、地形或生态")
    return {**d,"artwork":{"sketch":plan.get("sketch"),"inlets":inlets,"shadow":shadow,"game":game,"mist":mist,"garden":garden.validate(plan.get("garden")),"stage":stage,"objects":objects,"style":style,"detail":plan.get("detail")}}

def renderer(path):
    """Inject the extra materials into the native pass, leaving the 31 sources intact."""
    source=script(path)
    def inject(where,old,new):
        check(where.count(old)==1,"Engine extension hook changed: "+old[:50])
        return where.replace(old,new)
    if path.name=="studio.js":
        source=inject(source,"  const solid=shaderProgram", "  const room=PaperLight.create();\n  const solid=shaderProgram")
        source=inject(source,"    w=world;", "    w=world;room.bake(w);")
        source=inject(source,"      if(program===solid){","      if(program===solid){\n        room.bind(u,w,sun.map);")
        source=inject(source,"      const u=program.u;","      const u=program.u;\n      if(program===solid || program===flow)room.lights(u,w);")
        return inject(source,"    objects(0);","    objects(0);room.release();")
    if path.name!="paint.js":
        return source
    extra=text_file(ART/"volumes.glsl")
    light=text_file(ART/"light.glsl")
    glow=text_file(ART/"glow.glsl")
    check("</script" not in (extra+light+glow).lower() and chr(96) not in extra+light+glow,"Bad material extension")
    light+=glow
    stream="uniform sampler2D uDryColors,uReflected;"
    source=inject(source,stream,glow+"\n"+stream)
    stream_out="  outColor=vec4(c,surface*min("
    source=inject(source,stream_out,"  c=lampWash(c,n,vP,clamp(line,0.,1.));\n"+stream_out)
    source=inject(source,"vec3 mineral(vec3 p,",light+"\nvec3 mineral(vec3 p,")
    source=inject(source,"float visibilityAtPoint=visibility(vP,n);","float visibilityAtPoint=castLight(vP,n);")
    point="  if(uMist>0.){"
    source=inject(source,point,"  if(k!=13 && k!=18 && k!=21 && k!=17)color=wetShadow(color,c,n,vP,b,visibilityAtPoint,leaf?.731:1.);\n  color=lampWash(color,n,vP,-1.);\n"+point)
    main="  if(k>=46){"
    start="  if(uMotion.z>.5){"
    check(source.count(main)==1 and source.count(start)==1, "Shader hook changed")
    steam="""  if(vKind==57){
    float h=vEdge,a=8.3*h-1.24*uTime+uMotion.x;
    p.x+=h*(.103*sin(a)+.038*cos(1.6*a)+.137*uGust);
    p.z+=h*(.078*cos(.84*a)+.031*sin(a*1.5));
  }
"""
    return source.replace(main,extra+main).replace(start,steam+start)

def exemplar(n):
    number(n,1,20,"sample",True)
    catalogue=text_file(ASSETS/"engine"/"catalogue.js").split("const catalogue=[",1)[1]
    rows=re.findall(r'^  \["([^"]+)","([^"]+)","([^"]+)","([^"]+)",\s*"([^"]+)",\s*"([^"]+)"',catalogue,re.M)
    check(len(rows)==20,"内置场景名称不同步")
    title,province,site,subject,description,note=rows[n-1]
    return {"album":n,"title":title,"region":province+" · "+site,"story":description,
            "focus":subject,"seed":n,"artwork":{"stage":"land","garden":{},"shadow":{},"game":None}}

def is_parametric(plan):
    # "study" belongs to the alternate scene schema. Keep v1 plans and
    # their material extensions on the exact compiler path they were made for.
    return isinstance(plan,dict) and "study" in plan and "art" not in plan

def page(plan, plate=None, logic=None, surface=None, fauna=None, sample=None):
    procedural=sample is None and is_parametric(plan)
    if procedural:
        import parametric
        scene=copy.deepcopy(parametric.validate(plan))
        scene["study"].pop("image",None)
        scene["study"].pop("quadrant",None)
        scene["artwork"]={"stage":"land","parametric":True,"garden":{},"game":None}
    else:
        scene=compile_plan(plan) if sample is None else exemplar(sample)
    art={"scene":scene,"plate":None}
    if plate:
        p=Path(plate).expanduser()
        art["plate"]=image_uri(p.parent,{"study":{"image":p.name}})
    template=text_file(ART/"page.html")
    if procedural:
        programs=parametric.programs()+[ART/"ink.js",ART/"game.js",ART/"player.js"]
        emit=script
    else:
        programs=[ASSETS/"engine"/(name+".js") for name in ENGINE]
        programs.extend([VIEW/"compose.js",VIEW/"section.js",ART/"garden.js",ART/"ink.js",ART/"light.js",ART/"cave.js",ART/"forms.js",ART/"game.js",ART/"player.js"])
        emit=renderer
    game_code=""
    if logic is not None:
        path=Path(logic).expanduser()
        check(path.suffix==".js" and path.is_file() and not path.is_symlink() and path.stat().st_size<2_000_000,
              "--logic 只接受明确指定的可信本地 .js 文件")
        game_code=script(path)
    overrides={name+"-study.js":atlas_script(src,name) for name,src in
               (("surface",surface),("fauna",fauna)) if src is not None}
    values={"GAME":game_code,"TITLE":html.escape(scene["title"]),"SCENE":js_data(art),
            "STYLE":text_file(ART/"page.css"),"ENGINE":"\n".join(overrides.get(p.name) or emit(p) for p in programs)}
    for k in values:
        check(template.count("@@"+k+"@@")==(2 if k=="TITLE" else 1),"page template missing "+k)
    return re.sub("@@([A-Z]+)@@",lambda m:values[m[1]],template)

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    sub=cli.add_subparsers(required=True,dest="command")
    sub.add_parser("doctor",help="Check the complete engine, palettes and reference plans")
    draw=sub.add_parser("sample",help="render one of twenty original observational studies")
    draw.add_argument("number",type=int,choices=range(1,21))
    draw.add_argument("output",type=Path)
    ink=sub.add_parser("swatches",help="export the two built-in 2×2 pigment atlases")
    ink.add_argument("folder",type=Path)
    sub.add_parser("list",help="list native studies and brush names")
    for op in ("prompt","model","check","draft","build"):
        parser=sub.add_parser(op)
        parser.add_argument("plan",type=Path)
        if op in ("build","draft"):
            parser.add_argument("output",type=Path)
        if op=="build":
            parser.add_argument("--surface",help="override just this page's 2×2 rock swatches")
            parser.add_argument("--fauna",help="override just this page's 2×2 animal swatches")
            parser.add_argument("--logic",help="optional trusted project JavaScript, embedded in this page")
            parser.add_argument("--study",help="optional new watercolor plate only, never the source photo")
    args=cli.parse_args()
    if args.command=="swatches":
        swatches(args)
        return
    if args.command=="list":
        for i in range(1,21):
            s=exemplar(i)
            print(f"{i:02d} {s['title']}  {s['region']}  {s['focus']}  "+" / ".join(p[0] for p in palette(i)))
        return
    if args.command=="doctor":
        print(check_integrity())
        for i in range(1,21):
            palette(i)
            exemplar(i)
        for example in sorted((ART/"examples").glob("*.json")):
            p=read_json(example)
            out=page(p)
            check(MARK in out and "<script src=" not in out,"Offline check failed")
            print("OK",example.name)
        import parametric, nature
        for example in sorted(parametric.EXAMPLES.glob("*.json")):
            parametric.validate(read_json(example))
        for key in nature.INDEX:
            nature.specimen(key)
        preview=page(nature.specimen("T67"))
        check("const InkProof=" in preview and "<script src=" not in preview,"Parametric player")
        print(len(nature.INDEX),"field studies ·",len(set((r["group"],r["type"]) for r in nature.INDEX.values())),"parametric families")
        print("20 brush families · 80 brushes. Rendering is checked separately in a browser.")
        return
    plan=None if args.command=="sample" else read_json(args.plan)
    if is_parametric(plan):
        if args.command=="check":
            import parametric
            print("OK",parametric.validate(plan)["title"])
            return
        check(args.command=="build","参数配方适用 check 和 build。构图提词和二维试稿请使用带 art 的策划配方。")
    if args.command=="prompt":
        print(prompt(plan))
        return
    if args.command=="model":
        direction(plan)
        print(garden.model_prompt(plan))
        return
    if args.command=="check":
        print("OK",compile_plan(plan)["title"])
        for note in garden.assess(plan):
            print("构图复核",note)
        return
    check(args.output.suffix.lower()==".html","成品使用 .html 后缀")
    target=project(args.output)
    if args.command=="draft":
        check(not target.exists() or "<!-- study-only -->" in target.read_text("utf-8")[:180],
              "试稿另选输出路径")
        save(target,draft(plan),True)
        return
    check(not target.exists() or "<!-- single-artwork -->" in target.read_text("utf-8")[:180],
          "已保留已有的其他文件，请另选输出路径")
    if args.command=="sample":
        save(target,page(None,sample=args.number),True)
    else:
        save(target,page(plan,args.study,args.logic,args.surface,args.fauna),True)

if __name__=="__main__":
    try:
        main()
    except (ValueError,OSError,TypeError,OverflowError,KeyError,RecursionError) as exc:
        sys.exit("watercolor-worlds: "+str(exc))
