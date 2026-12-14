# Chrome 应用商店提交清单

## GitHub 开源 Release

| 日期 | 版本 | 提交 | 标签 | Release | 产物状态 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14 | 1.2.2 | `d6992cc` | `v1.2.2` | [GitHub Release](https://github.com/mcxen/acayread/releases/tag/v1.2.2) | 已发布：Firefox XPI（`web-ext lint` 0 警告）、Chrome ZIP、360 / Edge / Opera ZIP、源码包、SHA256SUMS |
| 2026-12-14 | 1.2.1 | `bd9f7f9` | `v1.2.1` | [GitHub Release](https://github.com/mcxen/acayread/releases/tag/v1.2.1) | 已发布：Chrome ZIP、Firefox XPI、360 / Edge / Opera ZIP、源码包、SHA256SUMS |
| 2026-12-10 | 1.2.0 | `a6dadac` | `v1.2.0` | [GitHub Release](https://github.com/mcxen/acayread/releases/tag/v1.2.0) | 已核验：Chrome ZIP、Firefox XPI、360 / Edge / Opera ZIP、SHA256SUMS |

- GitHub 直接下载已验证：`acayread-1.2.0.zip`，HTTP 200，102,222 字节。
- tvv.tw 镜像已验证：最终返回同一资产，HTTP 200，102,222 字节。
- 许可证：AGPL-3.0-only。

## 提交记录

| 日期 | 版本 | 商品 ID | 状态 | 自动发布 |
| --- | --- | --- | --- | --- |
| 2026-12-09 | 1.0.0 | `eackflcfjpajmjbcmhjgeohoccemjgfn` | 待审核 | 已开启 |
| 2026-12-09 | 1.1.0 | `eackflcfjpajmjbcmhjgeohoccemjgfn` | 本地完成，待 1.0.0 审核结束后提交 | — |
| 2026-12-09 | 1.2.0 | `eackflcfjpajmjbcmhjgeohoccemjgfn` | 本地完成，待提交 | — |

> 审核通过后会自动发布。商店详情页在审核通过前不可公开访问。

## 1.1.0 提交前补充

- 构建包：`dist/acayread-1.1.0.zip`，SHA256 `21609bd907a89444ff6216513f0debb7d3e48deac92b2895f03f4b3f0f4250f4`。
- 新增可选 `optional_host_permissions`：`https://*/*`、`http://*/*`，仅用于用户配置的 AI 接口。
- 新增 AI 目录：默认关闭；开启后标题、摘要与正文段落（默认最多约 12,000 字符）发送到用户指定的 API，不经过开发者服务器。
- 新增 Theme Studio：主题 JSON + 受控 CSS 保存在本机 `chrome.storage.local`。
- 提交时隐私权规范需勾选“网站内容”，并说明仅用于用户主动启用的 AI 目录；仍需勾选三项 Limited Use 声明。
- 权限理由需补充 `optional_host_permissions` 的用途。

## 1.2.2 变更

- 性能与渲染优化：`textContent` 替代 `innerText`、单遍树统计、只读视觉标题扫描、基础样式表复用、`rAF` + 二分查找目录进度与正文 `content-visibility: auto`。
- 设置页右侧实时预览重构：独立 Shadow DOM + `adoptedStyleSheets` 渲染，完整支持排版/图片/附录/论文元素及 Theme Studio 定制 CSS。
- Firefox 与 Firefox Android 优化：后台补全 `src/shared/prefs.js`、`storage.sync` 本地兜底、Blob 导出、细滚动条、多页打印修复，以及清除模板 `innerHTML` 使 `web-ext lint` 达到 0 警告。

## 1.2.1 变更

- 新增 `_locales`：英文名称 `AcayRead`，中文名称 `镜月阅读`。
- Chrome、Firefox、360 构建均打包本地化资源。
- AMO 产品页已分别修正英文名称 `AcayRead` 与中文名称 `镜月阅读`。

## 1.2.0 变更

- 构建包：`dist/acayread-1.2.0.zip`，SHA256 `e693818f3536e335611571bdece25e0d4328589d20381f0b86d58f5663bdbe7e`。
- 修复阅读器版式按钮无响应，顶栏新增版式循环切换。
- 新增站点记忆与自动进入阅读：按域名保存排版，已授权站点在页面加载完成后自动排版。
- 新增 `chrome.storage.local` 站点规则，键名 `acayread.siteRules.v1`；不新增远程请求。
- 权限说明沿用 1.1.0；自动进入复用 `optional_host_permissions`，仅在用户逐站点授权后生效。

## 其他平台

| 平台 | 版本 | 状态 | 备注 |
| --- | --- | --- | --- |
| Firefox AMO | 1.2.2 | 已提交，等待审核 | 版本 ID `6857239`，文件 ID `5401273`，源码包已上传；Listed Version 仍为 1.2.1 |
| Opera Add-ons | 1.1.0 | 未送审 | 条目 `310310`；图标上传接口 500 |
| 360 安全浏览器 | 1.1.0 | 未提交 | 需主体实名认证 |
| Microsoft Edge | 1.1.0 | 未提交 | 当前 Partner Center 账号无 Edge 工作区 |

开发者账号：GitHub 账号已私密处理
发布商：`AcayRead`  
联系入口：GitHub Issues

## 1. 上传包

```bash
npm run build
```

产物：`dist/acayread-1.0.0.zip`。ZIP 根目录必须直接包含 `manifest.json`。

## 2. 商店资料

| 字段 | 内容 |
| --- | --- |
| 名称 | AcayRead 镜月阅读 |
| 简短说明 | 见 `store/listing-zh-CN.md` |
| 详细说明 | 见 `store/listing-zh-CN.md` |
| 类别 | 生产力工具（Productivity） |
| 语言 | 简体中文 |
| 主页 | https://github.com/mcxen/acayread |
| 支持 | https://github.com/mcxen/acayread/issues |
| 隐私政策 | https://b.xpai.uk/acayread/privacy.html |

## 3. 图片素材

| 素材 | 文件 | 规格 |
| --- | --- | --- |
| 商店图标 | `store/icon-128.png` | 128×128 PNG |
| 截图 1 | `store/screenshots/01-reader-book.png` | 1280×800 |
| 截图 2 | `store/screenshots/02-reader-settings.png` | 1280×800 |
| 截图 3 | `store/screenshots/03-reader-dark.png` | 1280×800 |
| 截图 4 | `store/screenshots/04-reader-lightbox.png` | 1280×800 |
| 截图 5 | `store/screenshots/05-paper.png` | 1280×800 |
| 小型宣传图 | `store/promo-440x280.png` | 440×280 PNG |

## 4. 隐私权规范（Privacy practices）

### 单一用途说明

> 为使用者主动打开的网页提供本地阅读模式：提取正文、移除广告与无关内容、重新排版，并支持本地导出。

### 权限理由

直接复制 `store/permissions.md` 中对应段落。

### 数据使用

- 是否收集用户数据：**否**
- 是否向第三方出售 / 传输：**否**
- 是否将数据用于与单一用途无关的目的：**否**
- 是否使用远程代码：**否**
- 是否包含广告：**否**
- 是否面向儿童：**否**
- 隐私政策 URL：`https://b.xpai.uk/acayread/privacy.html`

### 数据处理说明（给审核员）

> 扩展仅在用户点击图标、右键菜单或 Alt+R 时临时读取当前标签页 DOM。正文提取、净化、排版、Markdown/HTML 生成全部在浏览器本地完成，不发送到任何服务器。阅读偏好保存在 chrome.storage.sync。

## 5. 审核测试说明

> 无需登录或测试账号。
>
> 1. 安装扩展后打开任意微信公众号文章，例如：
>    https://mp.weixin.qq.com/s/9zl7sX8lXLJYsAGKlACimw
> 2. 点击工具栏中的月亮图标，或按 Alt+R。
> 3. 应看到干净的阅读版式：左侧标题与正文，右侧目录，顶部工具栏。
> 4. 点击工具栏中的版式按钮可在单栏 / 双栏间切换；点击 Aa 打开阅读设置；点击图片进入灯箱。
> 5. 也可以打开普通新闻 / 博客页面测试通用正文提取。
>
> 注意：`chrome://`、Chrome 应用商店等浏览器内部页面禁止注入，扩展会提示“无法注入”，这是预期行为。

## 6. 提交后

- 记录提交时间、版本号、审核状态。
- 审核通过后确认商店条目、截图与隐私政策可访问。
- 后续版本更新需同步修改 `manifest.json` 的 `version` 与 `CHANGELOG.md`。
