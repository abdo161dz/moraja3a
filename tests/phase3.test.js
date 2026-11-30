// اختبارات المرحلة 3: تقييم الإتقان (أوزان الأخطاء، التقييم الذاتي، الحكم من آخر عدة جلسات)
const { assert, sleep, device, open, GOOD } = require('./helpers');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const KEY = 'muraja3_v2';
const near = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-9, (m || '') + ' المتوقع ' + y + ' والفعلي ' + x);

const base = () => ({ cfg: { ob: 1, ranges: [[1, 604]], ptr: 377, daily: 3, cap: 5, reps: 30, cyc: 1, theme: '' }, rev: [], wird: null, rd: { start: 1, daily: 20, log: [] }, t: 1000 });
// بيانات بصيغة v1: كل سجل في rev يصير جلسة بتاريخه
const withRev = rev => ({ ...base(), rev });
const E = (t, s) => ({ a: 10, t, n: '', ...(s ? { s } : {}) });
const NS = n => Array.from({ length: n }, () => E('نسيان'));   // n أخطاء نسيان (1.5 لكل منها)
const day = k => '2026-11-' + String(k).padStart(2, '0');
const sess = (e, r = 1, q = null) => ({ e, r, q });

async function app(state) {
  const dev = device(); dev.ls[KEY] = JSON.stringify(state || base());
  return open(dev);
}
const js = o => JSON.stringify(o);

test('وزن الخطأ: وزن النوع مضروبًا في شدته نسبةً إلى الشدة المعتادة لنوعه', async () => {
  const a = await app();
  const w = e => a.ev('errW(' + js(e) + ')');
  near(w({ t: 'نسيان', s: 3 }), 1.5, 'نسيان شديد (المعتاد)');
  near(w({ t: 'نسيان', s: 2 }), 1.0, 'نسيان متوسط');
  near(w({ t: 'نسيان', s: 1 }), 0.5, 'نسيان خفيف');
  near(w({ t: 'تردد', s: 1 }), 0.5, 'تردد خفيف (المعتاد)');
  near(w({ t: 'تردد', s: 3 }), 1.5, 'تردد شديد');
  near(w({ t: 'إبدال كلمة', s: 3 }), 1.5);
  near(w({ t: 'إبدال كلمة', s: 1 }), 0.5);
  near(w({ t: 'إبدال كلمة' }), 1, 'بلا شدة (بيانات قديمة) = وزن النوع');
  assert.notStrictEqual(w({ t: 'لحن جلي' }), w({ t: 'خلط متشابه' }), 'اللحن الجلي والخلط يجب أن يُفصلا في الوزن');
  assert.ok(w({ t: 'خلط متشابه' }) > w({ t: 'لحن جلي' }));
  await a.close();
});

test('درجة الجلسة: الأخطاء وحدها، والتقييم الذاتي يدخل بنسبة 40٪، ولا تنزل عن صفر', async () => {
  const a = await app();
  const s = v => a.ev('sessScore(' + js(v) + ')');
  near(s(sess([])), 5);
  near(s(sess([E('نسيان')])), 3.5);
  near(s(sess(NS(4))), 0, 'لا تقل عن صفر');
  near(s(sess([], 1, 5)), 5);
  near(s(sess([], 1, 3)), 4.0);
  near(s(sess([], 1, 1)), 3.0);
  near(s(sess([E('نسيان')], 1, 5)), 0.6 * 3.5 + 0.4 * 5);
  assert.deepStrictEqual([...a.ev('QL')], ['يحتاج إعادة بناء', 'ضعيف', 'متوسط', 'جيد', 'متقن جدًا']);
  await a.close();
});

