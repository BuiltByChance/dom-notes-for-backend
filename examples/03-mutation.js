registerChapter('03-mutation', [
  {
    title: '创建、移动和移除一条任务',
    run(root, equal) {
      const todo = document.createElement('ul');
      const done = document.createElement('ul');
      const task = document.createElement('li');
      task.append('备份');
      root.append(todo, done);
      todo.append(task);
      equal(task.firstChild.nodeType, Node.TEXT_NODE, 'append 把字符串转为文本节点');
      done.append(task);
      equal([todo.children.length, done.children.length], [0, 1], '移动后只有新列表保留该任务');
      equal(done.firstChild === task, true, '移动保留对象身份');
      task.remove();
      equal(task.parentNode, null, '移除后没有父节点');
      equal([task.isConnected, task.textContent], [false, '备份'], '持有的引用仍可读');
    }
  },
  {
    title: '浅克隆、深克隆与事件监听器',
    run(root, equal) {
      root.innerHTML = '<button type="button" data-job="42"><b>重试</b></button>';
      const original = root.firstElementChild;
      let count = 0;
      original.addEventListener('click', () => count++);
      const shallow = original.cloneNode(false);
      const deep = original.cloneNode(true);
      root.append(shallow, deep);
      equal([shallow.getAttribute('data-job'), shallow.children.length], ['42', 0], '浅克隆复制属性');
      equal([deep.textContent, deep.firstChild === original.firstChild], ['重试', false], '深克隆产生独立子树');
      deep.firstChild.textContent = '再试';
      equal(original.textContent, '重试', '修改副本不影响原按钮');
      deep.click();
      equal(count, 0, '副本未继承通过 addEventListener 注册的回调');
      original.click();
      equal(count, 1, '原按钮仍能调用回调');
    }
  },
  {
    title: '用 DocumentFragment 替换一批子节点',
    run(root, equal) {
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
      equal(Array.from(root.children, row => row.textContent), ['alpha', 'beta'], '新行保持插入顺序');
      equal([batch.childNodes.length, root.firstChild === first], [0, true], '片段已清空，原子节点进入目标树');
      equal(old.parentNode, null, '旧占位节点已脱离');
    }
  },
  {
    title: '从 template 生成两个独立实例',
    run(root, equal) {
      const template = document.createElement('template');
      template.innerHTML = '<article><b></b></article>';
      root.append(template);
      equal([template.children.length, template.content.children.length], [0, 1], '模板结构保存在 content 中');
      for (const name of ['任务甲', '任务乙']) {
        const instance = document.importNode(template.content, true);
        instance.querySelector('b').textContent = name;
        root.append(instance);
      }
      const labels = Array.from(root.querySelectorAll('article b'), el => el.textContent);
      equal(labels, ['任务甲', '任务乙'], '两个实例可以独立填写');
      equal(template.content.querySelector('b').textContent, '', '模板可继续复用');
    }
  }
]);
