# AcayRead / 镜月阅读

[![Release](https://img.shields.io/github/v/release/mcxen/acayread?include_prereleases&label=release)](https://github.com/mcxen/acayread/releases/latest)
[![AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-24%20pass-brightgreen.svg)](tests)
[![Chrome](https://img.shields.io/badge/Chrome-审核中-orange.svg)](https://chromewebstore.google.com/)
[![Firefox AMO](https://img.shields.io/badge/Firefox-AMO%201.2.1%20已通过-brightgreen.svg)](https://addons.mozilla.org/zh-CN/firefox/addon/acayread-%E9%95%9C%E6%9C%88%E9%98%85%E8%AF%BB/)
[![tvv.tw Mirror](https://img.shields.io/badge/tvv.tw-镜像下载-2f80ed.svg)](https://tvv.tw/https://github.com/mcxen/acayread/releases/download/v1.2.2/acayread-1.2.2.zip)

**快速下载**

[![Download GitHub Release](https://img.shields.io/badge/Download-GitHub%20Release-1f6feb?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mcxen/acayread/releases/download/v1.2.2/acayread-1.2.2.zip)
[![Download Firefox XPI](https://img.shields.io/badge/Download-Firefox%20XPI-ff7139?style=for-the-badge&logo=firefox&logoColor=white)](https://github.com/mcxen/acayread/releases/download/v1.2.2/acayread-1.2.2-firefox.xpi)
[![Download tvv.tw Mirror](https://img.shields.io/badge/Download-tvv.tw%20Mirror-2f80ed?style=for-the-badge&logo=googlechrome&logoColor=white)](https://tvv.tw/https://github.com/mcxen/acayread/releases/download/v1.2.2/acayread-1.2.2.zip)
[![Download Source ZIP](https://img.shields.io/badge/Download-Source%20ZIP-24292f?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mcxen/acayread/archive/refs/heads/main.zip)

把网页读成一本书。一个专注于中文长阅读的 Chrome 扩展：提取正文、净化页面、统一图片，并提供可调宽度的单栏 / 双栏书籍版式。

优先深度适配微信公众号文章（`mp.weixin.qq.com`），同时用通用正文识别算法支持新闻、博客与文档页面。

![镜月阅读双栏版式](store/screenshots/01-reader-book.png)

## 功能

- **正文提取与净化**：移除广告、导航、二维码、底部互动、相关推荐和无关浮层。
- **微信文章深度适配**：识别标题、公众号、作者、发布时间、IP 属地与 `#js_content` 正文，处理 `data-src` 懒加载图片。
- **双栏书籍版式**：左侧为标题、摘要、正文与附录，右侧为粘性标题 / 目录导航和阅读进度；一键切回单栏。
- **点击即换版式**：顶栏按钮循环切换单栏 / 双栏 / 论文，右侧面板的版式按钮点击后立即生效并记住选择。
- **论文版式**：按中文科技期刊常见编排规则重排题名、作者、摘要、关键词、正文层级、图题、三线表与参考文献；论文示例见 `src/paper-preview.html`。
- **站点记忆与自动阅读**：按域名记住版式与排版；授权站点访问后，文章加载完成即自动进入阅读模式。
- **可调阅读宽度**：字号、行高、页宽、段距、字距、首行缩进、两端对齐均可调。
- **四种主题**：纸白、米黄、护眼绿、深色。
- **图片统一排版**：统一最大宽度、最大高度、圆角、阴影；批量调整亮度、对比度和增强预设；点击进入灯箱，可缩放、切换、单张下载或批量下载全文图片。
- **文章导航**：有语义标题时生成目录；没有标题时自动识别编号 / 加粗小节；微信叙事文则提供“开头 / 正文 / 附录”快速定位。
- **AI 目录（可选）**：配置自己的 OpenAI 兼容接口，自动读取正文生成小节导航；失败时自动回退本地目录。
- **界面定制**：Theme Studio 支持导入 / 导出主题 JSON 与受控 CSS，内置 AI 提示词与完整示例预览。
- **右侧固定面板**：字号、背景主题、版式与图片设置收进右侧面板，可固定展开，正文自动让位。
- **导出**：复制 Markdown、下载 Markdown、下载独立 HTML、打印 / 存为 PDF、复制原文链接。
- **本地优先**：无账号、无统计、无远程代码；默认不上传任何内容，AI 目录仅在用户主动配置并开启后请求其指定接口。

## 截图

| 双栏阅读 | 阅读设置 |
| --- | --- |
| ![](store/screenshots/01-reader-book.png) | ![](store/screenshots/02-reader-settings.png) |

| 深色主题 | 图片灯箱 |
| --- | --- |
| ![](store/screenshots/03-reader-dark.png) | ![](store/screenshots/04-reader-lightbox.png) |

![论文版式](store/screenshots/05-paper.png)

## 安装

### GitHub 压缩包（推荐测试）

1. 打开 [GitHub Releases](https://github.com/mcxen/acayread/releases/latest)。
2. 下载 `acayread-<version>.zip` 并解压。
3. 打开 `chrome://extensions`，开启“开发者模式”，选择“加载未打包的扩展程序”。
4. 选择解压后的 `acayread` 目录，打开文章页即可测试。

完整图文步骤与标注截图见 [安装指南](docs/INSTALL-GUIDE.md)。

### Chrome 应用商店

版本 `1.0.0` 已于 2026-12-09 提交审核，审核通过后自动发布。`1.2.2` 的 GitHub Release 已发布（性能与渲染优化、设置页 Shadow DOM 实时预览、Firefox 站点记忆/多页打印/Blob 导出与零警告适配），Chrome 商店版本待 `1.0.0` 审核结束后再提交。

商品 ID：`eackflcfjpajmjbcmhjgeohoccemjgfn`

### 本地加载（开发版）

1. 打开 `chrome://extensions`。
2. 开启右上角“开发者模式”。
3. 点击“加载已解压的扩展程序”，选择本仓库根目录。
4. 打开任意文章页，点击工具栏中的月亮图标，或按 `Alt + R`。

> 发布到 Chrome 应用商店的压缩包由 `npm run build` 生成，位于 `dist/acayread-<version>.zip`。

## 使用

- 点击工具栏图标，在弹出面板中进入阅读模式。
- 快捷键 `Alt + R` 进入 / 退出。
- 在页面空白处右键，选择“用镜月阅读阅读此页”。
- 阅读器内：`Esc` 退出，`T` 换主题，`+ / −` 调字号，`[` 打开目录。

## 支持范围

| 站点 | 支持方式 |
| --- | --- |
| 微信公众号 `mp.weixin.qq.com` | 专用适配器：标题、作者、公众号、时间、正文、懒加载图片 |
| 新闻 / 博客 / 文档 | 通用正文评分与净化算法 |
| 本地 HTML | 需在扩展详情中开启“允许访问文件网址” |
| `chrome://`、扩展商店等 | 浏览器禁止注入，弹出面板会提示 |

## 技术架构

- **Manifest V3**：使用 `activeTab` 按需读取当前页；只有用户配置 AI 接口时，才请求对应的可选域名权限。
- **按需注入**：`chrome.scripting.executeScript` 注入 `prefs.js`、`theme.js`、`ai.js`、`extract.js`、`reader.js`，不常驻任何网页。
- **Shadow DOM**：阅读器 UI 与页面样式完全隔离，构造式样式表规避页面 CSP。
- **提取器**：参考 Mozilla Readability、Postlight Parser、Trafilatura 的公开思路，使用标签权重、正负 class/id、链接密度、祖先评分、兄弟节点合并与条件清理。
- **图片管线**：解析 `data-src` / `srcset` / `<picture>`，过滤追踪像素，统一到阅读宽度，CSS 滤镜批量增强，灯箱本地查看。
- **AI 目录**：后台 Service Worker 发起请求，正文块带索引发送，返回的小节按索引映射回 DOM；密钥只存本机。
- **导出**：本地生成 Markdown / 独立 HTML，`chrome.downloads` 保存；不经过服务器。

### 目录结构

```
manifest.json
src/
  background.js          # 注入、快捷键、右键菜单、下载
  shared/prefs.js        # 默认值、主题、字体与偏好归一化
  content/extract.js     # 微信适配器、通用提取、净化、Markdown
  content/reader.js      # Shadow DOM 阅读器、双栏、设置、灯箱、导出
  popup.html/css/js      # 工具栏弹出面板
  options.html/css/js    # 完整设置页与实时预览
assets/icons/            # 16 / 32 / 48 / 128 图标
store/                   # 上架文案、截图、宣传图
docs/                    # GitHub Pages 隐私政策与落地页
tests/                   # 提取器单元测试与微信文章 fixture
scripts/                 # 图标、打包、E2E、截图脚本
```

## 开发

```bash
npm install
npm run icons     # 生成图标
npm test          # 提取 / 净化 / Markdown 单元测试
npm run e2e       # 真实 Chrome 打开微信文章，验证阅读器并截图
npm run build     # 生成商店 ZIP
node scripts/shots.mjs          # 生成弹出面板、设置页、宣传图
node scripts/extension-check.mjs # 加载扩展，检查 Service Worker 与命令注册
```

E2E 与截图脚本默认使用 Chrome for Testing（官方 Chrome 137+ 已禁用 `--load-extension`）：

```bash
npx @puppeteer/browsers install chrome@stable
```

## 隐私

镜月阅读不收集、不出售任何用户数据。默认情况下页面内容只在当前标签页内处理，阅读偏好通过 `chrome.storage.sync` 保存。只有你主动启用 AI 目录并配置接口后，标题、摘要和正文段落才会发送到你指定的 API；API Key 仅保存在本机 `chrome.storage.local`。

完整政策：[PRIVACY.md](PRIVACY.md) · 在线版：<https://b.xpai.uk/acayread/privacy.html>

## 上架资料

- [商店文案（中文）](store/listing-zh-CN.md)
- [权限说明](store/permissions.md)
- [提交清单与审核备注](store/SUBMISSION.md)
- [Firefox AMO 上架资料](store/FIREFOX.md)
- [跨平台上架状态](store/PLATFORMS.md)
- [设计规则](DESIGN.md)
- [论文版式规范与实现](docs/PAPER-STYLE.md)
- [中文推广文章与社区路线](docs/PROMOTION.md)

## Roadmap

- 更多站点适配器（知乎、少数派、Substack、Medium）
- 阅读位置记忆与跨设备续读
- 更多 AI 辅助（摘要、术语解释），保持本地开关与明确授权
- 选中文字高亮 / 笔记（本地）

## License

GNU Affero General Public License v3.0 only（AGPL-3.0-only）。完整条款见 [`LICENSE`](LICENSE)。

网络服务分发或提供本项目衍生功能时，请按 AGPL-3.0 提供对应源代码。
