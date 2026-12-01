registerChapter("04-events", [
  {
    title: "一次分派经过哪些监听器",
    run(root, equal) {
      const button = document.createElement("button");
      root.append(button);
      const log = [];
      function record(event) {
        const here = event.currentTarget === root ? "root" : "button";
        log.push([here, event.eventPhase, event.target === button]);
      }
      root.addEventListener("audit", record, true);
      button.addEventListener("audit", record);
      root.addEventListener("audit", record);
      button.dispatchEvent(new Event("audit", { bubbles: true }));
      equal(log, [["root", 1, true], ["button", 2, true], ["root", 3, true]],
        "捕获、目标、冒泡三个阶段的 target 都是 button");
    }
  },
  {
    title: "一处监听处理后来加入的订单",
    run(root, equal) {
      const log = [];
      root.addEventListener("click", event => {
        const button = event.target instanceof Element
          ? event.target.closest("button[data-order]") : null;
        if (button && root.contains(button)) log.push(button.dataset.order);
      });
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.order = "A17";
      const icon = document.createElement("span");
      icon.textContent = "查看";
      button.append(icon);
      root.append(button);
      root.click();
      icon.click();
      equal(log, ["A17"], "点击空白处跳过，点击按钮内的 span 找到订单 A17");
    }
  },
  {
    title: "分别观察取消信号和停止传播",
    run(root, equal) {
      const child = document.createElement("span");
      root.append(child);
      const seenByParent = [];
      const modes = ["cancel", "fixed", "stop"];
      for (const mode of modes) {
        root.addEventListener(mode, e => seenByParent.push([mode, e.defaultPrevented]));
        child.addEventListener(mode, e => {
          if (mode === "stop") e.stopPropagation();
          else e.preventDefault();
        });
      }
      const allowed = modes.map(mode => child.dispatchEvent(
        new Event(mode, { bubbles: true, cancelable: mode !== "fixed" })
      ));
      equal(allowed, [false, true, true], "只有可取消且已取消的事件令 dispatchEvent 返回 false");
      equal(seenByParent, [["cancel", true], ["fixed", false]], "取消仍可冒泡，stop 被截在子节点");
    }
  },
  {
    title: "让订阅随操作或组件结束",
    run(root, equal) {
      const controller = new AbortController();
      const log = [];
      root.addEventListener("sync", () => log.push("一次"), { once: true });
      root.addEventListener("sync", () => log.push("订阅"), { signal: controller.signal });
      root.dispatchEvent(new Event("sync"));
      root.dispatchEvent(new Event("sync"));
      controller.abort();
      root.dispatchEvent(new Event("sync"));
      equal(log, ["一次", "订阅", "订阅"], "第三次分派已无存活的订阅");
    }
  }
]);
