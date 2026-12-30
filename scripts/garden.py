"""Composition is designed before construction. No genre forces a prop or container."""
import math
import re

# Treat these as compositional proposals; site and subject override the defaults.
IDEAS = {
    "water": ("聚散", "让一处平静水面接住主体倒影。上游收窄，消失在岸线的转折。"),
    "threshold": ("框与藏", "让前景两段不同高度的轮廓围出一个缺口。只透出下一层的一部分。"),
    "ridge": ("峰与脉", "一个高点沿主势落到两三处低处，末端在纸面消失。远峰缩小、转淡。"),
    "grove": ("疏与密", "先决定林窗和透光缺口，再组树。主干领势，次干取反势，丛下留暗。"),
    "shore": ("平远", "用一条浅斜线拉开近远。近实远虚，留出一段不被垂直物切断的水平空间。"),
    "still": ("围合", "让大轮廓和小反形互相照应，分开它们的轮廓。投影连接接触点。"),
    "path": ("收放", "从一个窄口进入，经过遮挡后放开。铺地和岸边要有停顿，避免一眼望穿。")
}

def require(cond,msg):
    if not cond:
        raise ValueError("garden."+msg)

def vec(data,n,key,bound=8):
    require(type(data) is list and len(data)==n,key+" 数组长度应为 "+str(n))
    for v in data:
        require(type(v) in (int,float) and abs(v)<=bound,key+" 超出场景范围")

def label(s,where):
    require(type(s) is str and s.strip() and len(s)<=180 and
            all(ord(c)>=32 and not 0xd800<=ord(c)<=0xdfff for c in s),where+" 需要简短文字")

def validate(g):
    if g is None:
        return {}
    keys={"form","lead","echo","reserve","planting","path","turn","sightline","borrow","site","scale"}
    require(type(g) is dict and not (set(g)-keys),"请核对构图字段 "+", ".join(sorted(keys)))
    require(type(g.get("form")) is str and g["form"] in IDEAS,"form 可选 "+", ".join(IDEAS))
    for k in ("lead","echo"):
        v=g.get(k)
        require(type(v) is list and len(v)==4,k+" 使用 [名称, x, y, z]")
        label(v[0],k)
        vec(v[1:],3,k)
    require(math.dist(g["lead"][1:],g["echo"][1:])>.035,"主次落点重合")
    for k in ("sightline","scale"):
        label(g.get(k),k)
    for k in ("reserve","planting","path"):
        vs=g.get(k,[])
        require(type(vs) is list and len(vs)<=(20 if k=="path" else 12),k+" 区域过多")
        if k=="reserve":
            require(len(vs)>=1,k+" 先留一块安静的空间")
        if k=="path":
            require(len(vs)!=1,"path 需要两个以上落点")
        for i,v in enumerate(vs):
            vec(v,3 if k=="path" else 4,k)
            require(all(.035<=x<=3.5 for x in v[2:]),k+" 半径过大或过小")
            if k=="path" and i:
                require(math.dist(vs[i-1][:2],v[:2])>.015,"path 不能有重叠的连续中心")
    if "site" in g:
        label(g["site"],"site")
    if "borrow" in g:
        b=g["borrow"]
        require(type(b) is dict and set(b)=={"kind","what","at","view","radius"},"borrow 需要 kind、what、at、view、radius")
        require(b["kind"] in ("far","near","up","down","season"),"借法可选 far / near / up / down / season")
        require(b["view"] in ("home","turn","detail","dusk"),"借景机位可选 home / turn / detail / dusk")
        label(b["what"],"borrow.what")
        vec(b["at"],3,"borrow.at")
        vec([b["radius"]],1,"borrow.radius",2.0)
        require(b["radius"]>=.02,"借景观察点半径太小")
    v=g.get("turn")
    require(type(v) is dict and set(v)=={"name","at","yaw","pitch","zoom","find"},"turn 标出第二观景点")
    label(v["name"],"turn.name")
    label(v["find"],"turn.find")
    vec(v["at"],3,"turn.at")
    vec([v["yaw"],v["pitch"],v["zoom"]],3,"turn",360)
    require(4<=v["pitch"]<=87 and .59<=v["zoom"]<=8,"turn.pitch 或 zoom 越界")
    return g

