# 上勾拳模拟器

在 GitHub 上打开 [上勾拳模拟器.html](./上勾拳模拟器.html)，点击 **Download raw file** 下载。用桌面版 Edge 或 Chrome 打开下载的文件，点击「进入训练」。这一个文件已包含场景、模型、声音和界面，离线可用。需要启用 WebGL 2，浏览器在点击后会锁定鼠标，Esc 解锁并暂停。

## 训练

- WASD 移动，空格跳跃，左 Ctrl 蹲下。R 回到初始位置并恢复技能和训练靶。
- T 切换训练机器人，B 切换练习墙，F 切换无冷却。默认 40 米见方空场。打开 T 和 B 后，对准中间目标蓄满松开，可以测试撞墙伤害。
- 左键四发手炮，自动回充。右键按住蓄力，松开前冲，蓄力时左键取消。前冲中或结束瞬间按空格保留动量。
- E 裂地重拳。技能就绪且落点在平台内时，平地和空中都能看到蓝色扇形框。平地向前约 8.22 米，伤害 49。空中俯瞄最远 15 米，伤害随滞空时间增加，最高 125。按左 Shift 上勾，在最高点按 E 可以练习满伤。落地后准星下方会短暂保留最终伤害。V 近战。
- Q 起飞进入斜俯视角，WASD 或鼠标移动落点，按住右键拉高视角，左键或再次按 Q 确认落下。自由训练中大招随时可用。
- 在操作设置中用滑块调节满蓄力时间。可选 1.00–2.00 秒，默认 1.40 秒，步长 0.01 秒。音效和蓄力指示同步变化。按 R 重置场地不会重置设置。

## 范围和制作

这是一个非官方的本地第一人称练习原型。三段游戏录像用作建模、动作和时序参考。visor.js 使用从第二段录像 40.33 秒处提取的头像和技能等界面素材，相关游戏图像归原权利人所有。双臂为 Blender 制作的独立网格，待机与张手为不同姿势，位移和转动由 Three.js 驱动。第三人称能量人影仅在大招期间出现。无联网、敌方攻击或原版配音。动作、弹道、碰撞体和伤害为近似实现，特殊地形身法没有完整复刻。

## 源码

- 仓库包含左前臂、右拳套及双侧上臂的 GLB 模型。若要生成可编辑的 Blender 工程和对应的 GLB，请使用 Blender 5.3 以后台方式分别运行 build_left.py、build_right.py 和 build_upperarms.py，例如 `blender -b -P build_left.py`。
- motion.js 负责肘部连接、双手轨迹和大招镜头。上勾参考第二段录像 42.58–43.33 秒，裂地参考 76.87–77.54 秒。第三段录像 6.50–9.36 秒对应大招镜头、能量人影和光柱，11.95–12.15 秒对应 E 技能落点框。
- 使用 Node.js、npm ci、npm test 和 npm run build 运行测试并打包单文件。preview.js 使用本机 Edge 实测启动、锁定鼠标、技能及暂停恢复。
- 天空来自 [Kloppenheim 05 (Pure Sky)](https://polyhaven.com/a/kloppenheim_05_puresky)，作者 Greg Zaal、Jarod Guest，CC0。dome.gz 由 sky.hdr 预处理而成。
- 参考[官方工坊说明](https://news.blizzard.com/en-gb/article/23303016/workshop-update-grants-unprecedented-power-for-creators)、[2017 年 7 月技能介绍](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2017/07/)、[2019 年 10 月蓄力改动](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2019/10/)及[2020 年 1 月上勾改动](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2020/1/)。
