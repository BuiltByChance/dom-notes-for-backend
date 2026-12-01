registerChapter('01-tree', [
  {
    title: '从 HTML 字符串到表格树',
    run(root, equal) {
      root.innerHTML = '<table><tr><td>42</td></tr></table>';
      const table = root.firstElementChild;
      equal(table.firstElementChild.localName, 'tbody', '解析器补出了 tbody');
      equal(table.querySelector(':scope > tr'), null, '表格下没有直属的 tr');
      equal(table.querySelector('tbody > tr > td').textContent, '42', '沿实际层级读到单元格');
    }
  },
  {
    title: '缩进与注释也占据子节点位置',
    run(root, equal) {
      root.innerHTML = '\n<!--状态--><strong>成功</strong>!';
      equal(Array.from(root.childNodes, node => node.nodeType), [3, 8, 1, 3], '依次得到文本、注释、元素、文本');
      equal(root.firstChild.data, '\n', '第一个子节点保留换行');
      equal(Array.from(root.children, el => el.localName), ['strong'], '只遍历元素时跳过文本和注释');
      equal(root.textContent, '\n成功!', '元素的 textContent 拼接后代文本');
    }
  },
  {
    title: '所属文档、树根与节点身份',
    run(root, equal) {
      const row = document.createElement('article');
      equal(row.ownerDocument === document, true, '创建时已经有所属文档');
      equal(row.getRootNode() === row, true, '独立节点以自身为根');
      equal(row.isConnected, false, '新节点还未挂载');
      root.append(row);
      equal(row.getRootNode({ composed: true }) === document, true, '挂载后沿树可以回到文档');
      equal(row.isConnected, true, '节点已接入文档');
      equal(root.firstChild === row, true, '再次读取拿到同一个 JavaScript 对象');
    }
  },
  {
    title: 'TreeWalker 按树序逐个访问文本节点',
    run(root, equal) {
      root.innerHTML = '<p>A<strong>B</strong>C</p><p>D</p>';
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const values = [];
      while (walker.nextNode()) {
        values.push(walker.currentNode.data);
      }
      equal(values, ['A', 'B', 'C', 'D'], '嵌套元素中的文本按树序出现');
      equal(root.firstElementChild.nextElementSibling.textContent, 'D', '同级元素导航直接到达第二段');
    }
  }
]);
