# 把意境说成可画、可验证的任务

一句话足够开始。AI 负责填入余下的空间关系、笔触、程序和测试。用户若已经指定构图、题材或玩法，就围绕这些决定变化。

## 入口一 · 文字

> 雨刚停，海岬的灯塔还没亮。潮头离第一块台阶只剩半步，背面有一条通向小屋的路。

先想三种构图。低岸衬高塔、两座屋夹住水口、长堤带出一段远水。挑一种带有清楚负形与次景的布局。选择 `style`，给 `brief` 和 `art` 写清楚六种处理。`paint.py prompt` 把这些话与四支笔的试色拼到一起。让绘画模型只画水彩。看画后用 `paint.py model` 把问题转为重心、支撑、遮挡和回看机位。细化的数据由宿主 AI 编写。

### 真实起稿文字 · 海岬

```text
Please create ONE beautiful, original, finished traditional transparent watercolor miniature vignette. Horizontal paper, landscape 3:2. It is an observed and inhabited small headland after the rain, on generous blank warm natural cotton watercolor paper. The whole tiny scene, like a finely designed bonsai, can be taken in with one glance; it is NOT shown in a planter. No border, no lettering, absolutely no horizon or sky painting. No surrounding icons. All brush strokes stop or fade naturally into the raw white paper well within the edges. A slightly elevated oblique view looking down about 20 degrees, compatible with an orthographic tabletop study. The one tall elegant focal point up and to the LEFT of centre is a weathered tapered ivory white round lighthouse on the headland. Just one slim black handrail around its little lantern gallery, a red oxide conical cap, one small dark doorway, tiny high windows. A low adjoining white keeper cottage with a muted clay red gable roof peeks out at its right rear. The ground is a sloping group of finely fractured squat layered umber and violet slate rocks with small islands of silvery sage grasses and seed heads, a broken stone footpath bending toward the door. A few low dark bedrock teeth lead down diagonally to the right into a large quiet jade, blue turquoise and green tidal pool that opens toward the foreground right, with a few angular glints of white paper on the tide ripples, extremely subtle reflections. Two tiny distant common gulls on the right, with quite different wing postures. Spare, distinct silhouette, one large shape, a small reply and one unbroken open breathing space. No people. No boats. No mountains in the distance. Genuine hand work with restrained calligraphic broken drybrush at the cap, sunlit edge, fine shadows and selective textured foreground. Interweave gentle fused wet-in-wet lost edges with tiny watercolor tide lines, finely granulated cobalt in the shadows. The key is the colour of the sunlight and the shadows. Warm side sunlight from the upper left strikes warm white limewash, the connected shadow on this same tower turns cool cornflower blue and lavender high up where it faces sky, warmer sienna at the foot over grass, a delicate reflected turquoise low on the seaward side. Rich colored but absolutely unified shadow values on the rocks. Soft shadows melt into wet paper in places, preserve connected shapes. Luminous and natural. No solid filled cartoon shapes or black outline everywhere. No harsh postcard contrast, no modern digital lighting effect, no 3d low poly, no neon, no splattered confetti. This is a hand-painted watercolor by an exceptionally observant plein air watercolorist, on raw white paper.
```

对照 [潮来以前的三维配方](../assets/painting/examples/cape.json)。塔筒与灯室分别建立，栏杆有空隙，屋顶有背坡，石径要沿坡落地。转过去，屋后和灯室都能看见。画中一小团亮色，在空间中可能要用多层结构才立得住。

## 入口二 · 照片与混合输入

看过照片就把观察压成三句话。比如「俯看两个相套的椭圆，勺斜向右后。保留杯、碟、匙。人刚离开，屋里还很安静。」删掉原有颜色、灯位、镜头与纹理信息。若用户要雨后或暮光，在创作要求里重新决定这些关系。先画独立水彩，再从新稿提取空间。`brief` 只准出现 `composition / elements / mood`，人工同样要核对语义，模式检查无法辨认藏在自然语言里的取色指令。

### 真实起稿文字 · 杯碟

