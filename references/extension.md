# 在原景上继续做

## 最快开始

先分清要改什么。调整一湾溪水、几块石头或植物落点，先用 [配方](recipe.md)。要改一只鸟的骨架、石窟五官、斗拱、溶洞和特定地层，直接找到手工原景的代码。手工场景都可调笔、选光、转动、拾石、留影，模型参数写在各自的工厂函数里。不要把手工页的标题记录当作 `scene.json` 导入。

从完整技能目录执行下面几步。输出目录可以是中文，路径中有空格请保留引号。

```sh
python3 scripts/world.py fork "../独立工坊"
python3 "../独立工坊/scripts/world.py" album "../新云冈.html" 17 --view eyes
python3 "../独立工坊/scripts/world.py" album "../小小自然课.html" 19 2 3
node "../独立工坊/scripts/capture.mjs" check "../新云冈.html" --out "../云冈初检"
```

第一次先跑通原景，再改 `独立工坊/assets/engine`。每次修改后重复第二行的构建命令，浏览器重新载入。想保留两个版本就换一个输出文件名。`fork` 是独立工程，不会继承发布包的校验文件、安装器和安装测试。不要在硬链接的安装目录直接改源文件。

## 景号如何换算

`album` 后面是原景号，范围 1 至 20，允许按任意顺序挑选，省略时生成完整二十景。`demo` 先放三份可改配方，再放二十个原景。`capture.mjs --scene` 和镜头表的 `scene` 取当前页面的顺序，从 1 数起。浏览器的 `watercolor.load(i)` 从 0 开始。`#ref-17-eyes` 始终指向已包含的云冈眉眼。自定义选集也可以用 `#1`、`#2` 指向选集里第一、第二幅。

纸本画稿每张四格，第 1 至 4 景用 `1.png`，第 5 至 8 景用 `2.png`，依次类推。选集的 `--plates` 只内嵌用到的纸张。没有原稿仍可画三维，界面显示取材笔记。新作需要新稿时，走 [取材、试稿与选景](art.md) 的流程。

## 增加自己的内容

### 一、参数能表达时先做一张新配方

1. 运行 `new "../小景" --blank --study-only`。先用 `study.anchors` 固定主要轮廓在画纸上的位置，另定地面俯视坐标。选松石、芦滩、武夷山之一作结构参照。
2. 改 `terrain` 和 `water.path` 定陆水关系。再定 `rocks` 的主次、`trees` 的支撑、`props` 的方向。物体脚点可先画在俯视图上。试转到背后确认遮挡。
3. 在 `brushes` 填四笔。原景 n 的笔号从 `4 × (n − 1) + 1` 到 `4 × n`，可跨场景挑选。按用途换颜色、角度、含水量。先调偏色和软硬，再看笔数是否过多。
4. 增加 `life`。配方当前提供小鱼、蜂、蜻蜓、萤火虫、鸥、雨燕、蝙蝠。树蛙、啄木鸟、沙蜥等有专门的骨架、行为和环境条件，不能靠新增一个名字自动出现。
5. `validate` 后 `build`，验收后 `pack`，完整命令见 [验收](qa.md)。同系列可用 `collect` 合成单页。传授一个变化时，保留种子和旧版，只改一个字段。

### 二、需要新几何时

在独立副本内使用以下做法。先保证一个新组件能接触真实地面，再接入外部配置。

