#!/usr/bin/env python3
"""Small geological studies with shared formulas. No picture inputs."""
import sys
from math import sin,cos,radians
sys.dont_write_bytecode=True
import parametric as world

VALLEY="https://www.nps.gov/articles/ushapedvalleysfjordshangingvalleys.htm"
KARST="https://iugs-geoheritage.org/geoheritage_sites/guilin-karst/"
CLIFF="https://www.nps.gov/subjects/geology/tectonic-landforms.htm"
GRANITE="https://www.rddl.com.cn/CN/abstract/article/1001-5221/56218"
DANXIA="https://whc.unesco.org/en/list/1335/"
DUNES="https://www.nps.gov/grsa/learn/nature/dune-types.htm"
CAVE="https://www.nps.gov/grba/learn/nature/speleothems-cave-formations.htm"
SEA="https://www.nps.gov/subjects/caves/sea-or-littoral-caves.htm"
ROWS=[
 ("cave","洞天滴翠","洞腔先沿裂隙扩大，滴水再沉积方解石。找找同一条顶缝上长短不同的钟乳石，哪些和地面上的石笋接成了柱？",CAVE),
 ("cluster","峰丛围洼","顺着峰脚转一圈。几座山在低处尚未分开，围住中央一片低地。",KARST),
 ("tower","峰林渡影","水田一直伸到两座峰之间，平地把山脚分开。和上一景比较脚下的空隙。",KARST),
 ("danxia","赤壁层台","几道近水平层面贯穿红崖，向下的节理将岩体切开。崩塌的岩块积在崖根。",DANXIA),
 ("rainbow","彩丘落霞","彩色岩层斜切坡面。跟着一条灰绿带走，看它怎么在沟里拐弯。","https://www.gswbj.gov.cn/a/2026/02/28/27608.html"),
 ("barchan","一弯流沙","从侧面辨认长缓迎风坡和短陡背风坡。俯看时，两个翼尖伸向沙粒前进的方向。",DUNES),
 ("sandsea","沙海长垄","先看延伸的沙垄和沙谷，再看盖在上面的一层小沙丘。风让两种尺度并存在一起。","https://igsnrr.cas.cn/cbkx/kpyd/kcsj/swzh/202009/t20200910_5693331.html"),
 ("yardang","风蚀长城","风沿薄弱处扩大沟槽。留下的垄脊方向接近，头部较厚，尾部渐收。","https://www.isa.cas.cn/kxcb/kpzw/202012/t20201221_5831471.html"),
 ("fjord","潮入冰谷","海水进入退冰后的槽谷，水下仍保留宽底。右壁的侧沟悬在主槽上方。与下一景共用谷线。",VALLEY),
 ("gorge","细水切谷","同一条谷线换成下切河谷，两岸向河床收束。观察离水边同样远的地方，两景升高多少。",VALLEY),
 ("horn","雪山刃脊","从不同方向侵蚀形成的凹面之间，留下清晰山脊。向上看，几条棱在尖顶相遇。","https://www.nps.gov/articles/nunataksareteshorns.htm"),
 ("limb","石英千柱","垂直节理把厚层砂岩分成窄墙和柱群，远处峰顶还保留着相近的高度。","https://whhlyt.hunan.gov.cn/whhlyt/news/wlyw/201909/t20190910_5480948.html"),
 ("joint","花岗石骨","沿陡节理分开的花岗岩有平面也有断口。比较下一景，岩性相似却有不同轮廓。",GRANITE),
 ("tor","石蛋相倚","裂隙分隔的岩块经风化，棱角更易退缩，剥露出圆钝石核。",GRANITE),
 ("stack","岬角潮门","浪打在薄弱的岩面。沿海岬向外看，洞口、石拱、离岸石柱怎样排列？",SEA),
 ("columns","冷却石柱","相邻的冷却收缩裂隙切出多边形柱体。抬高镜头看顶面的边数和断口。","https://www.nps.gov/subjects/volcanoes/columnar-jointing.htm"),
 ("mesa","赤土方山","较硬层护住上面的一块平顶，边缘退成陡崖，脚下接缓坡。",DANXIA),
 ("cuesta","斜背单面山","倾斜层面让山的一侧舒展成坡，另一侧露出陡坎。请和上一景对照。",DANXIA),
 ("fold","层岭回旋","把若干走向相近的残脊连起来，观察软硬层受到侵蚀后留下的长岭和谷地。",CLIFF),
 ("fault","一面断山","以陡峭山前和较缓的背坡表现倾斜断块的一种可能形态。沿山脚寻找冲沟。",CLIFF),
 ("loess","塬上千沟","厚层黄土受到流水切割。先找到主沟，再逆着支沟看向残存的塬面。","https://igsnrr.cas.cn/cbkx/kpyd/zgdl/cndm/202009/t20200910_5692341.html"),
 ("cone","火山长麓","由陡峻峰顶滑向长而缓的山麓。山体沿放射方向被切出浅沟。","https://www.nps.gov/articles/000/composite-volcanoes.htm"),
 ("shield","熔岩平盾","流动性强的熔岩能反复铺展成宽缓山体。从侧面和上一景比较高宽比。","https://www.nps.gov/articles/000/shield-volcanoes.htm"),
 ("arch","砂岩天门","裂隙将岩层分成薄壁。水、风化、崩落扩大薄弱带，形成真正贯通的孔洞。","https://www.nps.gov/arch/learn/nature/geologicformations.htm")]