test('إتقان الصفحة: يُحكم من آخر عدة جلسات لا من آخرها وحدها', async () => {
  const a = await app();
  const M = l => a.ev('masteryOf(' + js(l) + ')');
  const clean = (r = 1) => sess([], r), bad = () => sess(NS(3));
  // لا جلسات
  assert.deepStrictEqual([M([]).level, M([]).ok], [0, false]);
  // جلسة واحدة نظيفة بتكرار قليل: جيدة لا متقنة
  let m = M([clean(3)]); near(m.m, 5); assert.deepStrictEqual([m.ok, m.level], [false, 3]);
  // جلستان نظيفتان بتكرار 1: متقنة (التكرار ليس شرطًا)
  m = M([clean(1), clean(1)]); assert.deepStrictEqual([m.ok, m.level], [true, 4]);
  // جلسة واحدة نظيفة بتكرار فوق المقترح (30): متقنة (التكرار معلومة مساعدة)
  assert.strictEqual(M([clean(31)]).ok, true);
  // سيئتان ثم نظيفة: لا تصير متقنة بجلسة واحدة، وهي متوسطة لا ضعيفة
  m = M([bad(), bad(), clean()]); near(m.m, 2.75); assert.deepStrictEqual([m.ok, m.level], [false, 2]);
  // نظيفتان ثم سيئة: لا تنهار إلى «ضعيفة» بسبب جلسة واحدة
  m = M([clean(), clean(), bad()]); near(m.m, 2.75); assert.deepStrictEqual([m.ok, m.level], [false, 2]);
  // الأقدم يُهمل: سيئة ثم ثلاث نظيفة = متقنة
  assert.strictEqual(M([bad(), clean(), clean(), clean()]).ok, true);
  // ثلاث سيئة: ضعيفة
  m = M([bad(), bad(), bad()]); assert.deepStrictEqual([m.ok, m.level], [false, 1]);
  // التقييم الذاتي المنخفض يمنع الإتقان رغم خلو الأخطاء
  m = M([clean(), sess([], 1, 2)]); near(m.m, (3.5 * 0.5 + 5 * 0.3) / 0.8); assert.deepStrictEqual([m.ok, m.level], [false, 3]);
  // الأحدث هو الأثقل وزنًا
  assert.ok(M([clean(), bad()]).m < M([bad(), clean()]).m);
  await a.close();
});

test('الأوزان المعدَّلة تُطبَّق على حساب الدرجة والإتقان', async () => {
  const a = await app();
  a.ev('st.cfg.wt={"نسيان":0}');
  near(a.ev('errW({t:"نسيان",s:3})'), 0);
  near(a.ev('sessScore({e:[{t:"نسيان",s:3}],r:1,q:null})'), 5);
  near(a.ev('errW({t:"تردد",s:1})'), 0.5, 'نوع لم يُعدَّل يبقى على الافتراضي');
  a.ev('delete st.cfg.wt');
  near(a.ev('errW({t:"نسيان",s:3})'), 1.5);
  await a.close();
});

test('info/badge/خريطة الصفحات: تعتمد على آخر ثلاث جلسات، والبيانات القديمة تحافظ على معناها', async () => {
  const a = await app(withRev([
    { d: day(1), p: 10, r: 2, e: NS(3) },  // سيئة (الأقدم، تُهمل لأن الحكم من آخر ثلاث)
    { d: day(2), p: 10, r: 2, e: [] },
    { d: day(3), p: 10, r: 2, e: [] },
    { d: day(4), p: 10, r: 2, e: [] },     // → 10: متقنة بآخر ثلاث جلسات نظيفة
    { d: day(5), p: 20, r: 31, e: [] },    // جلسة نظيفة واحدة بتكرار > 30 (كانت «متقنة» قبل التعديل) → تبقى متقنة
    { d: day(6), p: 30, r: 3, e: [] },     // جلسة نظيفة واحدة بتكرار قليل → جيدة
    { d: day(7), p: 40, r: 5, e: NS(3) },  // ضعيفة
  ]));
  const i10 = a.ev('info(10)');
  assert.strictEqual(i10.n, 3); assert.strictEqual(i10.ok, true); assert.strictEqual(i10.level, 4);
  assert.strictEqual(i10.r.d, day(4)); assert.strictEqual(i10.r.p, 10);
  assert.strictEqual(a.ev('info(20).ok'), true, 'صفحة قديمة متقنة بالقاعدة السابقة يجب أن تبقى متقنة');
  assert.deepStrictEqual([a.ev('info(30).ok'), a.ev('info(30).level')], [false, 3]);
  assert.strictEqual(a.ev('info(40).level'), 1);
  assert.strictEqual(a.ev('info(500)'), null);
  assert.ok(a.ev('badge(10)').includes('متقنة'));
  assert.ok(a.ev('badge(30)').includes('جيدة') && a.ev('badge(30)').includes('/ 5'));
  assert.ok(a.ev('badge(40)').includes('ضعيفة') && a.ev('badge(40)').includes('bad'));
  assert.ok(a.ev('badge(500)').includes('غير مقيّمة'));
  assert.deepStrictEqual([10, 20, 30, 40, 500].map(p => a.ev('pst(' + p + ')')), [4, 4, 3, 1, 0]);
  assert.deepStrictEqual([...a.ev('LG')], ['غير مقيّمة', 'ضعيفة', 'متوسطة', 'جيدة', 'متقنة']);
  await a.close();
});

