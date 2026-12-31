#!/usr/bin/env python3
"""Build the original offline walking game and the switchable watercolor skin.
Both views consume the same player, stations, collision profiles and controls."""
import sys, re, json, subprocess, argparse, shutil
from pathlib import Path
sys.dont_write_bytecode=True
import parametric as world
S=world.ASSETS/"game"/"roam"
INDEX=("port","cabin","iglu","polar","hall","tibet","ger","seal","temple","chillon")
def stage(key):
    if key in INDEX:
        q=world.read_json(world.EXAMPLES/(key+".json"))
    else:
        p=Path(key)
        q=world.read_json(p/"scene.json" if p.is_dir() else p)
    world.validate(q)
    world.check("architecture" in q,"漫游示例需要 architecture 路网")
    q["study"].pop("image",None)
    q["study"].pop("quadrant",None)
    q["study"]["anchors"]=[]
    return world.validate(q)

def create(levels,plain=False):
    node=shutil.which("node")
    world.check(node,"生成漫游场地需要 Node.js。打开成品只需要浏览器。")
    world.check(1<=len(levels)<=24,"漫游选集可选 1 至 24 处")
    batch=[stage(key) for key in levels]
    result=subprocess.run([node,str(world.ROOT/"scripts"/"floor-data.cjs")],input=json.dumps(batch,ensure_ascii=False).encode(),capture_output=True,timeout=180)
    world.check(result.returncode==0,result.stderr.decode(errors="replace")[-890:])
    maps=[json.loads(line) for line in result.stdout.decode("utf-8").splitlines()]
    world.check(len(maps)==len(batch),"缺少场地")
    cards=[dict(title=q["title"],region=q["region"],story=q["story"],camera=q["camera"],plan=m,recipe=None if plain else q)
        for m,q in zip(maps,batch)]
    modules=["shape","masonry"] if plain else world.ENGINE
    files=[world.engine(key) for key in modules]
    if not plain:files+=[world.VIEW/"compose.js",world.ASSETS/"viewer"/"section.js",S.parent/"lotus.js",S/"draw.js"]
    files.extend([S.parent/"navigation.js",S/"app.js"])
    components=dict(STYLE=world.text_file(S/"game.css"),GAME=world.js_data(dict(cards=cards,plain=plain)),
        SCRIPT="\n".join(world.script(p) for p in files))
    html=world.text_file(S/"index.html")
    for key in components:world.check(html.count("@@"+key+"@@")==1,"模板字段缺失 "+key)
    return re.sub(r"@@([A-Z]+)@@",lambda m:components[m[1]],html)
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("output",type=Path);ap.add_argument("levels",nargs="*",help="port cabin iglu polar hall tibet ger seal temple chillon 或自定义场景目录")
    ap.add_argument("--plain",action="store_true",help="仅生成平面版，去掉绘画引擎和所有纹理")
    args=ap.parse_args()
    path=world.project(args.output)
    world.check(path.suffix.lower()==".html","请使用 .html 文件")
    result=create(args.levels or INDEX,args.plain)
    if path.exists():
        with path.open("rb") as f:world.check(b"watercolor-worlds:roam" in f.read(226),"保留目标位置已有的其他作品")
    world.save(path,result,True)
if __name__=="__main__":
    try:main()
    except (KeyError,ValueError,subprocess.SubprocessError,OSError) as error:sys.exit("roam: "+str(error))
