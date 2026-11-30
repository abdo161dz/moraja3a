// اختبارات المرحلة 1: سلامة البيانات.  التشغيل:  npm install  ثم  npm test
const { assert, vm, read, sleep, device, open, GOOD } = require('./helpers');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test('التحقق: بيانات سليمة تُقبل، وتواريخ غير حقيقية وحقول خاطئة تُرفض', async () => {
  const a = await open(device());
  const v = o => a.w.eval('validateState(' + JSON.stringify(o) + ')').length;
  assert.strictEqual(v(GOOD()), 0);
  const bad = f => { const o = GOOD(); f(o); return v(o); };
  assert.ok(bad(o => { o.rev[0].d = '2026-02-30'; }) > 0, 'تاريخ 30 فبراير');
  assert.ok(bad(o => { o.rev[0].d = '2026-13-01'; }) > 0, 'شهر 13');
  assert.ok(bad(o => { o.rev[0].d = '27/11/2026'; }) > 0, 'شكل نصي غير معتمد');
  assert.ok(bad(o => { o.rev[0].p = 0; }) > 0, 'صفحة 0');
  assert.ok(bad(o => { o.rev[0].p = '5'; }) > 0, 'صفحة نص');
  assert.ok(bad(o => { o.rev[0].e[0].t = 'نوع مجهول'; }) > 0, 'نوع خطأ مجهول');
  assert.ok(bad(o => { o.rev[0].e[0].a = 99999; }) > 0, 'آية خارج المدى');
  assert.ok(bad(o => { o.rev[0].e[0].w = 'x'; }) > 0, 'رقم كلمة نص');
  assert.ok(bad(o => { o.rev = 'x'; }) > 0, 'rev ليست قائمة');
  assert.ok(bad(o => { delete o.cfg; }) > 0, 'بلا cfg');
  assert.ok(bad(o => { o.rd.log[0].n = -1; }) > 0, 'عدد قراءة سالب');
  assert.ok(bad(o => { o.wird = { d: '2026-02-31', pages: [1] }; }) > 0, 'ورد بتاريخ خاطئ');
  assert.strictEqual(a.w.eval('validateState(null).length>0'), true);
  assert.strictEqual(a.w.eval('validateState([]).length>0'), true);
  await a.close();
});

test('الاستعادة: نص غير سليم يُرفض والبيانات كما هي', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('tab="set";R()');
  const ta = a.d.getElementById('bk');
  const before = a.ev('JSON.stringify(st)');
  ta.value = '{ليس json'; a.click('[data-act=restore]');
  const o = GOOD(); o.rev[0].d = '2026-02-30'; ta.value = JSON.stringify(o); a.click('[data-act=restore]');
  const o2 = GOOD(); o2.rev = {}; ta.value = JSON.stringify(o2); a.click('[data-act=restore]');
  assert.strictEqual(a.alerts.length, 3);
  assert.ok(a.alerts[1].includes('غير سليمة') && a.alerts[1].includes('تاريخ غير حقيقي'));
  assert.strictEqual(a.ev('JSON.stringify(st)'), before, 'البيانات تغيّرت رغم الرفض');
  assert.strictEqual(a.ev('localStorage.getItem("muraja3_bk_last")').includes('قبل الاستعادة'), false, 'لا نسخة عند الرفض');
  await a.close();
});

test('الاستعادة: نص سليم يُقبل بعد حفظ نسخة تلقائية من البيانات الحالية', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('tab="set";R()');
  const n = GOOD(); n.rev.push({ d: '2026-11-21', p: 7, r: 1, e: [] }); n.rev.push({ d: '2026-11-22', p: 8, r: 1, e: [] });
  a.d.getElementById('bk').value = JSON.stringify(n);
  a.click('[data-act=restore]');
  assert.strictEqual(a.ev('st.rev.length'), 3, 'لم تُطبَّق الاستعادة');
  const bk = JSON.parse(a.ev('localStorage.getItem("muraja3_bk_last")'));
  assert.strictEqual(bk.reason, 'قبل الاستعادة من نص');
  assert.strictEqual(JSON.parse(bk.s).rev.length, 1, 'النسخة لا تحوي البيانات السابقة');
  await a.close();
});