test('صفحات الضعف: تستبعد المتقنة وصفحات اليوم، وتُرتَّب بالأضعف أولًا', async () => {
  const today = new Date(), z = n => String(n).padStart(2, '0');
  const td = today.getFullYear() + '-' + z(today.getMonth() + 1) + '-' + z(today.getDate());
  const a = await app(withRev([
    { d: day(1), p: 10, r: 2, e: [] }, { d: day(2), p: 10, r: 2, e: [] }, // متقنة
    { d: day(3), p: 11, r: 5, e: NS(1) },  // 3.5
    { d: day(4), p: 12, r: 5, e: NS(3) },  // 0.5
    { d: day(5), p: 13, r: 5, e: NS(2) },  // 2.0
    { d: td, p: 14, r: 5, e: NS(3) },      // روجعت اليوم: تُستبعد
  ]));
  const w = a.ev('weak().map(x=>x[0])');
  assert.deepStrictEqual([...w], [12, 13, 11]);
  await a.close();
});

test('الواجهة: بطاقة التقييم الذاتي بخمسة مستويات تُحفظ في المسودة والجلسة والسجل', async () => {
  const a = await app(GOOD());
  a.ev('openP(377)');
  const btns = [...a.d.querySelectorAll('[data-act=q]')];
  assert.deepStrictEqual(btns.map(b => b.textContent), ['يحتاج إعادة بناء', 'ضعيف', 'متوسط', 'جيد', 'متقن جدًا']);
  assert.ok(a.d.getElementById('app').innerHTML.includes('معلومة مساعدة'), 'نص التكرار');
  assert.ok(!a.d.getElementById('app').innerHTML.includes('للإتقان: أكثر من'), 'بقي نص شرط التكرار القديم');
  a.click('[data-act=q][data-q="4"]');
  assert.strictEqual(a.ev('cur.q'), 4);
  assert.ok(!a.d.querySelector('[data-act=q][data-q="4"]').classList.contains('s'), 'الزر المختار غير مميّز');
  assert.ok(a.d.querySelector('[data-act=q][data-q="3"]').classList.contains('s'), 'الأزرار الأخرى يجب أن تبقى ثانوية');
  a.click('[data-act=q][data-q="4"]'); assert.strictEqual(a.ev('cur.q'), null, 'النقر مرة ثانية يلغي الاختيار');
  a.click('[data-act=q][data-q="2"]'); a.click('[data-act=q][data-q="4"]');
  a.click('[data-act=rep]'); await sleep(40);
  await a.close();
});