```text
Create ONE original, finished, finely observed transparent watercolor painting on warm natural cotton paper. It will be used as the watercolor design plate for a small, tangible three-dimensional still life. Landscape 3:2 sheet. No letters, lettering, text, watermark, borders, panel layout or photograph.

Story and composition: a moment of quiet after someone has set down a warm coffee. One cup seen from an elevated three-quarter viewpoint, paired with its single elliptical saucer slightly left of center. Its curved handle opens towards the left foreground. A single slender antique spoon lies diagonally on the saucer at the right of the cup, pointing rear right. The shapes overlap, with a clear pocket of negative space between the cup wall and its handle. A small puddle of shadow under the saucer. Only a wisp of steam. This small group should be fully contained within the central 72% width, with the rest completely unpainted paper. Nothing else on the table, no isolated interior setting or scenic background.

The color world has been invented afresh: a pale ivory celadon cup and shallow matching saucer, a single delicate broken, hand-painted horizontal band of deep duck-egg blue just below the rim. The glaze pools in layers of mist-green and pearl with slivers of paper white. A small amount of rich burnt umber coffee, with one broken sunlit amber crescent. Tarnished silver spoon, a glint of blue reflected shadow on the bowl. Airy gray violet cast shadows wash diagonally across a few broken horizontal strokes of old golden ochre tabletop that dissolve completely into paper towards the edges. Group the painting first into 3 large wet-in-wet values, a cool transparent shared shadow, an airy middle wash and milky untouched paper. Then enrich the focal rim sparingly with precise dry brush and a wet tide line, lost and found edges, restrained granulation and soft gradients. One side of the saucer disappears into paper, leaving its complete form easy to imagine. Concentrate detail, no mechanical outlines, no all-over speckle, no posterized vector shapes, no uniform black contour, no shiny CG plastic, no digital bloom. A poetic small work by a skilled plein-air still life watercolorist.
```

看 [瓷上微温的配方](../assets/painting/examples/cup.json)。杯壁内外转折、杯耳、杯中液体、浅碟和勺是独立的体积。银勺的高光随光重新生成。普通照片没有进入着色器和配方。

## 入口三 · 水彩原画

> 保留我的水彩画中左重右轻的关系。竹筏不要抢眼。绕过红崖才发现后方有水道。让水面短暂遮住小鱼，约一秒后再出现。

读 [水彩示例](../assets/painting/examples/wuyi.png) 后，先看三大明度，沿崖线推测几种合理的剖面。背面按水系和岩脉补足，说明推断。成品中允许附上这张画，供观者比较。

## 入口四 · 局部纠偏

### 从你看见的地方说起

看到一张不满意的画面，先说手指落在哪里，再问「我要转一下物体、换一下光，还是停在原地看纹理，才能弄清楚原因？」懂一点图形学，最有用的地方是能替 AI 选出这样一个小实验。

例如，你说「云冈佛像的眼睛怎么会凸出来」。正面看，一个圆形高光可能来自有体积的球，也可能画在贴图上。把相机挪到接近正侧，看到远侧的眼睛越过眉眼的轮廓，就有理由先查几何。下面这段话已够开始。

> 这张截图里，鼻梁另一边那只眼伸到了轮廓外。保留眼角、眉弓、鼻子和原来的机位。先给我正侧面的实色图，再查眼睛有没有单独的球和托圈。把眼窝向内刻在脸上。给我原角度、正侧和换光后的同一张脸。

如果 AI 回一张漂亮的正面图，可以只追一句。

> 停在同一帧，绕到正侧面。把眼睑最高处和眼窝中心标给我看，告诉我哪个更靠外。

要核实佛像眼睛的轮廓，用 `sample 17` 导出，侧看眼睑与眉弓。只想换动物的颜料时，先固定时间，保留骨架和姿态。

## 这些话为什么有用

文本、图片、工程文件和工具返回的画面，是模型每一步能用到的上下文。它会据此继续生成描述、参数、代码或一次工具调用。一个「细」字同时容得下半径更小、三角面更多和纹理更密这几种解释。把故障截图、保留项和一组可区分原因的动作放在一起，能让选择变得具体。模型不能仅凭文字知道你屏幕上的实际结果。确认宿主能读图、运行代码、拿到截图，再请它总结截图里的差异。

