# 按形态选景，按参数落笔

既有小景从原配方继续。自由造型、二维起稿和找物游戏用 [plan.json](recipe.md)。自然图谱、空间约束、十种可行走的场地和分区藏色用 `scene.json`。两种文件都能交给 `scripts/paint.py check` 和 `build`，由程序选择对应的渲染模块，每次只输出一个作品。

## 一句话到一个文件

在含 `SKILL.md` 的目录运行以下命令。选位和漫游用 Python 3.9+ 及 Node.js 18+，不需要 npm 包。输出使用新目录。

```sh
python3 -B scripts/design.py ../海湾 --seed 25782 --plan cove --prompt "海湾礁岸有一株黄山松，石下翻着碎浪，远处有细长卷云。"
python3 -B scripts/paint.py check ../海湾/scene.json
python3 -B scripts/paint.py build ../海湾/scene.json ../海湾/index.html
```

首条命令会生成原句 `concept.txt`、落点记录 `layout.json`、可改配方 `scene.json` 和成品。调整参数后再运行后两条。只看选型时加 `--select`，只要配方时把输出目录改成 `-`。

脚本识别一组中文词与样本编号。它只处理列出的空间关系。遇到自由描述、照片或水彩画，助手先阅读一次，归纳主形、尺度、遮挡、路线、留白和意境，再选最合适的结构，主动补齐脚本不认识的部分。仅有文字时可以直接写配方，无需绘图服务。照片不随配方进入画面，只有明确指定的获准水彩稿会通过 `--study` 进入对照窗。单张照片中看不见的背面是创作推断。

| 需要的空间 | `--plan` |
| --- | --- |
| 月门框景、两岸通桥、夹岸溪流 | `gate`、`bridge`、`stream` |
| 滩地、水湾、冰蚀峡谷 | `shoal`、`cove`、`fjord` |
| 峰林、沙丘、叠岭、洞室 | `karst`、`dune`、`ridge`、`hollow` |

先确定地形和水位，再给桥的两端、门洞和路线预留空地。`arrange.cjs` 在模型表面寻找可落脚的候选点，比较局部坡度、根圈、遮挡和前后景关系。`structure.cjs` 可复查桥头和落点。根在土里的树优先选择连续地面，石隙树需明确给出可用岩缝。查看 `layout.json` 中的改位和省略，再在正侧背三个角度复核。

## 一种生长规律可以有许多样子

```sh
python3 -B scripts/nature.py find 黄山松
python3 -B scripts/nature.py show T67
python3 -B scripts/nature.py build T67 ../松.html --seed 106
python3 -B scripts/nature.py recipe L09 ../冰谷 --seed 319
python3 -B scripts/design.py ../层台 --plan ridge --use T67 R01 C01 --prompt "在山脊高处放一株偏冠松，保留云下的空隙。"
```

[自然图谱](../assets/nature)包含 480 条带出处的观察样本，归纳为 93 类形态。部分样本共用一项资料。样本提取造型规律，数值属于艺术参数，不能当作物种鉴定或实地测量。每组可用 `--use` 明确一个样本，更多个体在配方中另行布置。

| 类别 | 编号 | 类型数 | 控制重点 |
| --- | --- | ---: | --- |
| 地貌 | L01–L66 | 13 | 地层、起伏、侵蚀与水系 |
| 岩石 | R01–R70 | 11 | 节理、轮廓、剖面与风化 |
| 乔木及竹 | T01–T69 | 17 | 主轴、分枝高度、冠幅与偏冠 |
| 灌木 | S01–S65 | 11 | 分蘖、上拱、匍匐与枝组 |
| 草本 | G01–G66 | 16 | 叶丛、穗序、密度与伏向 |
| 水 | W01–W70 | 13 | 流速、波向、反光与泡沫 |
| 云 | C01–C74 | 12 | 高度、厚度、平铺与破碎 |

每条记录含 `source`、`note` 和 `params`。完整字段见 [参数配方](../assets/parametric/scene.schema.json)。相同版本、输入和种子可复用造型。换种子时仍保留类别约束。单株局部修改优先调整该株的 `seed`，避免把整景重新随机化。