def suggestion(plan):
    g=validate(plan.get("garden"))
    if not g:
        return "把轮廓设计成可从四周观看的小天地。先留空，再放主次，少加配件。"
    name,idea=IDEAS[g["form"]]
    borrow=g.get("borrow")
    extra=borrow_line(borrow) if borrow else ""
    site=g.get("site","").rstrip("。 ")
    return clean((site+"。" if site else "")+extra+f"这幅小景用「{name}」取势。{idea}让{g['lead'][0]}领景，用{g['echo'][0]}呼应。"
            f"{g['sightline']}。用{g['scale']}来提示大小。再转个角度，{g['turn']['find']}。"
            "四周的笔触疏落进纸，不要求出现容器、边框或庭院。")

def clean(text):
    return re.sub("[。！？]。+", "。", text).strip()

def assess(plan):
    """Suggest edits on a blockout. Coordinates describe intent, not a beauty score."""
    g=validate(plan.get("garden"))
    if not g:
        return ["建议补写 garden，用第二个视角检验空间关系。"]
    cam=plan.get("camera",{})
    yaw=math.radians(cam.get("yaw",0))
    pitch=math.radians(cam.get("pitch",29))
    def project(p):
        x,y,z=p
        across=x*math.cos(yaw)-z*math.sin(yaw)
        depth=x*math.sin(yaw)+z*math.cos(yaw)
        return across,y*math.cos(pitch)-depth*math.sin(pitch),depth
    a,b=project(g["lead"][1:]),project(g["echo"][1:])
    notes=[]
    if math.dist(a[:2],b[:2])<.45:
        notes.append("主客投影相贴，换个角度，或让其中一个明确遮住另一个。")
    if abs(a[2]-b[2])<.12 and abs(a[1]-b[1])<.32:
        notes.append("主客几乎同高同深，检查是否排成了横队。")
    if abs(math.sin((math.radians(g["turn"]["yaw"])-yaw)/2))<.14:
        notes.append("回看机位与主机位相近，核对有没有新的显露。")
    for k in ("rocks","trees","objects"):
        for j,e in enumerate(plan.get(k,[])):
            pt=e.get("at")
            if not pt or e.get("kind") in ("petals","steam"):
                continue
            for x,z,a,b in g["reserve"]:
                if ((pt[0]-x)/a)**2+((pt[-1]-z)/b)**2<.72:
                    notes.append(f"{k}[{j}] 的中心进入留空区，请看它是否压住原定的空处。")
                    break
    return notes

def borrow_line(b):
    marks={"far":"远借，压低前景，留出远处轮廓","near":"邻借，用两层之间的空隙引来另一处景",
           "up":"仰借，让枝梢或檐头从上方探入","down":"俯借，用俯视可见的倒影与近岸呼应",
           "season":"应时而借，选一个实际会改变所见的时刻"}
    return f"用{marks[b['kind']]}，看{b['what']}。"

def model_prompt(plan):
    """Artist's notes to the host for the transition from a sketch to volumes."""
    g=validate(plan.get("garden"))
    rows=[
      f"为《{plan['title']}》做一处可绕行的水彩小品。{plan['brief']['mood']}。",
      suggestion(plan),
      "先把所有纹理、散草、流光和小动物想象成关闭。画三张不同的黑白小构图，换主块的进深或疏密，别只换颜色。挑一张在缩小后仍读得出主次的。",
      "先在地上画水从何来、往何处去，或画支撑面与投影。再确定主体重心和足下的受力。山脚接土石，树根进缝隙，器物交代内外壁。",
    ]
    if g:
        rows.append(f"把{g['lead'][0]}放在{g['lead'][1:]}附近，{g['echo'][0]}在{g['echo'][1:]}附近。空处{g['reserve']}保留。")
        rows.append(f"回看时转到 {g['turn']['yaw']} 度，仰俯 {g['turn']['pitch']} 度。此时，{g['turn']['find']}。")
        if "borrow" in g:
            rows.append(f"在 {g['borrow']['view']} 检查 {g['borrow']['at']} 的视线，若被挡死，先调前景空隙。")
    a=plan["art"]
    rows.extend([f"接上明暗大组和笔触。{a['light']}。提实{a['found']}。让{a['lost']}。纸白保留给{a['reserve']}。",
                 f"只需这一处动势。{a['motion']}。删去{a['omit']}。",
                 "比较主视、左右试位、回看、俯视、背面与黄昏。先修剪影和落脚，再做材质与行为。"])
    return clean("\n\n".join(rows))
