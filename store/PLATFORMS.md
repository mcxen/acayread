# 跨平台上架状态

| 平台 | 包 | 当前状态 / 阻塞 |
| --- | --- | --- |
| Chrome Web Store | `dist/acayread-1.1.0.zip` | 1.0.0 待审核；1.1.0 本地完成未提交 |
| Firefox AMO | `dist/acayread-1.1.0-firefox.xpi` | 已提交 1.1.0，状态“等待审核”；产品页已配置 5 张截图 |
| Microsoft Edge Add-ons | 同 Chrome ZIP | 已登录 Partner Center，但账号没有 Edge 工作区/权限，进入 Edge 后台返回 Not authorized；需用个人 Microsoft 或 GitHub 账号重新注册 Edge 开发者计划 |
| Opera Add-ons | 同 Chrome ZIP | 包已上传，条目 ID `310310`，名称/分类/简介/描述/隐私政策已保存；Opera 后台图标上传返回 500，Submit changes 仍显示未提交 |
| 360 安全浏览器开放平台 | `dist/acayread-1.1.0-360.zip` | 已登录 `xienforth`；进入创作者中心要求个人身份证或企业营业执照认证，当前未提交 |
| 360 极速浏览器扩展中心 | 同 360 包 | 需确认是否与开放平台共用后台；当前无登录态 |
| 2345 加速浏览器 | 同 360 包 | 有扩展中心，但未找到公开自助后台；开发者邮箱 `ie@2345.com` |
| QQ 浏览器应用中心 | — | 没有公开自助开发者上架通道，采用审核/白名单/预置模式 |
| 搜狗高速浏览器 | — | 没有公开开发者后台上架通道 |
| 猎豹浏览器 | — | 未找到公开开发者提交后台；仅开发者模式本地加载 |

## 构建 SHA256

- Chrome / Edge / Opera：`21609bd907a89444ff6216513f0debb7d3e48deac92b2895f03f4b3f0f4250f4`
- Firefox：`8b3e70f023c9047c266c4de09ba568263f374bfbbafe62938056510cf0fc2dd4`
- 360：`2124f0dac370df06d3308b363d6b3bbf0bb9a7459f4d546bc28dc451aa008cb0`

## 统一素材

- 图标：`store/icon-128.png`
- 截图：`store/screenshots/01–05`
- 宣传图：`store/promo-440x280.png`
- 文案：`store/listing-zh-CN.md`
- 隐私政策：https://b.xpai.uk/acayread/privacy.html
- 支持邮箱：`shewhen666@gmail.com`

## 国内商店常见前置条件

- 360 安全浏览器：360 账号登录；审核标准要求有效隐私政策、权限最小化、可用的联系方式。
- 2345：公开页面仅提供开发者邮箱，通常需要邮件沟通上架。
- QQ / 搜狗：未开放个人自助上架，无法通过公开表单提交。
- 国内商店可能额外要求主体信息、软件著作权、ICP备案或对公邮箱；当前个人开发者账号不一定满足。

## 可立即执行的顺序

1. Firefox AMO：登录后上传 XPI，填写 `store/FIREFOX.md` 文案。
2. Edge Add-ons：登录 Partner Center，上传 Chrome ZIP，复用 Chrome 的隐私/权限说明。
3. Opera Add-ons：上传同一 Chrome ZIP。
4. 360：登录 360 开放平台，上传 `-360.zip`，按审核标准填写隐私政策与权限说明。
5. 2345：向 `ie@2345.com` 发送上架合作邮件，附包与文案。

## 2026-12-09 实际结果

- AMO：**已提交 1.1.0，状态“等待审核”**；产品页 https://addons.mozilla.org/zh-CN/firefox/addon/acayread-镜月阅读/ ，版本 ID `6831776`。
- 360：账号已登录，阻塞在主体实名认证（身份证/营业执照）。
- Edge：Microsoft 账号已登录，但该账号没有 Edge 扩展工作区，访问 Edge 后台返回 `Not authorized`。
- Opera：包和元数据已上传，条目 `310310`；图标上传接口返回 `500 Internal Server Error`，提交状态仍为未送审。
