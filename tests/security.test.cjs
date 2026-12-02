const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(name, 'utf8');
const quiet = { log() {}, error() {} };

function background(fetch, config = {}) {
  let listener;
  const values = { apiKey: 'key', model: 'model', categories: [{groupId:'1', groupName:'One'}], ...config };
  const chrome = { runtime: { onMessage: { addListener(fn) { listener = fn; } } }, storage: { local: { get: async () => values } } };
  const ctx = vm.createContext({chrome, console: quiet, URL, AbortSignal, fetch});
  ctx.importScripts = (...files) => files.forEach(file => vm.runInContext(read(file), ctx));
  vm.runInContext(read('background.js'), ctx);
  return { listener, ctx };
}
function dispatch(listener, message, sender = {tab:{id:1}}) {
  return new Promise(resolve => assert.equal(listener(message, sender, resolve), true));
}
const article = {title:'title', content:'', description:''};

test('endpoint validation permits only HTTPS and loopback HTTP without URL credentials', () => {
  const {ctx} = background(() => {});
  for (const endpoint of ['https://example.com/v1', 'http://localhost:8080/v1', 'http://127.0.0.1:123', 'http://[::1]:123']) {
    ctx.endpoint = endpoint;
    assert.doesNotThrow(() => vm.runInContext('validateApiConfig("key", endpoint)', ctx));
  }
  for (const endpoint of ['http://example.com', 'http://localhost.evil.com', 'http://192.168.1.1', 'ftp://localhost', 'https://user:pass@example.com', 'not a URL']) {
    ctx.endpoint = endpoint;
    assert.throws(() => vm.runInContext('validateApiConfig("key", endpoint)', ctx));
  }
  assert.throws(() => vm.runInContext('validateApiConfig("key\\nother", "https://example.com")', ctx));
});

test('message dispatcher responds to failures and rejects unsafe endpoints before fetch', async () => {
  let called = false;
  const {listener} = background(() => { called = true; }, {apiEndpoint:'http://example.com'});
  assert.equal(listener({type:'OTHER'}, {}, () => {}), false);
  assert.match((await dispatch(listener, {type:'ANALYZE_ARTICLE', article})).error, /HTTPS/);
  assert.equal(called, false);
  assert.match((await dispatch(listener, {type:'ANALYZE_ARTICLE'}, {})).error, /来源/);
  assert.match((await dispatch(listener, {type:'ANALYZE_ARTICLE'})).error, /文章/);
});

test('concurrent requests return their own results and block redirects', async () => {
  const pending = [];
  const {listener} = background((url, options) => {
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal);
    return new Promise(resolve => pending.push({resolve, body: JSON.parse(options.body)}));
  }, {enableTags:true});
  const first = dispatch(listener, {type:'ANALYZE_ARTICLE', article:{...article,title:'first'}}, {tab:{id:1}});
  const second = dispatch(listener, {type:'ANALYZE_ARTICLE', article:{...article,title:'second'}}, {tab:{id:2}});
  while (pending.length < 2) await new Promise(resolve => setImmediate(resolve));
  const response = tag => ({ok:true, json:async () => ({choices:[{message:{content:`1\n标签：\n${tag}`}}]})});
  pending[1].resolve(response('second'));
  pending[0].resolve(response('first'));
  assert.match(pending[0].body.messages[0].content, /first/);
  assert.match(pending[1].body.messages[0].content, /second/);
  assert.equal((await first).tags[0], 'first');
  assert.equal((await second).tags[0], 'second');
});

test('timeouts and HTTP errors complete the message channel', async () => {
  let timeout = true;
  const {listener} = background(async () => {
    if (timeout) throw Object.assign(new Error('timeout'), {name:'TimeoutError'});
    return {ok:false, status:429, text:async () => 'rate limited'};
  });
  assert.match((await dispatch(listener, {type:'ANALYZE_ARTICLE', article})).error, /超时/);
  timeout = false;
  assert.match((await dispatch(listener, {type:'ANALYZE_ARTICLE', article})).error, /429.*rate limited/);
});

test('content ignores stale responses and always resets the active button after display errors', async () => {
  const callbacks = [], shown = [], toasts = [];
  const location = {href:'https://cubox.pro/cards/1'};
  const button = {isConnected:true, style:{}};
  const chrome = {runtime:{sendMessage(message, cb) { callbacks.push(cb); }}};
  const ctx = vm.createContext({chrome, location, console:quiet, AbortSignal,
    getCuboxToken:() => 'token', showToast:message => toasts.push(message),
    showSuggestions:suggestions => {shown.push(suggestions[0]); if (suggestions[0] === 'bad') throw new Error('render failed');},
    fetch:async () => ({json:async () => ({code:200,data:{title:'x'}})})});
  vm.runInContext(read('content-article.js'), ctx);
  ctx.button = button;
  await vm.runInContext('fetchArticleDetails("1", button)', ctx);
  await vm.runInContext('fetchArticleDetails("1", button)', ctx);
  callbacks[0]({status:'success', suggestions:['old']});
  callbacks[1]({status:'success', suggestions:['bad']});
  assert.deepEqual(shown, ['bad']);
  assert.ok(toasts.includes('render failed'));
  assert.equal(button.disabled, false);
  await vm.runInContext('fetchArticleDetails("1", button)', ctx);
  location.href = 'https://cubox.pro/cards/2';
  callbacks[2]({status:'success', suggestions:['wrong article']});
  assert.deepEqual(shown, ['bad']);
});
