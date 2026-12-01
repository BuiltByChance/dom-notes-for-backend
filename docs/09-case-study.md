# 09 · 综合练习：工单队列

接口返回两张同名工单，其中一张已经办结。用户筛选待办，再点击第二行按钮里的文字。你会把哪个 ID 发给服务端？

[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#09-case-study) · [本地实验页](../index.html#09-case-study) · [完整实现](../examples/09-case-study.js)

## 实验一：把接口字段投影为节点

输入是一次请求返回的三个对象。本例用内存数据复现响应，因此断网也能重跑。

| id | title | state |
| --- | --- | --- |
| T-17 | 刷新缓存 | closed |
| T-42 | `<b>索引重建</b>` | open |
| T-55 | 刷新缓存 | open |

运行「从响应对象渲染三条工单」，在实验现场检查第二行。每个 `li` 都保留业务键，标题中的尖括号原样可见。下面摘出创建一行的两次关键写入。

```js
row.dataset.id = ticket.id;
title.textContent = ticket.id + ' · ' + ticket.title;
```

在开发者工具控制台执行下面的代码。依次得到三个 ID、包含尖括号的标题和 `null`。最后一项检验 DOM 结构，能区分「看起来像标记」与「真的创建了元素」。

```js
const list = document.querySelector('#stage ul');
Array.from(list.children, row => row.dataset.id); // ["T-17", "T-42", "T-55"]
list.children[1].firstElementChild.textContent;   // "T-42 · <b>索引重建</b>"
list.querySelector('b');                         // null
```

规范依据：[HTML · 自定义数据属性](https://html.spec.whatwg.org/multipage/dom.html#custom-data-attribute) · [DOM · textContent](https://dom.spec.whatwg.org/#dom-node-textcontent)。

## 实验二：筛选和办结怎样命中同一条记录

先预测每一步的可见 ID，再运行「按状态筛选，再从子元素触发办结」。要手动重演，从**实验一**的初始界面按下表操作。

| 操作 | 预期可见 ID | 观察 |
| --- | --- | --- |
| 选择「待办」，按「筛选」 | T-42、T-55 | 表单的 `state` 字段为 `open` |
| 在 T-55 行点击「办结」文字 | T-42 | T-55 的状态已改为 `closed`，计数变为「显示 1 条」 |
| 选择「已办」，按「筛选」 | T-17、T-55 | 两个标题相同的对象仍可按 ID 区分 |

表单处理器调用 `preventDefault()`，从 `new FormData(form).get('state')` 读取筛选值。每次渲染通过 `list.replaceChildren(...rows)` 替换行。列表本身一直存在，所以监听器只需绑定一次。点击按钮内的 `span` 后，沿树找到按钮和所属行，就能取回业务键。以下是办结处理器的主体。

```js
const button = event.target.closest('button[data-action="close"]');
if (!button || !list.contains(button)) return;
const id = button.closest('li').dataset.id;
const ticket = tickets.find(item => item.id === id);
ticket.state = 'closed';
render();
```

本例的状态变更仅存在于当前实验。接入后端时，行号随筛选和排序变化，接口请求应携带稳定的工单 ID。服务端从登录身份和记录状态判断是否允许办结。可编辑的 `data-id` 只能表达用户选中了哪张工单。

规范依据：[XHR · FormData](https://xhr.spec.whatwg.org/#interface-formdata) · [DOM · closest](https://dom.spec.whatwg.org/#dom-element-closest) · [DOM · replaceChildren](https://dom.spec.whatwg.org/#dom-parentnode-replacechildren)。

## 合上笔记自测

1. 如果以可见行号作为后端数组下标，筛选之后点击第二行会命中哪个错误对象？
2. 如果把监听器绑在初次渲染的每个按钮上，新生成的按钮还会响应吗？
3. 如果要核实一条业务记录真的办结，看它是否从「待办」消失够不够？

<details><summary>核对答案</summary>

1. 可见第二行指向 T-55，原数组下标 1 指向 T-42。
2. 替换后是新的按钮节点。实验把处理器留在稳定的列表上，点击事件冒泡时再定位目标。
3. 消失只证明当前列表未显示它。切换到「已办」可验证本地状态转换。若有真实接口，还需核对服务端响应或重新查询记录。

</details>

---

[回到复习目录](../README.md)
