# 山河入纸 · Watercolor Worlds

让一张水彩画能绕着看。试着把溪边的小石头捡起来，转一圈，看那一笔颜料跟着石头滚到背面。等天色暗下去，再去土楼里找一只萤火虫。

**[下载完整离线工坊](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds-workshop.zip)**　·　[完整制作手册 PDF](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds-manual-zh-CN.pdf)　·　[只下载 Skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)　·　[English](#english)

![九寨沟的小景。红枫和针叶林压住左岸，水下的倒木伸向几尾小鱼。](docs/gallery/12-front.jpg)

## 先玩一遍

1. 在 [Releases](https://github.com/zeallaez/watercolor-worlds/releases/latest) 里取 `watercolor-worlds-workshop.zip`，完整解压，保留里面的文件夹结构。
2. 用支持 WebGL 2 的浏览器打开 `水彩三维工坊/从这里开始.html`。不需要账号或本地服务器。选「九寨沟」，先绕到树后面，再换一次光。
3. 打开「第一课」，对比竹筏移动前后的留白。想自己改景，可以导入一份场景 JSON，或在能读写文件的助手中打开「创作项目」。

| 想做什么 | 从哪里开始 |
| --- | --- |
| 看二十景、玩小互动 | 完整包里的「山河入纸-水彩工坊.html」含三份可改样例和二十个原创场景 |
| 跟画面学 | 「山河入纸-共创放映室.html」有 5 分 45 秒配乐字幕短课，可逐句定位、看提示词和对应代码 |
| 先从一张图出发 | [选景的方法](watercolor-worlds/references/art.md) · [五张水彩画稿](plates/) · [绘图提示词](watercolor-worlds/references/plates.md) |
| 改一个具体的问题 | [26 个共创练习](watercolor-worlds/references/prompting.md) · [验收与修复](watercolor-worlds/references/qa.md) |
| 自己搭一个场景 | [参数说明](watercolor-worlds/references/recipe.md) · [建模和着色](watercolor-worlds/references/engine.md) · [扩展物种和地貌](watercolor-worlds/references/extension.md) |
| 学用笔和用色 | [树形与枝叶](watercolor-worlds/references/tree-atlas.md) · [动物试色](watercolor-worlds/references/swatches.md) · [二十景与八十支笔](watercolor-worlds/references/extension.md) |
| 拍一条自己的片子 | [镜头表、剖面动画与导出](watercolor-worlds/references/film.md) |

<p><img src="docs/gallery/07-life.jpg" width="49%" alt="竹枝上的红嘴相思鸟"> <img src="docs/gallery/12-wood.jpg" width="49%" alt="水下倒木与小鱼"></p>
<p><img src="docs/gallery/08-front.jpg" width="49%" alt="黄山松和山石"> <img src="docs/gallery/23-glow.jpg" width="49%" alt="南靖土楼的流萤"></p>

## 从源代码构建

GitHub 的「Code → Download ZIP」是源码包。需要完整手册、互动对照页、样片和审片图库时，请下载上面的**完整离线工坊**。

在仓库根目录运行以下命令。构建只用 Python 3.9 或更新版本的标准库。Windows 上可用 `py -3` 替换 `python3`。

```sh
python3 watercolor-worlds/scripts/world.py doctor
python3 watercolor-worlds/scripts/world.py demo gallery.html --plates plates
python3 watercolor-worlds/scripts/world.py new my-scene --example wuyi
```

打开 `gallery.html` 看合辑，或打开 `my-scene/index.html` 看武夷山。修改 `my-scene/scene.json` 后再构建。新建作品时请用空目录。

```sh
python3 watercolor-worlds/scripts/world.py validate my-scene
python3 watercolor-worlds/scripts/world.py build my-scene
python3 watercolor-worlds/scripts/world.py pack my-scene my-scene.zip
```

[移筏前](lessons/raft-before.json)和[移筏后](lessons/raft-after.json)只改了 `props[0].at` 这对坐标。先把一份 JSON 放进武夷山工程作为 `scene.json`，保留同目录的水彩稿，再重建。用原机位和俯视各看一次。

## 交给 AI 一起做

[Skill 入口](watercolor-worlds/SKILL.md) · [五种客户端的使用方法](watercolor-worlds/references/hosts.md) · [只用聊天的路径](watercolor-worlds/references/chat.md)

完整包的「创作项目」预放了项目级 Skill。也可以用安装脚本把它复制到已有项目。只给指定目录安装，不需修改全局设置。

```sh
python3 watercolor-worlds/scripts/install.py --project ../my-project
python3 watercolor-worlds/scripts/install.py --project ../my-project --check
```

> 用 watercolor-worlds 做一幅雨后的松石小景。让松枝顺着山势探出来，石头下方留出水面。先看构图，再从正面和俯视检查树根。保留能转动的单页和可编辑参数。

已在 macOS 上核对 Codex、Claude Code、Antigravity、Kimi Code、DeepSeek Harness 的项目技能发现。文件操作、浏览器控制和图像生成取决于客户端能力。普通聊天可以交换 JSON，在工坊里本地重建。

## 开发和验收

```sh
python3 watercolor-worlds/scripts/selftest.py
node watercolor-worlds/scripts/capture.mjs check my-scene/index.html --out review
```

第二条命令另需 Node.js 18+ 和本机 Chromium、Chrome 或 Edge。输出视频还需 FFmpeg 与 ffprobe。要改底层引擎，可以先用 `python3 watercolor-worlds/scripts/world.py fork engine-copy` 建独立副本，避免校验清单与引擎文件失配。

## English

Watercolor Worlds is an offline WebGL 2 workshop for interactive watercolor dioramas. Rotate a scene, move a pebble, follow a fish or inspect a cross-section. The full workshop includes twenty landscapes inspired by places in China, three editable studies, a Chinese handbook, comparison views and subtitled films.

- **[Offline workshop](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds-workshop.zip)** — Extract the entire archive and open `水彩三维工坊/从这里开始.html` in a WebGL 2 browser.
- **[Portable skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)** — The `watercolor-worlds/` directory contains the engine, recipes, authoring scripts, project installer and guides.
- **Source** — Use Python 3.9+ to run `python3 watercolor-worlds/scripts/world.py demo gallery.html --plates plates` from the repository root, then open `gallery.html`. The build uses the standard library and works offline.
- **[Chinese handbook](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds-manual-zh-CN.pdf)** — A printable guide to composition, modeling, watercolor shading, interactive checks and filming.

## 许可与说明

本项目代码、示例参数和技术文档采用 [MIT 许可证](LICENSE)。地点和生物经过创作取舍，石窟等模型依据公开资料塑形。构图与试色使用 ImageGen，发行样片配乐由 Flow Music 生成。来源和素材范围见 [NOTICE.md](NOTICE.md)。
