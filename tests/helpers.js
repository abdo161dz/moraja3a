// دوال مشتركة للاختبارات: تشغّل التطبيق في jsdom مع IndexedDB وهمي.
const { JSDOM } = require('jsdom');
const FDBFactory = require('fake-indexeddb/lib/FDBFactory');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// يدمج الملفات في صفحة واحدة في الذاكرة (كما يفعل النشر) ليعمل التطبيق داخل jsdom
function buildHtml() {
  let h = read('index.html');
  let js = read('mushaf.js').replace('fetch("quran_lines.json").then(r=>r.json())', 'Promise.resolve(JSON.parse(window.__QL))');
  const ql = '<script>window.__QL=' + JSON.stringify(read('quran_lines.json')).replace(/<\//g, '<\\/') + ';</script>\n';
  return h.replace('<script src="mushaf.js"></script>', () => ql + '<script>' + js + '</script>');
}
const HTML = buildHtml();

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(f, ms = 4000) {
  const t = Date.now();
  while (Date.now() - t < ms) { if (f()) return true; await sleep(10); }
  throw new Error('انتهت مهلة الانتظار');
}
const device = () => ({ idb: new FDBFactory(), ls: {} });

async function open(dev, o = {}) {
  const alerts = [];
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously', url: 'https://x.test/', pretendToBeVisual: true,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: false, addEventListener() {} });
      w.scrollTo = () => {};
      w.indexedDB = dev.idb;
      for (const [k, v] of Object.entries(dev.ls)) w.localStorage.setItem(k, v);
      w.alert = m => alerts.push(String(m));
      w.confirm = () => o.confirm !== false;
    },
  });
  const w = dom.window;
  await until(() => { try { return w.eval('booted'); } catch (e) { return false; } });
  await sleep(120);
  return {
    w, d: w.document, alerts,
    ev: s => w.eval(s),
    click: sel => { const el = w.document.querySelector(sel); if (!el) throw new Error('عنصر غير موجود: ' + sel); el.click(); },
    async close() {
      await sleep(150); // يترك كتابة IndexedDB تكتمل
      dev.ls = {};
      for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); dev.ls[k] = w.localStorage.getItem(k); }
      w.close();
    },
  };
}

const GOOD = () => ({
  cfg: { ob: 1, ranges: [[1, 604]], ptr: 377, daily: 3, cap: 3, reps: 30, cyc: 1, theme: '' },
  rev: [{ d: '2026-11-20', p: 5, r: 3, e: [{ a: 10, t: 'نسيان', n: '' }] }],
  wird: null, rd: { start: 1, daily: 20, log: [{ d: '2026-11-20', a: 1, n: 2 }] }, t: 1000,
});

module.exports = { JSDOM, assert, vm, read, sleep, until, device, open, GOOD, HTML };
