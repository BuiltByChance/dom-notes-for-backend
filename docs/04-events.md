# 04 · 事件从哪个节点来，在哪个节点处理

订单表里有一个“查看”按钮，按钮中又有一个图标。用户点在图标上时，列表、按钮和图标上的监听器都可能收到这一次点击。阅读下面的实验时，先画出三个节点，再预测每个监听器看到的目标和执行顺序。

本地打开实验页，运行本章四个同名实验。每次运行都会获得新的根元素 `root`。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#04-events) · [本地实验页](../index.html#04-events) · [完整示例](../examples/04-events.js)

## 4.1 一次分派经过哪些监听器

对普通 DOM 树里的一个按钮分派事件。祖先的捕获监听器先运行，目标上的监听器随后运行；如果事件允许冒泡，祖先的冒泡监听器再运行。`target` 指这次事件的目标，`currentTarget` 指当前正在执行监听器的对象。`dispatchEvent()` 会同步执行这些监听器，调用者能在它返回后读取完整日志。[DOM Standard · Dispatching events](https://dom.spec.whatwg.org/#concept-event-dispatch)

```js
const button = document.createElement("button");
root.append(button);
function record(e) {
  console.log(e.currentTarget === root ? "root" : "button", e.eventPhase, e.target === button);
}
root.addEventListener("audit", record, true);
button.addEventListener("audit", record);
root.addEventListener("audit", record);
button.dispatchEvent(new Event("audit", { bubbles: true }));
```

预期依次输出 `root 1 true`、`button 2 true`、`root 3 true`。在源码中把 `bubbles` 改成 `false` 再运行，最后一条消失，祖先的捕获监听器仍会运行。

## 4.2 一处监听处理后来加入的订单

订单列表可能在收到下一页数据后插入按钮。先给列表注册一次监听，事件冒泡到列表时再查找具体按钮。若图标是点击目标，`closest()` 从图标自身开始沿祖先向上寻找。用 `contains()` 检查命中的按钮位于这个列表内。[DOM Standard · closest](https://dom.spec.whatwg.org/#dom-element-closest) · [DOM Standard · contains](https://dom.spec.whatwg.org/#dom-node-contains)

```js
root.addEventListener("click", e => {
  const button = e.target instanceof Element ? e.target.closest("button[data-order]") : null;
  if (button && root.contains(button)) console.log(button.dataset.order);
});
root.innerHTML = '<button type="button" data-order="A17"><span>查看</span></button>';
root.click();
root.querySelector("span").click();
```

预期只有一行 `A17`。第一次点击命中列表空白处。第二次点击的 `target` 是 `span`，读取订单编号的是它所属的按钮。

## 4.3 分别观察取消信号和停止传播

列表在收到子节点的 `audit` 事件后记一次审计。子节点能否拒绝某个操作，与列表能否收到事件，是两个独立问题。`preventDefault()` 可以给可取消事件设置取消标记；`stopPropagation()` 阻止事件继续沿路径传播。自定义事件的业务动作由分派方执行，因此分派方要读取返回值再作决定。[DOM Standard · Event](https://dom.spec.whatwg.org/#interface-event) · [DOM Standard · dispatchEvent](https://dom.spec.whatwg.org/#dom-eventtarget-dispatchevent)

```js
const child = root.appendChild(document.createElement("span"));
root.addEventListener("audit", e => console.log("列表", e.defaultPrevented));
child.addEventListener("audit", e => e.preventDefault());
const allowed = child.dispatchEvent(new Event("audit", { bubbles: true, cancelable: true }));
console.log("继续操作", allowed);
```

在实验里依次运行三种配置，观察下表。所有事件都允许冒泡。

| 子节点的处理 | 事件可取消 | 列表读到的 `defaultPrevented` | `dispatchEvent()` 返回值 |
| --- | --- | --- | --- |
| `preventDefault()` | 是 | `true` | `false` |
| `preventDefault()` | 否 | `false` | `true` |
| `stopPropagation()` | 是 | 列表未收到事件 | `true` |

## 4.4 让订阅随操作或组件结束

只处理首次完成通知时用 `once`。一个视图可能同时订阅多类事件，把同一 `AbortSignal` 交给这些监听器，视图退出时调用 `abort()`，就能统一结束订阅。[DOM Standard · EventTarget](https://dom.spec.whatwg.org/#interface-eventtarget)

```js
const controller = new AbortController();
root.addEventListener("sync", () => console.log("一次"), { once: true });
root.addEventListener("sync", () => console.log("订阅"), { signal: controller.signal });
root.dispatchEvent(new Event("sync"));
root.dispatchEvent(new Event("sync"));
controller.abort();
root.dispatchEvent(new Event("sync"));
```

预期三行依次为 `一次`、`订阅`、`订阅`。第三次分派时，两项订阅都已结束。

## 闭卷自测

1. 当用户点按钮里的图标，列表监听器应从哪个属性寻找订单？哪个属性指向列表？
2. 表单的 `submit` 监听器取消默认行为后，祖先还能记录这次事件吗？
3. 如何让重复进入、退出的视图在离开时移除一组监听器？

<details>
<summary>核对答案</summary>

1. 从 `event.target` 开始用 `closest()` 找订单按钮。监听器执行期间，`event.currentTarget` 指向列表。
2. 可以。只要事件继续传播，祖先仍会收到事件，并能读取 `defaultPrevented`。
3. 每次进入时新建控制器，用它的 `signal` 注册监听器，退出时调用该控制器的 `abort()`。

</details>

---

[回到复习目录](../README.md) · [下一章 · 05 · 从控件的当前值到请求字段](05-forms.md)
