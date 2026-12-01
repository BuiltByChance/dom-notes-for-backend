# 08　Shadow DOM 中的查询、插槽与事件

一个订单卡片组件从页面接收标题、绘制按钮，再把「选中订单」事件交给外层订单列表处理。做这三件事时，浏览器分别关心节点属于哪棵树、节点分配给哪个插槽，以及事件沿哪条路径传播。

在本地实验页运行本章的三个实验。下面的控制台片段也可独立运行。`host` 表示页面上的宿主元素，`shadow` 是通过 `attachShadow()` 创建的影子根。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#08-boundaries) · [本地实验页](../index.html#08-boundaries) · [完整源码](../examples/08-boundaries.js)

## 1. 在宿主和影子根中查找按钮

**问题**　页面明明显示组件内的按钮，为什么 `host.querySelector("button")` 返回空值？

```js
{
  const host = document.createElement("section");
  document.body.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const button = document.createElement("button");
  shadow.append(button);
  console.log(host.querySelector("button"), shadow.querySelector("button") === button);
  console.log(host.shadowRoot === shadow, button.getRootNode() === shadow);
  console.log(button.getRootNode({ composed: true }) === document);
  host.remove();

  const closedHost = document.createElement("section");
  const saved = closedHost.attachShadow({ mode: "closed" });
  console.log(closedHost.shadowRoot, saved.host === closedHost);
}
```

**预期**　四行依次为 `null, true`、`true, true`、`true`、`null, true`。

宿主和按钮位于两棵节点树中，从影子根开始查找才能命中这个内部按钮。对已连接的按钮，`getRootNode()` 返回影子根，传入 `{ composed: true }` 则沿宿主继续找到文档。`open` 让调用方可以通过 `host.shadowRoot` 获取根，`closed` 让此属性返回 `null`，创建方手中保存的根引用仍然有效。[DOM Standard · Shadow tree](https://dom.spec.whatwg.org/#shadow-trees) · [querySelector](https://dom.spec.whatwg.org/#dom-parentnode-queryselector) · [getRootNode](https://dom.spec.whatwg.org/#dom-node-getrootnode) · [shadowRoot](https://dom.spec.whatwg.org/#dom-element-shadowroot)

## 2. 把标题分配给具名插槽

**问题**　组件通过 `<slot name="title">` 显示页面提供的标题。标题显示在插槽处以后，`title.parentNode` 指向谁？

```js
{
  const host = document.createElement("section");
  const shadow = host.attachShadow({ mode: "open" });
  const slot = document.createElement("slot");
  slot.name = "title";
  slot.textContent = "无标题";
  shadow.append(slot);
  const contents = () => slot.assignedNodes({ flatten: true }).map(n => n.textContent);
  console.log(slot.assignedElements().length, contents());

  const title = document.createElement("strong");
  title.slot = "title";
  title.textContent = "订单 42";
  host.append(title);
  console.log(contents(), slot.assignedElements()[0] === title);
  console.log(title.parentNode === host, title.assignedSlot === slot);
  title.slot = "other";
  console.log(slot.assignedElements().length, contents());
}
```

**预期**　`0, ["无标题"]` → `["订单 42"], true` → `true, true` → `0, ["无标题"]`。

默认按名称分配时，浏览器把宿主下带有 `slot="title"` 的直接子元素分配给同名插槽。可以从这个元素出发分别读取两个关系。`parentNode` 保留宿主，`assignedSlot` 指向插槽。分配列表为空时，`assignedElements()` 得到空数组，使用 `assignedNodes({ flatten: true })` 可以读到后备文本。[DOM Standard · 分配插槽](https://dom.spec.whatwg.org/#find-a-slot) · [HTML Standard · slot 元素](https://html.spec.whatwg.org/multipage/scripting.html#the-slot-element) · [HTMLSlotElement.assignedNodes](https://html.spec.whatwg.org/multipage/scripting.html#dom-slot-assignednodes)

## 3. 组件内外接收订单选择事件

**问题**　组件内的按钮派发 `order-select`，列表在宿主的外层使用普通冒泡监听器。怎样让它拿到订单号？它看到的 `event.target` 是谁？

```js
{
  const list = document.createElement("article");
  const host = document.createElement("section");
  list.append(host);
  const shadow = host.attachShadow({ mode: "open" });
  const button = document.createElement("button");
  shadow.append(button);

  shadow.addEventListener("order-select", e => console.log("内层", e.target === button));
  list.addEventListener("order-select", e => {
    console.log("外层", e.target === host, e.composedPath()[0] === button, e.detail.id);
  });
  function send(bubbles, composed) {
    button.dispatchEvent(new CustomEvent("order-select", {
      bubbles, composed, detail: { id: "0042" }
    }));
  }
  send(true, false);
  send(false, true);
  send(true, true);
}
```

| 调用 | 影子根上的监听器 | 宿主外层 `list` 上的监听器 |
| --- | --- | --- |
| `send(true, false)` | `内层 true` | 无输出 |
| `send(false, true)` | 无输出 | 无输出 |
| `send(true, true)` | `内层 true` | 接着输出 `外层 true true "0042"` |

`bubbles` 控制普通祖先上的冒泡，`composed` 控制本例中从内部按钮发出的事件能否越过影子根。表中两个监听器都使用默认的非捕获模式。第二行的结论仅适用于表里的两个位置，宿主对跨界事件有特殊的目标阶段行为。[DOM Standard · 事件分发](https://dom.spec.whatwg.org/#concept-event-dispatch) · [ShadowRoot](https://dom.spec.whatwg.org/#interface-shadowroot)

对同一次跨界派发，内层监听器的 `event.target` 是按钮，外层监听器的 `event.target` 会被重定向为宿主。在这个开放影子树中，外层监听器执行期间可以通过 `composedPath()[0]` 看到按钮。业务处理器直接读取组件提供的 `event.detail.id`，就无需依赖按钮的标签或内部结构。[DOM Standard · 重定向算法](https://dom.spec.whatwg.org/#retarget) · [composedPath](https://dom.spec.whatwg.org/#dom-event-composedpath) · [CustomEvent.detail](https://dom.spec.whatwg.org/#dom-customevent-detail)

## 闭卷自测

1. 第一段中把 `host.remove()` 挪到测量根之前。`button.getRootNode({ composed: true })` 会返回什么？
2. 在第二段只把 `title` 的 `slot` 改名。原 `title` 的父节点与分配插槽分别是什么？
3. 在第三段把 `mode` 改成 `"closed"`。最后那次派发时，外层的两个布尔值和订单号会怎样变化？

<details>
<summary>核对答案</summary>

1. 会返回已脱离文档的 `host`。跨过影子根之后，宿主就是其所在树的根。
2. `parentNode` 仍是 `host`。当前影子树里没有 `other` 插槽，`assignedSlot` 为 `null`。
3. 外层输出 `外层 true false "0042"`。目标仍会重定向到宿主，封闭影子树内部的按钮从外层可见的路径中隐藏，业务负载仍在 `detail` 上。

</details>

---

[回到复习目录](../README.md) · [下一章 · 09 · 综合练习：工单队列](09-case-study.md)