test('الواجهة: المسودة تحمل التقييم الذاتي، وإنهاء الجلسة يسجّله ويظهر في السجل والإتقان', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('openP(377)'); a.click('[data-act=q][data-q="4"]'); a.click('[data-act=rep]'); await sleep(40);
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('cur.q'), 4, 'ضاع التقييم الذاتي عند الإغلاق');
  b.click('[data-act=finish]');
  const ev = b.ev('st.ev[st.ev.length-1]');
  assert.strictEqual(ev.q, 4);
  near(b.ev('sessScore(st.ev[st.ev.length-1])'), 0.6 * 5 + 0.4 * 3.75);
  b.ev('cur=null;tab="log";R()');
  assert.ok(b.d.getElementById('app').innerHTML.includes('تقييمك: جيد'), 'السجل لا يعرض التقييم');
  assert.ok(b.d.getElementById('app').innerHTML.includes('درجة الجلسة'));
  await b.close();
});

test('الإعدادات: تعديل وزن نوع وإعادته للافتراضي، وتُحفظ الأوزان', async () => {
  const dev = device(); dev.ls[KEY] = JSON.stringify(GOOD());
  const a = await open(dev);
  a.ev('cur=null;tab="set";R()');
  const inputs = [...a.d.querySelectorAll('input.wt')];
  assert.strictEqual(inputs.length, 8);
  const nis = inputs.find(i => i.dataset.t === 'نسيان');
  assert.strictEqual(nis.value, '1.5');
  nis.value = '0.5'; nis.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.strictEqual(a.ev('st.cfg.wt["نسيان"]'), 0.5);
  near(a.ev('sessScore({e:[{t:"نسيان"}],r:1,q:null})'), 4.5);
  assert.strictEqual(JSON.parse(a.ev('localStorage.getItem(KEY)')).cfg.wt['نسيان'], 0.5, 'لم تُحفظ');
  // قيمة غير صالحة تُهمل
  const nis2 = [...a.d.querySelectorAll('input.wt')].find(i => i.dataset.t === 'نسيان');
  nis2.value = '9'; nis2.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.strictEqual(a.ev('st.cfg.wt["نسيان"]'), 0.5);
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('st.cfg.wt["نسيان"]'), 0.5, 'لم تبقَ بعد إعادة الفتح');
  b.ev('tab="set";R()'); b.click('[data-act=wtreset]');
  assert.strictEqual(b.ev('st.cfg.wt'), undefined);
  near(b.ev('wOf("نسيان")'), 1.5);
  await b.close();
});

test('التحقق من الأوزان في الاستعادة', async () => {
  const a = await app();
  const v = wt => a.w.eval('validateState(' + js({ ...GOOD(), cfg: { ...GOOD().cfg, wt } }) + ')').length;
  assert.strictEqual(v({ 'نسيان': 2, 'تردد': 0 }), 0);
  assert.ok(v({ 'نسيان': 9 }) > 0, 'وزن فوق 5');
  assert.ok(v({ 'نسيان': -1 }) > 0, 'وزن سالب');
  assert.ok(v({ 'نوع مجهول': 1 }) > 0, 'نوع مجهول');
  assert.ok(v([1, 2]) > 0, 'مصفوفة');
  assert.ok(v({ 'نسيان': 'x' }) > 0, 'نص');
  await a.close();
});

test('الشاشات تُرسم بلا أخطاء مع بيانات تجريبية: الرئيسية والخريطة والسجل والإعدادات', async () => {
  const a = await app(GOOD());
  a.ev('tab="set";R()'); a.click('[data-act=demo]');
  for (const t of ['today', 'map', 'log', 'set']) {
    a.ev('cur=null;tab="' + t + '";R()');
    const html = a.d.getElementById('app').innerHTML;
    assert.ok(html.length > 800, 'شاشة ' + t + ' فارغة');
  }
  a.ev('tab="map";R()');
  const mh = a.d.getElementById('app').innerHTML;
  assert.ok(mh.includes('جيدة') && mh.includes('متقنة') && mh.includes('ضعيفة'), 'مفتاح الخريطة لا يعرض المستويات الجديدة');
  assert.ok(!mh.includes('نظيفة بتكرار قليل'));
  a.ev('tab="today";R()');
  assert.ok(a.d.getElementById('app').innerHTML.includes('صفحة'), 'الرئيسية');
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
