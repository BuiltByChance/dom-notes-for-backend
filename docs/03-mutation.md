# 03 · 创建、移动与复用节点

任务看板收到一批更新时，先确定调用方是否仍持有旧行的引用。更新同一条任务、复制一个按钮、整批替换列表，三者对节点身份的要求各不相同。

在本地实验页按标题运行。若要自行改输入，在空白 HTML 页的控制台先执行 `var root = document.body.appendChild(document.createElement('div'))`，再执行任一代码块，核对注释中的预期结果。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#03-mutation) · [本地实验页](../index.html#03-mutation) · [完整断言](../examples/03-mutation.js)

## 创建、移动和移除一条任务

**任务从“待办”转为“完成”时，旧列表要手动删一份吗？** 创建两个列表和一条任务，保留任务的对象引用，追踪它的父节点。

```js
{
  root.replaceChildren();
  const todo = document.createElement('ul');
  const done = document.createElement('ul');
  const task = document.createElement('li');
  task.append('备份');
  root.append(todo, done);
  todo.append(task);
  console.log(task.firstChild.nodeType === Node.TEXT_NODE); // true
  done.append(task);
  console.log(todo.children.length, done.children.length);  // 0 1
  console.log(done.firstChild === task);                    // true
  task.remove();
  console.log(task.parentNode, task.isConnected);           // null false
  console.log(task.textContent);                            // "备份"
}
```

`append` 接收字符串时会创建文本节点，接收已有节点时则把该对象放到新位置。一个节点在树中最多只有一个父节点，转移任务会自动更新两个列表。`remove` 解除父子关系。只要代码仍持有引用，就可以继续读取或重新插入该元素。[WHATWG DOM · createElement](https://dom.spec.whatwg.org/#dom-document-createelement) · [append](https://dom.spec.whatwg.org/#dom-parentnode-append) · [插入算法](https://dom.spec.whatwg.org/#concept-node-insert) · [remove](https://dom.spec.whatwg.org/#dom-childnode-remove)

## 浅克隆、深克隆与事件监听器

**深克隆一个“重试”按钮，点击副本会调用原按钮的回调吗？** 从一枚带属性、嵌套标签和一个 JS 监听器的按钮开始。

```js
{
  root.innerHTML = '<button type="button" data-job="42"><b>重试</b></button>';
  const original = root.firstElementChild;
  let count = 0;
  original.addEventListener('click', () => count++);
  const shallow = original.cloneNode(false);
  const deep = original.cloneNode(true);
  root.append(shallow, deep);
  console.log(shallow.getAttribute('data-job'), shallow.children.length); // "42" 0
  console.log(deep.textContent, deep.firstChild === original.firstChild); // "重试" false
  deep.firstChild.textContent = '再试';
  console.log(original.textContent);                                     // "重试"
  deep.click();
  console.log(count);                                                    // 0
  original.click();
  console.log(count);                                                    // 1
}
```

浅克隆创建新元素并复制其属性。深克隆还递归创建后代，改副本中的文本不会改动原件。通过 `addEventListener` 注册的监听器保存在各自的事件目标上，因此只有点击原按钮时计数器才增长。[WHATWG DOM · 克隆算法](https://dom.spec.whatwg.org/#concept-node-clone) · [EventTarget](https://dom.spec.whatwg.org/#interface-eventtarget)

## 用 DocumentFragment 替换一批子节点

**一次替换占位行时，片段会成为一个额外的包裹层吗？** 构造含 `alpha`、`beta` 两行的片段，再替换“加载中”。

```js
{
  root.innerHTML = '<p>加载中</p>';
  const old = root.firstChild;
  const batch = document.createDocumentFragment();
  for (const name of ['alpha', 'beta']) {
    const row = document.createElement('p');
    row.textContent = name;
    batch.append(row);
  }
  const first = batch.firstChild;
  root.replaceChildren(batch);
  console.log(Array.from(root.children, row => row.textContent)); // ["alpha", "beta"]
  console.log(batch.childNodes.length, root.firstChild === first); // 0 true
  console.log(old.parentNode);                                    // null
}
```

`DocumentFragment` 可以在未挂载时拥有多个子节点。插入时，这些子节点按顺序进入目标树，片段恢复为空。持有的 `first` 引用仍指向同一行。`replaceChildren` 同时移走容器之前的直属子节点，所以原占位节点失去了父节点。[WHATWG DOM · DocumentFragment](https://dom.spec.whatwg.org/#interface-documentfragment) · [插入算法](https://dom.spec.whatwg.org/#concept-node-insert) · [replaceChildren](https://dom.spec.whatwg.org/#dom-parentnode-replacechildren)

## 从 template 生成两个独立实例

**要保留模板供下一批数据复用，循环里应该取哪棵树？** 输入两条任务，模板只定义结构。

```js
{
  root.replaceChildren();
  const template = document.createElement('template');
  template.innerHTML = '<article><b></b></article>';
  root.append(template);
  console.log(template.children.length, template.content.children.length); // 0 1
  for (const name of ['任务甲', '任务乙']) {
    const instance = document.importNode(template.content, true);
    instance.querySelector('b').textContent = name;
    root.append(instance);
  }
  console.log(Array.from(root.querySelectorAll('article b'), el => el.textContent));
  // ["任务甲", "任务乙"]
  console.log(template.content.querySelector('b').textContent); // ""
}
```

浏览器把模板内部结构放在 `template.content` 对应的文档片段中。每次 `document.importNode(content, true)` 都在目标文档中深复制这份结构，随后可独立填入数据。循环中若直接传入 `template.content`，第一次插入就会搬空模板，原因与上一个实验相同。[WHATWG HTML · template](https://html.spec.whatwg.org/multipage/scripting.html#the-template-element) · [WHATWG DOM · importNode](https://dom.spec.whatwg.org/#dom-document-importnode)

## 合上笔记自测

1. 一项任务从 A 列移到 B 列后，如何检查业务代码持有的引用仍有效？
2. 为什么深克隆按钮后，回调计数仍为零？
3. `replaceChildren(fragment)` 后，如何分别拿到新行和旧占位行？

<details>
<summary>展开核对</summary>

1. 检查 `task.parentNode === done`，并用 `done.firstChild === task` 确认身份。
2. 元素属性和子树已复制，JS 注册的监听器属于原元素。需要点击副本时执行回调，可以给副本绑定监听器，或者在共同祖先上处理冒泡事件。
3. 从容器读取新行，或使用插入前保存的行引用。旧占位行已经脱离，只能通过此前保存的引用等途径访问。片段已清空。

</details>

[上一章 · 查询与集合](02-query.md) · [复习目录](../README.md)

---

[回到复习目录](../README.md) · [下一章 · 04 · 事件从哪个节点来，在哪个节点处理](04-events.md)
