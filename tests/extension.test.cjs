const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = name => fs.readFileSync(name, 'utf8');
test('manifest and popup load all split scripts in order without a bundler', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const content = manifest.content_scripts[0].js;
  assert.deepEqual(content, ['content.js', 'content-suggestions.js', 'content-actions.js', 'content-hotkeys.js']);
  const popup = [...read('popup.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(popup, ['popup.js', 'popup-categories.js', 'popup-render.js']);
  for (const file of [...content, ...popup]) {
    assert.ok(read(file).split('\n').length <= 321, file);
    new vm.Script(read(file), { filename: file });
  }
});

test('category names, IDs and descriptions are rendered as text', () => {
  class Node {
    constructor(tag) { this.tag = tag; this.children = []; this.dataset = {}; this.style = {}; }
    append(...nodes) { this.children.push(...nodes); }
    appendChild(node) { this.children.push(node); }
    replaceChildren(...nodes) { this.children = nodes; }
    addEventListener() {}
  }
  const list = new Node('tbody');
  const status = new Node('div');
  const document = { createElement: tag => new Node(tag), getElementById: id => id === 'categoriesList' ? list : status, querySelectorAll: () => [] };
  const ctx = vm.createContext({ document, console, categories: [{groupName: '<img src=x onerror=alert(1)>', groupId: '" ><svg>', description: '</textarea><script>x</script>'}] });
  vm.runInContext(read('popup-render.js') + '\nrenderCategories()', ctx);
  const [details, cell] = list.children[0].children;
  assert.equal(details.children[0].textContent, '<img src=x onerror=alert(1)>');
  assert.equal(details.children[1].textContent, 'ID: " ><svg>');
  assert.equal(cell.children[0].value, '</textarea><script>x</script>');
});

test('AI timeout and HTTP errors reach the panel', async () => {
  const sent = [];
  let mode = 'timeout';
  const config = { apiKey: 'test', model: 'test', categories: [{groupId: '1', groupName: 'Test'}] };
  const chrome = { runtime: {onMessage: {addListener() {}}}, storage: {local: { get(keys, cb) { if (cb) cb(config); else return Promise.resolve(config); }}}, tabs: {sendMessage(id, message) { sent.push(message); }} };
  const ctx = vm.createContext({chrome, console: {log(){}, error(){}}, AbortSignal, fetch: async (url, options) => {
    assert.ok(options.signal);
    if (mode === 'timeout') throw new DOMException('timed out', 'TimeoutError');
    return {ok: false, status: 429, text: async () => 'rate limited'};
  }});
  vm.runInContext(read('background.js'), ctx);
  await vm.runInContext('handleAnalysis({title:"x", content:"", description:""}, 1)', ctx);
  assert.match(sent.pop().error, /超时/);
  mode = 'http';
  await vm.runInContext('handleAnalysis({title:"x", content:"", description:""}, 1)', ctx);
  assert.match(sent.pop().error, /429.*rate limited/);
});

test('AI suggestions put untrusted names and tags into DOM text properties', () => {
  const title = '<img src=x onerror=alert(1)>';
  const tag = '<svg onload=alert(2)>';
  const buttons = {'.suggestion-btn': [{dataset:{}, style:{}, addEventListener(){}}], '.tag-btn': [{dataset:{}, style:{}, addEventListener(){}}]};
  const container = {style:{}, querySelectorAll(selector){return buttons[selector] || [];}};
  const reader = {appendChild(value){assert.equal(value, container);}};
  const document = {querySelector(selector){return selector === '#reader' ? reader : null;}, createElement(){return container;}};
  const ctx = vm.createContext({document, location:{href:'https://cubox.pro/cards/1'}, console});
  vm.runInContext(read('content-suggestions.js'),ctx);
  ctx.suggestions=[{groupId:'" onmouseover="x',groupName:title}];ctx.tags=[tag];
  vm.runInContext('showSuggestions(suggestions, tags)',ctx);
  assert.equal(container.innerHTML.includes(title),false);
  assert.equal(container.innerHTML.includes(tag),false);
  assert.equal(container.innerHTML.includes('onmouseover'),false);
  assert.equal(buttons['.suggestion-btn'][0].textContent,title);
  assert.equal(buttons['.suggestion-btn'][0].dataset.groupId,'" onmouseover="x');
  assert.equal(buttons['.tag-btn'][0].textContent,tag);
});