test('التلف: تلف localStorage مع سلامة IndexedDB يُصلَح تلقائيًا', async () => {
  const dev = device();
  const a = await open(dev);
  a.ev('adopt(' + JSON.stringify(GOOD()) + ');save()');
  await a.close();
  dev.ls['muraja3_v2'] = '{"cfg": تالف';
  const b = await open(dev);
  assert.strictEqual(b.ev('st.rev.length'), 1);
  assert.ok(b.alerts.some(x => x.includes('تلف')), 'لا تنبيه بالتلف');
  assert.doesNotThrow(() => JSON.parse(b.ev('localStorage.getItem("muraja3_v2")')), 'localStorage لم يُصلَح');
  assert.ok(b.ev('localStorage.getItem("muraja3_corrupt_local")').includes('تالف'), 'لم يُحجر التالف');
  await b.close();
});

test('التلف: تلف المخزنين معًا يستعيد آخر نسخة تلقائية', async () => {
  const dev = device();
  const a = await open(dev);
  a.ev('adopt(' + JSON.stringify(GOOD()) + ');save();backup("اختبار")');
  await sleep(150);
  await a.ev('idb.set("kv",KEY,"{{تالف")');
  await a.close();
  dev.ls['muraja3_v2'] = 'تالف تمامًا';
  const b = await open(dev);
  assert.strictEqual(b.ev('st.rev.length'), 1, 'لم تُستعد النسخة');
  assert.ok(b.alerts.some(x => x.includes('نسخة تلقائية')));
  await b.close();
});

test('التلف: بلا نسخ احتياطية يبدأ فارغًا ويحفظ التالف ولا يحذفه', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = 'تالف';
  const a = await open(dev);
  assert.strictEqual(a.ev('st.rev.length'), 0);
  assert.ok(a.alerts.some(x => x.includes('نسخة خام')));
  assert.strictEqual(a.ev('localStorage.getItem("muraja3_corrupt_local")'), 'تالف');
  await a.close();
});

test('سجلات غير سليمة منفردة تُحجر ولا تُسقط بقية البيانات', async () => {
  const o = GOOD(); o.rev.push({ d: '2026-02-30', p: 9, r: 1, e: [] });
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(o);
  const a = await open(dev);
  assert.strictEqual(a.ev('st.rev.length'), 1);
  assert.ok(a.alerts.some(x => x.includes('استُبعد')));
  assert.ok(a.ev('localStorage.getItem("muraja3_corrupt_dropped")').includes('2026-02-30'));
  await a.close();
});

test('التخزين: بيانات localStorage القديمة تُنقل إلى IndexedDB تلقائيًا', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  await sleep(200);
  const s = await a.ev('idb.get("kv",KEY)');
  assert.ok(s && JSON.parse(s).rev.length === 1, 'لم تُكتب في IndexedDB');
  await a.close();
});

test('التخزين: النسخة الأحدث تفوز (IndexedDB متأخرة عن localStorage)', async () => {
  const dev = device();
  const a = await open(dev);
  a.ev('adopt(' + JSON.stringify(GOOD()) + ');save()');
  await a.close();
  const newer = GOOD(); newer.rev.push({ d: '2026-11-25', p: 3, r: 2, e: [] }); newer.t = Date.now() + 1000;
  dev.ls['muraja3_v2'] = JSON.stringify(newer);
  const b = await open(dev);
  assert.strictEqual(b.ev('st.rev.length'), 2);
  await sleep(200);
  assert.strictEqual(JSON.parse(await b.ev('idb.get("kv",KEY)')).rev.length, 2, 'لم تُزامَن IndexedDB');
  await b.close();
});

test('نسخة يومية تلقائية تُؤخذ عند الفتح', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  assert.ok(a.ev('localStorage.getItem("muraja3_bk_last")').includes('يومية'));
  assert.strictEqual(a.ev('localStorage.getItem("muraja3_bk_day")'), a.ev('td()'));
  await a.close();
});

