# 把微信长文，重新排成一本可以读完的书

> 这是一篇可以直接发布到微信公众号、少数派、掘金、知乎或 V2EX 的 AcayRead 推广稿。文中下载链接、截图和功能说明对应 AcayRead `1.2.0`。

## 网页不是排好了，才适合阅读

很多网页其实已经写得很好，只是不适合阅读。

微信公众号文章左右留白不稳定，图片忽大忽小；新闻网站把正文夹在导航、广告、相关推荐和二维码之间；技术文章有标题、代码、图表和参考文献，但原始页面没有一套完整的阅读节奏。

问题不只是“页面太乱”，而是页面在设计时优先考虑点击和停留，不考虑一个人安静读完一篇长文。

AcayRead 镜月阅读想做的事情很直接：保留原文内容，只重新安排阅读方式。

## AcayRead 是什么

AcayRead 是一个开源浏览器阅读模式扩展。打开文章后，它会提取正文、标题、作者、时间、图片和参考信息，去掉广告、导航、侧栏、底部互动和推荐卡片，再按适合中文的字号、行距、段距和图片宽度重新排版。

它不是新的内容平台，也不要求注册账号。阅读、设置、图片处理和导出都在本地完成。

![AcayRead 双栏阅读界面](install-guide/03-reader-book-annotated.png)

## 三个真正有用的能力

### 1. 为中文长文设计，而不是只做英文 Reader Mode

AcayRead 对微信公众号文章做了专门适配：识别标题、作者、公众号、发布时间、IP 属地、正文和懒加载图片。普通网页则使用通用正文提取和净化算法。

阅读器会重新处理：

- 标题层级和段落节奏；
- 图片最大宽度、圆角、阴影和亮度；
- 首行缩进、两端对齐、字体和页宽；
- 参考文献、图片题注和表格。

### 2. 单栏、双栏、论文三种版式

单栏适合快速浏览；双栏版式把标题、摘要、正文和附录放在左侧，右侧固定显示标题、目录和阅读进度；论文版式则按照中文科技期刊常见编排方式整理题名、作者、摘要、关键词、正文层级、图题、三线表和参考文献。

同一套内容，可以按不同阅读任务切换版式。需要做笔记或写材料时，论文版式尤其有用。

### 3. 站点记忆、自动阅读和可控 AI

你可以为单个网站记住默认版式和排版。开启自动进入后，已授权网站的文章加载完成会直接进入阅读模式。

AI 目录是可选能力：用户自己配置 OpenAI 兼容接口，AcayRead 只在用户主动开启时读取正文并生成小节导航。API Key 只保存在本机，失败时自动回退本地目录。

## 一个更像书的阅读器

AcayRead 的设置面板不把所有功能塞在页面顶部。字号、背景、主题、页宽、图片和导出被收进右侧固定面板，可以折叠，也可以固定展开。

主题 Studio 支持导入 JSON 和受控 CSS，想把阅读器调成纸白、米黄、护眼绿、深色，或者做成自己的编辑出版物风格，都可以。

![阅读设置与站点记忆](install-guide/02-reader-controls-annotated.png)

## 适合哪些人

- 经常读微信公众号、新闻、深度报道和博客的人；
- 需要读论文、行业报告、技术长文并整理材料的人；
- 喜欢干净排版、可调字号和图片宽度的人；
- 想把网页内容导出为 Markdown、HTML 或 PDF 的人；
- 在意隐私，希望阅读器不上传正文、不绑定账号的人；
- 喜欢折腾主题、CSS 和阅读器界面的开发者。

## 和其他开源阅读器相比

开源阅读器已经有很好的探索：

