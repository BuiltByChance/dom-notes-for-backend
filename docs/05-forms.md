# 05 · 从控件的当前值到请求字段

排查“页面上看得到，后端却没收到”的问题时，先确认三个环节。控件当前是什么值？它符合约束吗？构造提交数据时，它能贡献哪些字段？每个环节都有独立的 API 可以观察。

本地打开实验页，运行本章三个同名实验。提交实验在 `submit` 监听器中取消导航，可以反复运行。[在线实验](https://builtbychance.github.io/dom-notes-for-backend/#05-forms) · [本地实验页](../index.html#05-forms) · [完整示例](../examples/05-forms.js)

## 5.1 编辑草稿后修改默认值，再重置

对于文本输入框，HTML 的 `value` 内容属性提供默认值，JS 的 `defaultValue` 反映这个属性，`value` 读取当前编辑值。用户编辑或脚本给 `value` 赋值后，浏览器会记录该值已被修改。此后修改默认值，草稿仍保留。复选框对应的两项是 `defaultChecked` 与 `checked`。[HTML Standard · input 的值和修改标记](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#concept-input-value-dirty-flag) · [HTML Standard · 重置表单](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form)

```js
const form = document.createElement("form");
form.innerHTML = '<input name="city" value="杭州"><input type="checkbox" checked>';
root.append(form);
const [city, notify] = form.elements;
city.value = "苏州";
notify.checked = false;
city.setAttribute("value", "成都");
console.log(city.defaultValue, city.value, notify.defaultChecked, notify.checked);
form.reset();
console.log(city.value, notify.checked);
```

预期第一行为 `成都 苏州 true false`，第二行为 `成都 true`。重置使用此时的默认值。因此，“恢复出厂值”和“恢复服务器最初响应中的值”只有在默认值未被改动时才相同。

## 5.2 从控件构造有序且允许重名的字段列表

假设接口通过两个 `tag` 查询条件筛选订单。构造 `FormData` 后枚举条目，可在发请求前看见真实的键值和顺序。把这些条目转为只容纳一个同名键的普通对象，会丢失重复字段。[HTML Standard · 构造 entry list](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-entry-list) · [XMLHttpRequest Standard · FormData](https://xhr.spec.whatwg.org/#interface-formdata)

```html
<form>
  <input name="tag" value="db"><input name="tag" value="api">
  <input name="region" value="east" readonly><input name="internal" disabled>
  <input name="notify" type="checkbox"><input value="无名字段">
  <button name="mode" value="save">保存</button>
</form>
```

```js
const data = new FormData(form); // form 指向上面的表单
console.log([...data]);          // [["tag","db"], ["tag","api"], ["region","east"]]
console.log(data.getAll("tag")); // ["db", "api"]
console.log(new FormData(form, form.querySelector("button")).get("mode")); // "save"
```

| 在示例中改一处 | 应观察到的变化 |
| --- | --- |
| 给未勾选的 `notify` 加 `checked` | 新增 `["notify","on"]`，这里没有显式的 `value` |
| 给 `internal` 去掉 `disabled` | 新增 `["internal",""]` |
| 将 `region` 从 `readonly` 改成 `disabled` | `region` 消失 |
| 给最后一个文本框加 `name="memo"` | 新增 `["memo","无名字段"]` |

## 5.3 对空值、格式错误和合法值依次请求提交

用 `requestSubmit(button)` 重现用户选择提交按钮的过程。默认配置下，浏览器先校验控件。若失败，会在有问题的控件上触发 `invalid` 并终止这次提交。通过后，表单收到 `submit`，其 `submitter` 指向发起本次提交的按钮。若程序直接调用 `form.submit()`，会跳过交互式约束校验和 `submit` 事件，因此测试表单监听器应使用 `requestSubmit()`。[HTML Standard · 表单方法](https://html.spec.whatwg.org/multipage/forms.html#dom-form-requestsubmit) · [HTML Standard · 提交算法](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#form-submission-algorithm)

```js
// form 中有 <input name="email" type="email" required> 和一个 value="save" 的具名提交按钮
const [email, save] = form.elements;
email.addEventListener("invalid", e => {
  e.preventDefault(); // 省去浏览器提示气泡，保留校验结果
  console.log(email.validity.valueMissing ? "缺少邮箱" : "格式错误");
});
form.addEventListener("submit", e => {
  e.preventDefault(); // 保留实验页，取消本次导航
  const data = new FormData(form, e.submitter);
  console.log(data.get("email"), data.get("mode"));
});
for (const value of ["", "no-at-sign", "dev@example.org"]) {
  email.value = value;
  form.requestSubmit(save);
}
```

预期按顺序看到 `缺少邮箱`、`格式错误`、`dev@example.org save`。这里的浏览器约束用于及时给用户反馈。接口仍需独立验证传入数据的类型、格式和业务约束。[HTML Standard · 约束校验的安全边界](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#security-forms)

实验末尾把同一表单移入已打开的 `dialog`，设置 `form.method = "dialog"`，再清空邮箱并调用 `form.submit()`。预期对话框关闭，刚才的三条日志保持原样。这种提交方式的默认动作是关闭对话框，整个实验可以在本地完成。

## 闭卷自测

1. 为什么用户修改了文本框，`getAttribute("value")` 仍返回旧值？
2. 一个配置项在页面上必须只读，同时又要出现在表单里。对本章的文本框选哪个属性？
3. 服务器要收到所点击按钮的 `mode=save`，拦截提交后用哪两个对象构造条目？

<details>
<summary>核对答案</summary>

1. `getAttribute` 读内容属性。用 `input.value` 读取当前编辑值。
2. 选 `readonly` 并给文本框指定 `name`。禁用控件会在构造条目时被跳过。
3. 使用 `new FormData(form, event.submitter)`。本例的提交按钮带有 `name="mode"` 与 `value="save"`。

</details>

---

[回到复习目录](../README.md) · [下一章 · 06 · 何时可以读取文档，何时能收到变更](06-lifecycle.md)
