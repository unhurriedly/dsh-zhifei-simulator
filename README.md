# 智飞模拟器

一个运行在 **DeepSeek Harness** 侧边栏里的无人机跟拍沙盘。河岸街区中有行人、车辆和船只持续移动，你用一句自然语言选定目标，无人机就会转向、下俯云台、飞到目标后方的指定距离，并跟着目标一起移动。

[![智飞模拟器界面](docs/screenshot.jpg)](docs/screenshot.jpg)

## 功能

- **自然语言跟踪**：输入“跟踪白船”“跟踪红车”“跟踪行人”，飞控在场景中匹配目标；目标不唯一时会列出候选，可回复“第一个”或直接点击场景中的目标。
- **尾随距离**：飞行参数中可设置 0–40 米的跟随距离。0 米表示锁定目标正上方；大于 0 时，切换到新目标或拖动无人机后，如果目标已经在这个距离内，无人机保持当前位置，只转动朝向和云台（状态显示“原地跟拍”）；目标超出距离后才开始位置移动并恢复尾随。
- **视锥与云台**：世界视图显示无人机、半透明视锥和地面投影；右侧“云台画面”显示同一场景的镜头视角，目标始终被框在画面中。
- **可拖拽无人机**：按住无人机拖到任意位置，松手后从新位置重新接近目标；拖动不等于取消任务。
- **飞行参数**：飞行高度（30–180 m）、最大水平速度（1–40 m/s）、跟随距离（0–40 m）均可实时调整。
- **两种指令模式**：默认使用**本地指令**，完全离线；也可以接入兼容 OpenAI Chat Completions 的流式模型来解析更自由的说法。
- **中文输入法安全**：拼音尚在组合态时按回车不会把拼音误提交为指令。

## 环境要求

- 已安装并运行 **DeepSeek Harness**（Web UI；在 `0.2.2-rc.3` 上开发验证）。
- 安装插件需要能访问 GitHub，或已经将本仓库克隆到本地。
- 页面本身不需要构建、npm 依赖或联网即可运行。

## 安装

安装是 **profile 级别** 的操作。把下面的 `web` 换成你实际使用的 profile（可用 `echo "$DSH_PROFILE"` 查看）。

### 方式一：Plugins 图形界面（推荐）

1. 打开 **Plugins**，点击 **Add plugin**。
2. 输入 GitHub 简写：

   ```text
   github:unhurriedly/dsh-zhifei-simulator
   ```

   也可以使用完整地址：

   ```text
   git+https://github.com/unhurriedly/dsh-zhifei-simulator.git
   ```

3. 点击 **Install**，等待下载与校验。
4. 如果出现 **Enable now**，点击启用；否则在 **Plugins** 列表中找到「智飞模拟器」并开启。
5. 刷新 Harness 页面，侧边栏会出现 **智飞模拟器** 入口。

### 方式二：dsh CLI

```bash
# 从 GitHub 安装
dsh plugin --profile web add "git+https://github.com/unhurriedly/dsh-zhifei-simulator.git"

# 或从本地目录安装（开发调试）
git clone https://github.com/unhurriedly/dsh-zhifei-simulator.git
dsh plugin --profile web add /absolute/path/to/dsh-zhifei-simulator
```

卸载：

```bash
dsh plugin --profile web remove dsh-zhifei-simulator
```

### 方式三：本地目录 + 图形界面

1. 克隆或下载本仓库。
2. 在 **Plugins → Add plugin** 中填入仓库根目录的**绝对路径**，例如：

   ```text
   /Users/you/dsh-zhifei-simulator
   ```

3. 安装并启用。

> 本地目录是链接安装：修改 `index.html`、`ui.css`、`app.js`、`engine.js`、`scene.js` 后通常刷新页面即可生效；修改 `index.js`、`client.js` 或 locale 后需要重新加载插件。

### 安装后检查

