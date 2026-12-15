# 教程：给 GitHub 个人主页、组织主页和单个仓库加上动画统计

[English](../en/tutorial.md) | **中文** · 返回 [README](../../README.zh-CN.md)

这份教程把 [github.com/HowardZlh](https://github.com/HowardZlh)、[github.com/FailRouter](https://github.com/FailRouter) 和它们链接的几个仓库的配置拆开讲一遍。

几个部分互不依赖，需要哪个看哪个。每部分大约 10 分钟，大半是在等第一次运行跑完。

**目录**：[哪张图放哪里](#哪张图放哪里) · [个人主页](#一个人主页-readme) · [组织主页](#二组织主页) · [单个仓库](#三单个仓库) · [文案怎么写才有人看](#四readme-文案怎么写才有人看搜得到) · [排错](#排错)

## 哪张图放哪里

| 位置 | 图 | 数字 | 项目表 | 最近动态 |
|:--|:--|:--|:--|:--|
| 个人主页（`login/login`） | `art/snake.svg`（`source: user`）+ github-profile-3d-contrib | 读 `art/stats.json` 的 shields 徽章 | `repos:` 列表 | `users:login` |
| 组织主页（`org/.github`） | `activity.svg`（`source: org`，`window: auto`） | — | `org:` | `orgs:org` |
| 单个仓库 | `activity.svg`（`source: repo`，`window: auto`） | 顶部放 `last commit`、`release` 徽章 | — | — |

**一页只放一张图。**热力图、贪吃蛇、3D 柱状图画的是同一份每日数字，三张都放，读者就得把同一份数据滚过三遍；个人主页 README 下面 GitHub 还会再画一张热力图。Action 仍然三张都生成，挑一张用。

**会被读成短板的数字别放。**访客数 3、「0 followers」、最长连续 1 天、53 周格子里只有 4 格绿，传达给访客的意思都和你想的相反。`window: auto` 和 `activity.svg` 就是为这个准备的；访客计数等数字拿得出手了再加。

除了访客计数，所有图都在你自己的 Actions 里生成、存在你自己的仓库里。访客计数是第三方托管服务，数的是图片被加载了几次，不是来了几个人。

换用别的计数服务前，先在 github.com 上确认它真能显示。README 里的图片都经过 GitHub 的 camo 代理，有些服务在浏览器里直接打开正常，经过 camo 却返回 `404 Cannot proxy the given URL`（2026 年 10 月的 komarev.com 就是这样）。在页面上复制图片地址，用 `curl` 看一下状态码。

## 一、个人主页 README

GitHub 的规则：只要有一个**公开**仓库和你的用户名同名，它的 README 就会显示在你的个人主页上。

```sh
gh repo create YOUR_LOGIN/YOUR_LOGIN --public --description "Profile README"
```

`README.md` 第一行写 H1，说清你是谁、在做什么，用别人会搜的词。个人主页的 `<title>` 只有「YOUR_LOGIN (名字) · GitHub」，搜索引擎能从页面上读到你做什么的地方，就是这个 H1 和第一段。

```md
# Howard: open-source 3D space visualisation and Cloudflare tooling
```

接着放图。图片一律包在 `<picture>` 里，深色模式的访客才会拿到深色版；`alt` 一律写清图里是什么：

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/YOUR_LOGIN/YOUR_LOGIN/output/art/snake-dark.svg">
  <img alt="贪吃蛇吃掉 YOUR_LOGIN 的 GitHub 贡献图" src="https://raw.githubusercontent.com/YOUR_LOGIN/YOUR_LOGIN/output/art/snake.svg">
</picture>
```

3D 日历在 `output/3d/profile-night-rainbow.svg`（深色）和 `output/3d/profile-green-animate.svg`（浅色）。下面再放三个徽章，数字从 `output/art/stats.json` 读，会自己更新：

```md
![Busiest day](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FYOUR_LOGIN%2FYOUR_LOGIN%2Foutput%2Fart%2Fstats.json&label=busiest%20day&query=%24.busiest.count&suffix=%20contributions&color=4d9fff)
![Longest streak](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FYOUR_LOGIN%2FYOUR_LOGIN%2Foutput%2Fart%2Fstats.json&label=longest%20streak&query=%24.longest&suffix=%20days&color=4d9fff)
![Active days](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FYOUR_LOGIN%2FYOUR_LOGIN%2Foutput%2Fart%2Fstats.json&label=active%20days&query=%24.activeDays&suffix=%20of%20the%20last%20year&color=4d9fff)
```

**主要工作在私有仓库或公司仓库里？**Action 读到的贡献日历，就是陌生人看到的那份。先在个人主页的 *Contribution settings* 里勾选 *Private contributions*，否则图里只有公开提交。勾选后私有贡献会计入数量，但不会显示仓库名。

示例没有用 Platane/snk：它按颜色一层一层地吃，提交多的一年一圈要 85 秒左右，最深的格子最后才吃到。也没有用 lowlighter/metrics 卡片：它只统计公开数据，会在 2,400 次贡献的日历旁边写出「219 commits」「0 followers」，而且 3D 图里已经有语言环形图。

然后放两块由 Action 维护的区域。标记之间的内容每次运行都会被替换，标记外面的一个字都不动：

```md
## Projects
<!-- SHOWCASE:REPOS:START -->
<!-- SHOWCASE:REPOS:END -->

## Recent activity
<!-- SHOWCASE:ACTIVITY:START -->
<!-- SHOWCASE:ACTIVITY:END -->
```

复制 [`examples/profile/.github/workflows/profile-showcase.yml`](../../examples/profile/.github/workflows/profile-showcase.yml)，把 `repos:` 那行换成你自己的项目，推上去，手动跑一次：

```sh
gh workflow run profile-showcase.yml --repo YOUR_LOGIN/YOUR_LOGIN
gh run watch --repo YOUR_LOGIN/YOUR_LOGIN
```

手边没有 `gh`？打开 Actions 页，左侧选这个 workflow，右侧在 `main` 上点 **Run workflow**：

<img alt="仓库的 Actions 页，选中一个 workflow，Run workflow 下拉框已展开，分支为 main" src="../images/run-workflow.png" width="720">

跑绿之后会多出一个 `output` 分支，README 里的图就能加载了。这个分支永远只有一次机器人提交，每次运行整体替换：

<img alt="output 分支：一次机器人提交，含 activity、heatmap、skyline、snake 的浅色 / 深色 SVG 和 stats.json" src="../images/output-branch.png" width="720">

raw.githubusercontent.com 有大约 5 分钟的缓存，刚跑完看到旧图属于正常现象。下面是未登录时看到的 [github.com/HowardZlh](https://github.com/HowardZlh)：

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/profile-dark.png">
  <img alt="HowardZlh 的个人主页 README：贪吃蛇吃掉 1,208 次贡献、3D 贡献日历、最忙一天 / 最长连续 / 活跃天数三个徽章" src="../images/profile.png" width="720">
</picture>

## 二、组织主页

组织主页的 README 放在组织名下、名为 `.github` 的**公开**仓库里，路径是 `profile/README.md`。

```sh
gh repo create YOUR_ORG/.github --public --description "Organization profile"
```

复制 [`examples/org/.github/workflows/org-showcase.yml`](../../examples/org/.github/workflows/org-showcase.yml)。`source: org` 会对每个公开、非 fork、未归档的仓库请求 `stats/commit_activity`，再把结果加起来。GitHub 的统计是懒计算的，第一次请求会返回 `202 Accepted`。Action 会退避重试大约两分钟，所以大组织第一次跑得慢，但能跑完。

这里用 `window: auto`：新组织的一年大半是空的，格子会从组织的第一次提交开始画。README 里放 `output/activity.svg`，组织活跃不满 10 天时它只是一行文字摘要。

`org:` 会把全部公开仓库放进项目表。组织的动态列表里还会出现「⭐ 某人 starred 某仓库」「🍴 某人 forked 某仓库」。访客一眼就能看到已经有别人在用，个人主页给不出这种信号。

私有仓库和私有贡献不会出现，整套配置根本不读它们。

[github.com/FailRouter](https://github.com/FailRouter) 目前只有 4 个活跃日，所以 `activity.svg` 还是一行摘要：

<img alt="FailRouter 组织主页：带 Star 按钮的项目表、一行提交摘要 24 commits since 2026-08-16、最近动态列表" src="../images/org-profile.png" width="720">

## 三、单个仓库

个人主页那两个贪吃蛇、3D Action 画不了仓库，因为贡献日历只属于个人账号。本 Action 改读 `git log` 里的提交日期：

```yaml
- uses: actions/checkout@v5
  with:
    fetch-depth: 0 # 不加这一行，git log 只能看到一个提交
- uses: HowardZlh/github-action-shares@v1
  with:
    source: repo
    git-path: .
    window: auto # 从第一次提交开始，至少 8 周宽
    out-dir: dist
```

README 里引用 `activity.svg`，不要直接引用 `snake.svg`：

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/OWNER/REPO/output/activity-dark.svg">
  <img alt="OWNER/REPO 从第一次提交以来的提交记录" src="https://raw.githubusercontent.com/OWNER/REPO/output/activity.svg">
</picture>
```

仓库活跃不满 10 天（`min-days`）时，`activity.svg` 是一行文字，比如「24 commits since 2026-08-16 · 4 active days · last commit 2026-10-09」；满了以后自动变成贪吃蛇。README 不用改，切换时也不会往默认分支提交任何东西。

[stellar-odyssey](https://github.com/HowardZlh/stellar-odyssey#-project-activity) 已经过了这条线。它的第一次提交在 2026-07-19，格子只有 12 周宽：

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/repo-activity-dark.png">
  <img alt="stellar-odyssey README 的 Project Activity 一节：304 commits since 2026-07-19，贪吃蛇在 12 周宽的格子里移动" src="../images/repo-activity.png" width="720">
</picture>

完整工作流见 [`examples/repo/.github/workflows/readme-showcase.yml`](../../examples/repo/.github/workflows/readme-showcase.yml)。图推到 `output` 分支，从不向 `main` 提交。如果你的项目合并到 `main` 就会部署上线，这一点很要紧：每晚刷新一次图，不该把生产流水线也跑一遍。

图要放在 README 首屏以下。访客头几秒就在判断这个项目能不能解决他的问题，首屏该留给一句话简介、产品截图和安装命令，贪吃蛇往后排。放在 Contributing 附近一个「项目活跃度」小节里就很合适，告诉读者这个项目还活着。那里放一张图就够。「还有没有人维护」这个问题，顶部的 `last commit` 和 `release` 徽章回答得更快：

```md
[![Last commit](https://img.shields.io/github/last-commit/OWNER/REPO)](https://github.com/OWNER/REPO/commits)
[![Release](https://img.shields.io/github/v/release/OWNER/REPO)](https://github.com/OWNER/REPO/releases)
```

## 四、README 文案怎么写才有人看、搜得到

图负责把人吸引进来，点不点 Star 要看图周围的字。

**首屏按这个顺序：**它是什么（H1，用别人会搜的说法）→ 它真能用（在线地址、截图、一个数字）→ 现在能做的一件事（安装命令、一键部署按钮、在线试用）。徽章放在证据后面，不要压在证据前面。

**H1 和第一段。**搜索结果里展示的是仓库 About 里的描述，再加 README 开头。两处都放上搜索词：「Cloudflare usage spike alerts」比「我写的一个小工具」好搜得多。

**仓库 About。**描述、网站、Topics 三项填满：`gh repo edit --description ... --homepage ... --add-topic ...`。Topics 会让仓库出现在 github.com/topics/cloudflare-workers 这类聚合页上。

**社交预览图。**Settings → Social preview，尺寸 1280×640。分享到 X、Slack、Discord、微信时显示的就是它；不传的话，GitHub 会拿你的头像凑数。

**每张图都写 alt**，写图里实际有什么，带上真实名字：「贪吃蛇吃掉 stellar-odyssey 的提交记录」，而不是「snake」。读屏软件会念它，图片搜索也会收录它。

**徽章不超过 5 个。**每个都应该回答访客心里的一个问题：能不能构建通过、什么许可证、还有没有人维护。「Made with love」回答不了任何问题。

**只请求一次 Star，放在结尾，**给一个具体的理由。第一行就摆个 Star 按钮像在讨要；读者拿到了有用的东西之后再提一句，才是正当的请求。

**星数少的时候别放 star-history 曲线。**一条停在 3 颗星的平线只会帮倒忙。实时的 Star 徽章能起同样的作用，又不会把数字放大给人看。

**照顾「减少动态效果」。**这里生成的 SVG 在 `prefers-reduced-motion` 下会停止动画。你自己加 GIF 的话，尽量短，一屏之内最多一张会动的图。

## 换一条蛇

蛇默认是幽灵（`ghost`）。内置 12 个侧视形象，`daily` 按天轮换，按格子最后一天取模——同一天重跑，出来的还是同一个形象：

```yaml
- uses: HowardZlh/github-action-shares@v1
  with:
    snake: daily            # dragon、caterpillar、robot、dino、ghost、centipede、
                            # shrimp、locomotive、rocket、beetle、tank、snail
```

也可以钉死一个形象、给它换色，或者只换头部：

```yaml
- uses: HowardZlh/github-action-shares@v1
  with:
    snake: tank
    snake-color: '#0969da'        # 浅色 SVG
    snake-color-dark: '#58a6ff'   # 深色 SVG
    snake-head: '<circle r="5" fill="#0969da"/><circle cx="2" cy="-1" r="1.6" fill="#fff"/>'
```

`snake-head` 画在以 `(0,0)` 为中心、朝 `+x`、腹部在下的局部坐标里，约 15×11，转向和镜像由框架处理。只允许 `rect`、`circle`、`ellipse`、`path`、`polygon`、`g`——出现脚本、事件属性、`href` 或 `url()` 会直接报错退出，不会被悄悄丢掉。后面的身体段仍然来自 `snake`。`classic` 是原来的俯视方块，留给老配置。

1 倍尺寸下眼睛和触须基本看不见，起作用的是轮廓和配色。有些头部会伸出格子几像素（火车头的烟囱、虾的触须），压到相邻格子——这是有意的，被吃的那格本来就在头下面。

## 排错

| 现象 | 原因 | 处理 |
|:--|:--|:--|
| README 里图片裂开 | `output` 分支还不存在 | 到 Actions 页手动跑一次 |
| 图是昨天的 | raw.githubusercontent.com 缓存约 5 分钟，浏览器可能缓存更久 | 强制刷新，或稍等 |
| 报 `commit_activity ... still computing` | GitHub 还没算完某个仓库的统计 | 重跑一次，第二次命中缓存 |
| 热力图只有今天一格 | checkout 没加 `fetch-depth: 0` | 加上 |
| 推送 `output` 报 403 | 工作流令牌只读 | 写上 `permissions: contents: write`，并在 Settings → Actions → Workflow permissions 选 Read and write |
| 定时任务不跑了 | 公开仓库 60 天没有活动，GitHub 会暂停定时任务 | Actions 页找到该工作流，点 Enable |
| 图里大半是空格子 | 新仓库或新组织被画成了 53 周 | 用 `window: auto`，README 改引用 `activity.svg` |
| `activity.svg` 是一行字，不是图 | 窗口内活跃天数不到 `min-days`（10） | 正常，满了会自动变成贪吃蛇 |
| 个人主页的图里没有工作提交 | 私有贡献对陌生人隐藏，Action 看到的就是陌生人那份 | 个人主页 → Contribution settings → Private contributions |
| 动态列表为空 | 只统计最近 90 天的公开事件 | 账号最近不活跃时属正常 |

遇到别的问题，带上运行链接 [提个 issue](https://github.com/HowardZlh/github-action-shares/issues)。