- 从表中找到最相似的一景。用 `Habitat.detail(seed, draw)` 给新内容独立的随机序列，避免在前面多加一片叶，后面的鸟和石头都换了位置。
- 固定几何放到 `w.solid`，有风的枝叶用 `w.green`、`w.canopy`，可拾石由 `w.stonesAt` 构造，动物通过 `w.actor` 或已有骨架函数注册。落点先查 `walkingSurface`，植株根部要登记。切勿不分材质地把所有物体并成一个网格。
- 新增文件要加入 `scripts/world.py` 的 `ENGINE` 或 `UI`，按照符号依赖顺序放置。脚本共享作用域，用局部函数封装，避免覆盖全局常量。单页导出不依赖网络模块。
- 参数场景使用内部槽 20，给用户显示的原景号是 1 到 20，对应内部 0 到 19。不能把新场景直接写到 `paintings[20]` 再指望它自动登记。做全新特殊景可先在副本里替换一个槽位的工厂、说明、笔组和机位。扩展槽位总数时同步审查 shader 的场景判断、目录、画稿索引、面板、测试和构建脚本。
- 要让新部件可由聊天生成，同步修改 `assets/scene.schema.json`、`scripts/world.py / constraints`、`assets/viewer/validate.js`、`compose.js`、`study.js`、`chat.txt` 和示例。先规定输入、合法范围和错误信息。测试少给一个字段、错误单位、越界与有效值。旧参数继续可用时给出默认值。

### 三、用一个能重复的动作带出主题

`assets/viewer/outings.js` 里的三个案例可在工坊打开「生灵」对应的动物按钮后体验。带 `?view=play` 的片段地址从页面加载时生效。

| 原景 | 入口 | 观察与反馈 | 可迁移的做法 |
|---|---|---|---|
| 19 绍兴 | `#ref-19?view=play` | 从水巷靠近桥洞，观察桥内外的明暗、船和水面 | 旧照片、历史街区、园林借景，用一段可控制的视线揭示地点 |
| 02 大兴安岭 | `#ref-02?view=play` | 点鸟旁的树干，喙到达树皮时合成敲击声。浏览器需要用户手势解锁声音 | 自然课堂、观鸟手册。按接触事件触发反馈 |
| 03 东寨港 | `#ref-03?view=play` | 把挡住洞口的石头移开。蟹等到通路露出后再回家 | 轻解谜、潮间带导览。用真实障碍参与判断，离开玩法时还原现场 |

换光、复位、打开面板、失去焦点和切换场景都要测试。交互能撤销，提示不挡主体。新功能每次只引入一种明确的操作。

## 二十景与八十支画笔

下表后一列是重点回归项。每行的画笔按使用编号排列。每景后的两个链接分别来自 `catalogue.js` 的取材记录，只支持区域、环境或物种方向。场景是重新构图的想象片段，取材链接不代表同一位置的现场记录，也不授予转载权。

