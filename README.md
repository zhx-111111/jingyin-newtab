<div align="center">
  <img src="extension/assets/whale128.png" width="80" alt="鲸饮">
  <h1>鲸饮 · 新标签页</h1>
  <p>给 Microsoft Edge 新标签页换上喜欢的壁纸，搭配玻璃时钟、搜索框和分组快捷方式。</p>
  <p>
    <a href="https://github.com/zhx-111111/jingyin-newtab/releases/latest/download/Jingyin-Edge.zip"><strong>下载最新版扩展</strong></a> ·
    <a href="#本地安装">安装方法</a> ·
    <a href="https://zhx-111111.github.io/jingyin-newtab/">产品介绍</a> ·
    <a href="https://zhx-111111.github.io/jingyin-newtab/privacy/">隐私政策</a> ·
    <a href="https://github.com/zhx-111111/jingyin-newtab/issues">问题反馈</a>
  </p>
  <a href="https://zhx-111111.github.io/jingyin-newtab/#demo">
    <img src="preview/motion.webp" width="864" alt="鲸饮演示，玻璃时钟逐位滚动、快捷方式收放与分组、搜索引擎切换和壁纸设置">
  </a>
</div>

| 浅色 · 雪山暮色 | 深色 · 银河 |
| :---: | :---: |
| ![雪山暮色下的玻璃时钟、搜索框和常用网站](docs/media/light.jpg) | ![银河壁纸下的深色搜索框与显示秒数的玻璃时钟](docs/media/dark.jpg) |

## 功能

- **玻璃外观**　时钟、搜索框和设置面板透出壁纸的色彩，深浅色可跟随系统切换。背景可选六张内置壁纸、纯色或自己的照片。
- **时间与日期**　分别设置时间和日期是否显示，选择 12 或 24 小时制，按需显示秒数。数字逐位滚动，支持系统的「减少动态效果」。
- **搜索与直达**　在 Google、必应、百度和 DuckDuckGo 之间切换，用 HTTPS 模板添加站内搜索，或直接输入网址。搜索设置只影响鲸饮的搜索框。
- **分组快捷方式**　拖动排序，右键编辑，点击分类栏右侧的九宫格跨分类查找网站。收起后，点击搜索框下方的箭头即可展开，也可以在设置中完全隐藏快捷方式。
- **本地保存与跨设备同步**　偏好、快捷方式和上传的图片保存在当前 Edge 配置文件中。开启同步后，配置会经 Edge 自身的账号同步通道在同一账号的设备间同步（需声明 `storage` 权限，扩展仍不发起网络请求）。上传的自定义壁纸体积较大，不参与同步；在「设置 → 同步」中可随时关闭。提交搜索时，搜索词直接发送给所选服务。

## 本地安装

1. [下载 Jingyin-Edge.zip](https://github.com/zhx-111111/jingyin-newtab/releases/latest/download/Jingyin-Edge.zip)，解压到准备长期保留的文件夹。
2. 在 Edge 地址栏打开 `edge://extensions/`，启用「开发人员模式」。
3. 点击「加载解压缩的扩展」，选择解压后直接包含 `manifest.json` 的文件夹。
4. 打开新标签页。如 Edge 提示确认更改，选择保留。要在启动时显示鲸饮，可在 Edge 启动设置中选择「打开新标签页」。

更新时用新版 ZIP 内的文件覆盖原目录，再在扩展管理页点击「重新加载」。移除扩展可能会清除本地设置。

## 扩展被「保护浏览器设置」停用是怎么回事

如果扩展是被「旁加载」（把商店 CRX 或解包目录直接放进浏览器，而不是通过受信任渠道安装），Edge 会把它判为外部未受信任扩展，以 `DISABLE_EXTERNAL_EXTENSION` 为由停用，界面提示「已关闭此扩展以保护浏览器设置」；在扩展页点开启后仍会被重置。可被放行的受信任安装渠道有：

- **从 Edge 外接程序商店安装**（普通设备的默认方式）：登录账号后在商店点 Get，扩展自带 `key`，ID 固定为 `bknjmnhdkmnemolnbnhficjbmlenlaln`，属于商店可信来源，不会被该机制停用。
- **企业策略强制安装**：在 Linux 上把 `deploy/edge-managed-policy.json` 放到 `/etc/opt/edge/policies/managed/`（或运行 `deploy/register-policy-linux.sh`），策略安装的扩展持久保留、不可被停用，由 Edge 按商店更新地址拉取。
- **开发人员模式解包加载**：仅用于本机调试，重启后需要保留启动参数；正式使用请走商店或策略渠道。

## 开发与发布

项目使用 Manifest V3 和原生 HTML、CSS、JavaScript。开发时直接加载 `extension/`，无需构建或安装运行依赖。

跨设备同步由 `extension/sync.js` 实现：把配置序列化后按 6000 字符分片写入 `chrome.storage.sync`，用修订号（时间戳）做「最后写入优先」的冲突合并，并对写入做 400 ms 节流以避开每分钟写入配额。分片是为了绕开单项 8192 字符上限；总配额约 100 KB，超出时会在同步面板给出提示。同步只使用浏览器账号通道，因此 CSP 仍保持 `connect-src 'none'`。

修改 `extension/manifest.json` 的版本并提交后，推送对应的版本标签（例如 `v1.1.0`）。[Release 工作流](.github/workflows/release.yml) 验证标签和清单版本，检查脚本及资源，将该提交中的 `extension/` 内容打包为 `Jingyin-Edge.zip` 并发布到 GitHub Releases。

## 许可

原创代码、文档及项目图标采用 [GNU GPL v3.0](LICENSE)（GPL-3.0-only）。第三方照片、网站图标和字体适用各自的许可及商标规则，详见 [素材说明](extension/NOTICE.md)。
