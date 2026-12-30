#!/usr/bin/env python3
"""Author portable, local WebGL 2 landscape studies. Python 3.9+, no downloads."""
import argparse
import base64
import hashlib
import html
import json
import math
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import zipfile
import zlib
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
VIEW = ASSETS / "viewer"
EXAMPLES = ASSETS / "examples"
ENGINE = "brush shape habitat plants trees arbor palettes nibs surface-study fauna-study fauna paint studio wildlife rig birds courtyard frogs walk woodland sand forest peaks waterwind fields villages yungang play catalogue wash details".split()
UI = ["validate", "compose", "section", "study", "sketch", "outings", "viewer"]
EXAMPLE_NAMES = ("wuyi", "pine", "reed")
STARTS = EXAMPLE_NAMES + ("stone",)
MARK = "<!-- watercolor-worlds:1 -->"
MEDIA = {"png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp"}
SCHEMA = json.loads((ASSETS / "scene.schema.json").read_text("utf-8"))
MAX_CONFIG = 196608
MAX_STUDY = 12000000

def check(test, message):
    if not test:
        raise ValueError(message)

def no_duplicates(items):
    output = {}
    for key, value in items:
        check(key not in output, "重复字段 / duplicate key: " + key)
        output[key] = value
    return output

def read_json(path):
    check(path.is_file() and not path.is_symlink(), "需要本地文件 / expected plain file: " + str(path))
    check(path.stat().st_size <= MAX_CONFIG, "配置文件过大 / config too large")
    return json.loads(path.read_text("utf-8-sig"), object_pairs_hook=no_duplicates)

def validate(value, rule=SCHEMA, at="scene"):
    """Validate the subset used by the shipped Draft 2020-12 schema."""
    if "$ref" in rule:
        return validate(value, SCHEMA["$defs"][rule["$ref"].split("/")[-1]], at)
    kind = rule["type"]
    choices = [kind] if isinstance(kind, str) else kind
    if value is None:
        check("null" in choices, at + " 不能留空")
        return
    got = {str:"string", int:"integer", float:"number", dict:"object", list:"array"}.get(type(value))
    if got=="number" and "integer" in choices and value.is_integer():
        got="integer"
    check(got in choices or (got=="integer" and "number" in choices), at+" 应为 "+"/".join(choices))
    if got == "object":
        for key in rule["required"]:
            check(key in value, f"{at}.{key} 缺少字段 / missing")
        for key, v in value.items():
            check(key in rule["properties"], f"{at}.{key} 未知字段 / unknown")
            validate(v, rule["properties"][key], at+"."+key)
    elif got == "array":
        check(rule["minItems"] <= len(value) <= rule["maxItems"], f"{at} 长度应在 {rule['minItems']} 到 {rule['maxItems']} 之间")
        for j, v in enumerate(value):
            validate(v, rule["items"] if "items" in rule else rule["prefixItems"][j], f"{at}[{j}]")
    elif got == "string":
        check(value.strip() and rule.get("minLength",0) <= len(value) <= rule.get("maxLength",5000), at+" 长度不合适或为空")
        check(not re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]",value),at+" 中存在控制字符或无效字符")
        if "pattern" in rule:
            check(re.fullmatch(rule["pattern"],value), at+" 格式错误 / bad format")
        if "enum" in rule:
            check(value in rule["enum"], at+" 请选择 "+", ".join(rule["enum"]))
    else:
        check(rule["minimum"] <= value <= rule["maximum"] and math.isfinite(value),
              f"{at} 应在 {rule['minimum']} 到 {rule['maximum']} 之间")
    if at == "scene":
        constraints(value)
    return value