## 藏色怎样进入画面

[藏色程序](../assets/parametric/engine/hidden-color.js)把附近的水、暖土、植被和相对高度记录到 208 × 208 的场景网格。表面按附近的反光来源和光照变化加色，尽量保持原明度。树冠先分组，再在同组里安排向光与背光的色温差。相机运动只改变强调程度，颜色依附的部位留在模型上。

```json
{"chroma":{"enabled":true,"strength":1.0,"shadow":true,"transition":true,"foliage":true,"span":38}}
```

`strength` 范围为 0 至 1.6。`shadow`、`transition`、`foliage` 依次控制暗部、转折和树冠。`span` 在 0 到 60 度间设定叶群的色相跨度，各片叶子并不会统一旋转这个角度。点击参数场景的「藏色」依次切换对照、原色和藏色。浏览器调用 `watercolor.chroma({mode:"split",divider:0.5,gray:true})` 可以看灰阶，调用 `watercolor.chroma({mode:"paint",gray:false})` 恢复。

## 室内、海岛与漫游

```sh
python3 -B scripts/paint.py build assets/parametric/examples/hall.json ../长厅.html
python3 -B scripts/roam.py ../漫游.html port cabin iglu polar hall tibet ger seal temple chillon
python3 -B scripts/roam.py ../平面.html port cabin iglu polar hall tibet ger seal temple chillon --plain
```

[十个场地](../assets/parametric/examples)依次是海岛灯塔、猎人小屋、因纽特雪屋、南极科考屋、城堡长厅、藏地起居室、蒙古包、昆明一颗印、木构佛殿和湖上城堡。各自的 `sources` 说明了参考依据。建筑是便于行走的概括表现，尺寸与陈设没有历史复原的精度。

复制一份参数至项目内，可改 `architecture.width`、`height`、`depth`、`light`、`cutaway`。传给 `roam.py` 的场地也可以是配方文件或含 `scene.json` 的目录。角色和地板、障碍、目标点使用同一套坐标。方向键或 WASD 行走，拖动画面转向，点击路线簿里的站名自动前往。`M` 切换平面与水彩。平面独立版可用于排查规则或无 WebGL 2 的环境。新场景需要自己的有效路径和障碍描述。

## 让现有游戏调用

已有网页的点击、计分和触发器沿用 [游戏接口](games.md)。只想要绘制层时运行 `python3 -B scripts/game.py sdk ../watercolor-sdk.js`。输出放在宿主页面旁，保留原游戏的输入、状态和帧时钟。每个画布绑定一个舞台。

```html
<canvas id="water" style="width:100%;height:72vh"></canvas>
<script src="./watercolor-sdk.js"></script>
<script>
(async () => {
  const W = WatercolorWorlds;
  const stage = W.create(document.querySelector("#water"));
  const room = await stage.walk(W.place("cabin"));
  room.navigation.go(0);
  let last;
  function draw(now) {
    let dt = Math.min((now - (last ?? now)) / 1000, 0.1);
    last = now;
    while (dt > 0) {
      const step = Math.min(dt, 1 / 90);
      room.navigation.tick(0, 0, step);
      dt -= step;
    }
    room.draw({pitch: 0.48, yaw: 0.23, light: 0.6});
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
</script>
```

`room.select(W.place("seal"))` 在同一画布换景。若由原游戏驱动角色，可传 `room.draw(view, snapshot)`，其中快照含 `p`、`yaw`、`phase`、`pace`、`found` 和 `t`。`W.nature.search("黄山松")` 检索样本，`W.nature.sample("L09",319)` 生成整景，`W.nature.part("T67",{at:[0,0],height:1.8,seed:106})` 生成单株。`withForm` 为已有场景添加物件或替换水面画法。地形需要整景，靠替换水面画法不会改动原路径。

先在未改画面时记录位置、收集和碰撞结果。用同一输入跑过水彩版再比对。不同玩法需要宿主编写坐标和状态适配，SDK 不会自动导入外部游戏。
