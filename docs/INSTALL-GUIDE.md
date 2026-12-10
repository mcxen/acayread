# AcayRead 镜月阅读：下载安装与测试指南

本指南适用于从 GitHub 下载压缩包后，在 Chrome、Chromium 内核浏览器或 ego 中进行本地测试安装。当前测试版本为 `1.2.0`。

## 一、下载

推荐下载 GitHub Release 中的扩展压缩包：

1. 打开 [AcayRead GitHub Releases](https://github.com/mcxen/acayread/releases/latest)。
2. 下载 `acayread-1.2.0.zip`。
3. 解压压缩包。解压后的目录必须包含 `manifest.json`、`src/` 和 `assets/`。

也可以点击仓库首页绿色的 `Code` → `Download ZIP`，下载源码压缩包。源码压缩包同样可以直接作为未打包扩展加载，不需要先编译。

如果 GitHub 下载较慢，可以使用 `tvv.tw` 镜像下载同一个 Release 资产：

```text
https://tvv.tw/https://github.com/mcxen/acayread/releases/download/v1.2.0/acayread-1.2.0.zip
```

## 二、加载到浏览器

1. 在地址栏打开 `chrome://extensions/`。
2. 打开右上角的 **开发者模式**。
3. 点击 **加载未打包的扩展程序**。
4. 选择包含 `manifest.json` 的解压目录，不要选择它的上一级目录。
5. 确认 `AcayRead 镜月阅读` 显示为 **1.2.0** 且开关处于启用状态。

![加载未打包扩展的界面标注](install-guide/01-load-unpacked-annotated.png)

**图 1：加载本地扩展。** ① 开启开发者模式；② 选择解压后的扩展目录；③ 确认 AcayRead 已启用。

## 三、进入阅读模式

1. 打开任意普通文章页，例如微信公众号文章或新闻网站。
2. 点击工具栏中的月亮图标；也可以按 `Alt + R`。
3. 阅读器会自动提取正文、图片和元信息，并清除广告、侧栏、推荐卡片等无关内容。

![阅读器双栏布局标注](install-guide/03-reader-book-annotated.png)

**图 2：双栏阅读效果。** ① 点击顶栏按钮可循环切换单栏、双栏、论文；② 右侧为标题、目录和阅读进度；③ 正文会按阅读宽度重新排版。

## 四、切换版式与设置

阅读器右上角的 `Aa` 会打开设置面板。版式、字体、字号、行高、页宽、图片宽度和主题都可以直接调整。

![阅读设置与站点记忆标注](install-guide/02-reader-controls-annotated.png)

**图 3：阅读设置。** ① 顶栏版式按钮；② 记住本站样式；③ 自动进入阅读。

### 站点记忆

在右侧设置面板的 **本站记忆** 中：

- 开启 **记住本站样式**：当前网站的版式和排版会保存为站点专属设置，不影响其他网站。
- 开启 **自动进入阅读**：授权站点访问权限后，文章加载完成会自动进入阅读模式。
- 点击 **清除本站记忆**：删除当前网站的本地规则。

Chrome 首次开启自动进入时，会询问是否允许扩展访问该网站。这个权限只在你主动开启后授予，可随时在扩展详情中撤销。

## 五、从源码运行

如果你想开发或检查源码，可以使用以下命令：

```bash
git clone https://github.com/mcxen/acayread.git
cd acayread
npm ci
npm test
npm run build
```

`npm run build` 会生成 `dist/acayread-1.2.0.zip`。日常测试时，也可以直接在 `chrome://extensions/` 中选择仓库根目录加载，无需先打包。

## 六、Firefox 测试

Firefox 用户可以下载 `acayread-1.2.0-firefox.xpi`，然后打开 `about:debugging#/runtime/this-firefox`，点击 **Load Temporary Add-on**，选择该 XPI 文件。临时加载的扩展在 Firefox 重启后需要重新加载；长期分发可通过 Mozilla Add-ons。

## 七、常见问题

- **“加载未打包”找不到扩展**：确认选择的是包含 `manifest.json` 的目录，而不是 ZIP 文件本身或上一级目录。
- **扩展图标没有出现**：点击浏览器的扩展拼图按钮，将 AcayRead 固定到工具栏。
- **文章没有进入阅读模式**：先点击月亮图标手动进入；若页面是登录墙、视频页或动态应用，可能没有可提取的正文。
- **本地文件无法使用**：在扩展详情中打开“允许访问文件网址”，再打开 `file://` 页面。
- **自动进入不工作**：检查设置页中的站点记忆是否开启，并确认浏览器已授予该站点访问权限。
- **更新版本**：下载新压缩包后，在 `chrome://extensions/` 点击 AcayRead 卡片上的刷新按钮；如果目录已替换，也可以移除旧目录后重新加载。

## 八、开源协议

AcayRead 使用 **GNU Affero General Public License v3.0 only（AGPL-3.0-only）** 开源。源代码地址：

- [github.com/mcxen/acayread](https://github.com/mcxen/acayread)
- [`LICENSE`](../LICENSE)

你可以下载、修改和本地测试本项目；如果通过网络服务提供衍生版本，需要按 AGPL-3.0 提供对应源代码。
