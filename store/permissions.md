# 权限说明与单一用途

## 单一用途

为用户主动打开的网页提供本地阅读模式：提取正文、净化页面、重新排版，并支持导出。

## 权限逐项说明

### `activeTab`

当用户点击扩展图标、使用右键菜单或按下 Alt + R 时，临时授予当前标签页访问权，用于读取并重排正文。扩展不会在后台持续读取网页，也不会访问用户未主动操作的标签页。

### `scripting`

按需向当前标签页注入阅读器的 CSS / JS（`prefs.js`、`extract.js`、`reader.js`），以渲染阅读界面。没有声明任何 `host_permissions`，也不使用内容脚本常驻注入。

### `storage`

保存用户的阅读偏好（主题、字号、行高、页宽、图片设置、单双栏、目录与附录开关）。偏好通过 `chrome.storage.sync` 存储，不包含网页内容。

### `contextMenus`

在网页右键菜单中增加“用镜月阅读阅读此页”，作为进入阅读模式的第二个入口。

### `downloads`

仅在用户主动点击“下载 Markdown / HTML / 图片”时，将本地生成的文件或原网页图片保存到下载目录。

## 未申请的敏感权限

- 不申请 `<all_urls>` 或任何 `host_permissions`
- 不申请 `tabs`（仅通过 `activeTab` 获取当前页）
- 不申请 `webRequest` / `declarativeNetRequest`
- 不申请 `cookies`、`history`、`bookmarks`、`clipboardRead`、`management`
- 不使用远程托管代码、`eval` 或动态脚本下载

### 可选：`optional_host_permissions`

扩展声明了 `https://*/*` 与 `http://*/*` 作为**可选**域名权限，仅用于用户自行配置的 OpenAI 兼容 API。

- 未配置 AI 接口时不会请求任何域名权限。
- 只有用户在设置页点击“保存并授权域名”或“测试连接”时，Chrome 才会询问是否允许访问该 API 域名。
- 拒绝授权不会影响阅读、主题、图片、导出等本地功能，只会让 AI 目录不可用。
- 请求由 Service Worker 发往用户填写的 API 地址，不经过开发者服务器。

## 远程代码

否。所有 JavaScript、CSS、图标与逻辑均包含在扩展包内。

## 数据收集

不收集。所有正文解析、净化、排版、导出均在本机完成；不上传、不出售、不共享用户数据。
