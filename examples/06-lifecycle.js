registerChapter("06-lifecycle", [
  {
    title: "在新文档中观察解析、脚本和就绪事件",
    async run(root, equal) {
      const frame = document.createElement("iframe");
      frame.title = "文档加载顺序实验";
      const scriptURL = name => "data:text/javascript;charset=utf-8," +
        encodeURIComponent('mark("' + name + '");');
      const html = `<!doctype html><meta charset="utf-8">
        <script>
          const trace = [];
          function mark(label) {
            trace.push([label, document.readyState, !!document.querySelector("#later")]);
          }
          function whenParsed(fn) {
            if (document.readyState === "loading") {
              document.addEventListener("DOMContentLoaded", fn, { once: true });
            } else {
              fn();
            }
          }
          mark("inline");
          document.addEventListener("DOMContentLoaded", () => mark("DOMContentLoaded"));
          whenParsed(() => mark("early-init"));
          window.addEventListener("load", () => {
            mark("load");
            whenParsed(() => mark("late-init"));
            parent.postMessage({ kind: "dom-review-timeline", trace }, "*");
          });
        </script>
        <script defer src="${scriptURL("defer")}"></script>
        <script async src="${scriptURL("async")}"></script>
        <p id="later">订单</p>`;
      let receive;
      let timer;
      try {
        const result = new Promise((resolve, reject) => {
          receive = event => {
            if (event.source === frame.contentWindow && event.data?.kind === "dom-review-timeline") {
              resolve(event.data.trace);
            }
          };
          window.addEventListener("message", receive);
          timer = setTimeout(() => reject(new Error("等待子文档的加载记录超时")), 10000);
        });
        frame.srcdoc = html;
        root.append(frame);
        const trace = await result;
        equal(trace.filter(([label]) => label !== "async"), [
          ["inline", "loading", false],
          ["defer", "interactive", true],
          ["DOMContentLoaded", "interactive", true],
          ["early-init", "interactive", true],
          ["load", "complete", true],
          ["late-init", "complete", true]
        ], "解析器、defer、就绪事件及两次初始化的轨迹");
        const labels = trace.map(([label]) => label);
        const asyncIndex = labels.indexOf("async");
        equal(asyncIndex >= 0 && asyncIndex < labels.indexOf("load"), true,
          "外部 async 脚本在 load 之前执行，其与 DOMContentLoaded 的相对顺序可变");
      } finally {
        clearTimeout(timer);
        window.removeEventListener("message", receive);
        frame.remove();
      }
    }
  },
  {
    title: "比较同步语句、微任务与计时器任务",
    async run(root, equal) {
      const log = [];
      const timerDone = new Promise(resolve => {
        setTimeout(() => { log.push("timer"); resolve(); }, 0);
      });
      queueMicrotask(() => log.push("micro"));
      Promise.resolve().then(() => log.push("promise"));
      log.push("sync");
      await timerDone;
      equal(log, ["sync", "micro", "promise", "timer"],
        "先完成同步段，再按入队次序清空微任务，之后计时器回调才有机会运行");
    }
  },
  {
    title: "两次写入，一次观察回调",
    async run(root, equal) {
      const log = [];
      let observer;
      const delivered = new Promise(resolve => {
        observer = new MutationObserver(records => {
          log.push(records.map(record => [record.type, record.addedNodes[0].localName]));
          resolve();
        });
        observer.observe(root, { childList: true });
      });
      try {
        root.append(document.createElement("i"));
        root.append(document.createElement("b"));
        equal([root.childElementCount, log.length], [2, 0], "即时读取已有两个子元素，回调尚未运行");
        await delivered;
        equal(log, [[["childList", "i"], ["childList", "b"]]],
          "一次回调按变化顺序收到两条记录");
      } finally {
        observer.disconnect();
      }
    }
  },
  {
    title: "过滤属性变化并在结束前提取记录",
    async run(root, equal) {
      const row = document.createElement("p");
      root.append(row);
      let calls = 0;
      const observer = new MutationObserver(() => { calls++; });
      observer.observe(root, {
        subtree: true, attributes: true, attributeFilter: ["data-state"], attributeOldValue: true
      });
      try {
        row.className = "order";
        row.dataset.state = "new";
        row.dataset.state = "paid";
        const changes = observer.takeRecords().map(record => [
          record.target === row, record.attributeName, record.oldValue
        ]);
        equal(changes, [[true, "data-state", null], [true, "data-state", "new"]],
          "过滤 class，只记录后代 data-state 的两次变化及其旧值");
        observer.disconnect();
        row.dataset.state = "closed";
        await Promise.resolve();
        equal([calls, observer.takeRecords().length], [0, 0],
          "已取出的记录不再送入回调，断开后也不再收集");
      } finally {
        observer.disconnect();
      }
    }
  }
]);
