# 02 · 查询范围与集合的时间语义

查询节点时先确定三件事。调用方法的对象是谁？匹配条件会考察哪些祖先？树改变后，手里的结果要不要跟着改变？第三个问题与后端选择“物化结果或实时视图”很相似。

在本地实验页按小节名称运行。也可以在空白 HTML 页的控制台先执行 `var root = document.body.appendChild(document.createElement('div'))`，再逐段运行。代码块中的注释是预期输出。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#02-query) · [本地实验页](../index.html#02-query) · [完整断言](../examples/02-query.js)

## 从组件根向下查，从命中元素向上查

**同一个 `article` 里有两处加粗文本。怎样定位内层的 B？** 外层另有一个 `section`，它会影响没有锚定的祖先条件。

```js
{
  root.innerHTML = '<section><article><b>A</b><section><b>B</b></section></article></section>';
  const article = root.querySelector('article');
  console.log(article.querySelector('section b').textContent); // "A"
  const nested = article.querySelector(':scope > section > b');
  console.log(nested.textContent);                             // "B"
  console.log(article.querySelectorAll(':scope > b').length);  // 1
  console.log(nested.matches('section > b'));                  // true
  console.log(nested.closest('article') === article);          // true
  console.log(nested.closest('b') === nested);                 // true
  console.log(article.querySelector('aside'));                 // null
  console.log(article.querySelectorAll('aside').length);       // 0
}
```

`querySelector` 返回第一个匹配的后代，`querySelectorAll` 返回全部匹配的后代。结果受查询根限制，但在判断 `section b` 时，组件外的 `section` 也可作为 A 的祖先。用 `:scope` 指代本次调用的根，再用 `>` 指定直属层级，便可稳定选到 B。[WHATWG DOM · querySelector](https://dom.spec.whatwg.org/#dom-parentnode-queryselector) · [querySelectorAll](https://dom.spec.whatwg.org/#dom-parentnode-queryselectorall) · [W3C Selectors · :scope](https://www.w3.org/TR/selectors-4/#the-scope-pseudo)

已有元素引用时，`matches` 对它本身做布尔判断。`closest` 从它自身开始，沿祖先链返回第一个匹配元素，适合从列表行里的按钮找到所属行。[WHATWG DOM · matches](https://dom.spec.whatwg.org/#dom-element-matches) · [closest](https://dom.spec.whatwg.org/#dom-element-closest)

## 把业务 ID 放进 CSS 选择器

**后端返回的 `42:pending` 能直接接在 `#` 后面吗？** 分别用按 ID 查询和 CSS 选择器取回这条记录。

```js
{
  root.replaceChildren();
  const row = document.createElement('div');
  row.id = '42:pending';
  root.append(row);
  console.log(document.getElementById(row.id) === row); // true
  try {
    root.querySelector('#' + row.id);
  } catch (error) {
    console.log(error.name); // "SyntaxError"
  }
  console.log(root.querySelector('#' + CSS.escape(row.id)) === row); // true
}
```

`getElementById` 接收 ID 原值。`querySelector` 接收一条完整的 CSS 选择器表达式，其解析规则会赋予数字开头、冒号等字符特殊意义。无效语法会抛异常。限定在局部容器里查询时，先用 `CSS.escape` 序列化 ID 这一段标识符，再与 `#` 拼接。[WHATWG DOM · getElementById](https://dom.spec.whatwg.org/#dom-nonelementparentnode-getelementbyid) · [选择器解析](https://dom.spec.whatwg.org/#scope-match-a-selectors-string) · [W3C CSSOM · CSS.escape](https://www.w3.org/TR/cssom-1/#dom-css-escape)

## 集合成员何时确定

**同一个查询结果变量，为什么有的长度会变？** 初始只有一个 `i`。保存三种读取结果，再插入一个空格和一个新 `i`。

```js
{
  root.innerHTML = '<i>A</i>';
  const snapshot = root.querySelectorAll('i');
  const elements = root.children;
  const nodes = root.childNodes;
  root.append(' ', document.createElement('i'));
  console.log(snapshot.length, elements.length, nodes.length); // 1 2 3
  root.firstElementChild.textContent = '已修改';
  console.log(snapshot[0].textContent);                        // "已修改"
}
```

| 读取方式 | 成员范围 | 插入后数量 |
| --- | --- | --- |
| `querySelectorAll('i')` | 查询时匹配的全部后代元素，静态 `NodeList` | 1 |
| `children` | 当前直属元素，实时 `HTMLCollection` | 2 |
| `childNodes` | 当前全部直属节点，实时 `NodeList` | 3 |

`NodeList` 这个类型本身无法断定成员是否实时，要看产生它的 API。静态集合固定的是节点引用清单，引用指向的节点内容仍可改变。[WHATWG DOM · 集合](https://dom.spec.whatwg.org/#old-style-collections) · [querySelectorAll](https://dom.spec.whatwg.org/#dom-parentnode-queryselectorall) · [childNodes](https://dom.spec.whatwg.org/#dom-node-childnodes)

## 从实时集合批量删除

**清理三条任务，为何留下了 B？** 在每次删除前记下下一个下标，分别用实时集合和固定成员的数组演算。

```js
{
  root.innerHTML = '<i>A</i><i>B</i><i>C</i>';
  const items = root.children;
  for (let i = 0; i < items.length; i++) {
    items[i].remove();
  }
  console.log(root.textContent); // "B"

  root.innerHTML = '<i>A</i><i>B</i><i>C</i>';
  const initial = Array.from(items);
  for (const item of initial) {
    item.remove();
  }
  console.log(items.length, initial.length); // 0 3
}
```

第一次删掉下标 0 的 A，B 就移到下标 0。当循环读取下标 1 时，拿到的是 C。第二次开始前固定待处理的成员，每个引用只处理一次。这个做法适合“清理本批记录”的意图。[WHATWG DOM · 实时集合](https://dom.spec.whatwg.org/#concept-collection-live) · [remove](https://dom.spec.whatwg.org/#dom-childnode-remove)

## 合上笔记自测

1. 为什么光把 `document.querySelector` 改成 `article.querySelector`，仍可能读到意料之外的元素？
2. 空结果、无效选择器分别怎样处理？
3. 要导出查询当下的行文本，保存 `querySelectorAll` 的返回值足够吗？

<details>
<summary>展开核对</summary>

1. 组件外祖先可能满足选择器的一部分，用 `:scope > …` 明确需要从哪里开始计算父子关系，见实验一。
2. 有效选择器未命中会返回 `null` 或空列表。选择器语法无效会抛出 `SyntaxError`，见实验一和二。
3. 节点还会被修改。查询时就用 `Array.from(root.querySelectorAll('i'), el => el.textContent)` 复制字符串，之后即可读取当时的文本。

</details>

[上一章 · DOM 树](01-tree.md) · [下一章 · 修改与复用](03-mutation.md)

---

[回到复习目录](../README.md) · [下一章 · 03 · 创建、移动与复用节点](03-mutation.md)
