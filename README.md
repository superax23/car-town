# 汽车小镇 · Car Town

[English](README.en.md)

[在线试玩 · Play](https://superax23.github.io/car-town/) · [离线下载 · Download](https://github.com/superax23/car-town/releases/latest/download/car-town.html)

一款为 4 岁左右孩子设计的中文汽车游戏。用手指点一点、拖一拖，就能给小车喷漆、开工程车修路，或驾驶消防车去救援。游戏使用 TypeScript、Three.js 和 Vite，无需游戏账号或后端服务。

![汽车小镇的六个区域](docs/town.png)

## 第一次怎么玩

地图上有六个区域。第一次玩可以从左上角的「我的车库」进入「泡泡车库」，选一辆车，拖动车身转一转，再按喇叭听声音。孩子还不识字时，可以跟着小手提示操作，打开声音听引导。点左上角的返回箭头可以回到上一页。

## 选车、装扮和保养

| 泡泡车库 | 喷漆屋 |
| --- | --- |
| ![泡泡车库](docs/play.png) | ![喷漆屋](docs/paint.png) |
| 看车况、换车，听听不同车辆的喇叭声。 | 选车身颜色、贴上贴纸，再开出去试一试。 |

| 汽车服务区 | 洗车站 |
| --- | --- |
| ![汽车服务区](docs/service.png) | ![洗车站](docs/wash.png) |
| 从六个站点中选择停车、加油、充电或维修等服务。 | 在车身上来回擦出泡泡，再把泡泡冲干净。 |

## 建筑工地、城市生活和救援中心

| 矿山寻宝 | 快乐大港口 |
| --- | --- |
| ![矿山寻宝](docs/mine.png) | ![快乐大港口](docs/port.png) |
| 挖出六件宝物，装车送到收藏馆，再按图案分类。 | 操作吊机装船，试试颜色配对或运汽车。 |

| 快乐公交 | 消防救援 |
| --- | --- |
| ![快乐公交](docs/bus.png) | ![消防救援](docs/fire.png) |
| 选一辆巴士，开到站台接乘客。 | 接听求助电话，选择去公园、商店或高楼救援。 |

工地里还能修路、建桥、盖房子。想换个角色，可以去城市生活送快递，或去救援中心帮走失的小动物回家。

## 驾驶乐园

想看沿途风景可以选「公路旅行」，想参加比赛可以选「赛车乐园」。在「3D 卡丁车」里，先挑一个喜欢的车身颜色，再到松林赛道绕桩。

![3D 卡丁车的松林绕桩赛道](docs/kart.png)

## 项目结构与数据保存

Three.js 负责车辆和三维场景，TypeScript 控制玩法流程，HTML 和 CSS 提供触屏操作界面。车辆配色、车况等数据保存在当前浏览器中，清除网站数据可能会重置这些设置，换设备也不会自动同步。

| 文件 | 作用 |
| --- | --- |
| `src/main.ts`、`src/town.ts` | 启动游戏、显示小镇地图和切换区域 |
| `src/car.ts`、`src/fleet.ts` | 车辆模型、配色和装饰 |
| `src/cityWorld.ts`、`src/cityJobs.ts` | 城市场景和职业任务流程 |
| `src/guidance.ts`、`src/sounds.ts` | 操作引导和车辆音效 |
| `vite.config.ts` | 将游戏打包成单个网页 |

## 本地运行

建议使用 Node.js 22.12 或更新的 22.x 版本和 npm。在项目根目录执行：

```sh
npm ci
npm run dev
```

用支持 WebGL 2 的浏览器打开终端显示的地址。手机试玩时，可在可信 Wi-Fi 下执行 `npm run dev -- --host`，用同一网络的手机打开终端显示的 Network 地址。结束后按 Ctrl+C 退出。

## 离线与部署

执行 `npm run build` 进行类型检查和打包。可用 `npm run preview` 预览，或将 `dist/` 上传到静态网站服务器。桌面浏览器可直接打开下载到本地的 `dist/index.html` 离线游玩。手机只收藏网址无法保证离线启动。

使用 GitHub Pages 时，先在公开仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**，再到 **Actions → Deploy GitHub Pages → Run workflow** 选择 main。之后推送到 main 会自动部署。私有仓库会跳过部署。实际网址以工作流输出为准。

## 授权

项目使用 [MIT](LICENSE)。车辆音效由 Web Audio 实时合成。[Three.js 许可](THIRD_PARTY_NOTICES.md)也包含在离线网页中。

[贡献指南](CONTRIBUTING.md) · [版本记录](CHANGELOG.md)
