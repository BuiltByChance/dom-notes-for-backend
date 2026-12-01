# 06 · 何时可以读取文档，何时能收到变更

一次 API 响应已经到达，与对应的视图已经挂载，是两个时刻。浏览器里也要区分 HTML 解析、脚本执行、事件分派和微任务检查点。本章用实际记录的顺序判断依赖关系。

本地打开实验页，运行本章四个同名实验。加载实验每次新建一份子文档，能在不刷新外层实验页的情况下重放解析过程。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#06-lifecycle) · [本地实验页](../index.html#06-lifecycle) · [完整示例](../examples/06-lifecycle.js)

## 6.1 在新文档中观察解析、脚本和就绪事件

先猜一个结果：把脚本放在 `<p id="later">` 前面，什么时候 `querySelector("#later")` 能找到它？实验用普通内联脚本和两个外部经典脚本，记录标签、`document.readyState` 和查询结果。外部脚本的 `src` 使用内含代码的 `data:` URL，下载速度无需参与实验设置。[HTML Standard · script 执行模式](https://html.spec.whatwg.org/multipage/scripting.html#attr-script-defer) · [HTML Standard · 解析结束](https://html.spec.whatwg.org/multipage/parsing.html#the-end)

```html
<script>
  function mark(label) {
    console.log(label, document.readyState, !!document.querySelector("#later"));
  }
  mark("inline");
  document.addEventListener("DOMContentLoaded", () => mark("DOMContentLoaded"));
  window.addEventListener("load", () => mark("load"));
</script>
<script defer src="data:text/javascript,mark('defer')"></script>
<script async src="data:text/javascript,mark('async')"></script>
<p id="later">订单</p>
```

| 必须保持的先后关系 | 本例观测 | 原因 |
| --- | --- | --- |
| 内联脚本最先执行 | `inline / loading / false` | 解析器在这个脚本处停下，尚未读到段落 |
| `defer` 脚本随后执行 | `defer / interactive / true` | 解析已完成，延迟执行的经典脚本先于 `DOMContentLoaded` |
| 文档触发 `DOMContentLoaded` | `DOMContentLoaded / interactive / true` | 此文档中的延迟脚本已经运行 |
| 窗口最后触发 `load` | `load / complete / true` | 此文档中推迟加载完成的资源已处理 |

带 `async` 的脚本准备好就能执行。实验只断言它出现在本例的 `load` 前。缓存和调度会影响它与 `DOMContentLoaded` 的相对位置，把某一次观测到的顺序写成依赖条件会让初始化偶发失败。

如果初始化只依赖 DOM 已解析，可同时处理解析早期及后期接入的脚本。下面的判断与监听注册在同一段同步代码中完成。本实验在文档头部以及 `load` 监听器中分别调用一次，预期在两个时刻各记录一次初始化，且均能查到订单段落。[HTML Standard · 当前文档的就绪状态](https://html.spec.whatwg.org/multipage/dom.html#current-document-readiness) · [HTML Standard · DOMContentLoaded](https://html.spec.whatwg.org/multipage/parsing.html#the-end)

```js
function whenParsed(initialize) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
}
```

## 6.2 比较同步语句、微任务与计时器任务

在一个同步调用中，已经完成的 Promise 的 `then` 和 `queueMicrotask()` 都能排入微任务。到微任务检查点时，浏览器按入队顺序执行队列里的工作。计时器回调属于后续任务；延迟为零表示尽早调度，不能抢占当前这段同步代码。[HTML Standard · 微任务检查点](https://html.spec.whatwg.org/multipage/webappapis.html#perform-a-microtask-checkpoint) · [HTML Standard · 计时器](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers)

```js
setTimeout(() => console.log("timer"), 0);
queueMicrotask(() => console.log("micro"));
Promise.resolve().then(() => console.log("promise"));
console.log("sync");
```

预期顺序为 `sync → micro → promise → timer`。把两行登记微任务的代码互换，预期中间两项也互换。判断顺序看的是任务种类及入队时间。

## 6.3 两次写入，一次观察回调

业务代码连续更新两条订单，审计代码想知道哪些节点发生了变化。`MutationObserver` 可以收集匹配的变更记录，在微任务中批量交给观察者。DOM 写入本身同步生效，所以写入后紧接着查询可以看到新节点。[DOM Standard · Mutation observers](https://dom.spec.whatwg.org/#mutation-observers)

```js
const observer = new MutationObserver(records => {
  console.log(records.map(r => [r.type, r.addedNodes[0].localName]));
  observer.disconnect();
});
observer.observe(root, { childList: true });
root.append(document.createElement("i"));
root.append(document.createElement("b"));
console.log(root.childElementCount);
```

使用空容器时，先输出 `2`，随后回调一次，输出 `[["childList","i"],["childList","b"]]`。本例的两次 `append` 各产生一条记录。若分两次执行且其间有微任务检查点，记录可以分成两批。

## 6.4 过滤属性变化并在结束前提取记录

只想审计订单的 `data-state` 时，可以同时限制节点范围和属性名。`subtree` 将观察扩展到后代，`attributeFilter` 筛选指定的属性，`attributeOldValue` 保存修改前的值。`takeRecords()` 可以立即取走等待交付的变更记录。若要在组件卸载时保留最后一批，先取出再 `disconnect()`。[DOM Standard · observe](https://dom.spec.whatwg.org/#dom-mutationobserver-observe) · [DOM Standard · takeRecords](https://dom.spec.whatwg.org/#dom-mutationobserver-takerecords) · [DOM Standard · disconnect](https://dom.spec.whatwg.org/#dom-mutationobserver-disconnect)

```js
const row = root.appendChild(document.createElement("p"));
const observer = new MutationObserver(() => console.log("收到回调"));
observer.observe(root, {
  subtree: true, attributes: true, attributeFilter: ["data-state"], attributeOldValue: true
});
row.className = "order";
row.dataset.state = "new";
row.dataset.state = "paid";
console.log(observer.takeRecords().map(r => [r.attributeName, r.oldValue]));
observer.disconnect();
row.dataset.state = "closed";
console.log(observer.takeRecords().length);
```

预期先输出 `[["data-state",null],["data-state","new"]]`，再输出 `0`。两条记录的目标都是 `row`。首次设置前属性尚不存在，因此旧值为 `null`。已取出的记录不会再被交付，`closed` 发生在停止观察后。

## 闭卷自测

1. 为什么运行得很晚的异步脚本，只注册 `DOMContentLoaded` 监听器可能无法初始化？
2. 回调还没运行，能据此判断 DOM 写入还没生效吗？
3. 审计代码拿到两条属性变更记录，逐条调用 `record.target.getAttribute("data-state")` 能读出每次修改后的状态吗？

<details>
<summary>核对答案</summary>

1. 该事件可能已经触发。先读 `readyState`，在 `loading` 时注册，其他状态直接初始化。
2. 不能。写入同步生效，观察记录到微任务中才交付。
3. 两条记录指向同一活节点，都可能读到最新值。开启 `attributeOldValue` 并读取每条记录的 `oldValue`，才能知道每次写入之前的值。

</details>

---

[回到复习目录](../README.md) · [下一章 · 07　把接口数据写进页面，再测量布局](07-rendering.md)
