// اختبارات المرحلة 2: نموذج البيانات v2 (سجل الجلسات، تفصيل الأخطاء، الترحيل)
const { assert, sleep, device, open, GOOD } = require('./helpers');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const KEY = 'muraja3_v2';

// حالة بصيغة v1 (بلا v ولا ev) فيها سجلات متنوعة: نوع قديم، خطأ على كلمة، حقل cf، علم تجريبي، وجلستان لصفحة واحدة في يوم واحد
const V1 = () => ({
  cfg: { ob: 1, ranges: [[1, 604]], ptr: 377, daily: 3, cap: 3, reps: 30, cyc: 1, theme: '' },
  rev: [
    { d: '2026-11-20', p: 5, r: 3, e: [{ a: 10, t: 'لحن أو تشكيل', n: 'ملاحظة' }, { a: 11, t: 'خلط متشابه', n: '', w: 2, cf: 'البقرة 5' }] },
    { d: '2026-11-21', p: 7, r: 31, e: [] },
    { d: '2026-11-21', p: 7, r: 4, e: [{ a: 40, t: 'نسيان', n: 'س', w: null }] }, // تكرار (يوم، صفحة) في بيانات قديمة
    { d: '2026-11-22', p: 9, r: 8, e: [{ a: 60, t: 'تردد', n: '' }], x: 1 },
  ],
  wird: null, rd: { start: 1, daily: 20, log: [] }, t: 1000,
});
const clone = o => JSON.parse(JSON.stringify(o));

test('الترحيل: كل سجل قديم يصير جلسة بلا فقدان، وrev يبقى كما كان', async () => {
  const orig = V1();
  const dev = device(); dev.ls[KEY] = JSON.stringify(orig);
  const a = await open(dev);
  const st = JSON.parse(a.ev('JSON.stringify(st)'));
  assert.strictEqual(st.v, 3, 'الإصدار بعد الترحيل'); assert.deepStrictEqual([st.pm, st.mx], [[], []]);
  assert.strictEqual(st.ev.length, orig.rev.length, 'عدد الجلسات ≠ عدد السجلات القديمة');
  const fixed = clone(orig.rev); fixed[0].e[0].t = 'لحن جلي'; // التحويل القديم لاسم النوع
  assert.deepStrictEqual(st.rev, fixed, 'rev تغيّر بالترحيل');
  st.ev.forEach((v, i) => {
    const r = fixed[i];
    assert.strictEqual(v.d, r.d); assert.strictEqual(v.p, r.p); assert.strictEqual(v.r, r.r);
    assert.strictEqual(v.k, 'review'); assert.strictEqual(v.q, null);
    assert.deepStrictEqual(v.e, r.e, 'أخطاء الجلسة ' + i + ' تغيّرت');
    assert.strictEqual(!!v.x, !!r.x, 'علم التجريبي');
    assert.strictEqual(v.g, 1, 'وقت مقدَّر يجب أن يُعلَّم');
  });
  assert.strictEqual(new Set(st.ev.map(v => v.id)).size, st.ev.length, 'معرّفات مكررة');
  // مرتّبة زمنيًا
  for (let i = 1; i < st.ev.length; i++) assert.ok(st.ev[i].t >= st.ev[i - 1].t);
  await a.close();
});

test('الترحيل: تُؤخذ نسخة تلقائية من البيانات الأصلية قبله، ويُحفظ الناتج في المخزنين', async () => {
  const orig = V1();
  const dev = device(); dev.ls[KEY] = JSON.stringify(orig);
  const a = await open(dev);
  await sleep(200);
  const bks = await a.ev('listBackups()');
  const pre = bks.find(b => b.reason.includes('قبل ترحيل'));
  assert.ok(pre, 'لا نسخة قبل الترحيل');
  assert.deepStrictEqual(JSON.parse(pre.s), orig, 'النسخة ليست الأصل حرفيًا');
  assert.strictEqual(JSON.parse(a.ev('localStorage.getItem(KEY)')).v, 3);
  assert.strictEqual(JSON.parse(await a.ev('idb.get("kv",KEY)')).v, 3);
  await a.close();
});

test('الترحيل: متكرر النتيجة، فإعادة الفتح لا تضيف جلسات ولا تغيّر المعرّفات', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(V1());
  const a = await open(dev);
  const ids1 = a.ev('st.ev.map(v=>v.id)');
  await a.close();
  const b = await open(dev);
  const ids2 = b.ev('st.ev.map(v=>v.id)');
  assert.deepStrictEqual([...ids2], [...ids1]);
  // وتطبيق الدالة على حالة مرحَّلة يعيدها كما هي
  assert.strictEqual(b.ev('(()=>{const s=JSON.parse(JSON.stringify(st));return JSON.stringify(migrateV2(s,s))===JSON.stringify(s)})()'), true);
  await b.close();
});