MOUNTAINS={
# max relief, radius, bearing, incision
 "fjord":(2.161,1.07,0,.694),"gorge":(2.161,1.07,0,.694),"horn":(2.83,1.14,22,.82),
 "barchan":(.781,1.083,-21,.3),"sandsea":(1.092,.953,19,.61),"yardang":(.762,.963,-17,.698),
 "mesa":(1.392,1.16,29,.74),"cuesta":(1.392,1.16,29,.74),"rainbow":(1.394,.752,43,.75),
 "fold":(1.482,.81,41,.637),"fault":(1.757,1.061,48,.962),"loess":(1.014,.895,-17,.971),
 "cone":(2.502,1.0,0,.956),"shield":(.738,1.0,0,.91)}
BASES={"barchan":"8d5337 daac67 f0cc86","sandsea":"894529 d3a15e f1cc81","yardang":"784134 c38951 dcb27c",
       "mesa":"6b3b36 a65939 d78f5b","cuesta":"6b3b36 a65939 d78f5b","loess":"845636 c69954 d8b967",
       "rainbow":"964f3a ca8053 e2ae7b","horn":"51576a 86899a aaa5a3","cone":"524540 997058 76564f",
       "shield":"55474f 74564f 83745f","fjord":"393945 626373 918779","gorge":"393945 626373 918779",
       "cave":"413840 605047 876b57","stack":"4c4f58 a68d75 b8a081","arch":"924f32 d39159 e4a768",
       "columns":"393e46 62615c 9f9569"}
def water(path,colors="77b6b1 255776",depth=.419,bank=.231):
    return dict(path=path,colors=colors.split(),depth=depth,bank=bank,chop=.228,drift=.321)

