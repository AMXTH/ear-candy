const KEY = 'todo.items';
let items = JSON.parse(localStorage.getItem(KEY) || '[{"text":"Buy milk","done":false},{"text":"Call mom","done":true}]');
const list = document.getElementById('list');
function save() { localStorage.setItem(KEY, JSON.stringify(items)); }
function render() {
  list.innerHTML = '';
  items.forEach((it, i) => {
    const li = document.createElement('li');
    if (it.done) li.className = 'done';
    const box = document.createElement('input'); box.type = 'checkbox'; box.checked = it.done;
    box.addEventListener('change', () => { it.done = box.checked; save(); render(); });
    const span = document.createElement('span'); span.textContent = it.text;
    li.append(box, span); list.append(li);
  });
}
document.getElementById('add').addEventListener('submit', (e) => {
  e.preventDefault();
  const t = document.getElementById('text');
  if (t.value.trim()) { items.push({ text: t.value.trim(), done: false }); save(); render(); t.value = ''; }
});
render();
