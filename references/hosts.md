# 换一台机器也能开始

## 选一个入口

| 你现在手里有什么 | 第一步 | 能完成什么 |
|---|---|---|
| 一份工坊单页 | 解压，在正常浏览器打开 HTML | 旋转、调色、换光、改 JSON、导出单页、保存画面。无需服务器或账号 |
| 一个预放好技能的项目 | 用客户端打开整个项目根目录，在该目录新建会话 | 让助手读 Skill、运行构建、验收与制作短片 |
| 现成的代码工程 | 把完整 `watercolor-worlds` 安装到指定工程 | 继续既有工程。原有的其他 Skill 和用户级开关保持不动 |
| 只能收发文字的聊天窗口 | 在工坊打开「用聊天改景」，或读[普通聊天](chat.md) | 聊天生成参数，网页本地生成三维。无需授权模型执行本机命令 |

本包遵循 [Agent Skills 的目录约定](https://agentskills.io/specification)，主体为 `SKILL.md`，脚本、可执行例子和资料跟它放在一起。每个客户端的**目录发现**和**执行能力**要分开判断。模型可以换，能否打开本机工程、运行 Python、启动浏览器由宿主和本机权限决定。

## 五端放在哪里

路径都相对于当前项目根目录。按完整目录拷贝，保持小写名称，避免 `watercolor-worlds/watercolor-worlds/SKILL.md` 这种多嵌套。一个项目同时用五端只需两份目录。

| 宿主 | 项目中的入口 | 在新会话里试一句 | 此版本实测范围 |
|---|---|---|---|
| [Antigravity](https://antigravity.google/docs/skills) | `.agents/skills/watercolor-worlds/SKILL.md` | 请使用 watercolor-worlds，从留白示例开始，做一个斜松小景。 | agy 1.6.5，ACP 会话命令清单发现本技能 |
| [Codex](https://developers.openai.com/codex/skills/) | `.agents/skills/watercolor-worlds/SKILL.md` | `$watercolor-worlds` 先自检，再在作品目录生成武夷山样例。 | Codex CLI 0.180.0，应用服务器的 `skills/list` 列出项目技能 |
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/watercolor-worlds/SKILL.md` | `/watercolor-worlds` 做一个可调光的山石小景，保留参数。 | 2.1.358，初始化返回的命令清单包含此命令 |
| [Kimi Code](https://moonshotai.github.io/kimi-code/en/customization/skills.html) | `.agents/skills/watercolor-worlds/SKILL.md` | `/skill:watercolor-worlds` 先出岸线构图，再生成黄昏水乡。 | 2.11.1，ACP 命令清单包含 `skill:watercolor-worlds` |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.md) | `.agents/skills/watercolor-worlds/SKILL.md` | 请读取并使用 watercolor-worlds 生成一页能转动的松石，检查后交付。 | 官方文件系统技能提供器 0.4.0-rc.2，从项目目录列出、读到正文，并找到旁边的构建脚本 |

以上在 macOS 的隔离样例项目中核对。没有为了测试识别而发送创作指令给五个远端模型。DeepSeek 若由其他客户端接入，请按那个客户端的发现目录部署。普通 Kimi、DeepSeek 或 Claude 网页聊天可以直接交换 JSON。可选的 [OpenCode](https://opencode.ai/docs/skills/) 兼容入口也只写 `.agents/skills`，未列入五端实测。

## 已有项目的安装

从解压目录进入 `watercolor-worlds`，先确认旁边有 `SKILL.md`、`assets`、`references`、`scripts`。把示范路径换成已有项目的根目录。只需已安装的 Python 3.9+，不用 pip。

```sh
python3 scripts/world.py doctor
python3 scripts/install.py --project "/path/to/my project"
python3 scripts/install.py --project "/path/to/my project" --check
```

Windows PowerShell 可以这样写。

```powershell
py -3 .\scripts\world.py doctor
py -3 .\scripts\install.py --project "D:\作品\小景"
py -3 .\scripts\install.py --project "D:\作品\小景" --check
```

- 单独用 Claude Code 时追加 `--client claude`。其余可选 `antigravity`、`codex`、`kimi`、`deepseek`、`opencode`。可重复指定。默认 `all` 只创建上面两处项目目录，使用同一发现目录的客户端会共享。
- 默认 `--mode copy` 用独立副本。需要本机库存管理时，可从选定的主副本用 `--mode link` 在同一磁盘建立实际目录和逐文件硬链接。部分 Antigravity 版本在本次测试中跳过了目录软链接和入口文件软链接。跨盘或硬链接受限时使用复制。
- 硬链接中的原地编辑会波及主副本。开发新功能先运行 `world.py fork` 生成独立源码。主副本换文件后重新执行 `--check`。检测到内容不同会停下，明确升级时从新版运行 `--upgrade`。旧目录会保存在项目 `.watercolor-worlds-archive`。手动恢复时先把当前版本移出发现目录，再移回备份。
- 卸载时只将本项目内名为 `watercolor-worlds` 的目录移到两个发现目录以外，再新建会话核对。作品、主库存、账户和其余项目无需改动。
- 解压后看不到点号目录时，用编辑器打开根目录。打包转发时应保留隐藏目录。预制项目若丢了隐藏目录，可以用上述安装器恢复。

## 在客户端发出第一条任务

下面的短指令可用于任何能读工程的 Agent。先让它报告读取到的路径，避免使用同名旧版。

> 使用 watercolor-worlds。找到本项目中的 SKILL.md，按它旁边的 scripts/world.py 自检。在「作品/第一次」生成 wuyi 离线样例，运行参数检查并打开页面，检查旋转、拾石、剖面和黄昏。告诉我可直接打开的文件、可改参数的位置，以及你实际验证到了哪一步。不要调用计费服务或发布。

改为新题材可以这样说。

> 研究一小段雨后的岩滩，先找到真实岸线和一种小动物的依据，做一张自己的水彩试稿。主体偏左，水面保持安静，给背光的叶团留灰紫。用三维重新构造背面，旋转能读到水岸，石子能拿起。把资料、提示词、取舍、成品和审片交到同一作品目录。

## 在命令行直接使用

可以跳过模型，自己做第一幅。以下在解压后的技能目录运行，作品放在同级。`OUT`、`SKILL` 是示例的本地变量。

```sh
SKILL="$PWD"
OUT="../我的第一景"
python3 "$SKILL/scripts/world.py" new "$OUT" --example wuyi
python3 "$SKILL/scripts/world.py" validate "$OUT"
python3 "$SKILL/scripts/world.py" build "$OUT"
python3 "$SKILL/scripts/world.py" pack "$OUT" "../我的第一景.zip"
```

浏览器直接打开 `我的第一景/index.html`。建模使用 WebGL 2，离线构建用标准库。另装有 Node.js 18+ 和 Chrome、Chromium 或 Edge 时可以自动取景。合成 H.264 短片再使用支持 libx264 和 AAC 的 FFmpeg 及 ffprobe。没有这些可选程序时仍可建景和手动留影。

## 排查顺序

1. 看不到技能时检查工作目录、隐藏目录、文件夹嵌套和版本。确认本机信任的是预期工程。新开该工程的会话，直接点名技能。必要时让助手按相对路径读取 `SKILL.md`。
2. 读到规则却找不到素材时，检查是否只上传了一个 Markdown。完整目录里必须有 `assets/engine`、`assets/viewer`、`assets/examples`。手工复制时保留文件名大小写和 UTF-8。
3. `doctor` 核对发布文件的 SHA-256、四份例子和合页资源。`python3 scripts/selftest.py` 在临时目录测试写入保护、构建、打包和升级备份。校验值用于检查传输和版本差异，不能证明来源可信。
4. 只在自己信任的宿主里运行已检查的脚本。环境限制本地命令或浏览器时，交付 JSON 和可操作的手工检查路径。不要把未执行的检查写成通过。
