# 山河入纸 · Watercolor Worlds

**一个 AI Skill，内含实时三维水彩引擎。** 给它一句话、一张图或一幅水彩，做出一处可以旋转、换光、近看和探索的立体小景。每幅作品是一个独立 HTML，直接用支持 WebGL 2 的浏览器打开。

[下载完整 Skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)　·　[使用入口](SKILL.md)　·　[写第一句提示词](references/prompting.md)　·　[开发游戏](references/games.md)

![实际浏览器画面。月洞门、山中暗洞、海岬、渡口、杯碟与孤松](assets/painting/preview.jpg)

## 把这句话交给 AI

解压后保留整个目录。让能读写文件、运行命令的助手打开它，或按[宿主说明](references/hosts.md)装到自己的项目。

> 请读 watercolor-worlds/SKILL.md，做一幅会动的水彩。雨刚停，门外有一只小蛙。透过月洞门只见一点秋色，绕过去才看见池水。让竹影落在粉墙上，近处的影子有重量，远处的边稍微化开。请先画水彩，再搭三维，试过旋转和黄昏后给我能打开的成品。

- **只有文字**也能做。先推敲三种布局的疏密和高差，选出一张水彩稿。没有绘图服务时，助手可以用内置的二维笔刷起稿。
- **普通照片**只借构图、元素和意境。重新设计水彩的颜色、光线和运笔，依据新稿造景。**已有水彩**可以直接作正稿。
- **想让人玩**，把可见线索、真实遮挡、顺序与反馈写进配方。小景还能用 JavaScript 接入自己的游戏逻辑。

AI 负责理解题意、画稿与空间设计，编译器负责验证配方和生成网页。环境中无需模型密钥、CDN、第三方 Python 库或额外应用服务器。单独的 Python 脚本只读取配方，无法自行理解照片。复杂新题材仍需要看图、迭代建模和复核。

## 直接试一幅

进入解压后的目录。用 Python 3.9+ 执行下列命令。第一条检查发行文件，后两条生成试稿和能转动的《松间过羽》。

```sh
python3 -B scripts/paint.py doctor
python3 -B scripts/paint.py draft assets/painting/examples/ridge.json ../study.html
python3 -B scripts/paint.py build assets/painting/examples/ridge.json ../pine.html
```

打开上一级的 `pine.html`，拖动转向，滚轮或双指缩放。点「水彩稿」对照纸上构图，点「黄昏」看山石背光。

```sh
# 带水彩原稿的山水
python3 -B scripts/paint.py build assets/painting/examples/wuyi.json ../river.html --study assets/painting/examples/wuyi.png
# 原创探索小景，先点亭下的铃，再到山腹找莲花
python3 -B scripts/paint.py build assets/painting/examples/cave.json ../cave.html
# 直接查看原系列第九景
python3 -B scripts/paint.py sample 9 ../autumn.html
```

新作品、试稿、检查目录都放在 Skill 外面。另有八份[可编辑配方](assets/painting/examples)和二十幅[原景及八十支笔](references/extension.md)。其中 `ridge.json` 带二维笔迹，`wuyi.png` 是随包水彩画。其他配方可以直接构建或另附一幅独立水彩。

## 如何做得更好

| 想调整的部分 | 读这里 |
| --- | --- |
| 无参考图的置景、园林、盆景、转到背后的新发现 | [构图](references/composition.md) · [画稿与调研](references/art.md) |
| 颜色透过投影，枝影有虚实，暮色保留凉意 | [彩色阴影](references/lighting.md) · [水彩试色](references/swatches.md) |
| 树怎么长、动物怎么动、笔触怎样贴着石头 | [树形图谱](references/tree-atlas.md) · [渲染方法](references/engine.md) |
| 自己建模、调水、重新布置、检查穿插 | [完整配方](references/recipe.md) · [游戏接口](references/games.md) · [验收](references/qa.md) |

## English

Watercolor Worlds is one portable AI skill with a WebGL 2 renderer. Ask a file-capable agent to read [SKILL.md](SKILL.md). It turns a written idea, a composition brief from a photo, or an original watercolor into a playable miniature. For photos, retain only composition, elements and mood. Make a fresh watercolor first. The host agent authors the scene plan. A Python standard-library compiler packages it as one self-contained HTML page. Browser proofing with Node and Chromium is optional. See [project installation](references/hosts.md) and the [game API](references/games.md).

[MIT](LICENSE) · [素材说明 / Credits](NOTICE.md)
