# 01 · HTML 怎样变成一棵树

后端返回的 HTML 是文本。浏览器解析文本后，JavaScript 通过 `document` 访问内存中的节点对象。排查“源码里有，选择器却找不到”时，先在开发者工具的 Elements 面板确认实际的父子关系。[WHATWG DOM · 节点树](https://dom.spec.whatwg.org/#node-trees)

在本地打开实验页，运行与下列小节同名的实验。若想手动改输入，在空白 HTML 页的控制台先执行 `var root = document.body.appendChild(document.createElement('div'))`。每段代码可独立执行，注释给出预期结果。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#01-tree) · [本地实验页](../index.html#01-tree) · [完整断言](../examples/01-tree.js)

## 从 HTML 字符串到表格树

**订单行去哪了？** 服务端返回一行金额为 42 的表格，模板中省略了 `tbody`。先预测 `table > tr` 能否选中它。

```js
{
  root.innerHTML = '<table><tr><td>42</td></tr></table>';
  const table = root.firstElementChild;
  console.log(table.firstElementChild.localName);                // "tbody"
  console.log(table.querySelector(':scope > tr'));              // null
  console.log(table.querySelector('tbody > tr > td').textContent); // "42"
}
```

解析器在表格上下文遇到 `<tr>` 时，会先插入 `tbody` 再处理这一行。因此服务端模板、浏览器树和以父子关系为条件的查询之间，多了一层可以观测的节点。[WHATWG HTML · 表格解析模式](https://html.spec.whatwg.org/multipage/parsing.html#parsing-main-intable)

## 缩进与注释也占据子节点位置

**为什么 `firstChild` 读不到标签？** 把一个换行符、一段注释、一个加粗的状态词和一个感叹号放入同一容器。

```js
{
  root.innerHTML = '\n<!--状态--><strong>成功</strong>!';
  console.log(Array.from(root.childNodes, n => n.nodeType)); // [3, 8, 1, 3]
  console.log(JSON.stringify(root.firstChild.data));         // "\n"
  console.log(Array.from(root.children, e => e.localName));  // ["strong"]
  console.log(JSON.stringify(root.textContent));             // "\n成功!"
}
```

`Node` 是共同接口，`Text`、`Comment`、`Element` 都能成为子节点。三个 `nodeType` 常量 `TEXT_NODE`、`COMMENT_NODE`、`ELEMENT_NODE` 的值依次为 3、8、1。要按标签遍历直属子项，用 `children` 或 `firstElementChild`。要保留空白、注释和位置，用 `childNodes`。元素的 `textContent` 按树序拼接后代文本，因此开头的换行保留，注释内容被略过。[WHATWG DOM · Node](https://dom.spec.whatwg.org/#interface-node) · [children](https://dom.spec.whatwg.org/#dom-parentnode-children) · [textContent](https://dom.spec.whatwg.org/#dom-node-textcontent)

## 所属文档、树根与节点身份

**刚创建的元素已经属于当前文档，页面里能找到它吗？** 用三个问题区分状态。是谁创建了它？沿父节点向上能走到哪里？重新读取时是否拿到原对象？

```js
{
  root.replaceChildren();
  const row = document.createElement('article');
  console.log(row.ownerDocument === document); // true
  console.log(row.getRootNode() === row);      // true
  console.log(row.isConnected);                // false
  root.append(row);
  console.log(row.getRootNode({ composed: true }) === document); // true
  console.log(row.isConnected, root.firstChild === row);         // true true
}
```

`ownerDocument` 记录元素关联的文档。新元素独立成树，直到 `append` 把它接入父节点。`isConnected` 能判断它是否接入文档，`getRootNode({ composed: true })` 允许跨越影子树边界寻找根。业务代码持有的 `row` 与随后从树中取出的元素共享身份，适合用 `===` 验证。[WHATWG DOM · ownerDocument](https://dom.spec.whatwg.org/#dom-node-ownerdocument) · [getRootNode](https://dom.spec.whatwg.org/#dom-node-getrootnode) · [isConnected](https://dom.spec.whatwg.org/#dom-node-isconnected)

## TreeWalker 按树序逐个访问文本节点

**怎样保留每段文字的边界？** 输入的第一段含有内嵌标签。在提取可搜索文本时，可以保留每个文本节点的引用，供后续标注。

```js
{
  root.innerHTML = '<p>A<strong>B</strong>C</p><p>D</p>';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const values = [];
  while (walker.nextNode()) {
    values.push(walker.currentNode.data);
  }
  console.log(values); // ["A", "B", "C", "D"]
  console.log(root.firstElementChild.nextElementSibling.textContent); // "D"
}
```

`nextElementSibling` 只前往同一父节点的下一个元素。`TreeWalker` 可以遍历整棵子树，`SHOW_TEXT` 限定返回给调用者的节点类型。这里游标从 `root` 开始，按深度优先的树序前进，越过 `strong` 时仍会访问其中的文本 `B`，耗尽时 `nextNode()` 返回 `null`。[WHATWG DOM · TreeWalker](https://dom.spec.whatwg.org/#interface-treewalker) · [树序](https://dom.spec.whatwg.org/#concept-tree-order) · [nextElementSibling](https://dom.spec.whatwg.org/#dom-nondocumenttypechildnode-nextelementsibling)

## 合上笔记自测

1. 模板中写的是 `table > tr`，在 Elements 面板应该沿哪条路径核对？
2. 有缩进的列表，要准确统计直属列表项，`childNodes.length` 有什么风险？
3. 一个从未挂载的元素，`ownerDocument`、`getRootNode()` 和 `isConnected` 分别表达什么？

<details>
<summary>展开核对</summary>

1. 查看 `table > tbody > tr`，识别解析器补出的元素。
2. 缩进会生成文本节点。直属子元素全是 `li` 时用 `children.length`，混有其他标签时用 `querySelectorAll(':scope > li').length`。
3. 对 `document.createElement` 的返回值，所属文档为 `document`，树根为它自身，连通状态为 `false`。

</details>

[下一章 · 查询与集合](02-query.md)

---

[回到复习目录](../README.md) · [下一章 · 02 · 查询范围与集合的时间语义](02-query.md)