test('إغلاق التطبيق أثناء الجلسة: تُستأنف الجلسة بتكرارها وأخطائها', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)');
  a.click('[data-act=rep]'); a.click('[data-act=rep]');
  a.ev('cur.errs.push({a:PA[377][0],t:"نسيان",n:"س"})');
  a.click('[data-act=rep]');
  await sleep(50);
  await a.close(); // «إغلاق» بلا إنهاء ولا أي حدث مغادرة
  const b = await open(dev);
  assert.strictEqual(b.ev('cur&&cur.p'), 377, 'لم تُستأنف الجلسة');
  assert.strictEqual(b.ev('cur.reps'), 3);
  assert.strictEqual(b.ev('cur.errs.length'), 1);
  assert.strictEqual(b.ev('st.rev.length'), 1, 'لا يجوز أن تُسجَّل المسودة في السجل');
  await b.close();
});

test('المسودات تُستعاد من IndexedDB إذا ضاع localStorage', async () => {
  const dev = device();
  const a = await open(dev);
  a.ev('adopt(' + JSON.stringify(GOOD()) + ');save()');
  a.ev('openP(100)'); a.click('[data-act=rep]');
  await sleep(50);
  await a.close();
  dev.ls = {};
  const b = await open(dev);
  assert.strictEqual(b.ev('cur&&cur.p'), 100);
  assert.strictEqual(b.ev('cur.reps'), 1);
  await b.close();
});

test('إلغاء المسودة صراحةً: تُحذف ولا تُستأنف', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)'); a.click('[data-act=rep]');
  await sleep(30);
  a.click('[data-act=discard]');
  await sleep(30);
  assert.strictEqual(a.ev('cur'), null);
  assert.strictEqual(a.ev('Object.keys(drafts).length'), 0);
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('cur'), null, 'استُؤنفت مسودة ملغاة');
  await b.close();
});

test('إنهاء المراجعة: يُسجَّل في السجل وتُحذف المسودة', async () => {
  const dev = device(); dev.ls['muraja3_v2'] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)'); a.click('[data-act=rep]');
  await sleep(30);
  a.click('[data-act=finish]');
  await sleep(30);
  assert.strictEqual(a.ev('st.rev.length'), 2);
  assert.strictEqual(a.ev('Object.keys(drafts).length'), 0);
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('st.rev.length'), 2);
  assert.strictEqual(b.ev('cur'), null);
  await b.close();
});

test('الـ service worker يحذف مخازن التطبيق القديمة وحدها', async () => {
  const code = read('sw.js');
  const handlers = {}; const deleted = [];
  const caches = { keys: async () => ['muraja3-quran-v3', 'muraja3-quran-v4', 'other-app-v1', 'workbox-precache'], delete: async k => { deleted.push(k); return true; }, open: async () => ({ addAll: async () => {} }) };
  const self = { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
  vm.runInNewContext(code, { self, caches, URL, fetch: async () => ({}), Promise });
  let p; handlers.activate({ waitUntil: x => { p = x; } });
  await p;
  assert.deepStrictEqual(deleted, ['muraja3-quran-v3']);
});

test('بيانات قديمة ناقصة الحقول (بلا rd/wird) تُحمَّل كما كانت تُحمَّل ولا تُعدّ تالفة', async () => {
  const dev = device();
  dev.ls['muraja3_v2'] = JSON.stringify({ cfg: { ob: 1, ranges: [[1, 604]], ptr: 377 }, rev: [{ d: '2026-11-20', p: 5, r: 3, e: [] }] });
  const a = await open(dev);
  assert.strictEqual(a.alerts.length, 0, 'تنبيه غير مبرَّر: ' + a.alerts.join('|'));
  assert.strictEqual(a.ev('st.rev.length'), 1);
  assert.strictEqual(a.ev('Array.isArray(st.rd.log)&&st.rd.daily>0'), true, 'لم تُدمج القيم الافتراضية');
  assert.strictEqual(a.ev('localStorage.getItem("muraja3_corrupt_local")'), null);
  await a.close();
});

(async () => {
  let fail = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log('✓', name); }
    catch (e) { fail++; console.log('✗', name, '\n   ', e.message); }
  }
  console.log(`\n${tests.length - fail}/${tests.length} نجحت`);
  process.exit(fail ? 1 : 0);
})();
