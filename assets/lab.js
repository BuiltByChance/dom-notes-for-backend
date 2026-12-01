'use strict';

const chapters = [
  ['01-tree', '节点与树', '浏览器解析一段 HTML 后，父子关系、节点类型和对象身份分别怎样验证？'],
  ['02-query', '查询与集合', '保存一次查询结果，再向列表插入一项，哪些结果会跟着变？'],
  ['03-mutation', '节点变更', '移动、克隆和重新渲染一行数据，哪些操作能保留原对象？'],
  ['04-events', '事件与委托', '点击一行中的子元素时，哪个对象发起事件，哪个对象负责处理？'],
  ['05-forms', '表单与提交', '输入框里看到的值，最后会怎样变成服务端收到的字段？'],
  ['06-lifecycle', '加载与变更通知', '代码现在能读取哪些节点？一次同步变更何时会通知观察者？'],
  ['07-rendering', '数据与渲染', '怎样把接口数据写进页面，并验证样式和几何尺寸？'],
  ['08-boundaries', 'Shadow DOM', '组件内外的代码各能查询哪些节点，又能看到怎样的事件目标？'],
  ['09-case-study', '综合练习 · 工单队列', '同一个筛选值怎样穿过表单、渲染与事件处理，最终命中正确的业务记录？']
];
const examples = new Map();
const outcomes = new Map();
const byId = id => document.getElementById(id);
let activeId;
let busy = false;

window.registerChapter = function (id, cases) {
  if (examples.has(id)) throw new Error('章节重复注册 ' + id);
  examples.set(id, cases);
};

function make(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function setBusy(value) {
  busy = value;
  byId('run-all').disabled = value;
  for (const button of byId('cases').querySelectorAll('button')) button.disabled = value;
}

function showDetails(outcome) {
  const details = make('details');
  const failures = outcome.checks.filter(check => !check.ok).length;
  const label = outcome.ok ? '通过 · ' + outcome.checks.length + ' 项断言' :
    '失败 · ' + (outcome.error || failures + ' 项断言未通过');
  const summary = make('summary', label);
  if (!outcome.ok) {
    summary.className = 'failed';
    details.open = true;
  }
  details.append(summary);
  const list = make('dl');
  for (const check of outcome.checks) {
    list.append(make('dt', (check.ok ? '✓ ' : '× ') + check.label),
      make('dd', '预期 ' + check.expected + '\n实际 ' + check.actual));
  }
  details.append(list);
  return details;
}

function renderCases() {
  const cards = (examples.get(activeId) || []).map((example, index) => {
    const card = make('section');
    card.className = 'case';
    const header = make('div');
    header.className = 'case-head';
    const button = make('button', '运行');
    button.type = 'button';
    button.disabled = busy;
    button.setAttribute('aria-label', '运行：' + example.title);
    button.addEventListener('click', () => run([[activeId, index]], true));
    header.append(make('h2', example.title), button);
    card.append(header);
    const outcome = outcomes.get(activeId + '/' + index);
    if (outcome) card.append(showDetails(outcome));
    return card;
  });
  byId('cases').replaceChildren(...cards);
}

function selectChapter() {
  const chapter = chapters.find(([id]) => location.hash === '#' + id) || chapters[0];
  const [id, title, prompt] = chapter;
  if (activeId !== id && !busy) {
    byId('stage').replaceChildren();
    byId('preview').hidden = true;
  }
  activeId = id;
  byId('chapter-name').textContent = title;
  byId('prompt').textContent = prompt;
  const sourceBase = location.hostname === 'builtbychance.github.io' ?
    'https://github.com/BuiltByChance/dom-notes-for-backend/blob/main/' : '';
  byId('notes').href = sourceBase + 'docs/' + id + '.md';
  byId('source').href = sourceBase + 'examples/' + id + '.js';
  for (const link of byId('chapters').children) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  renderCases();
}

async function run(queue, keepFixture) {
  if (busy) return;
  setBusy(true);
  byId('preview').hidden = false;
  let passed = 0;
  let assertions = 0;
  try {
    for (const [id, index] of queue) {
      const example = examples.get(id)[index];
      byId('summary').textContent = '正在运行「' + example.title + '」…';
      const root = make('div');
      byId('stage').replaceChildren(root);
      const outcome = { checks: [], error: '' };
      function equal(actual, expected, label) {
        const a = JSON.stringify(actual);
        const b = JSON.stringify(expected);
        outcome.checks.push({ label, actual: String(a), expected: String(b), ok: a === b });
      }
      let timer;
      try {
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('实验在 15 秒内未结束')), 15000);
        });
        await Promise.race([example.run(root, equal), timeout]);
        if (!outcome.checks.length) outcome.error = '缺少断言';
      } catch (error) {
        outcome.error = String(error);
      } finally {
        clearTimeout(timer);
      }
      outcome.ok = !outcome.error && outcome.checks.every(check => check.ok);
      if (outcome.ok) passed++;
      assertions += outcome.checks.length;
      outcomes.set(id + '/' + index, outcome);
    }
    const failed = queue.length - passed;
    byId('summary').textContent = passed + '/' + queue.length + ' 个实验通过，' + assertions + ' 项断言' +
      (failed ? '，失败 ' + failed + ' 个。' : '。');
  } finally {
    if (!keepFixture || activeId !== queue[0][0]) {
      byId('stage').replaceChildren();
      byId('preview').hidden = true;
    }
    setBusy(false);
    renderCases();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const queue = [];
  for (const [id, title] of chapters) {
    const link = make('a', title);
    link.href = '#' + id;
    byId('chapters').append(link);
    const cases = examples.get(id);
    if (!cases?.length) {
      byId('summary').textContent = '未能加载章节 ' + id + '，请检查 examples 目录是否完整。';
      return;
    }
    cases.forEach((_, index) => queue.push([id, index]));
  }
  selectChapter();
  window.addEventListener('hashchange', selectChapter);
  byId('run-all').addEventListener('click', () => run(queue, false));
  byId('run-all').disabled = false;
  byId('summary').textContent = queue.length + ' 个实验可运行。';
}, { once: true });
