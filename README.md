# Cindy Pet

Cindy 聊天输入框上的 3D 宠物。现在有小猫、小狗和小蜥蜴，在插件详情的「装扮与取名」里换宠物、取名字、改样子。每只各自记住名字和装扮，来回换不会丢。

这里是源码。发布用的包在 [cindy-official-plugins](https://github.com/makecindy/cindy-official-plugins) 的 `cindy-pet/`，由这里的 `npm run build` 生成到 `dist/official`，内容逐字节一致。想做一只新宠物，看下面的「做一只新宠物」。

## 构建和检查

使用 Node.js 22.13 或更新版本和 npm。浏览器测试默认使用本机 Google Chrome，可用 `CHROME_PATH` 指定 Chromium 可执行文件。测试通过本地请求拦截加载构建文件，无需启动服务器。

```sh
npm ci
npm test          # 类型、构建、宠物生命周期、装扮页和 11 种语言
```

| 目录 | 用途 |
| --- | --- |
| `dist/official` | 正式包，内容就是官方仓库的 `cindy-pet/`。清单语言只放官方仓库要求的四种，界面文案有 11 种。 |
| `dist/cat3d` | 只供开发：猫狗并排的 `pets.html` 和装扮页离线预览 `wardrobe.html`。 |

版本号和更新说明写在 `ghost.json`。

`node trial.mjs` 从 `dist/official` 另出一份 `dist/trial`，插件 ID 是 `cindy-pet-trial`，名字带「试用版」，数据和更新都与正式版分开。宿主只显示一只宠物，本地安装的排在前面，所以装上试用版就会显示它，停用后正式版自动回来。后面可以跟一段 JSON（如 `'{"pattern":"bib"}'`），作为试用版第一次运行时的装扮和落点，存过数据后不再生效。

更多检查：`node --test tests/task.mjs tests/party.mjs tests/profileSync.mjs tests/perch.mjs tests/drag.mjs tests/fall.mjs tests/burst.mjs`，以及「代码在哪」一节里的各个浏览器测试。

在 Cindy Forge 中将 `dist/official` 的绝对路径作为 `ghost_forge_pack` 的 dir 打包。不要打包整个 dist、截图或测试代码。

聊天包的最低版本是 Cindy 0.1.184。

## 代码在哪

`cat3d/` 是宠物本身和装扮页，根目录是和宿主打交道的部分：`pet.tsx` 是聊天页入口，`mascot.ts` 管计时和手势，`winterCatCarry.ts` 管拎起和落地，`perch.ts` 管落点，`bridge.ts` 和 `composer-main.ts` 管读写数据，`profile.ts` 是保存的字段。装扮页的离线预览是 `dist/cat3d/wardrobe.html`。

- `cat3d/bridge.ts` 给 `bridge.ts` 包一层，让宠物事件到 `pet.tsx` 为止，不再被 SDK 逐条校验。`cat3d/mascot.ts` 和 `cat3d/winterCatCarry.ts` 在根目录的计时和拖放上加一层监听，坐标和回传时序不变。
- 聊天页不含 React，只有装扮页用它。`gl.ts` 是渲染器，描边只算宠物所在的那一块，`math.ts` 是向量和插值，`rig.ts` 是骨骼、姿势和网格，`clips.ts` 是动作节拍（`own` 标出猫只顾自己、不看鼠标的那一段），`party.ts` 是庆祝的随机变化，`stage.ts` 负责弹簧、视线和何时重绘。
- 显卡进程重置或电脑睡眠会让 WebGL 上下文短暂丢失。期间动作、拖放和睡眠照常计时，恢复后接着画。3 秒后仍没恢复就换一张新画布。
- 完全拿不到 WebGL2 时不显示猫，并发 `cindy:pet-visibility` 让宿主释放点击区。WebGL 回来后猫也会回来。装扮页收起展示区，名字和选项照常可改可存。
- 猫狗共用骨架、弹簧、上色、项圈、调度和任务判断，不同的都在 `rig.ts` 的 `Animal` 里：身体尺寸、耳朵、尾巴、姿势（`poses`）和动作（`moves`）。`stage.ts` 只按 `Animal` 办事，着色器只在 `DOG` 处分开，小蜥蜴用自己的一整份着色器（`fragment`）。`dog.ts` 是狗的身体、耳朵、头发、花纹和姿势，`dogClips.ts` 是动作，`dogTasks.ts` 是任务状态和庆祝。小狗由耳朵、尾巴、花纹、头发和两个颜色搭成，`dogAccent` 管耳朵、尾巴、蓬蓬头和花斑，呆毛跟头同色。`bodyOf` 按装扮给出身体，用到时才生成。加一种耳朵、尾巴、花纹或头发要改 `dog.ts`、`profile.ts` 和 `locales.json`。
- 小蜥蜴在 `lizard.ts`（身体、姿势、上色）、`lizardShader.ts`（皮肤、眼睛和嘴的着色器）和 `lizardClips.ts`（动作）。它的尾巴有 18 个引导点、30 节，会卷起来（`tail.coils`），手有三根脚趾（`hand`），头后有一根刺（`ear.crown`），会吐舌头（`flicks`，动作里的 `flick`），两只眼睛能各看各的（`stray`）。闲着时每隔 5 到 10 秒自己做点事（`moves.fidget`）：呼吸、两眼乱看、甩开尾巴再卷回、吐舌头，有任务时立刻停下。猫和狗没有这些，画面不受影响。
- [猫狗并排](dist/cat3d/pets.html) 可以直接打开，只供开发。`node tests/pets.mjs` 出动作总览、任务状态对照、搭配图和动图到 `dist/dog`。`node tests/dogs.mjs` 按 60 Hz 逐帧检查小狗的每个动作有没有跳帧、出框，结束后有没有回到原位，`node tests/lizards.mjs` 对六种颜色的小蜥蜴做同样的检查。`node tests/sameCat.mjs <另一版的 pet.html> [种子]`（`PET=dog` 比小狗）让两版宠物收同样的操作，逐帧逐像素比较，改共用代码后用它确认小猫没变。
- `node tests/wardrobe3d.mjs` 检查 3D 装扮页的转圈、拎起、保存、上下文恢复、无 WebGL 和 11 种语言的排版。`node tests/picker.mjs` 检查取色面板。
- `node tests/cat3d.mjs` 检查静止、隐藏、减弱动态、资源释放、无 WebGL，以及静坐、拎着、睡着时丢失再恢复。`node tests/actions3d.mjs` 用宿主事件逐个触发全部动作，检查每个都会开始、画出来并自己结束，后面加 `dog` 检查小狗。`PET=dog node tests/status3d.mjs` 用小狗走任务状态。`node tests/cat3dPerf.mjs` 对比猫、狗和小蜥蜴的帧数、CPU 和体积。隔离宿主测试加 `--absent` 检查拖动中丢失上下文，以及无 WebGL 时点击能否穿到聊天。
- `node tests/upgrade.mjs <0.1.4 包目录>` 先用线上 0.1.4 保存装扮和落点，再用正式包读同一份数据，检查外观、名字和位置不变。

## 做一只新宠物

小狗和小蜥蜴都是这样加进来的，照着它们做。所有宠物共用骨架、弹簧、上色、项圈、调度和任务判断，一只宠物自己的东西都在 `rig.ts` 的 `Animal` 里。

1. **身体**：新建 `cat3d/<宠物>.ts`，参照 `cat3d/dog.ts` 写出 `Animal`：头（`skull`，在头部空间里的外壳）、耳朵（`ear`，含点中判断 `hit`）、尾巴（`tail`）、姿势（`poses`，`sit`、`stand`、`sleep`、`held`、`fall` 等全套）、上色（`look`）和眼睛（`eye`）。着色器里要分开画的地方用 `shader` 打开一个宏，像小狗的 `#define DOG`；差得多就像小蜥蜴那样用 `fragment` 换一整份着色器。尾巴节数、手、头上的刺和舌头也都在 `Animal` 里，见 `lizard.ts`。
2. **动作**：`moves` 给出这只宠物的反应、问候、任务姿势和庆祝。参照 `cat3d/dogClips.ts` 和 `cat3d/dogTasks.ts`，没写的沿用小猫的。
3. **装扮和保存**：在 `profile.ts` 的 `pets` 里加上它，自己的字段加前缀（像 `dogName`、`dogFur`），小猫的字段保持原名，老用户升级后不受影响。`ghost.json` 里 `pet_profile` 的 `patch` 也要列出新字段。`bodyOf` 按装扮给出身体。装扮页在 `cat3d/Wardrobe.tsx`，文案在 `locales.json`，11 种语言都要有。
4. **清单不要动的地方**：聊天里的点击区 `hitArea` 和右键菜单 `menu` 改了会让所有人重新授权，所以新宠物沿用小猫的。
5. **检查**：`node tests/sameCat.mjs <改之前的 pet.html>`（`PET=dog` 比小狗）确认猫狗一个像素都没变；照 `tests/dogs.mjs` 和 `tests/pets.mjs` 给新宠物做逐帧检查和总览图；`node tests/cat3dPerf.mjs` 看帧数和 CPU。

## 互动场景

打字、拖拽和任务变化随时可以打断，猫从当时的姿态接着动。开启减弱动态时都不出现。

| 场景 | 怎么触发 | 会看到什么 |
| --- | --- | --- |
| 陪你想 | 连续打字后停笔约 2.6 秒 | 朝光标方向趴低探头，最多 8 秒。再按一个键马上起身。两次之间至少隔 15 秒。 |
| 追尾巴 | 快速连点尾巴三下 | 原地转一圈扑过去，有时抱住，有时扑空，然后洗脸。 |
| 揉肚皮 | 在猫身上按住约 0.45 秒不动 | 翻身露肚皮，再过约 3 秒抱住指针轻蹬一到三轮，然后躺着歇几秒：打哈欠、歪头看你或眯眼晃尾巴。之后偶尔再蹬，间隔不固定。松开就从当时的姿势翻回来。移动超过 5 像素就是原来的拎起。 |
| 庆祝 | 任务完成，或双击它 | 双击时八种方式随机来，任务完成按下一节的档位挑，最近两次用过的不会再出现：坐着弹起、四脚离地蹦、转一圈、踏步摇头、仰头得意、眨一只眼、趴下扭屁股、举双爪。每次的朝向、幅度、快慢、耳尾先后和笑眼停留也不同，约 1 到 2 秒。全部在开始时定好，播放中不再抽签。 |
| 开始任务 | 任务开始 | 先一沉，再竖起耳朵挺高，用力点一下头，约 1.3 秒。 |
| 作息 | 本机时间 | 23 点到 5 点犯困更早，约 6 秒入睡（白天约 12 秒）。5 点到 11 点第一次见面伸个懒腰、顺便打哈欠，每天一次。 |

### 看懂任务状态

宿主只给四个词：运行、等待、失败、空闲。`task.ts` 记账（干了多久、算不算结束），`mascot.ts` 决定何时露面（`data-task`），`cat3d/stances.ts` 是能一直保持的姿势。姿势摆好后不再重绘，只偶尔眨眼。打字、抚摸、拎起随时优先，之后回到当时的状态。

| 状态 | 样子 | 何时出现、何时收起 |
| --- | --- | --- |
| 干活中 | 坐直，尾巴竖起，眼神专注，仍会看鼠标 | 任务运行期间 |
| 等你确认 | 探身低头看下面的卡片，一只爪搭在边上。进来时拍两下，之后隔约半分钟到几分钟轻拍一次，间隔不固定且越来越长 | 宿主报告等待时，处理后立刻收起 |
| 失败 | 趴低贴着输入框，两耳耷下，尾巴垂着 | 出错后，到你再打字、碰它或开始新任务为止，满 3 分钟自己慢慢起来 |
| 完成 | 不到 10 秒只点一下头。10 秒到 5 分钟普通庆祝（弹起、踏步、得意、眨眼、扭屁股挑一种）。满 5 分钟连着来两段大的（蹦、转圈、举爪、弹起里挑） | 从运行到空闲，稳定 0.3 秒之后 |

- 时长只算运行，不算等你的时间。分界是 `task.ts` 的 `BRIEF_MS` 和 `LONG_MS`。
- 打开对话、切换对话或窗口重新可见时，只摆出当时的姿势，不补播。中途进来的任务不知道总时长，按普通庆祝处理。
- 手动停止和正常完成在宿主那里是同一个事件。指针在结束前 3 秒内停在输入框右端（停止按钮的位置）时只点头，用键盘停止则认不出来。
- 宿主的等待也包括排队、断网重连和额度等待，插件分不出来。
- 减弱动态时四种状态都是静态姿势，完成是举爪笑眼，保持 2.4 秒。

`node tests/status3d.mjs` 用宿主事件走各种切换，`node --test tests/task.mjs` 检查时长记账，宿主测试加 `--status` 用真实的挂载组件、鼠标和键盘走一遍。

宿主 v1 没有长按事件，松手后总会补发一次点按，所以由 `mascot.ts` 从 `down` 计时，并吞掉长按后的那次点按。「陪你想」只在原地转身，不发 `cindy:pet-position`，以免改动记住的落点。台沿以下的尾巴在聊天里点不到，点台沿以上那段。

`node tests/interactions3d.mjs` 检查每段的开始、正常结束、被打字、拖拽和任务打断、频率限制、早晚作息。`node --test tests/party.mjs` 用固定种子检查庆祝的变化、时长和不重复。宿主测试加 `--gestures` 用真实鼠标和键盘走一遍。

## 小狗

计时、触发方式和小猫完全一样，每一项都有狗自己的演法。

| 情境 | 小狗的样子 |
| --- | --- |
| 干活中 | 坐直，隔 8 到 13 秒轻摇几下尾巴，其余时间不重绘 |
| 等你确认 | 歪头看你，抬一只爪搭一下，间隔和小猫一样越来越长 |
| 失败 | 下巴贴地，皱着眉抬眼看你 |
| 完成 | 小任务点头。一般任务从扭动、蹦、转圈、趴低邀玩、作揖、打滚里随机，不连着重复。干得久连着两段大的 |
| 摸它、点它 | 吐舌头摇尾巴、趴低邀玩、搭爪、凑近闻 |
| 长按 | 翻肚皮，后腿一蹬一蹬 |
| 拎起 | 四腿垂着划动，眼睛看你。松手直接落下，不像小猫那样会扒墙 |
| 自己待着 | 后腿挠耳朵、抖毛、舔鼻子、刨窝、伸懒腰 |

聊天里的点击区由清单的 `hitArea` 决定，改动它会让所有人重新授权，所以沿用小猫的。垂耳伸出去的一小截点不到，点靠近头的那半边。框内的耳朵和尾巴按狗的外形判断。

## 小蜥蜴

计时和触发方式也跟小猫一样，不加右键菜单，点击区沿用小猫的，所以不用重新授权。

| 情境 | 小蜥蜴的样子 |
| --- | --- |
| 干活中 | 盯着看，尾巴偶尔松开再卷回，舔舔空气 |
| 等你确认 | 后腿站起来，双手合着，抬一只手朝你挥 |
| 失败 | 趴平，尾巴摊开 |
| 完成 | 小猫的庆祝，再加尾巴甩开弹回、吐舌头 |
| 摸它、点它 | 俯卧撑点头打招呼，吐舌头，舌头绕过来擦一只眼睛 |
| 自己待着 | 每隔 5 到 10 秒：呼吸、两只眼睛各看各的、尾巴整个甩开再卷回、连吐几下舌头。睡觉时尾巴卷得很紧 |

摸「耳朵」的位置在它两只眼睛的上沿。

## 聊天宠物落点

同一插件实例的所有对话共用最近一次主动拖放的落点。等小猫落稳再切换对话，打开后会按新输入框可移动宽度恢复原来的比例。Cindy 0.1.184 不向宠物传递任务标识。初始布局、取消拖动、宽度为零时都不会保存。窗口过窄时等宽度恢复再移动，开启减弱动态仍可记住位置。旧版没有存过位置，升级后需要先拖放一次。

[隔离输入框实渲](dist/perch/switch.png) · [测试数据](dist/perch/positions.json)。在下方的 Chrome 宿主测试命令后加 --perch 可重新检查切换对话、点击区域、窗口缩放及停用重启用。

快速拖动时，落点使用最后一条匹配的拖动坐标，超出输入框才收回边界。惯性影响悬摆和抓墙判定，不再横向推算落点。松手只开始一次下落，等宿主确认后再记住落点。失焦取消时，猫临时停在宿主放下的位置，重新挂载后仍恢复最近一次正常落地的位置。宿主 v1 不提供拖动编号，插件按当前阶段、预期落点和宽度过滤过期确认，保留宿主的减弱动态与超时落地处理。

加 `--burst` 检查快速折返、乱序释放、隐藏恢复和宿主超时。修前修后使用相同的鼠标轨迹。[同倍率实渲](dist/fast/compare.png) · [dev.7 轨迹](dist/fast/before/trace.json) · [dev.8 轨迹](dist/fast/after/trace.json)

加 `--flight` 在独立 Chrome 中使用 Cindy 0.1.188 的任务输入框挂载组件、命中区和沙箱转发，记录每帧位置、双向消息和内存 KV。加 `--dev14` 可用留存的旧页面对照。[dev.14 轨迹](dist/flight/before/trace.json) · [当前轨迹](dist/flight/after/trace.json)。新挂载时先读取已确认的落点，再显示猫。窗口恢复时若宿主已经结束下落，则停止旧动画回传。失焦或输入框锚点替换会由宿主取消捕获并立即落地。切换对话时若还没有收到落地确认，上一笔位置保持不变。

在隔离输入框测试命令后加 `--drag` 可检查快拖、边界、失焦、换宽、抓墙、切换对话和松手消息缺失。测试主动注入迟到的落地消息。[同倍率截图](dist/drag/comparison.png) · [修前轨迹](dist/drag/before/events.json) · [修后轨迹](dist/drag/after/events.json)

## 数据与挂载

插件通过顶层 `settingsHtml` 嵌入装扮页。详情页通过同源 `/kv` 读写原实例顶层的 `nickname`、`fur`、`eyes`、`pattern`、`collar`。`pet` 是现在养的（`cat`、`dog` 或 `lizard`，没存过就是猫），小狗用自己的 `dogName`、`dogEars`、`dogTail`、`dogHair`、`dogPattern`、`dogFur`、`dogAccent`、`dogCollar`，小蜥蜴用 `lizardName`、`lizardSkin`、`lizardPattern`、`lizardCollar`。PUT 会替换整份数据，因此写入前重读并合并改动字段。读取失败时禁用保存，保存失败保留草稿。多个页面同时写入同一字段可能相互覆盖。

聊天宠物使用页面私有工具 `pet_profile`，让宠物和右键装扮页访问同一份实例数据。除上述各项外，宠物在收到主动拖放的落地确认后，保存相对位置 petPerch.ratio 和用于丢弃旧请求的时间戳 at。早上伸过懒腰后，再存一个当天日期 petMorning（如 `Fri Dec 25 2026`），每天覆盖，不记录时刻和其他行为。工具对模型不可见。插件不请求网络、文件或聊天正文权限。空配置直接渲染无名黑猫，SDK 连接后读取外观，可见时每 5 秒刷新，悬停也会触发刷新。悬停时不显示名字。右键菜单只有一项「Cindy Pet」，打开装扮页。

[挂载协议](https://github.com/makecindy/cindy/blob/59ac8f8fd2b00bb0ba69cc447acd696a03ec24b0/apps/desktop/resources/system-skills/cindy-plugin-creator/references/plugin-host-ui.md) 来自 Cindy #19766。聊天画布为 88 × 84 CSS 像素，宠物本体按 38 × 37 的盒子定位，底部预留 24 像素给下垂的尾巴与后腿，该区域允许点击穿透。只接收父窗口的 v1 宠物事件，收到布局后再处理互动。视线只跟随宿主转发的聊天区指针或预览内指针。页面隐藏时停绘并暂停刷新，释放时移除监听与渲染内容。

## 宣传片

`node promo/render.mjs en`（或 `zh`，小狗的短片是 `dog`）用真实的 3D 聊天页逐帧渲染 1080×1080、60 帧的短片到 `dist/promo`，需先构建并装有 ffmpeg。字幕在 `promo/copy.json`，猫和狗的分镜在 `promo/cat.js` 和 `promo/dog.js`，共用的放映部分在 `promo/film.js`，配乐和音效由 `promo/music.mjs` 合成，不含外部素材。各镜头会微调快慢，让切镜落在小节线上。只改音乐时运行 `node promo/music.mjs en`，不用重新渲染画面。后面加秒数（如 `en 3,12.5`）只出静帧。

## 可选的宿主组件集成测试

额外准备已装好工作区依赖的 Cindy 源码目录。下列命令中的变量分别指向源码根目录、独立 Electron 可执行文件和待验证的本地插件安装目录。测试只读源码与安装文件，使用临时数据，不启动 Cindy 主程序。

```sh
node tests/host.mjs "$CINDY_SOURCE"
node tests/host.mjs "$CINDY_SOURCE" --electron
"$ELECTRON" tests/electron.cjs "$PLUGIN_DIR"
```

第一条校验关键文件版本、清单、授权、设置项数量和数据读写。在 Chrome 中运行原版挂载组件、沙箱转发与 KV 处理器，使用模拟聊天外壳、传输回执和内存数据，检查首次启用、打字、保存重开、宠物同步、右键、停用与重启用。查看 [聊天隔离测试](dist/chat-isolated.png)、[深色详情](dist/detail-dark.png)、[浅色详情](dist/detail-light.png)。后两条生成测试用页面处理器，并在独立 Electron 中加载安装文件，检查表单和内嵌高度。[已安装文件的详情区截图](dist/installed-detail.png) 只展示设置区域。上述测试不替代完整客户端验收。 加上 --physics 选项可在 Chrome 输入框中复测拖放和睡眠首键并输出 dist/physics/surface.json。

## 桌面实机验收

1. 在支持 #19766 的桌面端安装聊天包，批准清单对应的宠物事件与页面工具。启用后打开已有本机对话或群聊主输入框，无需发送消息或打开装扮。检查猫爪贴住上沿，不挡输入。空白页、远程任务、共享访客和群聊线程不挂载。若有多个宠物来源，宿主只展示排序首个有效实例。
2. 验证点击、双击、拖放、右键、输入时前爪动作和减弱动态效果。保存名字与外观后切换任务，重开检查设置。关闭输入区域或隐藏窗口后应停止活动。
3. 分别验证停用、撤权和卸载后猫与点击区域都消失，重新启用或授权后按宿主规则重新挂载。

## 来源

小猫最早改自 Cindy 桌面端的冬季黑猫（[makecindy/cindy 59ac8f8](https://github.com/makecindy/cindy/tree/59ac8f8fd2b00bb0ba69cc447acd696a03ec24b0/apps/desktop/src/renderer/components/xmas)，Apache-2.0）。现在的 3D 宠物仍沿用其中的计时、手势和拎起落地逻辑（`mascot.ts`、`winterCatCarry.ts`、`winterLure.ts`）。`reference/` 下是这些原件，按 `reference/SHA256SUMS` 验证，只供对照，不进包。小蜥蜴改自 [Loopyla](https://github.com/Loopyla) 在 [#1](https://github.com/kirozeng/cindy-pet/pull/1) 投稿的 Little Lizard（Apache-2.0），换到了猫狗共用的骨架上。署名见 `NOTICE`。
