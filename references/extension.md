# 先选笔，再设计自己的形

在 Skill 根目录运行 `python3 -B scripts/paint.py list` 列出二十组画笔。`python3 -B scripts/paint.py sample 9 ../maple.html` 调用第九幅原景的专有构造函数。新配方里 `"style":9` 只继承第九组的画笔与部分默认色，不会生成那一幅画。一个题材也能跨组选笔。

## 如何扩展

1. 首选新建 [配方](recipe.md)。把 `assets/painting/examples` 中最有帮助的一张复制到 Skill 外，再重画轮廓、支撑、留白、次景、动作和色谱。自然物可以看 `wuyi.json`，静物看 `cup.json`，复杂工业几何的组合看 `cape.json`。
2. 想加入有反馈的动作，优先使用 [游戏接口](games.md)。局部改变一丝涟漪、一次灯光或一只动物的注意方向，比所有东西同时摆动更有说服力。
3. 超出当前几何能力时，在独立源码副本工作。新增形体要同步 `scripts/paint.py` 的 `KINDS / FIELDS / check_objects` 和 `assets/painting/forms.js` 的建模分派。更新几何预算、碰撞与支撑。若扩展原景类型，读 `assets/engine/catalogue.js` 和各地工厂。`assets/scene.schema.json` 只负责经过转换的基础场景，新增外层字段在编译器里验证。修改后的副本会与发行校验清单不同。
4. 若要新材质，先定笔触属于哪一个坐标系。读 `assets/painting/volumes.glsl` 的材质分派与 `scripts/paint.py / renderer`。先测试已有风格、模型两侧、昼暮、近远。新功能加入后，用干净输出目录回测。别在已安装的共享 Skill 内直接改文件。

## 二十景与八十支画笔

下表后一列是重点回归项。每行的画笔按使用编号排列。每景后的两个链接分别来自 `catalogue.js` 的取材记录，只支持区域、环境或物种方向。场景是重新构图的想象片段，取材链接不代表同一位置的现场记录，也不授予转载权。

| 原景与笔号 | 地点与小品 | 四笔 | 验收重点 |
|---|---|---|---|
| 01 · 1–4 | 高黎贡山 · 苔枝听泉 · 树蛙 | 苔雨积染、湿岩斜皴、枝蕨铺翠、溪银碎线 | 树蛙脚趾扣住叶面，喉部呼吸时不漂 |
| 02 · 5–8 | 大兴安岭 · 金桦浅溪 · 啄木鸟 | 林下腐叶、桦皮断墨、秋金点叶、松影沉蓝 | 尾羽抵树、足趾抓附，喙触树再响 |
| 03 · 9–12 | 东寨港 · 潮根小蟹 · 招潮蟹 | 潮泥水洇、虬根褐丝、厚叶叠青、滩涂回水 | 螯和步足分别运动，洞口被挡时等待 |
| 04 · 13–16 | 蜀南竹海 · 竹径微风 · 相思鸟 | 朱砂石径、竹青留节、撇竹分锋、竹隙漏光 | 肩羽保留留白，红喙、眼圈和脚趾清楚 |
| 05 · 17–20 | 黄山 · 一松横云 · 松鼠 | 云脚轻染、花岗斧劈、攒锋松针、虬干枯锋 | 老枝横出后抬梢，针束分主次，松鼠脚下有枝 |
| 06 · 21–24 | 华山 · 石脊悬红 · 雨燕 | 山脊勒坡、苍壁直皴、石隙短草、绸影飞白 | 垂直俯视时阶梯中心线、踏面与铁索对齐 |
| 07 · 25–28 | 漓江 · 碧水穿峰 · 白鹭 | 江渚嫩黄、峰林竖皴、林冠积点、竹筏清漪 | 远峰收淡，近处水鸟长颈和腿的受力正确 |
| 08 · 29–32 | 织金洞 · 石幔滴青 · 蝙蝠 | 洞底伏色、石幔钟乳、洞口石衣、滴水湛光 | 钟乳与石笋分方向，逆光下仍读得出翼膜 |
| 09 · 33–36 | 九寨沟 · 秋映海子 · 小鱼 | 钙华暖滩、水下银木、枫影丹叶、海子蓝绿 | 放大倒木分杈、断口和钙华。惊鱼也应绕行 |
| 10 · 37–40 | 南碇岛 · 潮叩石柱 · 燕鸥 | 礁滩泼墨、柱节冷锋、崖草风扫、碎浪刮白 | 石柱截面有变化，飞羽不能陷进岩顶 |
| 11 · 41–44 | 塔克拉玛干 · 沙脊留痕 · 沙蜥 | 沙脊侧染、风砾细点、胡杨碎金、风蚀木筋 | 躯干侧弯配合前后肢，脚趾和足迹接沙 |
| 12 · 45–48 | 张掖 · 层彩入丘 · 石鸡 | 丹层平拖、砾岩刮痕、荒草蓬尖、浅沟散砂 | 眼纹、喙和肋羽清楚，低头前有重心移动 |
| 13 · 49–52 | 江汉平原 · 稻穗低垂 · 田蛙 | 田埂积土、旧桥横丝、稻穗垂金、渠水细闪 | 垂柳枝梢分群，不穿树干、田埂和地面 |
| 14 · 53–56 | 元阳梯田 · 层田映霞 · 小鸭 | 田坎弧线、茅屋编草、林梢粘翠、云天沁蓝 | 梯田层面连贯，鸭脚入水，岸树有支撑 |
| 15 · 57–60 | 那拉提 · 花醒牧场 · 黑蜂 | 毡绿缓坡、牧栅木节、夏牧花甸、白毡绒边 | 花簇疏密有别，黑蜂翅薄且有明确腹节 |
| 16 · 61–64 | 霞浦 · 潮汐竹影 · 白鹭 | 滩泥流银、竹竿剪影、紫菜湿挂、渔汛霞光 | 鹭颈有曲线，支撑腿、抬脚和水面高度一致 |
| 17 · 65–68 | 云冈石窟 · 一龛暖石 · 岩鸽 | 石窟浮沙、砂岩横剥、崖花点白、衣褶赭线 | 侧看两眼收进眼睑，切光后眼底保留石纹 |
| 18 · 69–72 | 佛光寺 · 檐下拾秋 · 喜鹊 | 阶前扫金、青瓦勾棱、秋树团黄、殿柱朱髹 | 柱脚承接台基，银杏与屋檐分开，手机留边 |
| 19 · 73–76 | 绍兴 · 春过水巷 · 家燕 | 桥基墨痕、白墙洇墨、春花散瓣、水巷淡青 | 桥洞可从水侧看进去，家燕掠过屋面不削顶 |
| 20 · 77–80 | 南靖土楼 · 围楼流萤 · 萤火虫 | 桔园落绿、生土层夯、檐外橘叶、山窗暖灯 | 远景看萤群，近景看鞘翅、薄翅和腹部发光 |

