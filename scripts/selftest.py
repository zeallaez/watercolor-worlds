#!/usr/bin/env python3
"""Check compilation, plan validation, safe output and project-only installation."""
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
import paint
import world

EXAMPLES = paint.ART / "examples"


def example(name):
    return world.read_json(EXAMPLES / (name+".json"))


def invoke(script, *args, ok=True):
    result = subprocess.run([sys.executable, "-B", str(world.ROOT/"scripts"/script),
                             *map(str, args)], capture_output=True, encoding="utf-8")
    if bool(result.returncode) == ok:
        raise AssertionError(f"{script} {args}\n{result.stdout}\n{result.stderr}")
    return result


class ArtTests(unittest.TestCase):
    def test_sources(self):
        world.check_integrity()
        self.assertEqual(len(world.ENGINE), 31)
        self.assertEqual(len(set(world.ENGINE)), 31)
        self.assertEqual(sum(len(paint.palette(i)) for i in range(1,21)), 80)
        for i in range(1,21):
            self.assertTrue(paint.exemplar(i)["title"])

    def test_plans(self):
        sources = set()
        for path in sorted(EXAMPLES.glob("*.json")):
            with self.subTest(path=path.name):
                p = world.read_json(path)
                sources.add(p["input"])
                self.assertIn(p["brief"]["composition"], paint.prompt(p))
                self.assertIn(p["garden"]["lead"][0], paint.garden.model_prompt(p))
                self.assertIn("artwork", paint.compile_plan(p))
        self.assertEqual(sources, {"image","watercolor","text"})

    def test_draft_first(self):
        p = example("ridge")
        for k in list(p):
            if k not in ("title","brief","art","style","input","sketch"):
                del p[k]
        draft = paint.draft(p)
        self.assertIn("study-only", draft[:120])
        self.assertNotIn("WatercolorEngine", draft)
        p["objects"] = [{"kind":"ellipsoid","size":[.2,.37,.21],"at":[0,.5,0]}]
        self.assertIn(","+str(paint.compile_plan(p)["seed"])+"))", draft)
        p["sketch"] = []
        with self.assertRaises(ValueError):
            paint.draft(p)

    def test_no_implicit_photo_or_script(self):
        for key in ("photo","logic","url","plate","source","image","texture"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                paint.compile_plan({**example("cup"), key:"anything"})
        p = example("cup")
        p["brief"]["palette"] = "sampled"
        with self.assertRaises(ValueError):
            paint.prompt(p)
        p = example("cup")
        p["title"] = "</title><script>throw 'bad'</script>"
        page = paint.page(p)
        self.assertNotIn(p["title"], page)
        self.assertNotIn('src="http', page)
        self.assertIn("connect-src 'none'", page)
        payload = re.search(r'id="spec" type="application/json">(.*?)</script>',page)[1]
        self.assertEqual(json.loads(payload)["scene"]["title"], p["title"])
        self.assertIsNone(json.loads(payload)["plate"])

    def test_ill_formed_json(self):
        with tempfile.TemporaryDirectory() as tmp:
            fn=Path(tmp)/"model.json"
            fn.write_text('{"x":1,"x":2}',encoding="utf-8")
            with self.assertRaises(ValueError):
                world.read_json(fn)
            with self.assertRaises(ValueError):
                world.project(world.ROOT / "out.html")

    def test_geometry(self):
        base=example("bridge")
        for invalid in [
            {"style":0}, {"seed":False}, {"shadow":{"strength":1.01}},
            {"shadow":{"sky":"00FF00FF"}}, {"water":None,"inlets":[[[0,0,.2],[1,0,.2]]]},
            {"trees":[{"kind":"pine","height":2,"at":[3.04,2.22]}]},
            {"garden":{**base["garden"],"reserve":[]}},
            {"stones":[[0,0,.25,"a2b3c4"],[0,.1,.24,"a2b3c4"]]},
            {"life":[{"kind":"minnow","at":[0,0],"range":[.1,.2],"scale":.5}]},
            {"objects":[{"kind":"steps","at":[0,0,0],"end":[0,2,0]}]},
            {"objects":[{"kind":"sweep","at":[0,0,0],"path":[[0,0,0,.1],[0,0,0,.02]]}]},
            {"objects":[{"kind":"prism","at":[0,0,0],"profile":[[0,0],[1,1],[0,1],[1,0]]}]},
            {"objects":[{"kind":"grotto","at":[0,0,0],"radius":2.1}]},
            {"objects":[{"kind":"moonGate","at":[0,0,0],"width":1,"radius":.7}]},
            {"sketch":[["wash","f0f3e2",.6,2,[[5,5]]]]}
        ]:
            with self.subTest(change=str(invalid)[:60]), self.assertRaises(ValueError):
                paint.compile_plan({**base,**invalid})
        for pts in ([[0,0],[0,1],[1,0]], [[1,0],[0,1],[0,0]]):
            paint.compile_plan({**base,"objects":[{"kind":"prism","at":[0,0,0],"profile":pts}]})

    def test_local_imprint(self):
        p=example("gate")
        p["imprint"]={"stone":1,"axes":[1,0,0,0,1,0,0,0,1],
                      "dabs":[[2,0,153,229,113,0,.91,1]]}
        paint.compile_plan(p)
        p["imprint"]["axes"][1]=.3
        with self.assertRaises(ValueError):
            paint.compile_plan(p)

    def test_game(self):
        p=example("cave")
        self.assertEqual(len(paint.compile_plan(p)["artwork"]["game"]["spots"]),2)
        p["game"]["spots"][0]["id"]=p["game"]["spots"][1]["id"]
        with self.assertRaises(ValueError):
            paint.compile_plan(p)

    def test_delivery(self):
        with tempfile.TemporaryDirectory() as tmp:
            target=Path(tmp)/"小 景"
            target.mkdir()
            logic=target/"play.js"
            logic.write_text('window.addEventListener("watercolor:ready",ev=>ev.detail.light(.75))',encoding="utf-8")
            atlas=target/"brushes"
            invoke("paint.py","swatches",atlas)
            src=EXAMPLES/"wuyi.json"
            page=target/"成品.html"
            invoke("paint.py","build",src,page,"--logic",logic,"--study",EXAMPLES/"wuyi.png",
                   "--surface",atlas/"surface.png","--fauna",atlas/"fauna.png")
            text=page.read_text(encoding="utf-8")
            self.assertIn("single-artwork",text[:120])
            self.assertIn(logic.read_text(encoding="utf-8"),text)
            self.assertIn('"plate":"data:image/png;base64,',text)
            logic.write_text("</script>",encoding="utf-8")
            invoke("paint.py","build",src,page,"--logic",logic,ok=False)
            invoke("paint.py","draft",EXAMPLES/"ridge.json",page,ok=False)
            page.write_text("preserve me",encoding="utf-8")
            invoke("paint.py","sample",1,page,ok=False)
            self.assertEqual(page.read_text(encoding="utf-8"),"preserve me")

    def test_parametric(self):
        import nature, parametric
        self.assertEqual(len(nature.INDEX),480)
        self.assertEqual(len({(p["group"],p["type"]) for p in nature.INDEX.values()}),93)
        for key in nature.INDEX:
            q=nature.specimen(key)
            self.assertIs(parametric.validate(q),q)
        for src in sorted(parametric.EXAMPLES.glob("*.json")):
            scene=parametric.validate(world.read_json(src))
            self.assertNotIn("image",scene["study"])
            self.assertTrue(paint.is_parametric(scene))
        q=nature.specimen("T67",1087)
        self.assertEqual(q,nature.specimen("T67",1087))
        m=paint.page(q)
        self.assertIn("const InkProof=",m)
        self.assertNotIn("<script src=",m)
        self.assertEqual(m.count("const PaperLandscape="),1)
        self.assertNotIn("artwork",q)
        q["chroma"]["strength"]=7
        with self.assertRaises(ValueError):paint.page(q)

    def test_field_delivery(self):
        with tempfile.TemporaryDirectory() as tmp:
            out=Path(tmp)
            invoke("nature.py","recipe","L09",out/"fjord","--seed","124")
            p=out/"fjord"/"scene.json"
            invoke("paint.py","check",p)
            invoke("paint.py","build",p,out/"scene.html")
            invoke("nature.py","build","L09",out/"solo.html","--seed","124")
            self.assertEqual((out/"scene.html").read_bytes(),(out/"solo.html").read_bytes())
            invoke("nature.py","recipe","L09",out/"fjord",ok=False)
            invoke("nature.py","build","T67",out/"kept.json",ok=False)
            invoke("game.py","sdk",out/"engine.js")
            invoke("game.py","sdk",out/"engine.js",ok=False)
            self.assertIn("WatercolorWorlds",(out/"engine.js").read_text(encoding="utf8")[:1000])

    def test_install_boundary(self):
        with tempfile.TemporaryDirectory() as tmp:
            project=Path(tmp)/"项目 A"
            project.mkdir()
            invoke("install.py","--project",project,"--client","all")
            invoke("install.py","--project",project,"--client","all","--check")
            for entry in [".agents",".claude"]:
                self.assertTrue((project/entry/"skills"/"watercolor-worlds"/"SKILL.md").exists())
            target=project/".agents"/"skills"/"watercolor-worlds"/"SKILL.md"
            target.write_text("local change",encoding="utf-8")
            invoke("install.py","--project",project,"--client","codex",ok=False)
            self.assertEqual(target.read_text(encoding="utf-8"),"local change")


if __name__=="__main__":
    unittest.main(verbosity=2)
