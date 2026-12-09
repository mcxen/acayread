# 镜月阅读（AcayRead）隐私政策

生效日期：2026-12-09  
适用产品：AcayRead 镜月阅读 Chrome 扩展（以下简称“本扩展”）

## 1. 我们收集什么

**本扩展不收集、不出售、不共享任何个人数据。默认不上传任何网页内容。**

具体而言：

- 不要求注册账号，不收集姓名、邮箱、电话、地址或支付信息。
- 不收集浏览历史、搜索记录、剪贴板、键盘输入或位置数据。
- 不包含统计 SDK、广告 SDK、远程日志、崩溃上报或用户画像。
- 默认不将网页正文、图片、导出文件或阅读偏好发送到任何服务器。
- 只有你主动开启“AI 目录”并配置接口后，才会将生成目录所需的标题、摘要和正文段落发送到**你指定的 API 地址**；详见第 2.1 节。

## 2. 页面内容如何处理

当你主动点击扩展图标、使用右键菜单或按下快捷键时，本扩展会临时读取当前标签页的 DOM，用于：

1. 识别文章标题、作者、发布时间与正文；
2. 移除广告、导航、二维码等无关内容；
3. 在本地重新排版并渲染阅读器；
4. 在你要求导出时，于本地生成 Markdown / HTML 文件。

页面内容仅存在于当前标签页的内存中。关闭阅读器或刷新页面后即被清除。

**本扩展不会在后台持续读取网页，也不会读取你未主动操作的标签页。** 这通过 Chrome 的 `activeTab` 权限实现：只有你明确触发扩展时，当前标签页的访问权才临时授予扩展。

### 2.1 可选的 AI 目录

AI 目录默认关闭。只有同时满足以下条件时，扩展才会发起外部请求：

1. 你在设置页主动开启“启用 AI 目录”；
2. 你填写并保存了一个 OpenAI 兼容的 API 地址；
3. 你点击“AI 生成目录”，或开启了“打开文章后自动生成”。

请求内容仅包括：文章标题、可选的页面摘要、正文段落列表（默认最多约 12,000 字符），以及用于生成目录的指令。请求会直接发送到你配置的 API 地址；该地址由你选择，不由 AcayRead 运营。对应服务的隐私政策与数据保留规则适用于该请求。

API Key 保存在本机 `chrome.storage.local`，只用于向你填写的 API 地址发起请求。我们不会把 API Key 发送到任何 AcayRead 服务器。

## 3. 保存了哪些数据

本扩展使用 `chrome.storage.sync` 保存你的阅读偏好，例如：

- 主题、字号、行高、页宽、字体；
- 段距、字距、缩进、对齐；
- 图片宽度、圆角、亮度、对比度；
- 单栏 / 双栏版式与目录、附录开关。
- 可选的 AI 接口地址、模型与 API Key（仅保存在本机 `chrome.storage.local`）。
- 本地主题库与 Theme Studio 的主题 tokens / CSS（仅保存在本机）。

这些偏好不包含网页内容，也不包含可识别个人身份的信息。若你登录了 Chrome 并开启同步，这些偏好会通过 Google 的 Chrome 同步服务在你的设备间同步；该同步由 Google 按照其隐私政策处理，本扩展无法访问同步账户信息。

你可以随时在扩展设置页恢复默认值，或卸载扩展以删除本地偏好。

## 4. 权限用途

| 权限 | 用途 | 是否常驻 |
| --- | --- | --- |
| `activeTab` | 在你主动触发时临时读取当前标签页 | 否 |
| `scripting` | 按需注入阅读器界面 | 否 |
| `storage` | 保存阅读偏好 | 是（仅偏好） |
| `contextMenus` | 提供“用镜月阅读阅读此页”右键入口 | 是 |
| `downloads` | 保存你主动导出的 Markdown / HTML / 图片 | 否 |

本扩展**不申请** `<all_urls>`、`tabs`、`webRequest`、`cookies`、`history` 等常驻网站访问权限。

## 5. 第三方服务

本扩展不集成任何第三方分析、广告或 CDN。阅读器只加载原网页中已经存在的图片与链接。

唯一的可选第三方请求是第 2.1 节描述的 AI 目录：请求发往你自行配置的 API 地址。若你不开启该功能，扩展不会发起任何 AI 请求。

当你点击正文中的外部链接、或在灯箱中下载图片时，请求会直接发往对应网站，适用该网站自己的隐私政策。

## 6. 数据保留与删除

- 扩展不保留网页内容。
- 阅读偏好保存在 `chrome.storage.sync`，直至你修改、恢复默认或卸载扩展。
- 导出的文件保存在你选择的本地目录，由你自行管理。

## 7. 儿童隐私

本扩展不面向儿童收集任何数据，也不存在账号或个性化广告。

## 8. 政策变更

若未来功能变化导致数据处理方式改变，我们会更新本政策与商店“隐私权规范”页面，并在版本说明中注明。

## 9. 联系方式

- 项目主页：<https://github.com/mcxen/acayread>
- 问题反馈：<https://github.com/mcxen/acayread/issues>

---

# AcayRead Privacy Policy (English)

AcayRead is a local reading-mode extension for Chrome. **It does not collect, sell, or share personal data, and by default it does not transmit page content.**

When you explicitly invoke the extension (toolbar click, context menu, or keyboard shortcut), it temporarily reads the current tab's DOM to extract the article, remove clutter, and render a reader overlay. This processing happens in your browser. No page content, images, exports, or preferences are sent to AcayRead servers.

If you enable the optional AI outline feature, the article title, optional description, and selected paragraphs (up to about 12,000 characters) are sent directly to the OpenAI-compatible endpoint you configure. The API key is stored locally. If you do not enable this feature, no AI request is made.

Reading preferences (theme, typography, layout) are stored with `chrome.storage.sync`. If Chrome Sync is enabled, Google syncs those preferences under its own privacy policy. The extension never accesses your Google account information.

The extension requests only `activeTab`, `scripting`, `storage`, `contextMenus`, and `downloads`. It does not request persistent access to all websites, tabs, cookies, history, or network requests.

Contact: <https://github.com/mcxen/acayread/issues>
