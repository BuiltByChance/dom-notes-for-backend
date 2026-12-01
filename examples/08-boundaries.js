registerChapter("08-boundaries", [
  {
    title: "在宿主和影子根中查找按钮",
    run(root, equal) {
      const host = document.createElement("section");
      root.append(host);
      const shadow = host.attachShadow({ mode: "open" });
      const button = document.createElement("button");
      shadow.append(button);

      equal(host.querySelector("button"), null, "从宿主查询得到空结果");
      equal(shadow.querySelector("button") === button, true, "从影子根查询命中按钮");
      equal(host.shadowRoot === shadow, true, "宿主公开了 open 根");
      equal(button.getRootNode() === shadow, true, "按钮直属的树以影子根为根");
      equal(button.getRootNode({ composed: true }) === document, true, "跨宿主追溯到当前文档");

      const closedHost = document.createElement("section");
      root.append(closedHost);
      const closedRoot = closedHost.attachShadow({ mode: "closed" });
      equal(closedHost.shadowRoot, null, "closed 模式下宿主属性返回 null");
      equal(closedRoot.host === closedHost, true, "创建方持有的影子根仍可访问宿主");
    },
  },
  {
    title: "把标题分配给具名插槽",
    run(root, equal) {
      const host = document.createElement("section");
      root.append(host);
      const shadow = host.attachShadow({ mode: "open" });
      const slot = document.createElement("slot");
      slot.name = "title";
      slot.textContent = "无标题";
      shadow.append(slot);

      equal(slot.assignedElements().length, 0, "初始没有分配任何元素");
      equal(slot.assignedNodes({ flatten: true })[0].textContent, "无标题", "空插槽使用后备文本");
      const title = document.createElement("strong");
      title.textContent = "订单 42";
      title.slot = "title";
      host.append(title);
      equal(slot.assignedElements()[0] === title, true, "插槽记录分配到的原始元素");
      equal(title.parentNode === host, true, "标题的父节点仍是宿主");
      equal(title.assignedSlot === slot, true, "标题的 assignedSlot 指向具名插槽");
      title.slot = "other";
      equal(slot.assignedElements().length, 0, "名称不匹配后原插槽变空");
      equal(slot.assignedNodes({ flatten: true })[0].textContent, "无标题", "恢复后备文本");
    },
  },
  {
    title: "组件内外接收订单选择事件",
    run(root, equal) {
      const list = document.createElement("article");
      const host = document.createElement("section");
      list.append(host);
      root.append(list);
      const shadow = host.attachShadow({ mode: "open" });
      const button = document.createElement("button");
      shadow.append(button);
      const seen = [];
      shadow.addEventListener("order-select", (event) => {
        seen.push(["inside", event.target === button]);
      });
      list.addEventListener("order-select", (event) => {
        seen.push(["outside", event.target === host, event.composedPath()[0] === button, event.detail.id]);
      });
      function send(bubbles, composed) {
        seen.length = 0;
        button.dispatchEvent(new CustomEvent("order-select", { bubbles, composed, detail: { id: "0042" } }));
        return seen.slice();
      }

      equal(send(true, false), [["inside", true]], "只冒泡时，事件留在影子树内");
      equal(send(false, true), [], "只跨界时，两个普通祖先的非捕获监听器均未收到");
      equal(send(true, true), [["inside", true], ["outside", true, true, "0042"]], "两项都启用，外层读到宿主和订单号");
    },
  },
]);