| 项目 | 更擅长的方向 | AcayRead 的差异 |
| --- | --- | --- |
| [SimpRead](https://github.com/Kenshin/simpread) | 站点适配、稍后读、标注、生产力集成 | 更轻，专注微信和中文长文排版 |
| [Circle](https://github.com/hewenguang/circle) | 轻量网页净化、隐私友好 | 增加双栏、论文版式、目录和站点记忆 |
| [InkPage](https://github.com/wyh0626/inkpage) | 墨水屏、分页阅读、离线阅读 | 增加图片统一排版、AI 目录和界面定制 |
| [Unclutter](https://github.com/lindylearn/unclutter) | 网页转干净文章、文章库 | 增加中文微信适配和可打印论文版式 |
| [Reader Mode](https://github.com/rNeomy/reader-mode) | 简单、轻量、快速 | 增加完整设置、站点记忆、导出和主题 |

这不是要取代所有阅读器，而是补上一个具体缺口：**中文网页内容的“读后版式”**。

## 五分钟完成安装测试

1. 打开 [GitHub Releases](https://github.com/mcxen/acayread/releases/latest)。
2. 下载 `acayread-1.2.0.zip`，解压。
3. 打开 `chrome://extensions/`，开启开发者模式。
4. 点击“加载未打包的扩展程序”，选择包含 `manifest.json` 的目录。
5. 打开微信文章或普通网页，点击工具栏月亮图标，或按 `Alt + R`。

GitHub 下载慢时，可以使用 `tvv.tw` 镜像：

[tvv.tw 镜像下载 acayread-1.2.0.zip](https://tvv.tw/https://github.com/mcxen/acayread/releases/download/v1.2.0/acayread-1.2.0.zip)

详细截图和常见问题见 [安装指南](INSTALL-GUIDE.md)。

## 开源，但不把复杂度推给用户

AcayRead 使用 **AGPL-3.0-only** 开源。用户可以下载、修改、二次分发和本地测试；通过网络服务提供衍生版本时，需要提供对应源代码。

项目地址：[github.com/mcxen/acayread](https://github.com/mcxen/acayread)

目前的隐私边界也很简单：

- 默认没有账号、没有统计、没有远程代码；
- 页面内容只在浏览器本地处理；
- 站点记忆和阅读设置保存在本地；
- AI 目录只有用户主动配置并开启后，才会请求用户自己填写的 API 地址。

## 推广路线建议

### GitHub 入口

- README 顶部放 Release、AGPL、测试、Chrome/Firefox 状态和 tvv.tw 镜像 Badge；
- Release 页面提供可直接加载的 `acayread-1.2.0.zip`、Firefox XPI 和 SHA256；
- 增加 `browser-extension`、`reader-mode`、`chrome-extension`、`firefox-addon`、`readability`、`chinese` 等 Topics；
- 用 `good first issue` 和站点适配 issue 邀请社区贡献。

### 中文社区内容

- 少数派：从“网页排版和阅读节奏”切入；
- 掘金：重点写浏览器扩展、Readability、Shadow DOM、MV3、站点适配；
- V2EX：用“分享创造”形式展示一键净化、微信适配和本地优先；
- 知乎：写“如何把公众号文章变成适合阅读和整理的版式”；
- 微信公众号：发布这篇推广稿，并附下载按钮和安装指南。

### 产品传播素材

- 5 秒 GIF：打开微信文章，一键从原页面切到双栏阅读；
- 3 张截图：原页面、双栏阅读、论文版式；
- 1 张设置图：站点记忆、主题 Studio、图片批量调整；
- 1 个对比表：SimpRead、Circle、InkPage、AcayRead；
- 1 个隐私声明：无账号、无统计、无远程代码、可选 AI 接口。

### 接下来的社区路线

1. 收集更多真实网站适配样例，优先处理知乎、少数派、Substack、Medium、InfoQ；
2. 增加网页批注、阅读位置记忆、离线文章库；
3. 增加 EPUB/PDF 导出和打印模板；
4. 提供英文 README 与英文推广稿，面向 GitHub Trending、Hacker News、Reddit；
5. 发布 Firefox、Edge、360 和 Opera 的正式版本，扩大安装入口。

## 结语

网页阅读器不应该只是“把内容放大”，而是应该帮助人把注意力放回文字、图片和论证本身。

AcayRead 镜月阅读把净化、排版、目录、图片和导出收进一个可检查、可修改、可本地运行的开源扩展里。现在就可以下载，打开一篇长文，看看它是否比原页面更适合读完。

[下载 AcayRead 1.2.0](https://github.com/mcxen/acayread/releases/download/v1.2.0/acayread-1.2.0.zip) · [查看源码](https://github.com/mcxen/acayread) · [安装指南](INSTALL-GUIDE.md)
