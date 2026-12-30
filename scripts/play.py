"""Bounded, serializable scene interactions. A JSON plan never supplies code."""
from math import dist
import re
from garden import vec, label

def require(ok, msg):
    if not ok:
        raise ValueError("game."+msg)

def validate(game):
    if game is None:
        return None
    require(type(game) is dict and set(game)=={"id","spots","inside","finish"},"使用 id, spots, inside, finish")
    require(type(game["id"]) is str and re.fullmatch("[a-z][a-z0-9-]{0,47}",game["id"]),"id 无效")
    spots=game["spots"]
    require(type(spots) is list and 1<=len(spots)<=12,"spots 需要 1 至 12 个拾取点")
    names=set()
    for i,spot in enumerate(spots):
        require(type(spot) is dict and set(spot)=={"id","kind","at","radius","hint","after"},"spot 字段不完整")
        key=spot["id"]
        require(type(key) is str and re.fullmatch("[a-z][a-z0-9-]{0,31}",key) and key not in names,"id 必须互异")
        names.add(key)
        require(spot["kind"] in ("bell","lotus","light","custom"),key+" 造型未定义")
        vec(spot["at"],3,"game.spots")
        vec([spot["radius"]],1,"radius",1.5)
        require(spot["radius"]>.028,key+" 目标过小")
        for k in ("hint","after"):
            label(spot[k],k)
        for prev in spots[:i]:
            require(dist(spot["at"],prev["at"])>.5*(spot["radius"]+prev["radius"]),key+" 目标位置重合")
    v=game["inside"]
    if v is not None:
        require(type(v) is dict and set(v)=={"name","at","yaw","pitch","zoom"},"inside 机位不完整")
        label(v["name"],"inside.name")
        vec(v["at"],3,"inside.at")
        vec([v["yaw"],v["pitch"],v["zoom"]],3,"inside",360)
        require(2<=v["pitch"]<=88 and .59<=v["zoom"]<=10,"inside 的 pitch 或 zoom 越界")
    label(game["finish"],"finish")
    return game
