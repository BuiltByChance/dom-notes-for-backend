registerChapter("05-forms", [
  {
    title: "编辑草稿后修改默认值，再重置",
    run(root, equal) {
      const form = document.createElement("form");
      form.innerHTML = '<input name="city" value="杭州"><input type="checkbox" checked>';
      root.append(form);
      const [city, notify] = form.elements;
      city.value = "苏州";
      notify.checked = false;
      city.setAttribute("value", "成都");
      equal([city.getAttribute("value"), city.defaultValue, city.value], ["成都", "成都", "苏州"],
        "标记中的默认值更新，草稿保持苏州");
      equal([notify.defaultChecked, notify.checked], [true, false], "复选框的默认和当前状态可以不同");
      form.reset();
      equal([city.value, notify.checked], ["成都", true], "reset 读取当前默认值");
    }
  },
  {
    title: "从控件构造有序且允许重名的字段列表",
    run(root, equal) {
      const form = document.createElement("form");
      form.innerHTML = `
        <input name="tag" value="db"><input name="tag" value="api">
        <input name="region" value="east" readonly><input name="internal" disabled>
        <input name="notify" type="checkbox"><input value="无名字段">
        <button name="mode" value="save">保存</button>`;
      root.append(form);
      const plain = new FormData(form);
      equal([...plain], [["tag", "db"], ["tag", "api"], ["region", "east"]],
        "重复键保留，readonly 参与，disabled、未勾选、无名控件和未选按钮省略");
      equal(plain.getAll("tag"), ["db", "api"], "getAll 可保留所有同名字段");
      const withButton = new FormData(form, form.querySelector("button"));
      equal(withButton.get("mode"), "save", "指定提交按钮后携带其 name 和 value");
    }
  },
  {
    title: "对空值、格式错误和合法值依次请求提交",
    run(root, equal) {
      const form = document.createElement("form");
      form.innerHTML = '<input name="email" type="email" required><button name="mode" value="save">保存</button>';
      root.append(form);
      const [email, save] = form.elements;
      const log = [];
      email.addEventListener("invalid", event => {
        event.preventDefault();
        log.push(email.validity.valueMissing ? "缺少邮箱" : "格式错误");
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        const data = new FormData(form, event.submitter);
        log.push([data.get("email"), data.get("mode")]);
      });
      for (const value of ["", "no-at-sign", "dev@example.org"]) {
        email.value = value;
        form.requestSubmit(save);
      }
      equal(log, ["缺少邮箱", "格式错误", ["dev@example.org", "save"]],
        "仅合法输入触发 submit，其 submitter 决定按钮字段");
      const dialog = document.createElement("dialog");
      root.append(dialog);
      dialog.append(form);
      form.method = "dialog";
      dialog.show();
      email.value = "";
      form.submit();
      equal([dialog.open, log.length], [false, 3],
        "直接 submit 跳过校验和 submit 监听，即使邮箱为空也执行关闭对话框的默认动作");
    }
  }
]);
