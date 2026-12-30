#!/usr/bin/env python3
"""Offline release and installation exercises. Writes only to a temporary directory."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import zipfile

sys.dont_write_bytecode=True
import world

def ok(condition,message):
    if not condition:
        raise RuntimeError(message)

def execute(script,*args,success=True):
    cmd=[sys.executable,"-B",str(script),*map(str,args)]
    result=subprocess.run(cmd,capture_output=True,env={**os.environ,"PYTHONUTF8":"1"})
    details=result.stdout.decode("utf8","replace")+result.stderr.decode("utf8","replace")
    ok((result.returncode==0)==success,repr(cmd)+"\n"+details[-480:])
    ok("Traceback" not in details,details[-480:])
    return details

def expect_invalid(value,key):
    try:
        world.validate(value)
    except ValueError as error:
        ok(key in str(error),str(error)+" missing "+key)
        return
    raise RuntimeError("unexpectedly accepted "+key)

def main():
    core=world.ROOT/"scripts"/"world.py"
    install=core.with_name("install.py")
    def cli(*args,**options):
        return execute(core,*args,**options)
    cli("doctor")
    with tempfile.TemporaryDirectory(prefix="watercolor-") as tmp:
        dest=Path(tmp)/"Example 画室"
        dest.mkdir()
        start=dest/"水岸"
        cli("new",start,"--blank","--study-only")
        ok(not (start/"index.html").exists(),"unexpected 3D build")
        ok((start/"study.html").is_file(),"missing study")
        cli("new",start,success=False)
        original=b"other document"
        (start/"index.html").write_bytes(original)
        cli("build",start,success=False)
        ok((start/"index.html").read_bytes()==original,"clobber")
        src=dest/"场景"
        cli("new",src,"--example","wuyi")
        cli("study",src);cli("build",src);cli("validate",src)
        p=src/"scene.json"
        config=json.loads(p.read_text("utf8"))
        for key,val in [("oops",22),("seed",-1),("seed",True),("version",2),("brushes",[]),("water",None)]:
            expect_invalid({**config,key:val},"props" if key=="water" else key)
        expect_invalid({**config,"study":{**config["study"],"image":"../x.png"}},"image")
        expect_invalid({**config,"study":{**config["study"],"image":"a.png\n"}},"image")
        expect_invalid({**config,"stones":config["stones"]*2},"stones")
        expect_invalid({**config,"light":{**config["light"],"start":float('nan')}},"light")
        expect_invalid({**config,"sources":[{**config["sources"][0],"url":"https://a@b.example/" }]},"sources")
        for malformed in ['{"seed":1,"seed":1}', '{"seed":NaN}',"["*3000,"{"+" "*205000]:
            p.write_text(malformed,"utf8")
            cli("validate",src,success=False)
        config["title"]="松 <石> & 水"
        config["story"]="</script> & @@TITLE@@ \u2028 试"
        p.write_text(world.pretty(config),"utf8")
        cli("build",src)
        a=(src/"index.html").read_text("utf8")
        ok(config["story"] not in a and "松 &lt;石&gt; &amp; 水" in a,"escaping")
        cli("build",src)
        ok((src/"index.html").read_text("utf8")==a,"unstable offline bundle")
        stamp=world.read_json(world.EXAMPLES/"stone.json")
        world.validate(stamp)
        expect_invalid({**stamp,"stones":[]},"imprint")
        bad={**stamp["imprint"],"axes":[0]*9}
        expect_invalid({**stamp,"imprint":bad},"axes")
        for name in ("pine","reed","stone"):
            cli("new",dest/name,"--example",name)
        cli("collect",dest/"全册.html",src,dest/"pine",dest/"reed","--gallery")
        cli("demo",dest/"demo.html")
        album=dest/"观像.html"
        cli("album",album,17,9,4,"--view","eyes")
        body=album.read_text("utf8")
        ok('"selection":[17,9,4]' in body and '"first":"eyes"' in body and '"cards":[]' in body,"selection")
        for options in [(1,1),(23,),(9,"--view","eyes"),(17,"--view","wood")]:
            cli("album",album,*options,success=False)
            ok(album.read_text("utf8")==body,"invalid selection overwrote publication")
        zipname=dest/"景.zip"
        cli("pack",src,zipname);cli("pack",src,zipname,success=False)
        with zipfile.ZipFile(zipname) as z:
            ok(z.testzip() is None and "landscape/shots.json" in z.namelist(),"archive")
            for row in z.read("landscape/SHA256SUMS").decode().splitlines():
                sha,name=row.split("  ",1)
                ok(hashlib.sha256(z.read("landscape/"+name)).hexdigest()==sha,"digest "+name)
        tiles=dest/"颜料"
        cli("swatches",tiles)
        cli("swatches",tiles,success=False)
        assert (tiles/"fauna.png").stat().st_size>1024
        broken=dest/"损坏的试色.png"
        broken.write_bytes((tiles/"surface.png").read_bytes()[:200])
        copy=dest/"替换试色"
        cli("fork",copy,"--surface",broken,success=False)
        ok(not copy.exists(),"incomplete fork")
        cli("fork",copy,"--surface",tiles/"surface.png","--fauna",tiles/"fauna.png")
        execute(copy/"scripts/world.py","swatches",dest/"读回")
        for p in tiles.glob("*.png"):
            ok(p.read_bytes()==(dest/"读回"/p.name).read_bytes(),"changed image bytes")
        fork=dest/"自定义"
        cli("fork",fork);cli("fork",fork,success=False)
        ok(not os.path.samefile(fork/"scripts/world.py",core),"not an independent engine")
        execute(fork/"scripts/world.py","doctor")
        print("OK  authoring, rejection, preservation, deterministic build, project ZIP, independent engine")
        project=dest/"project 画廊";project.mkdir()
        def deploy(*args,**options):
            return execute(install,"--project",project,*args,**options)
        deploy("--check",success=False)
        deploy("--client","kimi","--client","codex")
        deploy("--client","antigravity","--client","deepseek","--check")
        claude=project/".claude"/"skills"/"watercolor-worlds"
        ok(not claude.exists(),"scope")
        deploy();deploy("--check")
        execute(claude/"scripts/world.py","doctor")
        (claude/"SKILL.md").write_text("preserve me","utf8")
        deploy(success=False);deploy("--upgrade");deploy("--check")
        backups=list((project/".watercolor-worlds-archive").rglob("SKILL.md"))
        ok(len(backups)==1 and backups[0].read_text("utf8")=="preserve me","rollback copy")
        print("OK  project-only installation, host paths, file comparison, upgrade backup")
    print("PASS  Run capture.mjs check separately for a browser test.")

if __name__=="__main__":
    main()
