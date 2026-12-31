# 一个目录，多种宿主

下载 [独立 Skill](https://github.com/zeallaez/watercolor-worlds/releases/latest/download/watercolor-worlds.zip)，保留完整的 `watercolor-worlds` 文件夹。目录内有 `SKILL.md`、`references`、`scripts` 和 `assets`。公开仓库的源代码根目录也能直接使用。

## 直接开始

在能读写文件、执行命令的助手中打开用户项目，提供 Skill 路径，然后说「请读取这个目录下的 SKILL.md，照它做一幅能转动的海边水彩。成品放到我的项目里」。没有自动发现能力的客户端也可以这样工作。需要输入图片时，宿主应能查看图片。纯聊天客户端能起草文字和 JSON，缺少运行环境时不能声称已生成或已试过网页。

## 仅安装到一个已有项目

在解压目录里执行。`--project` 传现有项目路径，不能是用户主目录、文件系统根目录或本 Skill 内部。

```sh
python3 -B scripts/install.py --project "/path/to/project" --client codex
python3 -B scripts/install.py --project "/path/to/project" --client codex --check
```

| 选项 | 默认落点 | 使用时核对 |
| --- | --- | --- |
| `codex`、`opencode` | `.agents/skills/watercolor-worlds` | 在目标项目新会话中核对发现，或明确给出路径 |
| `claude` | `.claude/skills/watercolor-worlds` | 适用于有本地工具的 Claude Code 类宿主 |
| `antigravity`、`kimi`、`deepseek` | `.agents/skills/watercolor-worlds` | 属于可移植目录约定，具体客户端若不自动识别，显式要求阅读 SKILL.md。模型名称本身不能决定工具权限 |
| `all` | 上述两个目录 | 默认。相同落点合并，避免多次复制 |

安装器只复制到指定项目，不改登录、全局配置、MCP、插件、网络或密钥。现有内容不相同时默认保留。经用户同意更新时可加 `--upgrade`，旧版归档在项目的 `.watercolor-worlds-archive`。同盘可选 `--mode link` 建硬链接，改动会影响共享文件，通常保留默认副本。如果你的环境已有统一的 Skill 管理工具，把整个目录交给该工具按项目启用即可，避免重复安装。

## 环境

- 生成网页和校验仅用 Python 3.9+ 标准库。Windows 可用 `py -3` 替换 `python3`。命令示例使用 POSIX shell，相对路径按当前目录解析。
- 作品用支持 WebGL 2 的现代浏览器打开。无需服务器或 CDN。受限的内嵌预览器可能禁用脚本、文件或 WebGL。请直接在浏览器打开 HTML。
- 自动取景可选 Node.js 18+ 与 Chrome、Chromium 或 Edge。无需安装 npm 包。使用独立临时配置，`--browser` 可指定可执行文件。无法启动时用现有浏览器人工检查。
- [参数化造景](parametric.md)的自动选位和生成漫游页面也需要 Node.js 18+。播放已生成的作品时无需 Node.js。
- 生图服务可选。宿主 AI 负责理解材料并写出构图和三维配方，内置二维笔刷能独立起稿。没有打包大语言模型或图像生成模型。脚本没有外部模型调用或消耗额度的步骤。

## 保留改动

作品文件放在 Skill 外。若你在 Skill 安装目录内增删源文件，完整性检查会提示与发行清单不一致。保留原版用于比较；在开发副本中记录并审查自己的修改。交付的 HTML 会内嵌所选的水彩稿、可能含有的图像元数据、作品参数和自定义 JS。分享前核对版权与隐私。
