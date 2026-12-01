# 后端开发者的 DOM 复习笔记

DOM 是浏览器把文档表示成的一棵对象树。服务端返回的 HTML 或 JSON 是输入，页面里的节点、控件当前值和事件监听器则有自己的身份与生命周期。这份笔记从一段 HTML 的解析开始，最后用一张工单表把这些概念串起来。

**[在线运行实验](https://builtbychance.github.io/dom-notes-for-backend/)** · **[下载笔记与源码](https://github.com/BuiltByChance/dom-notes-for-backend/archive/refs/heads/main.zip)**

## 怎么复习

先读每节开头的问题，写下你预测的值、顺序或节点关系，再打开同名实验。点击「运行」后展开「通过」或「失败」可对照每项断言的预期和实际值。单次运行会保留现场，可以在开发者工具的元素面板里检查。最后用章末自测回忆原因。

解压仓库后，也可以直接用桌面浏览器打开根目录的 `index.html`，点击「运行全部实验」。全部 **32 个实验**都能离线运行，不用安装 npm 包、启动后端或提供账号。需要通过 HTTP 调试时，在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 `http://127.0.0.1:8000/`。

本版在 Chrome 和 Edge 中分别以本地文件和 HTTP 两种方式验证。完整运行的预期汇总为 **32/32 个实验通过，107 项断言**。

## 按问题复习

| 章节 | 要能回答的问题 | 在线实验 |
| --- | --- | --- |
| [01 · 节点与树](docs/01-tree.md) | 为什么 HTML 里直接写的 `tr` 多了一层父节点？缩进算不算子节点？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#01-tree) |
| [02 · 查询与集合](docs/02-query.md) | 同一批元素，为什么保存下来的两个集合在插入后长度不同？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#02-query) |
| [03 · 节点变更](docs/03-mutation.md) | 把一行移动到另一个列表，原引用和监听器还能用吗？克隆呢？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#03-mutation) |
| [04 · 事件与委托](docs/04-events.md) | 点击按钮里的图标，列表监听器如何定位按钮？谁能取消默认行为？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#04-events) |
| [05 · 表单与提交](docs/05-forms.md) | 默认值和编辑值如何分离？服务端能收到哪些同名字段？ | [3 个实验](https://builtbychance.github.io/dom-notes-for-backend/#05-forms) |
| [06 · 加载与变更通知](docs/06-lifecycle.md) | 什么时候可以访问元素？连续修改两次，观察者会被调用几次？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#06-lifecycle) |
| [07 · 数据与渲染](docs/07-rendering.md) | 备注里的标签怎么原样显示？元素宽度包含哪些边？ | [4 个实验](https://builtbychance.github.io/dom-notes-for-backend/#07-rendering) |
| [08 · Shadow DOM](docs/08-boundaries.md) | 为什么能看到按钮却查询不到它？组件外的监听器看到谁？ | [3 个实验](https://builtbychance.github.io/dom-notes-for-backend/#08-boundaries) |
| [09 · 综合练习：工单队列](docs/09-case-study.md) | 同名工单经过筛选、重绘和点击后，怎样定位正确的业务 ID？ | [2 个实验](https://builtbychance.github.io/dom-notes-for-backend/#09-case-study) |

初次通读可以分三轮。第一轮用 01–03 理清节点身份和查询结果。第二轮用 04–06 跟踪一次输入，从监听器一直追到提交字段和异步观察回调。第三轮用 07–09 处理接口数据，并在工单队列里手动完成一次筛选和办结。

## 规范入口

各章在对应实验旁链接具体条款。遇到不同浏览器表象时，可以顺着这些入口找到定义或算法。

- **节点、选择、变更、事件和观察者**由 WHATWG DOM Standard 定义。[DOM Standard](https://dom.spec.whatwg.org/)
- **HTML 解析、文档加载、控件和提交**由 WHATWG HTML Standard 定义。用 `FormData` 观察提交字段时，构造接口在 XHR 标准，收集字段的规则在 HTML 标准。[HTML Standard](https://html.spec.whatwg.org/multipage/) · [FormData](https://xhr.spec.whatwg.org/#interface-formdata) · [构造表单条目](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-entry-list)
- **元素几何和视口坐标**见 CSSOM View。读实验里的矩形时，先确认量的是哪个盒子、坐标相对于哪里。[CSSOM View](https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect)