### 工厂、动物和资料

**01 高黎贡山**　`forest.js / cloudForest`，`frogs.js / frog`。[山林与溪谷](https://www.fnrrc.com/ziranbaohuqujianjie/9852.html)、[两栖动物监测](https://www.yndaily.com/html/2021/kejiao_0828/119773.html)。

**02 大兴安岭**　`forest.js / birchWater`，`birds.js / spottedWoodpecker`。[北方林区秋色](https://www.forestry.gov.cn/lyj/1/ggsllvcy/20261104/696711.html)、[啄木鸟观察](https://www.forestry.gov.cn/c/www/xtq/2910.jhtml)。

**03 东寨港**　`forest.js / tidalRoots`，`wildlife.js / fiddler`。[红树林海岸](https://www.forestry.gov.cn/c/www/lcdt/615510.jhtml)、[湿地里的小动物](https://res.hndaily.cn/file/news/20240517/cid_92_481437.html)。

**04 蜀南竹海**　`forest.js / bambooWalk`，`birds.js / redBilledLeiothrix`。[蜀南竹海](https://sc.cri.cn/2023-09-26/6ddb7c7b-4a18-7624-a50f-123f1a63a600.html)、[红嘴相思鸟图鉴](https://lyj.taian.gov.cn/art/2025/7/3/art_358946_10299538.html)。

**05 黄山**　`peaks.js / pineOnGranite`，`woodland.js / redBelliedSquirrel`。[黄山自然遗产](https://whc.unesco.org/en/list/547/)、[皖南兽类调查](https://www.biodiversity-science.net/EN/lexeme/showArticleByLexeme.do?articleID=8702)。

**06 华山**　`peaks.js / ridgeSteps`，`wildlife.js / flyer`。[华山地貌](https://www.sxfjyl.org/h-nd-49.html)、[渭南地区志](https://dfz.shaanxi.gov.cn/zslm/fzzlk/xbsxsxz/xbsxz/wns_16202/201405/P020240923624050965023.pdf#page=96)。

**07 漓江**　`peaks.js / riverPeaks`，`birds.js / littleEgret`。[广西喀斯特](https://www.dili360.com/cng/mag/detail/550.htm)、[漓江白鹭](https://www.weather.com.cn/guangxi/tqxw/2857742.shtml)。

**08 织金洞**　`peaks.js / limestoneGrotto`，`wildlife.js / flyer`。[石笋与石幔](https://news.cnr.cn/native/city/201409/t20140918_516458937.shtml)、[织金县洞穴调查](https://dwxzz.alljournals.cn/dwxben/article/pdf/20140122#page=1)。

**09 九寨沟**　`waterwind.js / turquoiseLake`，`wildlife.js / minnow`。[海子与森林](https://www.jiuzhai.com/news/scenic-news/4361-2015-04-24-01-54-44)、[九寨沟自然科普](https://www.jiuzhai.com/tourism-product/popular-science)。

**10 南碇岛**　`waterwind.js / basaltReef`，`wildlife.js / flyer`。[海岛火山地貌](https://hyyyj.fujian.gov.cn/xxgk/ztzl/sdmlhd/mlhd/201401/t20140121_1873604.htm)、[漳浦近海鸟类](https://dwxzz.alljournals.cn/dwxb/article/html/20090612)。

**11 塔克拉玛干**　`waterwind.js / shiftingSand`，`sand.js / sandLizard`。[沙漠与沙丘](https://igsnrr.cas.cn/cbkx/kpyd/dlzs/land/202009/t20200910_5692543.html)、[沙漠腹地动物调查](https://dwxzz.alljournals.cn/dwxb/article/pdf/92050041#page=1)。

**12 张掖**　`waterwind.js / stripedHills`，`birds.js / chukar`。[张掖地质公园](https://zhangyegeopark.cn/h-nd-157.html)、[张掖山地观察](https://www.gscn.com.cn/tourism/system/2026/09/01/013549203.shtml)。

**13 江汉平原**　`fields.js / goldenRice`，`frogs.js / frog`。[平原稻田](https://xinhuanet.com/local/20260924/b3bdfef8acc14c0390583181a5f0a8d8/c.html)、[湖北稻田生态](https://sthjt.hubei.gov.cn/fbjd/xxgkml/gysyjs/sthj/zrstbh/stdcpghstwmcj/202410/t20241017_5374539.shtml)。

**14 元阳梯田**　`fields.js / terracedMirrors`，`courtyard.js / paddyDuck`。[哈尼梯田文化景观](https://whc.unesco.org/en/list/1111)、[红河稻鱼鸭共生](https://www.hh.gov.cn/info/12771/778592.htm)。

**15 那拉提**　`fields.js / summerPasture`，`wildlife.js / insect`。[那拉提草原](https://www.xinjiang.gov.cn/xinjiang/tsxj/201303/ddb530d22ccb4c01a544fea6ef6401a3.shtml)、[那拉提黑蜂](https://www.xinyuan.gov.cn/xinyuan/c113901/202308/00b69876d8f0410eb9c0261f3ce36834.shtml)。

**16 霞浦**　`fields.js / silverTide`，`birds.js / littleEgret`。[霞浦海岸](https://jtyst.fujian.gov.cn/zwgk/jtyw/mtsy/202608/t20260825_7203990.htm)、[福宁湾滩涂与水鸟](https://finance.sina.com.cn/jjxw/2025-09-01/doc-infnyyue9629137.shtml)。

**17 云冈石窟**　`villages.js / sandstoneSanctuary`，`courtyard.js / courtyardBird`。[云冈石刻考察](https://shilun.xafa.edu.cn/info/1036/3948.htm)、[大同地区环境调查](https://sthjj.dt.gov.cn/website-webapp/ewebeditor/uploadfile/%E5%9B%BD%E9%81%93109%E7%BA%BF%E5%A4%A7%E5%90%8C%E5%B8%82%E8%BF%87%E5%A2%83%E6%94%B9%E7%BA%BF%E5%B7%A5%E7%A8%8B%28%E4%BA%91%E5%86%88%E5%B3%AA%E6%96%87%E5%8C%96%E9%95%BF%E5%BB%8A%E6%94%B9%E7%BA%BF%29%E7%8E%AF%E5%A2%83%E5%BD%B1%E5%93%8D%E6%8A%A5%E5%91%8A%E4%B9%A6%EF%BC%88%E5%85%AC%E7%A4%BA%E6%9C%AC%EF%BC%89.pdf#page=151)。

**18 佛光寺**　`villages.js / oldMonastery`，`courtyard.js / courtyardBird`。[唐代木构建筑](https://jianzhushi.gdut.edu.cn/info/1182/1304.htm)、[五台山动物调查](https://www.forestry.gov.cn/c/www/dfdt/653724.jhtml)。

**19 绍兴**　`villages.js / waterAlley`，`wildlife.js / flyer`。[浙东运河](https://www.jcgov.gov.cn/dtxx/gnyw/202309/t20230922_1857597.shtml)、[江南家燕](https://news.66wz.com/system/2020/04/18/105261410.shtml)。

**20 南靖土楼**　`villages.js / courtyardLanterns`，`wildlife.js / lanternBeetle`。[福建土楼](https://whc.unesco.org/en/list/1113)、[南靖夏夜观萤](https://m.thepaper.cn/newsDetail_forward_23957651)。

### 三个局部研究

- 造像先看 [云冈第 20 窟正面照片](https://smarthistory.org/wp-content/uploads/2020/11/Buddha-20-scaled.jpg)和[不同角度的图文资料](https://www.thepaper.cn/newsDetail_forward_10272493)，确认眉睑与面部关系。再看 `yungang.js` 的石面函数。放大到眼窝，对照正面和侧面。
- 倒木要同时看 [九寨沟景区资料](https://www.jiuzhai.com/about/scenic-spot) 和 [水下景观记录](https://www.jiuzhai.com/news/scenic-news/4361-2015-04-24-01-54-44)。从浅到深，让木色经过水层，保留几处不规则附着。在水边近看并转到背面。
- 萤火虫参考 [俄克拉何马州立大学昆虫资料](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies) 的鞘翅、薄翅和腹部发光关系。它只提供形态依据，土楼周围的发光节奏是艺术安排。用 `--views life,life-dusk` 看领头的一只，远处保留成群的小光点。
