# 织界 · 三盏归灯

[English](README.md) · **简体中文**

《织界》是一个支持离线运行的浏览器 2D 游戏，使用 JavaScript、Canvas 2D 和 Web Audio 实现横版移动与指针拖梭。

![风谷中展开红帆的实机截图](docs/wind-valley.png)

## 本机游玩

1. 下载并解压仓库，或克隆到本机。
2. 在电脑上用最新版 Microsoft Edge 或 Chrome 打开 [`index.html`](index.html)。保留同目录下的 `assets/` 和 `vendor/`。
3. 选「开始上工」进入剧情，或选「继续旅程」从已有的检查点继续。

游戏界面为简体中文。浏览器需支持 Canvas 2D、指针事件和用于播放声音的 Web Audio。运行素材随仓库提供，可离线玩。触屏建议横放，用屏幕上的按键操作。序幕含空袭、短时闪光和镜头晃动。序幕中按 **空格** 可跳过，按 **M** 可静音。

### 操作

| 动作 | 键鼠操作 |
| --- | --- |
| 送梭织布 | 沿引导线把梭子从一侧拖到对侧圆环，再松开。斜纹要跟着折线换槽。 |
| 移动和跳跃 | **A/D** 或左右方向键移动。**空格**、**W** 或 **↑** 跳跃。 |
| 滑翔或渡船 | 按住 **空格** 展开红帆，用 **W/S** 升降。在第二处风谷可收帆落到渡船。 |
| 跟孩子协作 | 出现提示时长按 **E** 抬梁、拉闸或请求协作。 |
| 空中自救 | **Q** 消耗一次红线弹跳。完成一梭可补回一跳。 |
| 购买替班 | **F** 或工票按钮，花 4 枚工钱换 7 秒替班。 |
| 暂停、手记、重试和静音 | **Esc** 暂停，**H** 在可用时打开手记，**R** 收回梭子或回到河岸检查点，**M** 切换声音。 |

## 技术实现

| 组成 | 职责 |
| --- | --- |
| [`chapter-2d.js`](chapter-2d.js) | 关卡布局、检查点状态、以 120 Hz 固定步长更新的碰撞与移动、滑翔和收集物 |
| [`piecework.js`](piecework.js) | 梭数、工钱、余量、扣薪和免催工 |
| [`loom.js`](loom.js)、[`theatre.js`](theatre.js)、[`weft.js`](weft.js) | 主循环、输入分发、界面和拖梭手势 |
| [`river-view.js`](river-view.js)、[`actors.js`](actors.js)、[`pigment.js`](pigment.js) | Canvas 2D 图层合成、角色关节和终章绘画 |
| [`score.js`](score.js) | Web Audio 实时合成、游戏事件音效和内置对白 |
| [`assets/`](assets/)、[`vendor/`](vendor/) | 本地插画、声音、字体、SAT.js 和界面图标 |

## 开发与验证

测试需要 Node.js 20 或更高版本及 npm。游戏本身直接由浏览器运行。

```sh
npm ci
npm test
npm run test:flight
npm run test:playthrough
```

Windows 的浏览器测试使用本机 Microsoft Edge。macOS 或 Linux 上，请先安装 Playwright Chromium 再运行浏览器测试。

```sh
npx playwright-core install chromium
```

- `npm test` 运行 23 项关卡和计件测试，覆盖 24、60、144 Hz 下的关卡行为、检查点恢复、扣薪、河灯状态和两个结局。
- `npm run test:flight` 在离线浏览器环境用键盘和模拟触屏分别跑完三段试飞。
- `npm run test:playthrough` 检查剧情路线、检查点、终章作画和结局选项。设置 `LANTERNS=1` 可验证点满三灯的滑翔路线，设置 `LOW_ROUTE=1` 可验证渡船路线。
- 浏览器测试默认把截图写到系统临时目录。如需保存到其他目录，可在命令末尾用 `--` 传入目录。

本次在 Windows 和 Microsoft Edge 上复测。触屏采用浏览器模拟。上方图片是游戏内截图。

## 素材与许可

内置第三方组件的许可和项目美术、声音的来源见 [第三方声明](THIRD_PARTY_NOTICES.md)。如需复用项目专属代码和素材，请联系项目作者。
