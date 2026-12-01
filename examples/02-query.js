registerChapter('02-query', [
  {
    title: '从组件根向下查，从命中元素向上查',
    run(root, equal) {
      root.innerHTML = '<section><article><b>A</b><section><b>B</b></section></article></section>';
      const article = root.querySelector('article');
      const nested = article.querySelector(':scope > section > b');
      equal(article.querySelector('b').textContent, 'A', '单个结果按树序取第一个');
      equal(article.querySelector('section b').textContent, 'A', '选择器中的祖先条件可以由组件外的 section 满足');
      equal(nested.textContent, 'B', '用 :scope 锚定组件内部的结构');
      equal(article.querySelectorAll(':scope > b').length, 1, '只匹配直属的 b 元素');
      equal(nested.matches('section > b'), true, '判断节点本身是否匹配');
      equal(nested.closest('article') === article, true, '向上找到所属 article');
      equal(nested.closest('b') === nested, true, 'closest 从自身开始');
      equal(article.querySelector('aside'), null, '单个查询未命中时返回 null');
      equal(article.querySelectorAll('aside').length, 0, '多个查询未命中时得到空列表');
    }
  },
  {
    title: '把业务 ID 放进 CSS 选择器',
    run(root, equal) {
      const row = document.createElement('div');
      row.id = '42:pending';
      root.append(row);
      equal(row.getRootNode().getElementById(row.id) === row, true, '按 ID 原值定位');
      let errorName = '';
      try {
        root.querySelector('#' + row.id);
      } catch (error) {
        errorName = error.name;
      }
      equal(errorName, 'SyntaxError', '原值直接拼接会生成无效选择器');
      equal(root.querySelector('#' + CSS.escape(row.id)) === row, true, '转义标识符后可在组件内查询');
    }
  },
  {
    title: '集合成员何时确定',
    run(root, equal) {
      root.innerHTML = '<i>A</i>';
      const snapshot = root.querySelectorAll('i');
      const elements = root.children;
      const nodes = root.childNodes;
      root.append(' ', document.createElement('i'));
      equal([snapshot.length, elements.length, nodes.length], [1, 2, 3], '快照保持 1 个成员，两种实时集合各自更新');
      root.firstElementChild.textContent = '已修改';
      equal(snapshot[0].textContent, '已修改', '静态列表仍持有原节点的引用');
    }
  },
  {
    title: '从实时集合批量删除',
    run(root, equal) {
      root.innerHTML = '<i>A</i><i>B</i><i>C</i>';
      const items = root.children;
      for (let i = 0; i < items.length; i++) {
        items[i].remove();
      }
      equal(root.textContent, 'B', '删除后下标前移，递增下标跳过 B');
      root.innerHTML = '<i>A</i><i>B</i><i>C</i>';
      const initial = Array.from(items);
      for (const item of initial) {
        item.remove();
      }
      equal([items.length, initial.length], [0, 3], '固定本批成员后全部删除');
    }
  }
]);