1. **Plugins** 列表中出现「智飞模拟器」，状态为已启用，没有 problem 标记。
2. 侧边栏出现同名入口；点击后在主区域打开沙盘。
3. 页面正常显示世界视图与云台画面。若页面空白，检查宿主是否能在 `/dsh-zhifei-simulator/` 返回页面。

## 使用

打开侧边栏的 **智飞模拟器**，在底部指令框输入：

```text
跟踪白船
跟踪红车
跟踪行人
```

- 当场景中有多个同类目标时，飞控会列出候选，例如“1. 粉衣行人；2. 绿衣行人”。回复 **第一个** / **第二个**，或直接点击场景中的目标。
- 切换目标时，如果目标已经在跟随距离内，无人机会原地转向并下俯云台，不会飞过去；目标走出该范围后才恢复位置移动。手动把无人机拖到目标附近也会进入同样的原地跟拍状态。
- 说 **停止跟踪** 让无人机原地悬停。
- 拖动无人机可以改变它的水平位置；松手后会重新跟上当前目标。
- 右下角的 **世界视图** 可拖拽旋转视角、滚轮缩放；拖动无人机本身不会旋转视角。
- 右侧 **云台画面** 是模拟镜头，不是真实视频流。

### 飞行参数

| 参数 | 范围 | 说明 |
| --- | --- | --- |
| 飞行高度 | 30–180 m | 默认 120 m；改变高度会改变视锥覆盖范围 |
| 最大水平速度 | 1–40 m/s | 低于目标速度时无人机会落后，界面显示“调整位置” |
| 跟随距离 | 0–40 m | 0 为正上方锁定；大于 0 时作为切换目标/拖动后的原地保持半径，超出后才移动 |

## 可选：接入流式模型

默认的 **本地指令** 不联网，只识别场景内的类型、颜色、地标与序号。若要支持更自由的说法：

1. 点击控制台右上角的 **本地指令**，或右上角齿轮。
2. 选择 **流式模型 · Chat Completions**。
3. 填写完整接口地址、模型名称和 API Key。
4. 接口需要支持浏览器跨域请求（CORS）与 SSE 流式响应。

页面只把当前场景目标清单和你的指令发送到该地址；模型只能返回场景中已存在目标的 ID，不会获得飞行控制权，也不会写入坐标。API Key 只保存在当前页面内存中，刷新即清除。

## 本地开发

```bash
npm run check      # 语法检查 + manifest / locale / Host 路由冒烟测试
npm test           # 同上
npm run build      # 生成 dist/zhifei-simulator.html（单文件离线版）
```

浏览器回归测试（需要本机安装 Chrome）：

```bash
npm install                 # 安装 playwright-core
npm run test:browser        # 通过 Host 路由打开真实页面并跑交互用例
```

如果 Chrome 不在默认位置，可通过 `PLAYWRIGHT_CHANNEL` 指定 Playwright channel（默认 `chrome`）。

### 目录

```text
.
├── index.html          # 页面骨架
├── ui.css              # 页面样式
├── app.js              # 视图、输入、拖拽、面板联动
├── engine.js           # 目标运动、跟踪、指令解析、流式模型适配
├── scene.js            # 世界视图与云台视图的 Canvas 渲染
├── index.js            # DSH Host：注册 /dsh-zhifei-simulator 静态路由
├── client.js           # DSH Client：侧边栏入口与 iframe 面板
├── cordis.patch.yml    # Bundle 补丁
├── locale/             # 中英文显示信息
├── docs/               # 插件详情图与 README 截图
└── test/               # 冒烟与浏览器测试
```

## 已知限制

- 这是**交互模拟器**，不连接真实无人机、飞控或视频流，也不下发任何真实飞行指令。
- 场景中的目标沿河道、公路和步道循环移动，不是真实地图数据。
- 流式模型模式只负责把自然语言解析为场景目标；跟踪、云台与速度限制仍由本地模拟引擎执行。
- 模型端点必须允许浏览器跨域访问；不提供跨域代理。
- 跟随距离接近场景边界时，尾随点会被限制在可飞区域内，实际距离可能略小于设定值。

## License

[MIT](LICENSE)