最短的一轮可以这样合作。

1. **你定眼光。** 指出最别扭的一小处。保留你已经满意的部分，给出原图或文件。
2. **让 AI 找执行位置。** 让它先读入口，写出从输入到图像的函数名、单位、坐标系。查不到时请它指明缺什么。
3. **一起选可逆试验。** 固定相机、光线、时间和种子。只让一个条件变化，例如关掉水面、锁住骨架、把贴图换成纯色。
4. **让 AI 改一处并复拍。** 给实际能打开的版本、改动记录、相同机位的图。用没参与构图的另一方向交叉检查。
5. **你决定取舍。** 看哪里清楚，哪里安静。回一句「肩头这块亮保留，腹部的边再软一半」就能开启下一轮。

## 从感觉找到框架里的位置

| 第一眼的问题 | 该让 AI 查哪里 | 让它做哪两件事 |
|---|---|---|
| 石头滚了，红叶没有跟着转 | 物体局部坐标、旋转和贴图基向量 | 先转相机，再固定相机让石头自己滚 |
| 沿一条棱有明显接缝 | 三平面权重、局部法线、纹理平铺 | 先用三种纯色看权重，再恢复贴图 |
| 树冠乱，背后也过分抢眼 | 枝序、叶群、相对相机的深度 | 隐去树叶看木架，再绕半圈检查焦点 |
| 眼睛像一颗发亮的珠子 | 独立球体、材质高光、面部横断面 | 看轮廓，再换光。把几何和材质分两步 |
| 水挡住了鱼 | 更新函数、遮挡顺序、深度缓冲和透射 | 保留鱼的位置，一次去水，一次去障碍 |
| 动物像塑料玩具 | 表面颜料、羽片方向、保护边和湿边 | 同一动作做原色与湿画法，再放开时间 |
| 手指拖动时石头黏在地里 | 屏幕到世界的反投影、抓取高度、释放状态 | 看影子分离，再从侧面看落地 |
| 草穿过石面 | 着地点、障碍物高度、散点时机 | 显示根点与碰撞高度，改完看背面 |

同样的问题放在不同框架里，叫法可能不同。这个包是原生 WebGL 2。`assets/painting/player.js` 处理界面、时间和相机，`assets/engine/studio.js` 提交绘制，`paint.js`、`fauna.js` 放着色器。已有 Three.js、Unity 或其他工程时，让助手先指出相应的节点、变换、更新和材质入口。优先在原工程里做最小修改。换工具不会自动解决坐标选错的问题。

## 一段可以重复用的提示词

```text
请先看 [文件或截图]。我想保留 [最满意的部分]。
在 [视角或动作]，我发现 [具体位置和可见现象]。
希望改完后，[可观察的画面变化]。
请在这个工程里找到负责 [姿态、几何、材质、光或交互] 的代码。
先说明两个可能原因，选一个只改一项的对照，告诉我能排除什么。
按结果修改，保留可回退的上版。固定 [时间、种子和相机] 复拍，
再从 [另一个方向] 检查。交付可打开的文件、改前改后和未验证项。
```

场景题材换成当代生活时，可把石头换成窗台上的陶杯，把背光叶团换成窗帘投影。做园林导览时，先问「穿过漏窗，在第几步第一次看见水面」。做自然课时，先选一个行为，比如喙碰树皮的瞬间停一下。主体、行为和判断方法会跟着换，坐标与遮挡的判断依旧有用。

## 入口五 · 仙境与游戏

> 山脊上的一枚小铃，换一个角度才知道下面有水。山有中空的洞室，正面看不见莲花。先让人注意铃，再用洞口的一小片反光引导视线。点开花以后，莲叶背面和近处石壁各接一点暖光。侧身看，石壁仍能挡住洞底。

先看 [构图](composition.md) 与 [游戏接口](games.md)。把体验写成触发条件、当前可见物、反馈、恢复状态四项，再决定用配方还是本地脚本。