def plate(n,seed=None):
    code,title,lesson,url=ROWS[n]
    q=world.read_json(world.EXAMPLES/"stone.json")
    q.pop("imprint",None)
    chosen=seed if seed is not None else (19029 if code in ["gorge","fjord"] else 6991+241*n)
    q.update(seed=chosen,title=title,region="地貌谱 · "+str(n+1).zfill(2),story=lesson,focus="山水",
        sources=[dict(label="成因资料 · "+title,url=url,use=lesson)],
        study=dict(input="text",intent=lesson,decision="先确定山脚、切面和留空，再让地貌函数或石谱生成体积。",avoid="地貌示意经过压缩，箱庭尺寸不对应实地比例。",anchors=[]),
        camera=dict(yaw=-13,pitch=28,span=4.147,target=[0,.738,0],zoom=.969),
        rocks=[],stones=[],trees=[],life=[],props=[],
        chroma=dict(enabled=True,strength=.984,span=38))
    q["light"].update(day=[-.919,.818,.448],dusk=[.953,.327,-.043])
    q["terrain"].update(base=.061,roughness=.023,frequency=1.7,hills=[],surface="earth",
        colors=BASES.get(code,"564c47 968057 969658").split())
    q["plants"].update(gravel=0,grass=0,bushes=0,greens=["5c783e","82893a","485d39","959745"])
    q["brushes"]=[{"id":k,"strength":v} for k,v in zip([25,26,27,28],[.721,.818,.671,.712])]
    cam=q["camera"]
    def rock(kind,x,z,a,h,b,c,T=0,R=0,**extra):
        q["rocks"].append(dict(kind=kind,at=[x,z],size=[a,h,b],color=c,tilt=T,rotation=R,seed=chosen+len(q["rocks"])*347,**extra))
    if code in MOUNTAINS:
        height,size,angle,cut=MOUNTAINS[code]
        q["terrain"]["relief"]=dict(kind=code,rise=height,scale=size,bearing=angle,cut=cut)
        if code in ("gorge","fjord"):
            cam.update(yaw=2,pitch=32,target=[0,.812,-.04])
            q["water"]=water([[-1.279,-3.17,.681],[-.961,-1.69,.653],[.015,-.971,.535],[.19,-.168,.505],[-.316,.973,.689],[.14,2.81,.912]],"86c6c2 275375",.692,.632)
            q["terrain"].update(roughness=.049,surface="graniteFloor")
        if code in ("rainbow","fold","fault","loess","yardang"):
            cam.update(yaw=-31,pitch=33)
        if code in ("barchan","sandsea","yardang","mesa","cuesta","loess","rainbow"):
            q["terrain"]["surface"]="sand" if code in ("barchan","sandsea") else "earth"
            q["terrain"].update(roughness=.008 if code in ("barchan","sandsea") else .024)
            q["brushes"][0].update(id=13,strength=.495)
            q["light"].update(day=[-.931,.527,.577])
        if code in ("horn","cone"):
            cam.update(yaw=-29,pitch=23,target=[0,1.03,0])
        if code=="barchan":cam.update(yaw=1,pitch=42,target=[0,.313,0])
        if code=="shield":cam.update(yaw=-29,pitch=23,target=[0,.312,0])
        if code in ("horn","fault","fold","mesa","cuesta","yardang","cone","shield"):q["terrain"]["surface"]="graniteFloor"
    if code=="cave":
        cam.update(yaw=-9,pitch=10,target=[0,1.107,-.293],zoom=1.152)
        q["light"].update(day=[-.568,.345,1.143])
        q["water"]=water([[-.975,-1.814,.348],[-.701,-.583,.312],[-.71,.167,.367],[-.316,.573,.479],[.39,1.213,.786],[.342,2.74,.831]],"67b6aa 123646")
        rock("cave",.082,-.406,1.829,2.671,1.386,"917c62",4,-5,drips=29,roughness=.113)
        for k,(x,z,l) in enumerate([(-1.587,.314,.709),(1.375,.716,.731),(-1.321,1.202,.421),(-.642,1.431,.216),(1.779,.317,.556),(1.463,1.139,.36)]):
            rock("shale",x,z,l*.683,l,.481*l,"816b56",12,-19)
        q["plants"].update(gravel=34,grass=45,ferns=8)
    if code in ("cluster","tower"):
        cam.update(yaw=-7,pitch=22,target=[0,.964,0])
        q["water"]=water([[-3.63,1.041,.373],[-.684,.814,.377],[.43,1.527,.582],[3.815,.827,.334]],"a8bd97 477573")
        q["terrain"].update(roughness=.024,colors=["5f5e41","96a15c","b3b865"])
        rows=[(-1.757,.026,.492,1.453),(-1.216,-.583,.587,2.176),(-.619,-.983,.599,1.512),(.393,-1.182,.587,2.49),(1.172,-.797,.694,1.981),(1.392,.168,.391,1.265)]
        if code=="tower":rows=[(-1.862,-.273,.55,1.743),(-.568,-1.159,.489,1.474),(.73,-.831,.563,2.36),(1.942,.153,.394,1.347)]
        else:q["terrain"].update(hills=[[-1.227,-.364,.776,.623,.227],[.853,-.624,1.643,.615,.32],[-.468,-1.191,1.677,.675,.212]])
        for x,z,r,h in rows:rock("karst",x,z,r,h,.816*r,"838675",form="peak" if code=="cluster" else "tower")
        q["plants"].update(gravel=16,grass=115,bushes=8)
    if code=="danxia":
        cam.update(pitch=19,target=[0,1.03,0])
        q["terrain"].update(colors=["684632","b1814d","c8a254"])
        q["water"]=water([[-3.471,.787,.451],[-.928,1.119,.547],[.622,1.142,.466],[2.321,.339,.367],[3.612,-.851,.416]],"95ada0 3f6366")
        for x,z,a,h,b in [(-1.611,-.234,.61,1.631,.561),(-.574,-.526,.784,2.471,.704),(.331,-.911,.591,2.351,.641),(1.47,-.431,.611,1.861,.541)]:
            rock("danxia",x,z,a,h,b,"ba6947",3,0,ledge=True)
        for x,z,a,h in [(-1.176,.239,.331,.288),(-.968,.362,.174,.164),(.251,.064,.297,.271),(.654,.156,.46,.484),(.789,.458,.201,.172),(1.221,.214,.233,.143)]:
            rock("sandstone",x,z,a,h,a*.73,"b36943",3,-14)
        q["plants"].update(gravel=14,grass=95,bushes=6)
        q["brushes"][1].update(id=45)
    if code in ("limb","joint","tor"):
        cam.update(pitch=21,target=[0,1.056 if code!="tor" else .611,0])
        q["terrain"].update(hills=[[-.71,-.704,1.8,1.213,.359],[1.472,-.169,.83,1.171,.16]])
        for i,(x,z,a,h,b) in enumerate([(-1.889,-.521,.358,1.622,.426),(-1.212,-.588,.401,2.213,.473),(-.723,-.81,.382,2.361,.455),(.116,-1.112,.419,2.046,.37),(.976,-.69,.448,2.378,.411),(1.443,-.46,.319,1.943,.381),(1.782,.09,.254,1.443,.311),(-1.29,.257,.371,1.146,.401),(.73,.19,.336,1.381,.381)]):
            if code=="limb":rock("sandstone",x,z,a*.932,h,b*.873,"988263",2,14,weather=.16,roughness=.088,form="quartz")
            elif code=="joint":rock("granite",x,z,a*1.126,h*1.086,b,"89827a",9,14,weather=.238,roughness=.099,lean=.17*sin(i))
            else:rock("granite",x,z,a*1.336,h*.519,b*1.268,"aa9076",11,14,weather=.973,roughness=.061,form="core")
        q["plants"].update(bushes=7,grass=84,ferns=8,gravel=39)
    if code in ("stack","columns"):
        q["water"]=water([[-3.861,1.927,2.092],[-.649,1.127,1.198],[.839,.593,1.125],[3.81,-.423,1.786]],"79b5b3 28526b")
        cam.update(pitch=23,yaw=-6,target=[0,.878,0])
        if code=="stack":
            rock("arch",-.216,-.179,1.142,1.966,.415,"847465",7,5,roughness=.13,form="coastal")
            rock("reef",-1.315,-.594,.761,2.028,.681,"736f6b",13,7)
            rock("reef",-1.792,-.279,.529,1.547,.651,"656661",13,7)
            rock("reef",1.447,.098,.36,1.511,.358,"746862",13,7)
            rock("reef",1.721,.227,.297,.582,.281,"6c635e",13,9)
            rock("reef",1.329,.459,.322,.478,.23,"826f61",17,8)
            rock("reef",-.982,1.044,.348,.517,.294,"6d6862",15,11)
        else:
            cam.update(pitch=39,yaw=-20)
            for j in range(4):
                for i in range(5):
                    x=-1.702+.563*i+.273*(j%2)
                    z=-1.369+j*.501+.064*sin(i)
                    y=2.413-.416*j-.127*i+.213*sin(4*i+3*j)
                    rock("basalt",x,z,.341,y,.321,"666568" if i%3 else "636062",4,13,roughness=.041)
    if code=="arch":
        cam.update(yaw=-16,pitch=15,target=[0,1.165,0])
        rock("arch",-.139,-.33,1.578,2.481,.438,"bb673d",7,8)
        rock("sandstone",-1.392,-.104,.736,.361,.682,"b97141",7,9)
        rock("sandstone",.914,-.344,.816,.235,.691,"b96c3c",7,9)
        q["terrain"].update(surface="sand",hills=[[-.229,-.512,1.861,1.202,.177]])
        q["brushes"][1].update(id=45)
    return world.validate(q)