| 原景 / 默认合辑 | 地点与小品 | 四笔 | 验收重点 |
|---|---|---|---|
| 01 / 04 | 高黎贡山 · 苔枝听泉 · 树蛙 | 苔雨积染、湿岩斜皴、枝蕨铺翠、溪银碎线 | 树蛙脚趾扣住叶面，喉部呼吸时不漂 |
| 02 / 05 | 大兴安岭 · 金桦浅溪 · 啄木鸟 | 林下腐叶、桦皮断墨、秋金点叶、松影沉蓝 | 尾羽抵树、足趾抓附，喙触树再响 |
| 03 / 06 | 东寨港 · 潮根小蟹 · 招潮蟹 | 潮泥水洇、虬根褐丝、厚叶叠青、滩涂回水 | 螯和步足分别运动，洞口被挡时等待 |
| 04 / 07 | 蜀南竹海 · 竹径微风 · 相思鸟 | 朱砂石径、竹青留节、撇竹分锋、竹隙漏光 | 肩羽保留留白，红喙、眼圈和脚趾清楚 |
| 05 / 08 | 黄山 · 一松横云 · 松鼠 | 云脚轻染、花岗斧劈、攒锋松针、虬干枯锋 | 老枝横出后抬梢，针束分主次，松鼠脚下有枝 |
| 06 / 09 | 华山 · 石脊悬红 · 雨燕 | 山脊勒坡、苍壁直皴、石隙短草、绸影飞白 | 垂直俯视时阶梯中心线、踏面与铁索对齐 |
| 07 / 10 | 漓江 · 碧水穿峰 · 白鹭 | 江渚嫩黄、峰林竖皴、林冠积点、竹筏清漪 | 远峰收淡，近处水鸟长颈和腿的受力正确 |
| 08 / 11 | 织金洞 · 石幔滴青 · 蝙蝠 | 洞底伏色、石幔钟乳、洞口石衣、滴水湛光 | 钟乳与石笋分方向，逆光下仍读得出翼膜 |
| 09 / 12 | 九寨沟 · 秋映海子 · 小鱼 | 钙华暖滩、水下银木、枫影丹叶、海子蓝绿 | 放大倒木分杈、断口和钙华。惊鱼也应绕行 |
| 10 / 13 | 南碇岛 · 潮叩石柱 · 燕鸥 | 礁滩泼墨、柱节冷锋、崖草风扫、碎浪刮白 | 石柱截面有变化，飞羽不能陷进岩顶 |
| 11 / 14 | 塔克拉玛干 · 沙脊留痕 · 沙蜥 | 沙脊侧染、风砾细点、胡杨碎金、风蚀木筋 | 躯干侧弯配合前后肢，脚趾和足迹接沙 |
| 12 / 15 | 张掖 · 层彩入丘 · 石鸡 | 丹层平拖、砾岩刮痕、荒草蓬尖、浅沟散砂 | 眼纹、喙和肋羽清楚，低头前有重心移动 |
| 13 / 16 | 江汉平原 · 稻穗低垂 · 田蛙 | 田埂积土、旧桥横丝、稻穗垂金、渠水细闪 | 垂柳枝梢分群，不穿树干、田埂和地面 |
| 14 / 17 | 元阳梯田 · 层田映霞 · 小鸭 | 田坎弧线、茅屋编草、林梢粘翠、云天沁蓝 | 梯田层面连贯，鸭脚入水，岸树有支撑 |
| 15 / 18 | 那拉提 · 花醒牧场 · 黑蜂 | 毡绿缓坡、牧栅木节、夏牧花甸、白毡绒边 | 花簇疏密有别，黑蜂翅薄且有明确腹节 |
| 16 / 19 | 霞浦 · 潮汐竹影 · 白鹭 | 滩泥流银、竹竿剪影、紫菜湿挂、渔汛霞光 | 鹭颈有曲线，支撑腿、抬脚和水面高度一致 |
| 17 / 20 | 云冈石窟 · 一龛暖石 · 岩鸽 | 石窟浮沙、砂岩横剥、崖花点白、衣褶赭线 | 侧看两眼收进眼睑，切光后眼底保留石纹 |
| 18 / 21 | 佛光寺 · 檐下拾秋 · 喜鹊 | 阶前扫金、青瓦勾棱、秋树团黄、殿柱朱髹 | 柱脚承接台基，银杏与屋檐分开，手机留边 |
| 19 / 22 | 绍兴 · 春过水巷 · 家燕 | 桥基墨痕、白墙洇墨、春花散瓣、水巷淡青 | 桥洞可从水侧看进去，家燕掠过屋面不削顶 |
| 20 / 23 | 南靖土楼 · 围楼流萤 · 萤火虫 | 桔园落绿、生土层夯、檐外橘叶、山窗暖灯 | 远景看萤群，近景看鞘翅、薄翅和腹部发光 |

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

- 造像先看 [云冈第 20 窟正面照片](https://smarthistory.org/wp-content/uploads/2020/11/Buddha-20-scaled.jpg)和[不同角度的图文资料](https://www.thepaper.cn/newsDetail_forward_10272493)，确认眉睑与面部关系。再看 `yungang.js` 的石面函数。调整时用 `--view eyes` 或正侧 `--view profile`。
- 倒木要同时看 [九寨沟景区资料](https://www.jiuzhai.com/about/scenic-spot) 和 [水下景观记录](https://www.jiuzhai.com/news/scenic-news/4361-2015-04-24-01-54-44)。从浅到深，让木色经过水层，保留几处不规则附着。用 `--view wood` 检验。
- 萤火虫参考 [俄克拉何马州立大学昆虫资料](https://extension.okstate.edu/fact-sheets/an-introduction-to-fireflies) 的鞘翅、薄翅和腹部发光关系。它只提供形态依据，土楼周围的发光节奏是艺术安排。`--view glow` 跟拍领头的一只，远处保留成群的小光点。
