# Firefox AMO 上架资料

## 包

- `dist/acayread-1.2.2-firefox.xpi`
- `web-ext lint`：0 errors，0 notices，0 warnings
- Firefox 最低版本：142
- Add-on ID：`acayread@mcxen.github.io`
- 源码包：`acayread-1.2.2-source.zip`（构建步骤：`npm ci && npm run build:firefox`）

## 名称与简介

**名称**：英文 `AcayRead`，中文 `镜月阅读`

**摘要**：把微信文章和网页变成干净、舒适的阅读版式：主题、字体、双栏目录、图片统一排版与本地导出。

## 详细说明

镜月阅读（AcayRead）是一个为中文长阅读而做的 Firefox 阅读模式扩展。它把网页正文提取出来，去掉广告、二维码、导航和无关浮层，再用你喜欢的字号、行距、页宽和图片宽度重新排版。

- 微信公众号文章深度适配
- 单栏、双栏书籍、论文三种版式
- 四种主题、右侧固定设置面板
- 图片统一宽度、增强、灯箱与批量下载
- Markdown / HTML / PDF 导出
- Theme Studio：AI 生成或手动编辑主题 JSON + 受控 CSS
- 可选 AI 目录：用户自己的 OpenAI 兼容接口，失败自动回退本地目录

默认不收集、不出售、不共享个人数据；只有用户主动启用 AI 目录并配置接口时，标题、摘要和正文段落才会发送到用户指定的 API。

## 分类

生产力 / Productivity

## 语言

中文（简体）

## 链接

- 主页：https://github.com/mcxen/acayread
- 支持：https://github.com/mcxen/acayread/issues
- 隐私政策：https://b.xpai.uk/acayread/privacy.html

## 数据收集声明

- 必需：无
- 可选：网站内容（仅 AI 目录，由用户主动开启并指定接口；不经过开发者服务器）

## 审核测试说明

无需登录。安装后打开任意微信公众号文章，点击工具栏月亮图标或按 Alt+R；也可以打开普通新闻/博客页面测试通用提取。顶部 Aa 可切换单栏/双栏/论文、主题、字号与图片设置。AI 目录默认关闭，不配置接口不影响任何本地功能。

## 提交步骤

1. 登录 https://addons.mozilla.org/developers/
2. 选择“提交新附加组件”
3. 上传 `acayread-1.2.2-firefox.xpi`
4. 选择“在 AMO 上发布”
5. 填写名称、摘要、详细说明、分类、语言、隐私政策
6. 确认数据收集：必需无，可选网站内容
7. 提交审核

## 当前状态

`1.2.2` 已通过 AMO 自动验证并提交，当前状态“等待审核”。AMO 产品页英文名称为 `AcayRead`，中文名称为 `镜月阅读`。产品页：
https://addons.mozilla.org/zh-CN/firefox/addon/acayread-镜月阅读/

`1.2.2` 版本 ID：`6857239`，文件 ID：`5401273`，状态“等待审核”，源码包已上传到版本详情。当前 Listed Version 为 `1.2.1`，Next Listed Version 为 `1.2.2`。5 张截图已上传到产品页。
