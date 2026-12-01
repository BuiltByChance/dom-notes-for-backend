# 07　把接口数据写进页面，再测量布局

订单接口返回的备注、订单号和逾期标志各有去处。先决定某个字段要成为用户可读的文字、供脚本查找的标识，还是样式状态。等到需要对齐页面元素时，再向浏览器读取它们的实际尺寸。

下载仓库后用浏览器打开实验页，运行本章的四个实验。也可以在空白网页的开发者工具控制台逐段运行以下代码。几何实验使用默认缩放，单位均为 CSS 像素。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#07-rendering) · [本地实验页](../index.html#07-rendering) · [完整源码](../examples/07-rendering.js)

## 1. 订单备注中的尖括号

**问题**　用户输入的备注恰好是 `<em>加急</em>`。怎样把它完整显示在单元格里？

```js
{
  const cell = document.createElement("td");
  cell.append(document.createElement("span"));
  cell.textContent = "<em>加急</em>";
  console.log(cell.textContent, cell.firstChild.nodeType, cell.childElementCount);

  const formatted = document.createElement("p");
  formatted.innerHTML = "<em>加急</em>"; // 固定的开发者模板
  console.log(formatted.firstElementChild.localName);
}
```

**预期**　第一行依次输出 `"<em>加急</em>"`、`3`（文本节点）和 `0`（元素子节点数）。第二行输出 `"em"`。

给普通展示元素的 `textContent` 赋非空字符串，会用一个文本节点替换现有子节点，原有的 `span` 也因此消失。`innerHTML` 的赋值会启动片段解析，固定标记在这里产生了一个真正的 `em` 元素。订单备注只承载文字，直接写入 `td.textContent` 即可保留原文。[DOM Standard · textContent](https://dom.spec.whatwg.org/#dom-node-textcontent) · [HTML Standard · innerHTML](https://html.spec.whatwg.org/multipage/dynamic-markup-insertion.html#the-innerhtml-property)

## 2. 行标识和状态类的幂等更新

**问题**　后端连续推送两次「订单已逾期」，行颜色应保持逾期状态。行上的 `data-order-id` 又该按什么类型读取？

```js
{
  const row = document.createElement("div");
  row.className = "order";
  row.dataset.orderId = 42;
  console.log(row.getAttribute("data-order-id"), typeof row.dataset.orderId);
  row.setAttribute("data-order-id", "0042");
  console.log(row.dataset.orderId);

  row.classList.toggle("overdue", true);
  row.classList.toggle("overdue", true);
  console.log([...row.classList]);
  row.classList.toggle("overdue", false);
  delete row.dataset.orderId;
  console.log(row.className, row.hasAttribute("data-order-id"));
}
```

**预期**　四行依次为 `"42", "string"`、`"0042"`、`["order", "overdue"]`、`"order", false`。

`dataset.orderId` 对应 `data-order-id`，读写内容属性会同步到另一侧。标识符若有前导零，应从接口开始就保存成字符串。`classList.toggle(name, force)` 中的布尔值表达目标状态，同一份响应可以重复应用，已有的 `order` 类会保留。[HTML Standard · dataset](https://html.spec.whatwg.org/multipage/dom.html#dom-dataset) · [DOM Standard · DOMTokenList.toggle](https://dom.spec.whatwg.org/#dom-domtokenlist-toggle)

## 3. 测量边框盒与保存尺寸快照

**问题**　卡片的 `style.width` 写着 `100px`，为何会测到 `120`？修改样式后，之前拿到的测量结果会变化吗？

```js
{
  const box = document.createElement("div");
  box.style.cssText = "all: initial; display: block; box-sizing: content-box; width: 100px; height: 20px; padding: 10px; border: 0; margin: 8px;";
  document.body.append(box);
  const before = box.getBoundingClientRect();
  box.style.boxSizing = "border-box";
  const after = box.getBoundingClientRect();
  console.log([before.width, before.height], [after.width, after.height]);
  box.style.display = "none";
  console.log(box.getBoundingClientRect().width, before.width);
  box.remove();
}
```

**预期**　`[120, 40], [100, 20]`，然后是 `0, 120`。第一次测量时，`100 + 10 + 10 = 120`，外边距 `8px` 在测量范围以外。切到 `border-box` 后横向内边距包含在声明宽度里。隐藏元素使它失去布局盒，此时重新测量宽度为零。

`getBoundingClientRect()` 返回相对于视口的包围矩形。对本例这种单一、未做变换的块盒，读到的是边框盒的尺寸。每次返回的矩形记录调用当时的结果，可以直接保存用于前后对比。[CSSOM View · getBoundingClientRect](https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect) · [CSS Box Sizing · box-sizing](https://drafts.csswg.org/css-sizing-3/#box-sizing)

## 4. 先读取列宽，再统一写回

**问题**　怎样让两个订单列表的状态列都和最宽的一列对齐，同时避免在写入循环里反复请求几何数据？

```js
{
  const columns = [72, 120].map(width => {
    const column = document.createElement("div");
    column.style.cssText = "all: initial; display: block; box-sizing: border-box;";
    column.style.width = width + "px";
    document.body.append(column);
    return column;
  });
  const readWidths = () => columns.map(c => c.getBoundingClientRect().width);
  const widths = readWidths();
  const widest = Math.max(...widths);
  for (const column of columns) column.style.width = widest + "px";
  console.log(widths, readWidths());
  columns.forEach(c => c.remove());
}
```

**预期**　`[72, 120], [120, 120]`。第一次遍历读取当前尺寸，取最大值后再统一写回。最后一次读取用于验证结果。若在影响尺寸的写入之后马上读取最新几何信息，浏览器可能得当场计算布局。集中读完再写入，可以避免在同一循环里反复产生这种依赖。这里验证的是最终宽度，具体耗时可用浏览器性能面板测量。[CSSOM View · 元素几何接口](https://drafts.csswg.org/cssom-view/#extension-to-the-element-interface) · [Chrome 团队 · 避免反复同步布局](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)

## 闭卷自测

1. 把第一段的 `cell.textContent` 赋值改为空字符串。此时 `cell.firstChild` 是什么？
2. 在第二段的两次 `toggle` 中都去掉 `true`。第二次调用后还会有 `overdue` 吗？
3. 在第三段把内边距改为 `5px`，其余不变。两次测得的宽度依次是多少？

<details>
<summary>核对答案</summary>

1. `null`。空字符串会清空子节点，此时再访问 `cell.firstChild.nodeType` 会报错。可把输出改成 `console.log(cell.firstChild)` 验证。
2. 两次无第二参数的调用各翻转一次，最终只剩 `order`。
3. `110` 和 `100`。第一次的左右内边距各加 `5`，第二次内边距已经包含在指定宽度中。

</details>

---

[回到复习目录](../README.md) · [下一章 · 08　Shadow DOM 中的查询、插槽与事件](08-boundaries.md)
