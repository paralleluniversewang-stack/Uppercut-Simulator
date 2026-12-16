# Re:Hanamura

在花村练习移动、连招和落点，也可以关掉训练靶，沿街机厅、钟楼和樱花庭院一路走到大殿。游戏用 Three.js 和 Blender 制作，单个 HTML 文件即可离线运行。

**[下载 Re-Hanamura.html](https://github.com/paralleluniversewang-stack/Re-Hanamura/raw/refs/heads/main/Re-Hanamura.html)**　[在仓库中查看文件](./Re-Hanamura.html)

用支持 WebGL 2 的桌面版 Edge 或 Chrome 打开下载的文件，点击「进入训练」。浏览器会锁定鼠标，按 Esc 解锁并暂停。选择「花村」和起点「进攻方 · 街机厅」即可查看 D.Va 海报和机台。

![花村樱花庭院](docs/garden.jpg)

## 训练

- 选择「花村」，在「起点」里选择进攻方街机厅、拉面街、A 点钟楼、进攻前移茶室、樱花庭院、B 点大殿或防守方灯笼厅。默认从 A 点开始。Esc 暂停可更换起点，R 回到所选位置。选「无」可关闭训练靶，自由看图。
- 安娜是 200 生命的练习目标，可以受击、被挑飞或被击退撞墙，倒下约 2.6 秒后在原位刷新。目标会面向玩家，不主动攻击。
- 面对钟楼往右看，木桥左端是石基楼。走进一层门洞，绕到木梯下端，沿扶手上二楼。楼上可以从窗口看钟楼，也可以过桥进红楼。桥下还有一条通往红楼一楼的路。
- 钟楼另一侧是带石墙的高台。沿大门旁的楼梯可以直接走上去。也可以在离石墙约 3 米处按住 W 并按左 Shift 登台，在木台外沿用同样的动作跳上瓦顶。
- WASD 移动，空格跳跃，左 Ctrl 蹲下。R 回到初始位置并恢复技能和训练靶。
- T 显示或收起所选训练靶，F 切换无冷却。工坊岛屿默认是 40 米见方的空场，B 可升降练习墙。花村可利用建筑练习撞墙。
- 左键四发手炮，自动回充。右键按住蓄力，松开前冲，蓄力时左键取消。前冲中或结束瞬间按空格保留动量。
- E 裂地重拳。技能就绪且落点在平台内时，平地和空中都能看到蓝色扇形框。平地向前约 8.22 米，伤害 49。空中俯瞄最远 15 米，伤害随滞空时间增加，最高 125。按左 Shift 上勾，在最高点按 E 可以练习满伤。落地后准星下方会短暂保留最终伤害。V 近战。
- Q 起飞进入斜俯视角，WASD 或鼠标移动落点，按住右键拉高视角，左键或再次按 Q 确认落下。自由训练中大招随时可用。
- 在操作设置中用滑块调节满蓄力时间。可选 1.00–2.00 秒，默认 1.40 秒，步长 0.01 秒。音效和蓄力指示同步变化。按 R 重置场地不会重置设置。

## 花村路线

- 街机厅的二、三楼各占大厅约一半。上西侧楼梯到二楼，沿后墙转上三楼。走一楼西侧门可绕到货车停靠的街口。
- 中门正对的圆角拉面店封闭，从左右两条巷道绕到第二栋写真馆才可穿楼。二楼有转角天桥，沿电表墙走可进带窗的小房间。经过寿司店和大门可到 A 点。
- 从钟楼背面走下台阶，沿崖边经另一段台阶接入木廊，在尽头两盏灯笼之间右转进入樱花庭院。也可以从 A 点沙庭穿过木桥下方，经前移茶室和红门抵达庭院。
- 庭院中央小亭两侧相通，正面是格栅。沿右侧石阶上行可到挑台和有顶回廊，转角的门通往鱼像石庭。挑台下方另有通道，走到正桥下，从靠近入口的台阶上 B 点。
- 从茶室出侧门，经短廊到悬崖。面向对面悬廊的开口，略向左转，按左 Shift 升起，接约半秒右键蓄力，松开后越过缺口。落在临崖石路后沿长凳走，上木阶再右转进大殿。落崖后会重置到所选起点。
- B 点两盏方灯立在实心台基上。沿台阶上到稍高的后侧地面，双龙画左右两道门都通向防守方灯笼厅。从守方门厅的侧门进入楼梯间可回到高台。站在二楼面朝庭院时，往左通外廊，往右通临崖木架露台。
- 花村内按 H 可隐藏或恢复双臂和界面，按 T 可开关训练靶。使用起点菜单可以直接切换场景。

![街机厅和 D.Va 海报](docs/arcade.jpg)

## 范围和制作

花村以提供的截图、结构图和安娜多角度图片为依据。位置关系参考了[Orhin 的分区立体图和全图](https://www.furiouspaul.com/overwatch/hanamura/)、[俯视图与出生点说明](https://ow.17173.com/content/07222025/165158517.shtml)、[B 点分层通道](https://ow.17173.com/content/01022017/090026640.shtml)、[正门和临崖路线](https://dignitas.gg/articles/an-overwatch-guide-to-attacking-hanamura-point-b)和[走位视频的配套说明](https://www.gosugamers.net/overwatch/features/40754-short-cuts-3-hanamura)。场景参考了[建筑与庭院图集](https://philipklevestav.artstation.com/projects/g2NEGP)及[街道道具与照明](https://helderp.artstation.com/projects/rRN69G)。建筑尺寸、灯光与间距为目测估算。「竜頭蛇尾」挂轴和街机厅门头的两组文字取自游戏录像，经透视校正后离线加载。街机厅的 D.Va 人物海报使用竖幅游戏截图，机台屏幕和灯箱分别取同图的人物与底部标志。其余海报和机台演示使用原创插画，门头像素浮雕按录像建模。其余商铺招牌沿用原设计。B 点双龙画取自正面场景截图，画面下缘按屋脊轮廓收边。近看清晰度受截图限制。重生室在自由训练中是可选起点，不计占领进度，不自动切换重生位置。建筑、台阶和庭石使用简化碰撞体，门窗、垂檐和岩石轮廓的碰撞与可见形状有差异。

这是一个非官方的本地第一人称练习原型。游戏录像用作建模、动作和时序参考。visor.js 使用从游戏录像中提取的头像和技能等界面素材，相关游戏图像归原权利人所有。双臂为 Blender 制作的独立网格，待机与张手为不同姿势，位移和转动由 Three.js 驱动。第三人称能量人影仅在大招期间出现。无联网、敌方攻击或原版配音。动作、弹道、碰撞体和伤害为近似实现，特殊地形身法没有完整复刻。

## 源码

- hanamura-arcade.js 负责街机厅，hanamura-town.js 负责街道、转角天桥和店铺，hanamura-mid.js 负责茶室、庭院和城前高低通路，hanamura-castle.js 负责城内、天守阁外立面和守方重生室。游戏链接后可加 `#hanamura/attack` 直达进攻起点，其他起点依次为 `town`、`a`、`tea`、`garden`、`b`、`defense`。
- hanamura-link.js 生成 A 点后廊，hanamura-porch.js 和 hanamura-statue.js 分别生成临崖露台和鱼像石庭。hanamura-layout.js 统一大殿和廊桥的高度、朝向、出生点和碰撞坐标。hanamura-signs.js 绘制招牌，hanamura-surroundings.js 生成街区外围。build.js 将双龙画素材 hanamura-front.png 内嵌至离线游戏。
- 运行 `node hanamura-walk-check.js` 在固定步长下验证整图，包括出生位置、通行、跨越缺口和边界。打包后 `node courtyard-check.js --route` 用本地 Edge 走完整条路线和支线，输出实机图。改用 `--links` 检查石庭接缝、二层横廊和街机厅侧门，改用 `--compare` 检查庭院和街区俯视图、侧室与台基，改用 `--tour` 只检查新增起点。运行 `node hanamura-views.js` 以相同的地图与渲染流程输出固定机位图，镜头只在测试时启用。
- hanamura.js 生成钟楼、木桥、临崖木廊和公共材质。hanamura-stairs.js、hanamura-gate.js、hanamura-west.js 分别生成石基楼、大门与红楼、西侧高台。garden.js、scenery.js 和 bell.js 分别生成庭院、远景植被和铜钟。courtyard-pass.js 负责花村的屏幕空间环境光遮蔽和色调映射。field.js 处理台阶、障碍、视线和落点。
- ana.glb 已包含服装、面部和护甲贴图。需要重新生成时使用 `blender -b --factory-startup -t 3 -P build_ana.py`。Windows 下贴图生成阶段另外需要含 NumPy 的 Python，可通过环境变量 `ANA_TEXTURE_PYTHON` 指定。
- 打包后运行 `node courtyard-check.js` 检查实际离线页面的选图、安娜受击与刷新、台阶通行、上勾拳登台与上瓦顶、钟楼和侧楼的 Q 落点及返回岛屿。运行 `node regression-check.js` 检查 E 的落点和视角，`node motion-check.js` 检查动作连续帧。三个检查脚本均使用本机 Edge。
- 仓库包含左前臂、右拳套及双侧上臂的 GLB 模型。若要生成可编辑的 Blender 工程和对应的 GLB，请使用 Blender 5.3 以后台方式分别运行 build_left.py、build_right.py 和 build_upperarms.py，例如 `blender -b -P build_left.py`。
- motion.js 负责肘部连接、双手轨迹和大招镜头。
- 安装 Node.js，在仓库根目录依次运行 `npm ci`、`npm test` 和 `npm run build`，生成 `Re-Hanamura.html`。preview.js 使用本机 Edge 实测启动、锁定鼠标、技能及暂停恢复。
- 天空来自 [Kloppenheim 05 (Pure Sky)](https://polyhaven.com/a/kloppenheim_05_puresky)，作者 Greg Zaal、Jarod Guest，CC0。dome.gz 由 sky.hdr 预处理而成。
- 参考[官方工坊说明](https://news.blizzard.com/en-gb/article/23303016/workshop-update-grants-unprecedented-power-for-creators)、[2017 年 7 月技能介绍](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2017/07/)、[2019 年 10 月蓄力改动](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2019/10/)及[2020 年 1 月上勾改动](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2020/1/)。
