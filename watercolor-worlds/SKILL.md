---
name: watercolor-worlds
description: Create, refine, test or film interactive 3D watercolor dioramas from places, natural history, sketches or scene briefs. Use for 水彩三维小景、手绘 WebGL、参数化山石树木、生态微动画、物体空间笔触、可旋转园景、分层剖面与制作原理短片.
---

# 山河入纸 · Watercolor Worlds

把观察转为水彩画面，再把画面的取舍落实到可转动的空间。优先完成用户点名的交付物。只要局部修改时，保留现有项目、机位、种子和通过验收的效果。用用户的语言说明结果。

用户问「怎么让 AI 做出来」、需要教学、讲稿、提示词或反复改一个局部时，读 [和 AI 共创的 26 个练习](references/prompting.md)。用具体观察、保留条件、可逆的单项改动和复拍讲清原理。先用自然的话说，再给对应代码。只请求指导时，尊重讨论范围。

## 先找到可用入口

从本文件所在目录解析 `scripts/`、`assets/` 与 `references/`，把作品写到用户项目。以下命令中 `SKILL` 指向包含本文件的真实目录，`OUT` 是作品的新目录。路径有空格就加引号。在 Windows 可用 `py -3`。不用下载库、登录账号或启动服务器。

```sh
python3 "$SKILL/scripts/world.py" doctor
python3 "$SKILL/scripts/world.py" new "$OUT" --example wuyi
```

这两步会检查包并生成武夷山可玩样例。直接打开 `OUT/index.html`。用户要自己的地点时，用下面的创作流程。要在一页看全套，运行 `python3 "$SKILL/scripts/world.py" demo "水彩工坊.html"`。演示含三份可改配方与二十个手工场景。只读所需文档。不要把 `assets/engine/surface-study.js`、`assets/engine/fauna-study.js` 或完整 HTML 的内嵌图片载入模型上下文。

要挑几景单独给人看，运行 `python3 "$SKILL/scripts/world.py" album "观像.html" 17 --view eyes`，或用 `album "水岸.html" 9 3 16 --view wood`。手工原景按给出的顺序入册。可以加 `--plates` 指定四连画稿所在的文件夹。原景用独立的模型代码，参数样例适合从零改景。

只想试一个现成配方也可以用 `--example pine`、`--example reed` 或带手绘印记的 `--example stone`。需要独立改引擎时执行 `python3 "$SKILL/scripts/world.py" fork "画室源码"`，再用新副本的 `scripts/world.py` 构建旁边的作品目录。

没有执行环境时，按 [普通聊天入口](references/chat.md) 输出能被工坊导入的完整 JSON 和准确的操作说明。有场景文件却没有浏览器时，完成离线构建并标注画面未验。需要选择宿主入口、安装或诊断时读 [宿主与安装](references/hosts.md)。

## 创作与交付

1. **看和取舍**　先读 [取材、试稿与选景](references/art.md)。新写实地点先查可靠地貌、植物和小动物资料，分清实证、推断与创作。选一条视线、一块安静的留白和一个可发现的小动作。优先使用用户提供或授权的参考。按宿主现有能力创作独立水彩试稿，保留提示词和选择理由。不能生图时提供明确标注的参数草图。只在用户要求看稿后决定时停在此处。
2. **从稿到体量**　`python3 "$SKILL/scripts/world.py" new "$OUT" --blank --study-only`。用 [场景参数](references/recipe.md) 和最接近的 `assets/examples/*.json` 写 `OUT/scene.json`。把新稿放在同目录，在 `study.image` 填文件名。执行 `study "$OUT"` 重看大形和落点。原稿可以指导轮廓、色彩和视线。旋转后可见的背面、遮挡和受力需要单独构造。
3. **建模与着色**　读 [从坐标到水彩](references/engine.md)。先做地形、水域、山石和接触关系，再长枝叶、散植、放小动物。四笔分别承担地、石、植被和水或点景。先归纳明暗与冷暖，收住远处，再选近处几条边提实。笔痕随物体，视线只改变虚实和明暗。要更换材质试色或动物画笔，先读 [试色纸](references/swatches.md)，用 `swatches` 导出图像，用 `fork --surface … --fauna …` 做新副本。需要增加物种、建筑、洞穴或特殊地貌时读 [扩展与二十景索引](references/extension.md)，在项目副本中新增几何和行为。别把改名换色当成新场景。
4. **检查与返工**　运行下面的命令，按 [验收与修复](references/qa.md) 实际观察全景、背面、俯视、局部和黄昏。检查两个屏宽、手势、扔石、光影、鱼的避障和植物穿插。把最影响画面的一个问题改掉，比较同一视角后再继续。只有参数校验通过时，不能宣称视觉或交互已通过。

```sh
python3 "$SKILL/scripts/world.py" validate "$OUT"
python3 "$SKILL/scripts/world.py" build "$OUT"
node "$SKILL/scripts/capture.mjs" check "$OUT/index.html" --out "$OUT/review"
```

5. **交付**　给可直接打开的单页、可编辑参数与本地试稿，简述操作、取材、取舍、测过的宿主和仍有的限制。`pack "$OUT" "作品.zip"` 打包。系列用 `collect "合辑.html" "目录一" "目录二"`。以上简写都接在 `python3 "$SKILL/scripts/world.py"` 后。要做短片时再读 [镜头、原理动画与声音](references/film.md)。先验收小景，再做长片。外部上传、付费生成、本人参考音和发布沿用用户的授权范围，包内没有私人音色或密钥。

## 最小依赖

- 浏览现成单页只需 WebGL 2 浏览器。构建使用 Python 3.9 及以上的标准库。
- 自动取景和动作检查另用 Node.js 18 及以上与本机 Chrome、Chromium 或 Edge。导出 MP4 再用 FFmpeg 与 ffprobe。手动看景和留影不依赖这三项。
- 仅在用户需要时接入宿主已有的检索、生图、建模、语音或音乐工具。缺少某个扩展时保留可独立完成的作品，清楚标出未完成项。
