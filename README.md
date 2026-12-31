# 山河入纸 · Watercolor Worlds

把一句话、一张照片或一幅水彩，变成**能转动、能换光、能走近看细节的三维小景**。

给 AI 编程助手装上这个 Skill，就能用 **80 支水彩画笔**和 **WebGL 2 实时水彩引擎**创作。成品是一个独立的 HTML 文件，发给朋友，用浏览器打开就能玩。

**[下载主 Skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)**　·　[安装](#最简单的安装方法)　·　[用法](#让-ai-画一处自己的风景)　·　[水彩画笔](#水彩画笔)　·　[实时水彩引擎](#实时水彩引擎)

![浏览器实景。九寨沟的秋枫和海子，黄山崖上的横松，绍兴的石桥水巷。下排是啄木鸟、白鹭和相思鸟的近景。](assets/painting/preview.jpg)

二十景实机截图。左上是九寨沟《秋映海子》，右侧是黄山《一松横云》和绍兴《春过水巷》。下排依次是大兴安岭的啄木鸟、漓江的白鹭和蜀南竹海的相思鸟。

## 最简单的安装方法

1. **[下载 watercolor-worlds.zip](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)**，解压到你的项目里。能看到 `watercolor-worlds/SKILL.md` 就放对了。
2. 用能读写文件、运行命令的 AI 助手打开这个项目，把下面这段话发给它。

> 请先读 `watercolor-worlds/SKILL.md`，检查运行环境。用内置第 9 景《秋映海子》生成 `jiuzhai.html`，放在项目根目录。请在浏览器里打开它，试一下旋转和切换黄昏。

打开作品，点**近观**，顺着水里的白色倒木找小鱼。点一下水面看涟漪，再点**黄昏**，看看岸边的石头和树影有什么变化。拖动空白处能转动视角，双击回到全景。

生成这幅作品只需要 Python 3.9 或更高版本，观看需要支持 WebGL 2 的浏览器。基础生成过程可离线运行，无需额外下载模型、安装第三方 Python 库或配置 API 密钥。

<details>
<summary>我想自己运行，或把 Skill 安装到指定项目</summary>

以下命令都从**项目根目录**运行，也就是能看到 `watercolor-worlds` 文件夹的地方。Windows 可以把 `python3` 换成 `py -3`。

```sh
python3 -B watercolor-worlds/scripts/paint.py doctor
python3 -B watercolor-worlds/scripts/paint.py sample 9 jiuzhai.html
```

换成 `sample 5 huangshan.html` 就能看黄山，`sample 19 shaoxing.html` 是绍兴。[查看全部景名与编号](references/extension.md)

如果希望助手按项目发现 Skill，还可以运行下面两条命令。第一条安装到当前项目，第二条检查副本。

```sh
python3 -B watercolor-worlds/scripts/install.py --project . --client codex
python3 -B watercolor-worlds/scripts/install.py --project . --client codex --check
```

Claude Code 把 `codex` 换成 `claude`。Codex 版放在 `.agents/skills`，Claude Code 版放在 `.claude/skills`。Antigravity、Kimi、DeepSeek 等客户端也可以直接指定 `SKILL.md` 的路径。能否自动发现、读图和运行脚本取决于具体客户端。[安装、升级与目录说明](references/hosts.md)

</details>

## 让 AI 画一处自己的风景

先说清楚**第一眼看见什么，转过去还能发现什么**。比如想做一处雨后的江南小院，可以这样开口。

> 请用山河入纸做一座雨后的小院。从月洞门望进去，只看得见半座石桥。转到侧面，才看见桥下的浅水和石头上的小蛙。近处的竹影清楚一点，远处的粉墙留白。先画一张水彩定构图，再搭成三维。请交给我能打开的网页和可以继续修改的场景配方。

有照片时，让助手从中提取构图、元素和意境，另起一张水彩稿。没有绘图服务时，还可以用内置二维笔刷起稿。已有自己画的水彩时，可以直接用它确定明暗、留白和笔触。画里看不见的背面，由助手结合前后关系补出来。

如果第一版的竹子挡住了桥洞，就把修改范围说得再具体一点。

> 保留现在的机位、石桥和光线。只把门边的竹子往右移，露出桥洞。给我看改动前后的同角度画面，再从背面检查竹枝有没有穿墙。

[更多提示词示例](references/prompting.md) · [如何置景](references/composition.md) · [怎样判断该改哪一层](references/qa.md)

## 水彩画笔

画一段倒木，要顺着木纹拉出断续的长线。画一片枫叶，笔腹要铺开，到了叶尖又得收住。**二十景各有四支笔**，每支都定义了笔尖的形状、运笔方向和深浅三色。创作新场景时，可以跨景选笔。

![九寨沟的四支笔。第一行是单笔试印，第二行是叠色纹理，第三行是对应的钙华岸、倒木、红枫和湖面。](assets/painting/brushes.jpg)

**竖着看每一列**，从上到下依次是单笔、叠色后的纹理和实景。四列从左到右是「钙华暖滩」「水下银木」「枫影丹叶」「海子蓝绿」。

拿最后一支**海子蓝绿**来说，程序先画出 13 道长短不同、略带弧度的横笔，再从中提走 14 道细丝，留出断续的水光。这样才得到一枚笔尖。铺成纹理时，先用宽笔铺底，再顺着水势叠色，最后用小笔补几处碎光。

### 一支笔，换三种水量

![同一枚枫影丹叶笔尖从干到湿。左边能看见笔丝，中间保留叶脉，右边有扩散和积色。](assets/painting/maple.jpg)

上图是「枫影丹叶」的三次试印，水量从左到右逐渐增加。**干笔**会跳过部分纸纹，露出细白线。**常态**能看清叶尖和叶脉。**湿笔**会让颜料向近处和远处分别扩散，边缘有的地方化开，有的地方沉下一道深色水痕。

[《雨歇青溪》的配方](assets/painting/examples/bridge.json)里已经有这支笔。打开同一个项目，把这句话交给 AI 就能试。

> 请把《雨歇青溪》的 `bridge.json` 复制到我的作品目录。保持树形、配色、机位和光线不变，只改第 35 号笔「枫影丹叶」的 `water`，分别试 `-100`、`0` 和 `100`。把桥边同一簇枫叶的三张近景放在一起，让我比较叶缘。

在可编辑的 `plan.json` 里，用 `brushes` 选四支笔，`water` 控制干湿，`size` 改笔触大小，`strength` 调浓淡。想借第九景的笔触画一条新溪流，可以把新配方的第四支笔换成第 36 号「海子蓝绿」。运行 `sample 9` 则会生成原来的《秋映海子》。

[全部 80 支画笔与编号](references/extension.md) · [画笔参数](references/recipe.md#笔触配置) · [笔尖](assets/engine/nibs.js) · [铺色](assets/engine/palettes.js) · [洇染](assets/engine/wash.js)

## 实时水彩引擎

![同一机位看九寨沟岸石。左边是白天，右边是黄昏。石纹保持原位，树影拉长，受光的石面染上暖色。](assets/painting/day-dusk.jpg)

左边是白天，右边是黄昏。看画面中间那块圆石，石纹还在原处，亮面和脚下的投影已经变了。

- **笔触怎么贴在石头上？** 引擎在石头自己的坐标里，从三个方向取纹理，再按表面的朝向混合。绕到另一侧，甚至把小石头捡起来滚动，纹理都跟着石头走。纸张纤维留到画面最后再合成。
- **为什么阴影也有颜色？** 画笔同时记录颜色和笔锋方向。光线变化时，引擎重新计算受光和遮挡，再把天光和周围物体的颜色带进暗部。在有「藏色」按钮的参数化场景中，可以切到对照模式，看看水边的岩石怎样染上一层青绿。
- **怎么透过水面看见鱼？** 在《秋映海子》里，同一张水面上有四组波动，两组把倒影缓缓推开，一组斜穿过去，还有一组把反光打碎。水深决定还能看清多少水底，视角决定倒影有多强，最后沿着水笔的方向挑出细碎的亮光。
- **动物动起来，水彩会跟着动吗？** 羽毛和鱼身的颜色跟着各自的身体部位走。画鸟时，翅缘可以洇开一点，眼睛和喙却要留清楚。画鱼时，还要让水面覆盖在鱼身前面。

[从三维坐标到水彩](references/engine.md) · [光照和投影](references/lighting.md) · [藏色与自然形态](references/parametric.md) · [实时着色器](assets/engine/paint.js)

## 这个 Skill 里还有什么

| 想做的作品 | 可直接用的内容 |
| --- | --- |
| 山水小品、园林、桌面静物 | [8 份可编辑配方](assets/painting/examples)，包括横松、月洞门、海岬和杯碟。能从二维试稿继续搭三维。 |
| 有生长规律的山林和溪岸 | [480 条自然观察样本](assets/nature)，归纳为 93 类形态，覆盖地形、岩石、乔木、灌木、草本、水和云。[树木怎样分枝](references/tree-atlas.md) |
| 能走进去的场景 | [14 个参数化示例](assets/parametric/examples)，其中有 10 处可漫游的场地，包括海岛灯塔、藏地起居室和木构佛殿。 |
| 寻物小品和游戏原型 | [互动接口](references/games.md)支持拾石、涟漪、遮挡判断和任务进度。可以先拨动亭下的铜铃，再绕到山背找莲花。 |

<details>
<summary>试试洞窟寻物、自然造景和室内漫游</summary>

从项目根目录执行。洞窟示例只需要 Python，自动选位和生成漫游页还需要 Node.js 18 或更高版本，无需安装 npm 包。

```sh
python3 -B watercolor-worlds/scripts/paint.py build watercolor-worlds/assets/painting/examples/cave.json cave.html
python3 -B watercolor-worlds/scripts/nature.py find 黄山松
python3 -B watercolor-worlds/scripts/design.py cove --plan cove --seed 25782 --prompt "海湾礁岸有一株黄山松，石下翻着碎浪，远处有细长卷云。"
python3 -B watercolor-worlds/scripts/roam.py walk.html port cabin hall
```

分别打开 `cave.html`、`cove/index.html` 和 `walk.html`。在漫游场景里用方向键或 WASD 行走，拖动画面转向。要调整海湾里的树和岩石，保留 `cove/scene.json`，让助手改这份配方。[参数化造景与游戏接入](references/parametric.md)

</details>

### 从提示词到网页

**AI 助手**读图、构思、起稿，把地形、物体位置、画笔和动作写成 JSON 配方。**Python** 校验配方，把模型生成代码、材质和交互打进一个 HTML 文件。打开网页后，**JavaScript** 构造场景，**WebGL 2 和 GLSL** 在浏览器里实时计算光影、水面和动画。

主包包含 [Skill 入口](SKILL.md)、[工作方法](references)、[本地脚本](scripts)和[引擎与素材](assets)。它使用自己的渲染代码，基础流程无需安装 Three.js、Blender 或 Houdini。想继续改作品，请把配方和原稿放在自己的项目里，和 Skill 目录分开保存。

### English

Watercolor Worlds is a portable AI skill for making interactive 3D watercolors. It includes 80 procedural brushes, 20 landscapes and a real-time WebGL 2 renderer. [Download the skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip), unzip it into your project and ask a file-capable coding agent to read [SKILL.md](SKILL.md). Each finished scene opens in a browser as a self-contained HTML file. [Installation](references/hosts.md) · [Game API](references/games.md)

[MIT 许可](LICENSE) · [素材与致谢](NOTICE.md)