def constraints(d):
    if d["water"] is None:
        check(not d["props"], "scene.props 竹筏需要水面 / a raft requires water")
        check(not any(x["kind"]=="minnow" for x in d["life"]), "scene.life 溪鱼需要水面 / fish require water")
    else:
        p=d["water"]["path"]
        for j, (a,b) in enumerate(zip(p,p[1:])):
            check(math.dist(a[:2],b[:2])>.01, f"scene.water.path[{j+1}] 与前一点重合")
    for j,(x,z,r,_) in enumerate(d["stones"]):
        check((x/3.08)**2+(z/2.36)**2<1.04, f"scene.stones[{j}] 在纸外")
        for k, (a,b,t,_) in enumerate(d["stones"][:j]):
            check(math.hypot(x-a,z-b)>.85*(r+t),f"scene.stones[{j}] 与 [{k}] 初始重叠")
    for j,v in enumerate(d["life"]):
        if v["kind"]=="minnow":
            check(v["scale"]<=.42,f"scene.life[{j}].scale 小溪鱼请控制在 0.42 以内")
    for j,v in enumerate(d["trees"]):
        x,z=v["at"]
        check((x/3.08)**2+(z/2.36)**2<1.04, f"scene.trees[{j}] 根部超出地面")
        if v["kind"] in ("maple","willow"):
            check(v["height"]>=1.6, f"scene.trees[{j}].height 大树骨架至少 1.6")
        if v["kind"] in ("pine","spruce","broadleaf","bamboo"):
            check(abs(v.get("lean",0))<v["height"]*1.1, f"scene.trees[{j}].lean 过大")
    cost=sum({"pine":3,"spruce":3,"willow":5,"broadleaf":2,"maple":6,"bamboo":.51}[x["kind"]] for x in d["trees"])
    check(cost<=24, "scene.trees 当前示例的树木预算过高，请把远树改成灌丛或缩减层数")
    if "imprint" in d:
        m=d["imprint"]
        check(m["stone"]<=len(d["stones"]),"scene.imprint.stone 找不到对应的石块")
        xyz=[m["axes"][i:i+3] for i in (0,3,6)]
        for i,a in enumerate(xyz):
            for j,b in enumerate(xyz):
                check(abs(sum(x*y for x,y in zip(a,b))-(i==j))<.002,"scene.imprint.axes 应是正交单位轴")
    for row in d["sources"]:
        u=urlsplit(row["url"])
        check(u.hostname and u.scheme in ("https","http") and "@" not in u.netloc
              and "\\" not in u.netloc and 0 <= (u.port or 0) <= 65535,"scene.sources 不要内嵌账号，需填写有效的公开网址")
    return d

def js_data(obj):
    text=json.dumps(obj,ensure_ascii=False,separators=(",",":"),allow_nan=False)
    return text.replace("<",r"\u003c").replace(">",r"\u003e").replace("&",r"\u0026").replace("\u2028",r"\u2028").replace("\u2029",r"\u2029")

def text_file(p):
    return p.read_text("utf-8")

def image_uri(base,card):
    name=card["study"].get("image")
    if not name:
        return None
    path=base/name
    check(path.is_file() and not path.is_symlink() and path.resolve().parent==base.resolve(), "试稿图片不存在或不在场景目录 / missing study: "+name)
    check(0<path.stat().st_size<=MAX_STUDY,"试稿图片需在 12 MB 以内")
    raw=path.read_bytes()
    ext=path.suffix.lower()[1:]
    check((ext=="png" and raw.startswith(b"\x89PNG\r\n\x1a\n")) or
          (ext in ("jpg","jpeg") and raw.startswith(b"\xff\xd8\xff")) or
          (ext=="webp" and raw[:4]==b"RIFF" and raw[8:12]==b"WEBP"), "试稿图片格式与扩展名不符")
    return "data:"+MEDIA[ext]+";base64,"+base64.b64encode(raw).decode("ascii")

def item(base, filename="scene.json"):
    d=validate(read_json(base/filename))
    return {"recipe":d, "plate":image_uri(base,d)}

def script(p):
    data=text_file(p)
    check("</script" not in data.lower(),"JS 里存在脚本结束标记 "+p.name)
    return "<script>\n"+data+"\n</script>"

