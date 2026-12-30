# 让一幅画成为一段探索

这是可嵌入单页的水彩 WebGL 2 渲染与交互引擎，适合自然观察、庭院小品、寻物、光色谜题和移动端原型。浏览器内运行，保留光、材质、真实几何、触控、生态和局部碰撞。关卡管理、角色控制、联网、完整刚体世界与跨设备存档需由宿主游戏实现。

## 先做空间，再做提示

1. 正面给一个可观察线索。侧面让玩家看见高差和路。转到背面，低处显出入口。空处给手指和视线留位置。
2. 让挡住视线的山真正有厚度。把目标放在里面，打开正面机位尝试隔墙点击，必须失败。
3. 每次改变要回到画里。铃摆、涟漪、花开和反光比覆盖在画上的说明更直接。铃的响应是可见动作，示例没有预录铃声。
4. 让同一个位置在不同时间有不同趣味。原例里黄昏更能看清低处暖光。少加发光点，让玩家记得自己刚才改变了什么。

## 一个能运行的例子

```sh
python3 -B scripts/paint.py build assets/painting/examples/cave.json ../cave.html
node scripts/review.mjs ../cave.html ../cave-check --game --stones --mobile --lighting
```

打开后点亭下有红穗的铃。转到山背，沿石阶找洞口，也可以按「探幽」。点莲花，切到黄昏看水面，按「再游」重来。[完整配方](../assets/painting/examples/cave.json)中使用以下字段。

```json
{
  "game": {
    "id": "bell-in-the-rock",
    "spots": [
      {
        "id": "bell",
        "kind": "bell",
        "at": [-0.289,2.448,0.062],
        "radius": 0.143,
        "hint": "先听一听檐下那只系着红穗的铜铃。",
        "after": "山背传来回声，低处有一朵莲花。"
      },
      {
        "id": "lotus",
        "kind": "lotus",
        "at": [-0.264,0.134,-0.541],
        "radius": 0.169,
        "hint": "找找石阶下方的洞口。",
        "after": "花开了，水面送来一片金光。"
      }
    ],
    "inside": {
      "name": "入洞",
      "at": [-0.283,0.253,-0.501],
      "yaw": 126,
      "pitch": 9.9,
      "zoom": 5.71
    },
    "finish": "花开了。暮色里，檐上和洞中各亮了一点。"
  }
}
```

`id` 从小写字母开始，可加小写字母、数字、短横。游戏名最长 48 字符。`spots` 按触发顺序放 1–12 个，点名互异，最长 32 字符。`kind` 为 `bell / lotus / light / custom`。自定义点不自动创建可见形体，要把它放在已有的可交互面。`at` 是世界坐标。`radius` 取大于 0.028、至多 1.5。`hint` 写尚未完成当前步时的提示，`after` 写动作后的提示。`finish` 是最后一句。`inside` 可为 null，洞内机位也可以用作其他低角度发现点。

同一时刻最多八处局部光参与照明。棱角、太阳和水面仍受原有渲染影响。交互点的可见性从相机向静态实体和地形发射射线，薄叶和其他活动物体不充当精密遮挡。请用实际构图避开点击冲突。

## 加入自己的逻辑

本地保存 `logic.js`，用 `build` 末尾的 `--logic ../logic.js` 编入单页。脚本会在引擎启动前加载。只允许自己确认安全的代码。页面中的数据配方不能引用脚本路径，默认 CSP 禁止联网。

```js
window.addEventListener("watercolor:ready", ({detail: scene}) => {
  scene.on("interact", ({id, fresh}) => {
    if (fresh && id === "bell") scene.light(0.62);
  });
  scene.on("change", state => {
    if (state.complete) scene.light(1);
  });
  // 根据宿主的存档策略保存 scene.save() 返回的短字符串
});
```

页面就绪后也可读 `window.WatercolorEngine`。`version` 为 1。

| 接口 | 用法 |
| --- | --- |
| `on(name, fn)` | 返回取消监听函数。`view` 收到机位名，`pick` 收到拾取对象，`drop` 给出石号和预定落点。`frame` 提供 `dt,time`，暂停时停止。`interact` 的 `fresh` 区分首次成功与回触。`change` 报告进度变更 |
| `project([x,y,z])`、`pick(x,y)` | 屏幕坐标用画布相对 CSS 像素。浏览器事件先减去 `canvas.getBoundingClientRect()` 的左上角。返回类别有 `stone / spot / water / paper / solid` |
| `spots()`、`interact(id)` | 查询屏幕中心、命中半径与是否可见。不可见或尚未轮到时交互失败。重复触发能给反馈，不重复增加进度 |
| `state()`、`save()`、`load(s)`、`reset()` | 状态给出游戏名、步数、已发现项和完成标记。存档只含版本、游戏 ID 与阶段。关卡次序变化时请更新 ID。没有游戏时 `save()` 返回 null |
| `light(0..1)`、`pause(true/false)`、`ripple(x,z,size)` | 换光、暂停与涟漪。水面之外的涟漪请求返回 false |
| `view(name)` | `home / left / right / side / top / back / turn / detail / life / rocks / inside`。按场景使用有意义的机位 |
| `info()`、`actors()`、`canvas` | 查看镜头和网格信息、活动部件快照，取得画布节点。部件索引不能作为跨版本物种编号 |

`--game` 对示例 `bell-in-the-rock` 额外验证正面遮蔽与错误顺序。其他 ID 自动在常用机位间寻找每一步可点击的位置，真实点按并重读进度。如果某一步只能从特别角度发现，把该角度设为 `turn` 或 `inside`，或亲手验收并记录路径。测试不保证所有手指尺寸和角度都容易点击。