test('جلسات متعددة للصفحة الواحدة في اليوم: لا شيء يُحذف من السجل', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(V1());
  const a = await open(dev);
  const n0 = a.ev('st.ev.length');
  a.ev('openP(377)'); a.click('[data-act=rep]');
  a.click('[data-act=finish]');
  const idsAfter1 = a.ev('st.ev.map(v=>v.id)');
  a.ev('openP(377)'); a.click('[data-act=rep]'); a.click('[data-act=rep]');
  a.click('[data-act=finish]');
  assert.strictEqual(a.ev('st.ev.length'), n0 + 2, 'يجب أن تبقى الجلستان معًا');
  assert.deepStrictEqual([...a.ev('st.ev.map(v=>v.id)').slice(0, n0 + 1)], [...idsAfter1], 'تغيّرت جلسة سابقة');
  const today = a.ev('td()');
  assert.strictEqual(a.ev('st.ev.filter(v=>v.p===377&&v.d===td()).length'), 2);
  assert.strictEqual(a.ev('st.rev.filter(r=>r.p===377&&r.d===td()).length'), 1, 'rev يحمل جلسة واحدة لليوم');
  assert.strictEqual(a.ev('st.rev.find(r=>r.p===377&&r.d===td()).r'), 2, 'rev يجب أن يحمل آخر جلسة');
  const e = a.ev('st.ev.filter(v=>v.p===377&&v.d===td())');
  assert.deepStrictEqual([e[0].r, e[1].r], [1, 2]);
  assert.ok(e[1].t >= e[0].t && typeof e[1].id === 'string' && e[1].k === 'review' && e[1].q === null);
  assert.ok(e[1].b > 0, 'وقت بدء الجلسة');
  void today;
  await a.close();
});

// يسجّل خطأً كما يفعل المستخدم: يختار النوع والشدة ثم ينقر الكلمة (أو الآية كاملة)
function mark(a, { type, sev = 0, verse = false, vi, w }) {
  a.click('[data-m="t"][data-ty="' + type + '"]');
  a.click('[data-m="s"][data-sv="' + sev + '"]');
  a.click('[data-m="' + (verse ? 'v' : 'k') + '"]');
  a.click('.mw[data-i="' + vi + '"][data-w="' + w + '"]');
}

test('تفصيل الأخطاء: الآية والكلمة والنوع والشدة والملاحظة تصل إلى الجلسة', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)');
  const vi = a.ev('PA[377][0]');
  mark(a, { type: 'نسيان', vi, w: 0 });                 // شدة تلقائية حسب النوع
  mark(a, { type: 'تردد', vi, w: 1 });
  mark(a, { type: 'إبدال كلمة', sev: 3, vi, w: 2 });      // شدة مختارة صراحةً
  mark(a, { type: 'خلط متشابه', verse: true, vi, w: 0 }); // على الآية كاملة
  a.click('[data-act=finish]');
  const ev = a.ev('st.ev[st.ev.length-1]');
  const byT = Object.fromEntries(ev.e.map(x => [x.t, x]));
  assert.deepStrictEqual([byT['نسيان'].a, byT['نسيان'].w, byT['نسيان'].s], [vi, 0, 3]);
  assert.ok(byT['نسيان'].n.length > 0, 'لا نص للكلمة في الملاحظة');
  assert.strictEqual(byT['تردد'].s, 1);
  assert.strictEqual(byT['إبدال كلمة'].s, 3);
  assert.strictEqual(byT['إبدال كلمة'].w, 2);
  assert.strictEqual(byT['خلط متشابه'].s, 2);
  assert.ok(byT['خلط متشابه'].w == null, 'خطأ على الآية كاملة بلا رقم كلمة');
  await a.close();
});

test('الشدة تُعدَّل لكل خطأ من القائمة وتُحفظ في الجلسة والمسودة', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)');
  const vi = a.ev('PA[377][0]');
  mark(a, { type: 'نسيان', vi, w: 0 });
  const sel = a.d.querySelector('select.sv');
  assert.ok(sel, 'لا قائمة شدة');
  assert.strictEqual(sel.value, '3');
  sel.value = '1'; sel.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.strictEqual(a.ev('cur.errs[0].s'), 1);
  a.click('[data-m="s"][data-sv="2"]'); // خيار الشدة للأخطاء القادمة
  await sleep(40);
  await a.close();
  const b = await open(dev); // إغلاق وإعادة فتح: المسودة تحمل الشدة المعدّلة وخيار الشدة
  assert.strictEqual(b.ev('cur.errs[0].s'), 1);
  assert.strictEqual(b.ev('cur.sv'), 2);
  assert.ok(b.ev('cur.b') > 0);
  b.click('[data-act=finish]');
  assert.strictEqual(b.ev('st.ev[st.ev.length-1].e[0].s'), 1);
  await b.close();
});

