# Bangumi 外部事实

依据：保存的 bgm.tv 格纳库与收藏页 HTML、配套 CSS、格纳库脚本、chiiLib，以及浏览器中的登录／匿名格纳库只读响应。个人页结构参考用户帖子项目的实测。

## 头像菜单

bgm.tv 登录好友页的静态样本中，右上角菜单为 `.idBadgerNeue > #badgeUserPanel`，同一 `li.group` 内依次有“小组”和“好友”两个链接。“小组”使用同源绝对地址 `/user/{key}/groups`，标识属于登录查看者。

人工实测：在 bgm.tv、bangumi.tv 和 chii.in 登录后检查的非个人页中，原生头像菜单均存在，“小组”链接指向当前域的 `/user/{key}/groups`。

## 个人页

- 个人导航是 `#headerProfile .navTabs`。日志链接含用户标识，小组项可作插入锚点；收藏项带下拉菜单。选中态在锚点上。昵称可能被扩展替换为纯文本，整个 h1 还包含用户名和按钮。
- 二级导航的背景和边框来自 `.navSubTabsWrapper`；外层 `.subjectNav` 可能还含一级导航。
- `#main.mainWrapper` 可能为空。正文与 footer 同父，列 ID 和宽度随栏目变化。好友排序会在列前插入排序条，好友标签可能在列内增加一列，原始 HTML 看不到这些节点。
- chii.in 的匿名或自动化请求可能返回 Cloudflare 挑战页，这与浏览器的 CORS 拒绝是不同现象。

## 格纳库响应与运行后 DOM

当前域 `/dev/garage` 的登录和匿名样本均一次返回主列表 `.gadgetList.list_all`，推荐区另列。作者链接可用用户名或数字 UID，观察到过不同用户共用昵称。匿名样本没有启停按钮。

原始标签在隐藏的 `.tags` 中，分类配置来自内联 `tagCategories`。保存页可能已有脚本生成的可见标签和扩展注入。原站按位置计数、按集合包含筛选；后续标签与分类同名时，两者会得出不同结果。

## 原生样式的适用范围

| 场景 | 原站规则与陷阱 |
| --- | --- |
| 布局 | 格纳库桌面外框约 1000px，列表 700px、间距 15px、侧栏 280px，640px 以下单列。其他个人页的祖先可能仍有 1000px 最小宽度，作者样式的 flex 也可能压过 hidden。 |
| 卡片 | `.text` 提供 14px 字号、150% 行高，缺少它时可能继承 body 的 18px 行高。`#timeline` 限定图标定位、信息区 60px 缩进和浅深色点线；头像、标签和 `span.tip_j` 灰字有全局规则。 |
| 侧栏 | 搜索框和分类胶囊有全局规则，面板底色、边框、圆角、标题条和留白依赖 `#columnSubjectBrowserB .sideInner`。搜索框依赖 `.search > .searchBar > .inner` 层级。分类布局来自内联 CSS；原站脚本将关联标签放在所属组子分类之后，未生成样式表中的关联区标题。 |
| 控件 | `.browserTools` 与 ID 版本共享主题样式，内部 `.filters a`、重置链接 `a.l` 和 `a.chiiBtn` 均限定元素类型。原站胶囊的 input 使用 `display:none`，无法获得键盘焦点。 |
| 高亮 | 原站脚本在标题和简介中插入 `mark`，配套 CSS 沿用浏览器默认配色；标签整枚使用 `.badge_tag.highlighted` 的蓝底白字。 |

裁剪样本时保留祖先、媒体查询和主题上下文。只比较全局类会漏掉继承和选择器作用域造成的差异。

## 启停协议

静态 chiiLib 的 `gadget.initToggleButtons` 直接绑定现有锚点。请求使用 GET、同源凭证和 `X-Requested-With: XMLHttpRequest`，按 `response.ok` 切换按钮。

脚本直接向 href 追加 `?ajax=1`，而动作链接可能已有包含 `gh` 的查询串。服务端对参数拼接、登录跳转和实际状态的处理仍待授权实测。保存页中的动作链接含查看者凭证，样本与日志须脱敏。