def html_page(cards, gallery=False, study=False, plates=None, selected=None, first=""):
    if selected is not None:
        check(gallery and not cards and 0<len(selected)<=20 and len(set(selected))==len(selected)
              and all(type(i) is int and 1<=i<=20 for i in selected),"请从 1 到 20 选景，景号不要重复")
        views={"eyes":17,"front":17,"profile":17,"face":17,"wood":9,"glow":20}
        check(first in ("","life") or views.get(first)==selected[0],"请给第一景选一个可用的机位")
    check(selected is not None or 0<len(cards)<=24,"单页最多 24 个自定义小景")
    spec={"cards":cards,"gallery":gallery,"schema":SCHEMA,"study":study,"chat":text_file(VIEW/"chat.txt").strip()}
    if selected is not None:
        spec.update(selection=selected,first=first)
    if plates:
        indices={(n-1)//4+1 for n in selected} if selected else set(range(1,6))
        spec["plates"]=[image_uri(plates,{"study":{"image":f"{i}.png"}}) if i in indices else None for i in range(1,6)]
    sources=[ASSETS/"engine"/(k+".js") for k in ENGINE]+[VIEW/(k+".js") for k in UI]
    injections={"TITLE":html.escape(cards[0]["recipe"]["title"] if cards else "小景选集"),"CSS":text_file(VIEW/"viewer.css"),
                "BUNDLE":js_data(spec),"SCRIPTS":"\n".join(script(p) for p in sources)}
    # Replace markers in the template only, never inside user-authored text.
    template=text_file(VIEW/"index.html")
    for k in injections:
        check(template.count("@@"+k+"@@")==1,"Template missing "+k)
    return re.sub(r"@@([A-Z]+)@@",lambda m:injections[m[1]],template)

def save(path,value,generated=False):
    check(not path.is_symlink(),"拒绝覆盖符号链接 / refusing symlink: "+str(path))
    if path.exists():
        check(generated and path.is_file(),"已存在 / choose another destination: "+str(path))
        with path.open("rb") as f:
            check(MARK.encode() in f.read(210),"目标文件由其他工具创建，已保留 "+str(path))
    path.parent.mkdir(parents=True,exist_ok=True)
    data=value if isinstance(value,bytes) else value.encode("utf-8")
    fd,filename=tempfile.mkstemp(prefix=".painting-",dir=path.parent)
    try:
        with os.fdopen(fd,"wb") as h:
            h.write(data)
        os.replace(filename,path)
    finally:
        Path(filename).unlink(missing_ok=True)
    print(f"{path}   {len(data):,} B")

def project(folder):
    raw=Path(folder).expanduser()
    check(not raw.is_symlink(),"请选择真实输出目录，避免误写符号链接")
    p=raw.resolve()
    check(p!=ROOT and ROOT not in p.parents,"请把作品保存到项目目录，不要写入 Skill。")
    return p

def pretty(d):
    s=json.dumps(d,ensure_ascii=False,indent=2,allow_nan=False)
    return re.sub(r"\[\n([^\[\]{}]+?)\n\s*\]",lambda m:"["+", ".join(v.strip() for v in m[1].split(",\n"))+"]",s)+"\n"

def build(folder, study=False, gallery=False):
    p=project(folder)
    c=item(p)
    name="study.html" if study else "index.html"
    save(p/name,html_page([c],gallery,study),True)

def new(args):
    p=project(args.folder)
    check(not p.exists() or (p.is_dir() and not any(p.iterdir())), "请选择空目录。修改已有作品请运行 build。")
    d=read_json(EXAMPLES/(args.example+".json"))
    for key in ("title","region","seed"):
        if getattr(args,key) is not None:
            d[key]=getattr(args,key)
    if args.blank:
        d.update(title=args.title or "初稿",region=args.region or "未定地点",story="构图待定。",sources=[],focus="地形",rocks=[],trees=[],life=[],props=[],stones=[],water=None)
        d["study"]={"intent":"记录大色块和主要留白。","decision":"依据观察选择轮廓。","avoid":"均匀铺满纸面。","anchors":[]}
        d["brushes"]=[{"id":n} for n in [25,45,15,28]]
        d["plants"].update(grass=0,bushes=0,ferns=0,flowers=0,gravel=0)
        d["terrain"].update(base=.11,roughness=.02,hills=[])
    validate(d)
    if not args.blank:
        image_uri(EXAMPLES,d)
    if d["study"].get("image"):
        img=d["study"]["image"]
        save(p/img,(EXAMPLES/img).read_bytes())
    prompt=EXAMPLES/(args.example+"-prompt.txt")
    if not args.blank and prompt.is_file():
        save(p/"concept.txt",text_file(prompt))
    plan=EXAMPLES/(args.example+"-shots.json")
    if not args.blank and plan.is_file() and args.title is None and args.region is None:
        save(p/"shots.json",text_file(plan))
    save(p/"scene.json",pretty(d))
    build(p,args.study_only,args.gallery)

def album(args):
    plates=Path(args.plates) if args.plates else None
    chosen=args.scenes or list(range(1,21))
    save(project(args.output),html_page([],True,plates=plates,selected=chosen,first=args.view),True)

def demo(args):
    cards=[item(EXAMPLES,name+".json") for name in EXAMPLE_NAMES]
    save(project(args.output),html_page(cards,True,plates=Path(args.plates) if args.plates else None),True)

def gather(args):
    cards=[item(Path(x).resolve()) for x in args.folders]
    save(project(args.output),html_page(cards,args.gallery),True)

def archive(args):
    p=project(args.folder)
    c=item(p)
    out=project(args.output)
    check(not out.exists() and not out.is_symlink(), "压缩包已存在，请换一个新文件名。")
    out.parent.mkdir(parents=True,exist_ok=True)
    names=["scene.json"]
    if c["recipe"]["study"].get("image"):
        names.append(c["recipe"]["study"]["image"])
    page=html_page([c],args.gallery).encode("utf-8")
    data={"index.html":page,**{n:(p/n).read_bytes() for n in names}}
    for name in ("concept.txt","shots.json"):
        candidate=p/name
        if candidate.is_file() and not candidate.is_symlink():
            if name.endswith(".json"):
                read_json(candidate)
            data[name]=candidate.read_bytes()
    with zipfile.ZipFile(out,"x",compression=zipfile.ZIP_DEFLATED) as z:
        for name,content in data.items():
            z.writestr("landscape/"+name,content)
        z.writestr("landscape/SHA256SUMS","".join(hashlib.sha256(b).hexdigest()+"  "+n+"\n" for n,b in data.items()))
    with zipfile.ZipFile(out) as z:
        check(z.testzip() is None,"ZIP 校验失败")
    print(out)

def check_integrity():
    manifest=ROOT/"assets"/"SHA256SUMS"
    if not manifest.exists():
        return "development copy (no checksums)"
    lines=text_file(manifest).splitlines()
    for line in lines:
        expected,rel=line.split("  ",1)
        p=ROOT/rel
        check(ROOT in p.resolve().parents and p.is_file() and not p.is_symlink(),"缺少文件 "+rel)
        check(hashlib.sha256(p.read_bytes()).hexdigest()==expected,"文件与发布清单不同 "+rel)
    return str(len(lines))+" files matched"

ATLAS={"surface":"studyImage","fauna":"faunaStudy"}

def check_atlas(raw):
    # Only inspect the PNG container. Browser decoding remains part of the render test.
    check(40<len(raw)<=MAX_STUDY and raw.startswith(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"),"请使用正方形 2×2 试色 PNG，大小不超过 12 MB")
    width,height=[int.from_bytes(raw[a:a+4],"big") for a in (16,20)]
    check(width==height and width%2==0 and 128<=width<=4096,"试色 PNG 须为正方形，偶数边长 128 至 4096")
    i=8
    has_pixels=False
    while i+12<=len(raw):
        length=int.from_bytes(raw[i:i+4],"big")
        end=i+8+length
        chunk=raw[i+4:i+8]
        check(end+4<=len(raw) and zlib.crc32(raw[i+4:end])==int.from_bytes(raw[end:end+4],"big"),"试色 PNG 不完整或块校验失败")
        check(chunk!=b"acTL","请选择静态试色 PNG")
        has_pixels|=chunk==b"IDAT" and length>0
        i=end+4
        if chunk==b"IEND":
            check(has_pixels and length==0 and i==len(raw),"试色 PNG 数据不完整")
            return width
    raise ValueError("试色 PNG 缺少结束标记")

def swatches(args):
    check_integrity()
    target=project(args.folder)
    check(not target.exists(),"请选择新的试色目录")
    fields={}
    for kind,name in ATLAS.items():
        script=text_file(ASSETS/"engine"/(kind+"-study.js"))
        marker=name+'.src="data:image/png;base64,'
        check(script.count(marker)==1,"找不到试色数据 "+kind)
        encoded=script.split(marker,1)[1].split('"',1)[0]
        raw=base64.b64decode(encoded,validate=True)
        size=check_atlas(raw)
        print(kind,size,"×",size,"px")
        fields[kind]=raw
    for k,v in fields.items():
        save(target/(k+".png"),v)

def insert_swatches(args,stage):
    for kind,name in ATLAS.items():
        value=getattr(args,kind,None)
        if value is None:
            continue
        path=Path(value).expanduser()
        check(path.is_file() and not path.is_symlink() and path.stat().st_size<=MAX_STUDY,"请选择本地静态 PNG "+str(path))
        raw=path.read_bytes()
        check_atlas(raw)
        payload=base64.b64encode(raw).decode("ascii")
        text="const "+name+'=new Image();\n'+name+'.src="data:image/png;base64,'+payload+'";\n'
        (stage/"assets"/"engine"/(kind+"-study.js")).write_text(text,"utf-8")

def fork(args):
    """Create independent, editable engine files outside a linked installation."""
    dest=project(args.folder)
    check(not dest.exists(),"另选新目录，保留已有文件 / choose a new folder")
    check_integrity()
    src=[ROOT/"scripts",ASSETS,ROOT/"references"]
    for d in src:
        check(not any(p.is_symlink() for p in [d,*d.rglob("*")]),"禁止复制外链文件")
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".watercolor-",dir=dest.parent) as temp:
        stage=Path(temp)/"editable"
        stage.mkdir()
        for d in src:
            shutil.copytree(d,stage/d.name,ignore=shutil.ignore_patterns("__pycache__",".DS_Store","SHA256SUMS","install.py","selftest.py"))
        insert_swatches(args,stage)
        check(not dest.exists(),"目标已存在 "+str(dest))
        stage.rename(dest)
    print("Independent project source",dest)
    print("Edit assets, then use the new scripts/world.py to build the artwork in a sibling directory.")

def doctor(args):
    print("Python",sys.version.split()[0]," | ",ROOT)
    print("Package:",check_integrity())
    cards=[item(EXAMPLES,n+".json") for n in EXAMPLE_NAMES]
    text=html_page(cards,True)
    check(MARK in text and "<script src=" not in text and "<link rel=" not in text,"Offline resource check failed")
    item(EXAMPLES,"stone.json")
    print("4 recipes and offline bundle OK. Open the output in a WebGL 2 browser.")
    for program in ("node","ffmpeg","ffprobe"):
        print("optional",program,shutil.which(program) or "not detected")
    print("Browser rendering is a separate test. Run node scripts/capture.mjs check for a pixel and interaction report.")

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest="cmd",required=True)
    def cmd(name,handler,desc,folder=False,gallery=False):
        sp=sub.add_parser(name,description=desc,help=desc)
        sp.set_defaults(run=handler)
        if folder:
            sp.add_argument("folder",help="directory containing scene.json")
        if gallery:
            sp.add_argument("--gallery",action="store_true",help="also show the 20 built-in scenes")
        return sp
    cmd("doctor",doctor,"Check the offline package and optional tools")
    cmd("swatches",swatches,"Export both original 2 by 2 pigment PNGs to a new folder",True)
    c=cmd("fork",fork,"Create a separate editable copy of the renderer and build scripts",True)
    c.add_argument("--surface",help="optional replacement 2 by 2 square material study PNG")
    c.add_argument("--fauna",help="optional replacement 2 by 2 square wildlife study PNG")
    c=cmd("demo",demo,"Bundle 3 recipes and all 20 reference scenes")
    c.add_argument("output",nargs="?",default="watercolor.html")
    c.add_argument("--plates",help="optional folder holding the five four-panel album sheets, 1.png to 5.png")
    c=cmd("album",album,"Publish an ordered selection of original scenes, without editable templates")
    c.add_argument("output")
    c.add_argument("scenes",nargs="*",type=int,help="one-based original IDs, e.g. 17 9 4. Default all 20")
    c.add_argument("--view",choices=["front","face","eyes","profile","life","wood","glow"],default="",help="first scene's opening view")
    c.add_argument("--plates",help="optional study sheet directory")
    c=cmd("new",new,"Create a recipe and ready-to-open page",True,True)
    g=c.add_mutually_exclusive_group()
    g.add_argument("--example",choices=STARTS,default="wuyi")
    g.add_argument("--blank",action="store_true",help="start from plain ground with no borrowed research")
    c.add_argument("--title");c.add_argument("--region");c.add_argument("--seed",type=int)
    c.add_argument("--study-only",action="store_true",help="open in composition mode, no 3D on load")
    cmd("validate",lambda a:print("OK",item(project(a.folder))["recipe"]["title"]),"Validate scene and local study",True)
    cmd("build",lambda a:build(a.folder,False,a.gallery),"Rebuild index.html, preserving the recipe",True,True)
    cmd("study",lambda a:build(a.folder,True),"Build study.html for composition review",True)
    c=cmd("collect",gather,"Bundle multiple recipe directories on one page",False,True)
    c.add_argument("output");c.add_argument("folders",nargs="+")
    c=cmd("pack",archive,"Make a verified project ZIP with editable scene.json and attached study",True,True)
    c.add_argument("output")
    args=ap.parse_args()
    args.run(args)

if __name__=="__main__":
    try:
        main()
    except (OSError,ValueError,KeyError,OverflowError,RecursionError) as e:
        sys.exit("watercolor-worlds: "+str(e))
