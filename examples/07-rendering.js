registerChapter("07-rendering", [
  {
    title: "订单备注中的尖括号",
    run(root, equal) {
      const note = "<em>加急</em>";
      const cell = document.createElement("td");
      cell.append(document.createElement("span"));
      cell.textContent = note;

      equal(cell.textContent, note, "备注原样保留尖括号");
      equal(cell.firstChild.nodeType, Node.TEXT_NODE, "备注写成了文本节点");
      equal(cell.childElementCount, 0, "原来的 span 已被替换");

      const formatted = document.createElement("p");
      formatted.innerHTML = "<em>加急</em>"; // 开发者写入的固定标记
      root.append(formatted);
      equal(formatted.firstElementChild.localName, "em", "固定标记被解析为 em 元素");
    },
  },
  {
    title: "行标识和状态类的幂等更新",
    run(root, equal) {
      const row = document.createElement("div");
      root.append(row);
      row.className = "order";
      row.dataset.orderId = 42;
      equal(row.getAttribute("data-order-id"), "42", "dataset 写入对应的连字符属性");
      equal(typeof row.dataset.orderId, "string", "读回的订单号是字符串");
      row.setAttribute("data-order-id", "0042");
      equal(row.dataset.orderId, "0042", "从属性一侧修改也能保留前导零");

      row.classList.toggle("overdue", true);
      row.classList.toggle("overdue", true);
      equal(Array.from(row.classList), ["order", "overdue"], "重复应用同一状态只保留一个标记");
      row.classList.toggle("overdue", false);
      equal(row.className, "order", "清除状态时保留基础类");
      delete row.dataset.orderId;
      equal(row.hasAttribute("data-order-id"), false, "删除 dataset 键会移除属性");
    },
  },
  {
    title: "测量边框盒与保存尺寸快照",
    run(root, equal) {
      const box = document.createElement("div");
      box.style.cssText = "all: initial; display: block; box-sizing: content-box; width: 100px; height: 20px; padding: 10px; border: 0; margin: 8px;";
      root.append(box);

      const before = box.getBoundingClientRect();
      equal([before.width, before.height], [120, 40], "内容盒外的内边距计入测量");
      box.style.boxSizing = "border-box";
      const after = box.getBoundingClientRect();
      equal([after.width, after.height], [100, 20], "边框盒尺寸已包含内边距");
      equal([before.width, before.height], [120, 40], "旧 DOMRect 保留读取时的尺寸");
      box.style.display = "none";
      equal(box.getBoundingClientRect().width, 0, "没有布局盒时测量宽度为零");
    },
  },
  {
    title: "先读取列宽，再统一写回",
    run(root, equal) {
      const columns = [72, 120].map((width) => {
        const column = document.createElement("div");
        column.style.cssText = "all: initial; display: block; box-sizing: border-box;";
        column.style.width = width + "px";
        root.append(column);
        return column;
      });

      const widths = columns.map((column) => column.getBoundingClientRect().width);
      equal(widths, [72, 120], "收集全部列的原始宽度");
      const widest = Math.max(...widths);
      for (const column of columns) {
        column.style.width = widest + "px";
      }
      equal(columns.map((column) => column.getBoundingClientRect().width), [120, 120], "统一匹配最宽列");
    },
  },
]);
