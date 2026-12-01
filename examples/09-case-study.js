(() => {
  // 把这组对象当成服务端已返回的 JSON，每次打开实验都从同一份数据开始。
  function mountQueue(root) {
    const tickets = [
      { id: 'T-17', title: '刷新缓存', state: 'closed' },
      { id: 'T-42', title: '<b>索引重建</b>', state: 'open' },
      { id: 'T-55', title: '刷新缓存', state: 'open' }
    ];
    root.innerHTML = `<form>
      <label>工单状态 <select name="state">
        <option value="all">全部</option><option value="open">待办</option>
        <option value="closed">已办</option></select></label>
      <button type="submit">筛选</button>
    </form><p role="status"></p><ul aria-label="工单列表"></ul>`;
    const form = root.querySelector('form');
    const list = root.querySelector('ul');
    let filter = 'all';

    function render() {
      const visible = tickets.filter(ticket => filter === 'all' || ticket.state === filter);
      const rows = visible.map(ticket => {
        const row = document.createElement('li');
        row.dataset.id = ticket.id;
        const title = document.createElement('span');
        title.textContent = ticket.id + ' · ' + ticket.title;
        row.append(title, ticket.state === 'open' ? ' · 待办 ' : ' · 已办');
        if (ticket.state === 'open') {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.action = 'close';
          const caption = document.createElement('span');
          caption.textContent = '办结';
          button.append(caption);
          row.append(button);
        }
        return row;
      });
      list.replaceChildren(...rows);
      root.querySelector('[role="status"]').textContent = '显示 ' + rows.length + ' 条';
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      filter = new FormData(form).get('state');
      render();
    });
    list.addEventListener('click', event => {
      const button = event.target.closest('button[data-action="close"]');
      if (!button || !list.contains(button)) return;
      const id = button.closest('li').dataset.id;
      const ticket = tickets.find(item => item.id === id);
      ticket.state = 'closed';
      render();
    });
    render();
    return { form, list };
  }

  const ids = list => Array.from(list.children, row => row.dataset.id);
  function selectState(form, value) {
    form.elements.namedItem('state').value = value;
    form.requestSubmit();
  }

  registerChapter('09-case-study', [
    {
      title: '从响应对象渲染三条工单',
      run(root, equal) {
        const { list } = mountQueue(root);
        equal(ids(list), ['T-17', 'T-42', 'T-55'], '每行保留服务端业务键');
        equal(list.children[1].firstElementChild.textContent, 'T-42 · <b>索引重建</b>', '工单标题按文本显示');
        equal(list.querySelector('b'), null, '标题中的尖括号没有生成元素');
      }
    },
    {
      title: '按状态筛选，再从子元素触发办结',
      run(root, equal) {
        const { form, list } = mountQueue(root);
        selectState(form, 'open');
        equal(ids(list), ['T-42', 'T-55'], '表单映射出两个待办业务键');
        list.children[1].querySelector('button span').click();
        equal(ids(list), ['T-42'], '办结 T-55 后只保留 T-42');
        equal(root.querySelector('[role="status"]').textContent, '显示 1 条', '计数随列表更新');
        selectState(form, 'closed');
        equal(ids(list), ['T-17', 'T-55'], '同名的两条工单现在都已办结');
      }
    }
  ]);
})();