test('التحقق من v2: جلسات سليمة تُقبل، والمعرّفات المكررة وأنواع الجلسة والقيم الخاطئة تُرفض', async () => {
  const a = await open(device());
  const ok = () => ({ ...GOOD(), v: 2, ev: [{ id: 'a1', t: 5, d: '2026-11-20', k: 'recite', p: 3, r: 0, q: 4, e: [{ a: 2, t: 'نسيان', s: 2, w: 1, n: '' }] }] });
  const v = o => a.w.eval('validateState(' + JSON.stringify(o) + ')').length;
  assert.strictEqual(v(ok()), 0);
  const bad = f => { const o = ok(); f(o); return v(o); };
  assert.ok(bad(o => { o.ev.push({ ...o.ev[0] }); }) > 0, 'معرّف مكرر');
  assert.ok(bad(o => { o.ev[0].k = 'x'; }) > 0, 'نوع جلسة');
  assert.ok(bad(o => { o.ev[0].q = 9; }) > 0, 'تقييم 9');
  assert.ok(bad(o => { o.ev[0].d = '2026-02-30'; }) > 0, 'تاريخ جلسة');
  assert.ok(bad(o => { o.ev[0].e[0].s = 7; }) > 0, 'شدة 7');
  assert.ok(bad(o => { delete o.ev[0].id; }) > 0, 'بلا معرّف');
  assert.ok(bad(o => { o.ev = {}; }) > 0, 'ev ليست قائمة');
  assert.ok(bad(o => { o.v = 4; }) > 0, 'إصدار أحدث من التطبيق');
  await a.close();
});

test('الاستعادة: ملف v1 قديم يُقبل ويُرحَّل، وملف بإصدار أحدث يُرفض', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('tab="set";R()');
  a.d.getElementById('bk').value = JSON.stringify(V1());
  a.click('[data-act=restore]');
  assert.strictEqual(a.ev('st.v'), 3);
  assert.strictEqual(a.ev('st.ev.length'), 4);
  assert.strictEqual(a.ev('st.rev.length'), 4);
  a.ev('tab="set";R()');
  a.d.getElementById('bk').value = JSON.stringify({ ...GOOD(), v: 4, ev: [] });
  a.click('[data-act=restore]');
  assert.ok(a.alerts.some(x => x.includes('غير مدعوم')), 'لم يُرفض الإصدار الأحدث');
  assert.strictEqual(a.ev('st.ev.length'), 4, 'تغيّرت البيانات رغم الرفض');
  await a.close();
});

test('الجلسات غير السليمة تُحجر ولا تُسقط الباقي، والمعرّف المكرر يُستبعد', async () => {
  const o = { ...GOOD(), v: 2, ev: [
    { id: 'a', t: 1, d: '2026-11-20', k: 'review', p: 5, r: 3, q: null, e: [] },
    { id: 'b', t: 2, d: '2026-02-30', k: 'review', p: 5, r: 3, q: null, e: [] },
    { id: 'a', t: 3, d: '2026-11-21', k: 'review', p: 6, r: 3, q: null, e: [] },
  ] };
  const dev = device(); dev.ls[KEY] = JSON.stringify(o);
  const a = await open(dev);
  assert.strictEqual(a.ev('st.ev.length'), 1);
  assert.ok(a.alerts.some(x => x.includes('استُبعد')));
  assert.ok(a.ev('localStorage.getItem("muraja3_corrupt_dropped")').includes('2026-02-30'));
  await a.close();
});

test('البيانات التجريبية: حذفها يزيل الجلسات التجريبية وحدها', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(V1()); // فيه جلسة تجريبية واحدة (x)
  const a = await open(dev);
  a.ev('openP(377)'); a.click('[data-act=rep]'); a.click('[data-act=finish]');
  const real = a.ev('st.ev.filter(v=>!v.x).length');
  a.ev('tab="set";R()'); a.click('[data-act=demo]');
  assert.ok(a.ev('st.ev.filter(v=>v.x).length') >= 17, 'لم تُنشأ جلسات تجريبية');
  assert.ok(a.ev('st.ev.filter(v=>v.x).every(v=>v.g===1&&Number.isFinite(v.t))'));
  a.ev('tab="set";R()'); a.click('[data-act=undemo]');
  assert.strictEqual(a.ev('st.ev.filter(v=>v.x).length'), 0);
  assert.strictEqual(a.ev('st.rev.filter(v=>v.x).length'), 0);
  assert.strictEqual(a.ev('st.ev.filter(v=>!v.x).length'), real, 'حُذفت جلسات حقيقية');
  await a.close();
});

test('سجل الجلسات في الواجهة يعرض الجلستين معًا بنوعهما', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  for (let k = 0; k < 2; k++) { a.ev('openP(377)'); a.click('[data-act=rep]'); a.click('[data-act=finish]'); }
  a.ev('cur=null;tab="log";R()');
  const html = a.d.getElementById('app').innerHTML;
  const day = a.ev('td()');
  assert.ok(html.includes(day + ' <span class="m">· 2 جلسة'), 'عنوان اليوم لا يذكر جلستين');
  assert.strictEqual((html.match(/صفحة 377/g) || []).length, 2);
  assert.ok(html.includes('مراجعة'));
  await a.close();
});

test('قائمة النسخ التلقائية تعدّ الجلسات', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(V1());
  const a = await open(dev);
  await sleep(150);
  const l = await a.ev('listBackups()');
  const m = l.find(b => b.reason === 'يومية');
  assert.strictEqual(m.n, 4);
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
