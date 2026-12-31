"""Parametric recipes for the single-artwork player. Private assets are not read.
Shared unmodified engine sources come from the canonical engine directory."""
import json
import re
import math
from urllib.parse import urlsplit
from world import ASSETS, ROOT, check, read_json, text_file, save, project, js_data, script
VIEW=ASSETS/"parametric"
EXAMPLES=VIEW/"examples"
SCHEMA=read_json(VIEW/"scene.schema.json")
ENGINE = "brush shape habitat plants trees arbor palettes nibs surface-study fauna-study fauna hidden-color atmosphere paint studio wildlife rig birds courtyard frogs walk woodland sand forest peaks waterwind fields villages yungang play catalogue wash details garden landforms lithology placement nursery courtwalls geomorph grotto herbarium weathering masonry interiors harbour".split()

def engine(key):
    extra=VIEW/"engine"/(key+".js")
    return extra if extra.is_file() else ASSETS/"engine"/(key+".js")

def programs():
    return [engine(key) for key in ENGINE]+[VIEW/"compose.js",ASSETS/"viewer"/"section.js",ASSETS/"game"/"lotus.js"]

def write_page(path,q):
    import paint
    target=project(path)
    check(target.suffix.lower()==".html","成品请使用 .html 后缀")
    if target.exists():
        check(target.is_file(),"请指定文件")
        with target.open("rb") as f:check(b"<!-- single-artwork -->" in f.read(180),"保留现有文件，请另选名称")
    save(target,paint.page(q),True)

def build(root):
    write_page(root/"index.html",read_json(root/"scene.json"))

def pretty(d):
    s=json.dumps(d,ensure_ascii=False,indent=2,allow_nan=False)
    return re.sub(r"\[\n([^\[\]{}]+?)\n\s*\]",lambda m:"["+", ".join(v.strip() for v in m[1].split(",\n"))+"]",s)+"\n"

def validate(value, rule=SCHEMA, at="scene"):
    """Validate the subset used by the shipped Draft 2020-12 schema."""
    if "$ref" in rule:
        return validate(value, SCHEMA["$defs"][rule["$ref"].split("/")[-1]], at)
    kind = rule["type"]
    choices = [kind] if isinstance(kind, str) else kind
    if value is None:
        check("null" in choices, at + " 不能留空")
        return
    got = {bool:"boolean", str:"string", int:"integer", float:"number", dict:"object", list:"array"}.get(type(value))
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
    elif got == "boolean":
        pass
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
        check(d["terrain"].get("relief",{}).get("kind") not in ("fjord","gorge"),"槽谷与河谷需要用 water.path 指定谷线")
        check(not d.get("garden",{}).get("lotus"),"荷花和荷叶需要有水面")
        check(not any(q["kind"]!="moonGate" for q in d["props"]), "scene.props 竹筏和石桥需要水面 / a raft or bridge requires water")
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
    for q in d["props"]:
        if "exits" in q:
            check(q["kind"] in ("bridge","moonGate"),"exits 仅用于桥头与月洞门")
    check(sum(r["kind"]=="cave" for r in d["rocks"])<=2,"每景最多两个洞室")
    for j,r in enumerate(d["rocks"]):
        check(("drips" not in r and "deposit" not in r) or r["kind"]=="cave","drips 与 deposit 仅用于溶洞")
        if "form" in r:
            check(r["form"] in {"karst":("tower","peak"), "taihu":("perforated","window"),"granite":("core",),"arch":("coastal",),"sandstone":("quartz",)}.get(r["kind"],()),f"scene.rocks[{j}].form 与岩型不符")
        if "sections" in r:
            check(r["kind"]=="arch",f"scene.rocks[{j}].sections 仅可用于石拱")
            for row in r["sections"]:
                check(math.dist(row[:2],row[2:4])>.025,f"scene.rocks[{j}] 石拱的内外壁过近")
    for j,v in enumerate(d["trees"]):
        x,z=v["at"]
        check(v.get("root")!="crevice" or v["kind"] not in ("maple","willow","bamboo","birch"), f"scene.trees[{j}] 需要裸土")
        if "habit" in v:
            check(v["habit"] in SCHEMA["$defs"]["tree"]["properties"]["habit"]["x-allowed"].get(v["kind"],[]),f"scene.trees[{j}] 树姿与树种不符")
        check((x/3.08)**2+(z/2.36)**2<1.04, f"scene.trees[{j}] 根部超出地面")
        if v["kind"] in ("maple","willow") and "figure" not in v:
            check(v["height"]>=1.6, f"scene.trees[{j}].height 大树骨架至少 1.6")
        if v["kind"] not in ("maple","willow") or "figure" in v:
            check(abs(v.get("lean",0))<v["height"]*1.1, f"scene.trees[{j}].lean 过大")
    cost=sum({"camphor":4,"plum":3,"elm":4,"peach":4,"ginkgo":3,"larch":3,"birch":3,"cypress":5,"pine":3,"spruce":3,"willow":5,"broadleaf":2,"maple":6,"bamboo":.51}[x["kind"]] for x in d["trees"])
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
