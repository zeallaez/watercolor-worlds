#!/usr/bin/env python3
"""Export a reusable, offline watercolor game SDK."""
import argparse
import re
import sys
from pathlib import Path
sys.dont_write_bytecode=True
import parametric as world

BASE=world.ASSETS/"game"
def library():
    paths=[world.engine(x) for x in world.ENGINE]
    paths.extend([world.VIEW/"validate.js",world.VIEW/"compose.js",BASE/"stage.js",BASE/"lotus.js",BASE/"roam"/"draw.js"])
    parts=[]
    for p in paths:
        source=world.text_file(p)
        if p.name=="studio.js":
            anchor='const canvas=document.querySelector("#scene");'
            world.check(source.count(anchor)==1,"请核对画室的画布绑定")
            source=source.replace(anchor,"const canvas=target;")
        parts.append(source)
    wrapper=world.text_file(BASE/"scope.js")
    import nature,roam
    data=[dict(id=row["id"],group=row["group"],type=row["type"],label=nature.TYPES[key],name=row["name"],
               latin=row.get("latin",""),note=row["note"],q=nature.specimen(key)) for key,row in nature.INDEX.items()]
    content={"FORM_LIB":world.text_file(BASE/"nature.js"),"FORMS":world.js_data(data),"ENGINE":";\n".join(parts),"SCHEMA":world.js_data(world.read_json(world.ASSETS/"scene.schema.json")),
             "POND":world.js_data(world.validate(world.read_json(BASE/"pond.json")))}
    content["PLACES"]=world.js_data({key:roam.stage(key) for key in roam.INDEX})
    content["MOVEMENT"]=world.text_file(BASE/"navigation.js").split("if(typeof module")[0]
    for name in content:
        world.check(wrapper.count("/* "+name+" */")==1,"游戏入口字段缺失 "+name)
    return re.sub(r"/\* ("+"|".join(content)+r") \*/(?:null)?",lambda m:content[m[1]],wrapper)


def main():
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument("mode",choices=["sdk"])
    args.add_argument("dest",type=Path)
    a=args.parse_args()
    data="// Watercolor Worlds · offline WebGL 2 SDK\n"+library()
    path=world.project(a.dest)
    world.check(path.suffix.lower()==".js","SDK 使用 .js 扩展名")
    world.save(path,data)

if __name__=="__main__":
    try:main()
    except (ValueError,KeyError,OSError) as err:sys.exit("game: "+str(err))
