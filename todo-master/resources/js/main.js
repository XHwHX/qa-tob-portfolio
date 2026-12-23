
var STORAGE_KEY = 'todoList';
var PAGE_SIZE = 10;
var currentPage = 1;
var filterMode = 'all';

// 兼容旧格式 {todo:[], completed:[]}，统一成 [{text, completed}]
var raw = (localStorage.getItem(STORAGE_KEY)) ? JSON.parse(localStorage.getItem(STORAGE_KEY)) : [];
var items = Array.isArray(raw)
  ? raw
  : raw.todo.map(function (t) { return { text: t, completed: false }; })
    .concat(raw.completed.map(function (t) { return { text: t, completed: true }; }));

// Remove and complete icons in SVG format
var removeSVG = '<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 22 22" style="enable-background:new 0 0 22 22;" xml:space="preserve"><rect class="noFill" width="22" height="22"/><g><g><path class="fill" d="M16.1,3.6h-1.9V3.3c0-1.3-1-2.3-2.3-2.3h-1.7C8.9,1,7.8,2,7.8,3.3v0.2H5.9c-1.3,0-2.3,1-2.3,2.3v1.3c0,0.5,0.4,0.9,0.9,1v10.5c0,1.3,1,2.3,2.3,2.3h8.5c1.3,0,2.3-1,2.3-2.3V8.2c0.5-0.1,0.9-0.5,0.9-1V5.9C18.4,4.6,17.4,3.6,16.1,3.6z M9.1,3.3c0-0.6,0.5-1.1,1.1-1.1h1.7c0.6,0,1.1,0.5,1.1,1.1v0.2H9.1V3.3z M16.3,18.7c0,0.6-0.5,1.1-1.1,1.1H6.7c-0.6,0-1.1-0.5-1.1-1.1V8.2h10.6V18.7z M17.2,7H4.8V5.9c-0.6,0-1.1-1.1-1.1-1.1h10.2c0.6,0,1.1,0.5,1.1,1.1V7z"/></g><g><g><path class="fill" d="M11,18c-0.4,0-0.6-0.3-0.6-0.6v-6.8c0-0.4,0.3-0.6,0.6-0.6s0.6,0.3,0.6,0.6v6.8C11.6,17.7,11.4,18,11,18z"/></g><g><path class="fill" d="M8,18c-0.4,0-0.6-0.3-0.6-0.6v-6.8c0-0.4,0.3-0.6,0.6-0.6c0.4,0,0.6,0.3,0.6,0.6v6.8C8.7,17.7,8.4,18,8,18z"/></g><g><path class="fill" d="M14,18c-0.4,0-0.6-0.3-0.6-0.6v-6.8c0-0.4,0.3-0.6,0.6-0.6c0.4,0,0.6,0.3,0.6,0.6v6.8C14.6,17.7,14.3,18,14,18z"/></g></g></g></svg>';
var completeSVG = '<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 22 22" style="enable-background:new 0 0 22 22;" xml:space="preserve"><rect y="0" class="noFill" width="22" height="22"/><g><path class="fill" d="M9.7,14.4L9.7,14.4c-0.2,0-0.4-0.1-0.5-0.2l-2.7-2.7c-0.3-0.3-0.3-0.8,0-1.1s0.8-0.3,1.1,0l2.1,2.1l4.8-4.8c0.3-0.3,0.8-0.3,1.1,0s0.3,0.8,0,1.1l-5.3,5.3C10.1,14.3,9.9,14.4,9.7,14.4z"/></g></svg>';

renderPage();

// Add button and Enter key share the same validation path
document.getElementById('add').addEventListener('click', function() {
  tryAddItem(document.getElementById('item').value);
});

document.getElementById('item').addEventListener('keydown', function (e) {
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    e.preventDefault();
    tryAddItem(this.value);
  }
});

document.getElementById('prevPage').addEventListener('click', function() {
  if (currentPage > 1) {
    currentPage -= 1;
    renderPage();
  }
});

document.getElementById('nextPage').addEventListener('click', function() {
  if (currentPage < totalPages()) {
    currentPage += 1;
    renderPage();
  }
});

var filterButtons = document.querySelectorAll('#filterBar button');
for (var f = 0; f < filterButtons.length; f++) {
  filterButtons[f].addEventListener('click', function () {
    setFilter(this.getAttribute('data-filter'));
  });
}

function setFilter(mode) {
  filterMode = mode;
  for (var k = 0; k < filterButtons.length; k++) {
    filterButtons[k].classList.toggle('is-active', filterButtons[k].getAttribute('data-filter') === mode);
  }
  currentPage = 1;
  renderPage();
}

function visibleItems() {
  if (filterMode === 'todo') {
    return items.filter(function (entry) { return !entry.completed; });
  }
  if (filterMode === 'completed') {
    return items.filter(function (entry) { return entry.completed; });
  }
  return items;
}

function totalPages() {
  return Math.max(1, Math.ceil(visibleItems().length / PAGE_SIZE));
}

// 页面内提示弹窗（替代浏览器原生 alert；支持确认回调）
var modalMask = document.getElementById('modalMask');
var modalMessage = document.getElementById('modalMessage');
var modalOk = document.getElementById('modalOk');
var modalCancel = document.getElementById('modalCancel');
var itemInput = document.getElementById('item');
var pendingConfirm = null;

