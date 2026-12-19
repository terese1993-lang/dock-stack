# 码头叠叠乐 · Dock Stack

[在线试玩](https://terese1993-lang.github.io/dock-stack/)

在旧港操控吊爪，把炸弹箱一层层叠起来。吊索会摆，箱子松开后还会沿原来的方向运动。箱子落水会引爆，冲击波会掀动附近的货物。

![游戏画面](docs/play.jpg)

## 玩法

- 鼠标或触屏拖动吊爪，也可以点画面指定小车位置。点悬箱或「松爪」按钮放下箱子。
- 键盘用 A / D 或左右方向键移动，空格松爪，Esc 暂停，M 切换声音，R 重开。
- 箱子停止晃动后计一次分。正中 100 分，放稳 60 分，偏斜 20 分。落水的箱子不得分。下一箱预览按实际宽高绘制。
- 堆稳 4、8、12 箱时提高难度。每档改变小车速度、摆动和取货位置。最高分保存在本机浏览器里。

## 本地运行

下载并解压仓库，直接在浏览器中打开 `index.html`。运行时不依赖服务器、外部字体、账号或在线资源。

开发和测试使用 Node.js，无需安装 npm 依赖。

```sh
node tools/physics-test.cjs
node build.mjs
node build.mjs dock-stack.html
```

第二条命令把静态网页输出到 `dist/`。第三条命令还会输出一个包含全部图片、音效和程序的独立 HTML 文件。可将 `dist/` 交给静态站点托管，也可用 GitHub Pages 直接托管本仓库根目录。

## 源码与许可

- `src/physics.js` 使用 Planck.js 在 120 Hz 固定步长下模拟吊索和刚体接触。水花、烟雾和波纹由 Canvas 绘制。
- `src/game.js` 负责输入、分数和结算。`src/view.js`、`src/fx.js`、`src/harbor-life.js`、`src/pigeons.js` 负责场景与动画。声音由 `src/audio.js` 使用 Web Audio 实时合成。
- 本项目代码、说明以及本项目有权许可的美术素材按 [MIT 许可证](LICENSE) 发布。美术素材使用 ImageGen 辅助生成，详见 [素材与提示词](ART.md)。
- 第三方物理库 Planck.js 1.4.2 保留[其 MIT 许可与版权声明](vendor/PLANCK-LICENSE.txt)及文件内的第三方声明。
