# 动物水彩试色

原始试色保存为 `fauna.png`。由 ImageGen 根据下列提示生成，单页通过 `assets/engine/fauna-study.js` 读入相同原图。四格只提供颜料的浓淡、偏色和沉积边，原来的物种、动作和花纹都由三维场景提供。

```text
Create an original square watercolor texture sampler with four equal, strictly aligned square swatches for use as a material atlas for painting tiny wildlife. Overhead high resolution scanner, only the paint and paper fill the entire image to the four edges. Four different nonfigurative painted FIELDS meet at the exact center, two across two down. No borders, no divisions, no gutters, no unpainted margins, no letters, no lettering, no text, no numbers, no objects, no bird or animal illustrations and no landscapes. Each quadrant is 100% COVERED by a large luminous transparent watercolour wash with subtle light areas, not separate isolated test strokes. Same exquisite real handmade feel as a naturalist's watercolour sketchbook on textured cotton paper. Top left: luminous golden ochre, gamboge and burnt sienna on pale straw with a FEW overlapping red-orange brush sweeps running diagonally, subtle variations where the brush dried, paper shining through. Top right: Payne's gray, deep muted indigo, blue-gray and smoked violet broad wet-on-wet wash, large irregular diffused tonal shapes and delicate darker tide marks as they meet at edges. Bottom left: copper jade and sap olive green, lightly granulated, translucent broad overlapping washes, delicate blossoms where clean water was dropped. Bottom right: pale warm dove gray with a hint of sepia and pale lavender, transparent, with a handful of tapering dry-brush stutters and fine short bristle gaps from strokes sweeping left to right as a group. Bottom right should be softly textured as well. Organic pools of pigment, granulation, soft backruns and some beautiful broken edges. Luminous, extremely tactile, studied, delicate and fresh. Very few strokes with visibly varying weights, no black outlines, no repeating pattern, no digital gradients, no grunge, no speckle overlays. The darker pigment edges should be local, never a border around each square.
```

## 四种用笔

- 赭黄的斜笔取胸羽的暖色和明暗起伏。朱红喙尖和冠斑另外留住。
- 靛蓝的水痕给黑羽分出层次。在暗色里留出一点冷光。
- 青绿的回流纹给树蛙、沙蜥和溪鱼做湿底。遇水的边缘先在动物表面洇开，再经过水层折射。
- 灰紫的飞白给白鹭、鸟腹的白羽和毛尖留纸。眼球和喙不跟着胸腹大面积走水。

参考 [Liz Chaderton 的动物水彩讲解](https://bristle.studio/tutorials/how-to-paint-animals-and-birds-in-watercolour-with-liz-chaderton/) 中对边缘虚实、局部引水和提色的讨论。本项目把这些画法改写成着色和分层合成，保留原来的鸟眼、关节与动作。

## 带走两张试色纸

在包含 `SKILL.md` 的目录运行。导出的 PNG 是工程渲染时读取的原始图像。整个过程不需要生图服务。

```sh
python3 scripts/world.py swatches "../试色纸"
python3 scripts/world.py fork "../试色工坊" --surface "../试色纸/surface.png" --fauna "../试色纸/fauna.png"
python3 "../试色工坊/scripts/world.py" album "../鸟与花.html" 4 15 --view life
```

用自己的试色时，只需把第二条命令的路径换成有权使用的 PNG。也可以只替换一张，未指定的沿用原试色。`fork` 写入一个新目录，编译好的旧页面不会自动变化。继续调用新目录里的 `world.py` 生成页面。脚本会检查 PNG 的方形尺寸和数据块完整性，再原样内嵌。图片元数据也会随图保留，分享前请自行核对来源和隐私。

| 位置 | `surface.png` · [材料原始提示词](plates.md) | `fauna.png` · 动物 |
|---|---|---|
| 左上 | 冷灰山石 | 金赭 |
| 右上 | 暖色砂岩 | 靛青、蓝灰 |
| 左下 | 树皮与木纹 | 橄榄、玉绿 |
| 右下 | 苔痕与植被 | 浅灰、灰紫 |

**试色与画稿分开做。** 每张纸按正方形二乘二排布，边长取 128 到 4096 间的偶数，单张不超过 12 MB，使用静态 PNG。每格画满，中心准确对齐，不要分隔线、文字、剪影和已经画好的投影。尽量用不透明纸底，避免贴图边缘出现透明黑。一个色域只挑两三处强水痕，别画成四张微缩风景。

**替换后怎么看。** `paint.js / mineral` 和 `fauna.js / chargeAnimal` 都先减去各个色格的基准 RGB，再按材质调节剩下的色差。选择相近色域通常能保住原来的固有色。若有明显整体偏色，在独立副本里量四格的代表中间色，更新相应的常量。每一格先看原色、再看水彩、最后转动和换光。图像格式通过后还要实际确保浏览器能解码、四格位置正确、没有滑纹或亮度突变。