function showModal(message, onConfirm) {
  modalMessage.textContent = message;
  pendingConfirm = onConfirm || null;
  modalCancel.style.display = pendingConfirm ? 'inline-block' : 'none';
  modalOk.textContent = pendingConfirm ? '确定删除' : '确定';
  modalMask.classList.add('is-open');
  modalOk.focus();
}

function closeModal() {
  modalMask.classList.remove('is-open');
  pendingConfirm = null;
  // 关闭弹窗后焦点回到输入框，连续录入不用再点一次
  itemInput.focus();
  itemInput.select();
}

modalOk.addEventListener('click', function () {
  var action = pendingConfirm;
  closeModal();
  if (action) action();
});
modalCancel.addEventListener('click', closeModal);
modalMask.addEventListener('click', function (e) {
  if (e.target === modalMask) closeModal();
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && modalMask.classList.contains('is-open')) closeModal();
});

function dataObjectUpdated() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

// 前端校验：按钮与 Enter 两条入口统一走这里，避免规则不一致
// 注意：前端校验只解决体验，可被绕过；后端必须重复校验空/纯空格、
// 最大长度、同一用户下重复项，并保证写入的幂等与长度上限。
function validateInput(raw) {
  var value = raw.trim();
  if (!value) {
    return { ok: false, message: '请输入内容，不能为空白。' };
  }
  if (value.length > 80) {
    return { ok: false, message: '单条内容不能超过 80 个字符。' };
  }
  var exists = items.some(function (entry) {
    return entry.text.trim() === value;
  });
  if (exists) {
    return { ok: false, message: '该事项已存在，请勿重复添加。' };
  }
  return { ok: true, value: value };
}

function tryAddItem(raw) {
  var result = validateInput(raw);
  if (!result.ok) {
    showModal(result.message);
    return;
  }
  items.unshift({ text: result.value, completed: false });
  dataObjectUpdated();
  // 在「已完成」筛选下新增会看不到，自动切回「待办」让用户看到刚加的项
  if (filterMode === 'completed') {
    setFilter('todo');
  } else {
    currentPage = 1;
    renderPage();
  }
  document.getElementById('item').value = '';
}

function renderPage() {
  var list = document.getElementById('todo');
  list.innerHTML = '';

  var view = visibleItems();
  if (currentPage > totalPages()) currentPage = totalPages();
  var start = (currentPage - 1) * PAGE_SIZE;
  var pageItems = view.slice(start, start + PAGE_SIZE);
  for (var i = 0; i < pageItems.length; i++) {
    addItemToDOM(pageItems[i], start + i + 1);
  }

  document.getElementById('pageInfo').textContent =
    '第 ' + currentPage + ' / ' + totalPages() + ' 页（共 ' + view.length + ' 条）';
  document.getElementById('prevPage').disabled = (currentPage <= 1);
  document.getElementById('nextPage').disabled = (currentPage >= totalPages());
  renderStats();
}

function renderStats() {
  // 只从唯一数据源 items 计算，增删/完成/取消完成都不会漂移
  var completed = 0;
  for (var i = 0; i < items.length; i++) {
    if (items[i].completed) completed += 1;
  }
  var todo = items.length - completed;
  document.getElementById('stats').innerHTML =
    '待办：<strong>' + todo + '</strong>　已完成：<strong>' + completed + '</strong>';
}

function findIndexByText(text) {
  for (var i = 0; i < items.length; i++) {
    if (items[i].text === text) return i;
  }
  return -1;
}

function removeItem() {
  var item = this.parentNode.parentNode;
  var value = item.querySelector('.todo-text').textContent;
  // 删除前二次确认，避免误触；复用同一个弹窗
  showModal('确定删除「' + value + '」吗？删除后无法恢复。', function () {
    var index = findIndexByText(value);
    if (index !== -1) {
      items.splice(index, 1);
      dataObjectUpdated();
      renderPage();
    }
  });
}

function completeItem() {
  var item = this.parentNode.parentNode;
  var value = item.querySelector('.todo-text').textContent;
  var index = findIndexByText(value);
  // 就地切换完成态；若当前筛选下该行应移出视图，则重渲染一次
  if (index !== -1) {
    items[index].completed = !items[index].completed;
    var shouldLeaveView =
      (filterMode === 'todo' && items[index].completed) ||
      (filterMode === 'completed' && !items[index].completed);
    dataObjectUpdated();
    if (shouldLeaveView) {
      renderPage();
    } else {
      item.classList.toggle('is-completed', items[index].completed);
      renderStats();
    }
  }
}

function addItemToDOM(entry, index) {
  var list = document.getElementById('todo');

  var item = document.createElement('li');
  if (entry.completed) item.classList.add('is-completed');

  var indexCell = document.createElement('span');
  indexCell.className = 'row-index';
  indexCell.textContent = index;
  item.appendChild(indexCell);

  var textCell = document.createElement('span');
  textCell.className = 'todo-text';
  textCell.textContent = entry.text;
  textCell.title = entry.text; // 悬停查看被省略的长文本全文
  item.appendChild(textCell);

  var buttons = document.createElement('div');
  buttons.classList.add('buttons');

  var remove = document.createElement('button');
  remove.classList.add('remove');
  remove.innerHTML = removeSVG;
  remove.addEventListener('click', removeItem);

  var complete = document.createElement('button');
  complete.classList.add('complete');
  complete.innerHTML = completeSVG;
  complete.addEventListener('click', completeItem);

  buttons.appendChild(remove);
  buttons.appendChild(complete);
  item.appendChild(buttons);

  list.appendChild(item);
}
