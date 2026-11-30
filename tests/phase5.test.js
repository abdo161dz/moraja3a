// اختبارات المرحلة 5: مركز المتشابهات (متشابهات شخصية، سجل الخلط، الاختبار، الحالة)
const { assert, sleep, device, open, GOOD } = require('./helpers');

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const KEY = 'muraja3_v2';
const js = o => JSON.stringify(o);

const V3 = (extra = {}) => ({ ...GOOD(), v: 3, ev: [], pm: [], mx: [], ...extra });
async function app(state) { const dev = device(); dev.ls[KEY] = js(state || V3()); return { dev, a: await open(dev) }; }
// آيات غير مدرجة في قوائم التطبيق (بعيدة عن بعضها)
const unlisted = a => [...a.ev('(()=>{const r=[];for(let i=100;i<=V.length&&r.length<4;i+=211)if(!MI[i])r.push(i);return r})()')];
const setPick = (a, id, v) => { const [s, ay] = [...a.ev('V[' + v + '-1].slice(0,2)')]; a.d.getElementById(id + '-s').value = String(s); a.d.getElementById(id + '-a').value = String(ay); };
const hub = a => { a.ev('cur=null;qz=null;tab="mut";R()'); return a.d.getElementById('app').innerHTML; };
const G0 = a => ({ u: [...a.ev('GL[0][0]')], ds: a.ev('GL[0][1]').map(x => [...x]), key: a.ev('fkey([GL[0][0],...GL[0][1]])') });
const ev1 = (e, extra = {}) => ({ id: 'e' + Math.random().toString(36).slice(2), t: 1000, d: '2026-11-20', k: 'review', p: 3, r: 1, q: null, e, ...extra });

test('الإصدار 3: ترحيل من v1 وv2 بلا فقدان، ومتكرر النتيجة، ونسخة قبله', async () => {
  const v2 = { ...GOOD(), v: 2, ev: [ev1([{ a: 10, t: 'نسيان', s: 3 }], { id: 'x1' })] };
  const dev = device(); dev.ls[KEY] = js(v2);
  const a = await open(dev);
  assert.strictEqual(a.ev('st.v'), 3);
  assert.deepStrictEqual([a.ev('st.pm.length'), a.ev('st.mx.length')], [0, 0]);
  assert.strictEqual(a.ev('st.ev.length'), 1); assert.strictEqual(a.ev('st.ev[0].id'), 'x1');
  await sleep(150);
  const pre = (await a.ev('listBackups()')).find(b => b.reason.includes('قبل ترحيل'));
  assert.ok(pre && pre.reason.includes('3'), 'لا نسخة قبل الترحيل');
  assert.deepStrictEqual(JSON.parse(pre.s), v2, 'النسخة ليست الأصل حرفيًا');
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('st.ev.length'), 1); assert.strictEqual(b.ev('st.v'), 3);
  await b.close();
  // من v1
  const dev1 = device(); dev1.ls[KEY] = js(GOOD());
  const c = await open(dev1);
  assert.strictEqual(c.ev('st.v'), 3); assert.strictEqual(c.ev('st.ev.length'), 1);
  await c.close();
});

test('التحقق من pm وmx وcb: السليم يُقبل والخاطئ يُرفض', async () => {
  const { a } = await app();
  const v = o => a.w.eval('validateState(' + js(o) + ')').length;
  const pm = (g = {}) => V3({ pm: [{ id: 'p1', vs: [10, 1163], n: 'ن', t: 5, ...g }] });
  const mx = (m = {}) => V3({ mx: [{ id: 'm1', t: 5, d: '2026-11-20', k: 'quiz', a: 10, b: null, ok: true, g: '10,1163', qt: 'A', ...m }] });
  assert.strictEqual(v(pm()), 0); assert.strictEqual(v(mx()), 0);
  assert.strictEqual(v(mx({ k: 'confuse', ok: undefined, b: 1163 })), 0);
  assert.ok(v(pm({ vs: [10] })) > 0, 'آية واحدة');
  assert.ok(v(pm({ vs: [10, 10] })) > 0, 'آية مكررة');
  assert.ok(v(pm({ vs: [10, 99999] })) > 0, 'آية خارج المدى');
  assert.ok(v(pm({ id: '' })) > 0, 'بلا معرّف');
  assert.ok(v(V3({ pm: [pm().pm[0], pm().pm[0]] })) > 0, 'معرّف مكرر');
  assert.ok(v(mx({ k: 'x' })) > 0, 'نوع سجل');
  assert.ok(v(mx({ ok: undefined })) > 0, 'اختبار بلا نتيجة');
  assert.ok(v(mx({ d: '2026-02-30' })) > 0, 'تاريخ');
  assert.ok(v(mx({ b: 0 })) > 0, 'آية خلط');
  assert.ok(v(mx({ qt: 'C' })) > 0, 'نوع سؤال');
  assert.ok(v(V3({ ev: [ev1([{ a: 10, t: 'خلط متشابه', cb: 99999 }])] })) > 0, 'cb خارج المدى');
  assert.strictEqual(v(V3({ ev: [ev1([{ a: 10, t: 'خلط متشابه', cb: 1163 }])] })), 0);
  await a.close();
});

test('سجلات pm وmx غير السليمة تُحجر والباقي يُحفظ', async () => {
  const st = V3({ pm: [{ id: 'p1', vs: [10, 1163], t: 1 }, { id: 'p2', vs: [5], t: 1 }], mx: [{ id: 'm1', t: 1, d: '2026-11-20', k: 'confuse', a: 10, b: 1163 }, { id: 'm2', t: 1, d: '2026-02-30', k: 'confuse', a: 10 }] });
  const { a } = await app(st);
  assert.strictEqual(a.ev('st.pm.length'), 1); assert.strictEqual(a.ev('st.mx.length'), 1);
  assert.ok(a.alerts.some(x => x.includes('استُبعد')));
  assert.ok(a.ev('localStorage.getItem("muraja3_corrupt_dropped")').includes('2026-02-30'));
  await a.close();
});

test('العائلات: المدخلات المتبادلة تُدمج، ولا تتغير القوائم الأصلية', async () => {
  const { a } = await app();
  assert.strictEqual(a.ev('GL.length'), a.ev('D.l.length'));
  assert.strictEqual(a.ev('fams().F.size'), 814);
  assert.ok(a.ev('fams().F.size') < a.ev('D.l.length'));
  const g = G0(a);
  assert.strictEqual(g.key, g.u.concat(...g.ds).sort((x, y) => x - y).join(','));
  assert.ok(a.ev('famsFor(' + g.u[0] + ').includes("' + g.key + '")'));
  await a.close();
});

test('متشابه شخصي: يُضاف من المركز، فيعمل في البطاقات والعلامات ويبقى بعد الإغلاق', async () => {
  const { dev, a } = await app(V3({ ev: [ev1([{ a: 1, t: 'خلط متشابه' }])] }));
  const [x, y] = unlisted(a);
  assert.ok(x && y && x !== y);
  a.ev('st.ev[0].e[0].a=' + x); // خطأ خلط على آية غير مدرجة
  assert.strictEqual(a.ev('unl(st.ev[0].e[0])'), true, 'قبل الإضافة: غير مدرج');
  let html = hub(a);
  assert.ok(html.includes('اقتراحات لمتشابهات شخصية'), 'اقتراح للخلط غير المدرج');
  setPick(a, 'pa', x); setPick(a, 'pb', y); a.d.getElementById('pn').value = 'ملاحظة';
  a.click('[data-act=mpadd]');
  assert.strictEqual(a.ev('st.pm.length'), 1);
  assert.strictEqual(a.ev('st.pm[0].n'), 'ملاحظة');
  assert.deepStrictEqual([...a.ev('st.pm[0].vs')], [x, y]);
  assert.ok(a.ev('!!MI[' + x + ']&&!!MI[' + y + ']'), 'لم تدخل في MI');
  assert.strictEqual(a.ev('GL.length'), a.ev('D.l.length') + 2);
  assert.strictEqual(a.ev('unl(st.ev[0].e[0])'), false, 'صار الخطأ مدرجًا');
  assert.ok(a.ev('mcard(' + x + ')').includes(a.ev('esc(lab(' + y + '))')), 'بطاقة x لا تذكر نظيرها y');
  assert.ok(a.ev('mcard(' + y + ')').includes(a.ev('esc(lab(' + x + '))')), 'بطاقة y لا تذكر نظيرها x');
  html = a.d.getElementById('app').innerHTML;
  assert.ok(html.includes('شخصي') && html.includes('لم تُختبر بعد'));
  assert.ok(!html.includes('اقتراحات لمتشابهات شخصية'), 'بقي الاقتراح بعد الإضافة');
  await a.close();
  const b = await open(dev);
  assert.strictEqual(b.ev('st.pm.length'), 1);
  assert.ok(b.ev('!!MI[' + x + ']'), 'ضاعت بعد إعادة الفتح');
  await b.close();
});

test('متشابه شخصي: يُرفض المتطابق والمرتبط أصلًا والمكرر والآية الخاطئة', async () => {
  const { a } = await app();
  hub(a);
  const [x, y] = unlisted(a), g = G0(a);
  const go = (p, q) => { setPick(a, 'pa', p); setPick(a, 'pb', q); a.click('[data-act=mpadd]'); };
  go(x, x); assert.ok(a.alerts.pop().includes('متطابقان'));
  go(g.u[0], g.ds[0][0]); assert.ok(a.alerts.pop().includes('مرتبطان أصلًا'));
  a.d.getElementById('pa-s').value = '2'; a.d.getElementById('pa-a').value = '9999'; setPick(a, 'pb', y);
  a.d.getElementById('pa-s').value = '2'; a.d.getElementById('pa-a').value = '9999'; a.click('[data-act=mpadd]');
  assert.ok(a.alerts.pop().includes('تحقّق'));
  go(x, y); assert.strictEqual(a.ev('st.pm.length'), 1);
  go(y, x); assert.ok(a.alerts.pop().includes('من قبل'), 'عكس الترتيب يجب أن يُعدّ مكررًا');
  assert.strictEqual(a.ev('st.pm.length'), 1);
  await a.close();
});

test('حذف المتشابه الشخصي يزيله من البطاقات ولا يمسّ سجل الخلط', async () => {
  const { a } = await app();
  const [x, y] = unlisted(a);
  hub(a); setPick(a, 'pa', x); setPick(a, 'pb', y); a.click('[data-act=mpadd]');
  setPick(a, 'pa', x); setPick(a, 'pb', y); a.click('[data-act=mxadd]');
  assert.strictEqual(a.ev('st.mx.length'), 1);
  a.click('[data-act=mpdel]');
  assert.strictEqual(a.ev('st.pm.length'), 0);
  assert.strictEqual(a.ev('MI[' + x + ']'), undefined, 'بقيت في MI');
  assert.strictEqual(a.ev('GL.length'), a.ev('D.l.length'));
  assert.strictEqual(a.ev('st.mx.length'), 1, 'حُذف سجل الخلط');
  await a.close();
});

test('الخلط في الجلسة: تحديد الموضع الآخر (cb) يُحفظ ويُحسب على العائلة', async () => {
  const { a } = await app();
  const g = G0(a), page = a.ev('V[' + g.u[0] + '-1][2]'), other = g.ds[1][0];
  a.ev('openP(' + page + ')');
  a.click('[data-m="t"][data-ty="خلط متشابه"]'); a.click('[data-m="v"]');
  a.click('.mw[data-i="' + g.u[0] + '"][data-w="0"]');
  const sel = a.d.querySelector('select.cb');
  assert.ok(sel, 'لا قائمة للموضع الآخر');
  const opts = [...sel.options].map(o => +o.value);
  assert.ok(opts.includes(other) && opts[0] === 0);
  sel.value = String(other); sel.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.strictEqual(a.ev('cur.errs[0].cb'), other);
  sel.value = '0'; sel.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.strictEqual(a.ev('cur.errs[0].cb'), undefined, 'اختيار «غير محدد» يزيل cb');
  sel.value = String(other); sel.dispatchEvent(new a.w.Event('change', { bubbles: true }));
  a.click('[data-act=finish]');
  assert.strictEqual(a.ev('st.ev[st.ev.length-1].e[0].cb'), other);
  assert.strictEqual(a.ev('mutStats().get("' + g.key + '").conf'), 1);
  assert.ok(hub(a).includes('خلطتَ 1 مرة'));
  await a.close();
});

test('الخلط اليدوي: يُسجَّل في mx ويُحسب، وغير المرتبط يظهر اقتراحًا ثم يُضاف فيُحسب بأثر رجعي', async () => {
  const { a } = await app();
  const g = G0(a), [x, y] = unlisted(a);
  hub(a);
  setPick(a, 'pa', g.u[0]); setPick(a, 'pb', g.ds[0][0]); a.click('[data-act=mxadd]');
  assert.strictEqual(a.ev('st.mx.length'), 1);
  assert.deepStrictEqual([a.ev('st.mx[0].k'), a.ev('st.mx[0].src'), a.ev('st.mx[0].a'), a.ev('st.mx[0].b')], ['confuse', 'manual', g.u[0], g.ds[0][0]]);
  assert.strictEqual(a.ev('mutStats().get("' + g.key + '").conf'), 1);
  assert.ok(!a.d.getElementById('app').innerHTML.includes('اقتراحات لمتشابهات شخصية'), 'خلط مرتبط لا يُقترح');
  // خلط بين موضعين غير مرتبطين
  setPick(a, 'pa', x); setPick(a, 'pb', y); a.click('[data-act=mxadd]');
  assert.ok(a.d.getElementById('app').innerHTML.includes('اقتراحات لمتشابهات شخصية'));
  assert.ok(a.d.getElementById('app').innerHTML.includes('غير مرتبطين بعد'));
  a.click('[data-act=mpsug]');
  assert.strictEqual(a.ev('st.pm.length'), 1);
  const key = a.ev('fkey([[' + x + '],[' + y + ']])');
  assert.strictEqual(a.ev('mutStats().get("' + key + '").conf'), 1, 'لم يُحسب الخلط القديم على العائلة الجديدة');
  assert.ok(!a.d.getElementById('app').innerHTML.includes('اقتراحات لمتشابهات شخصية'));
  await a.close();
});

test('اقتراحات من أخطاء «غير مدرج» في الجلسات: يُفهم نص الآية المخلوطة', async () => {
  const { a } = await app();
  const [x] = unlisted(a);
  const ref = s => a.ev('parseRef(' + js(s) + ')');
  assert.strictEqual(ref('البقرة 5'), a.ev('vid(2,5)'));
  assert.strictEqual(ref('سورة آل عمران: ١٠٠'), a.ev('vid(3,100)'));
  assert.strictEqual(ref('البقرة:255'), a.ev('vid(2,255)'));
  assert.strictEqual(ref('البقرة'), null); assert.strictEqual(ref('بلا سورة 5'), null);
  assert.strictEqual(ref('البقرة 9999'), null); assert.strictEqual(ref(''), null);
  a.ev('st.ev.push(' + js(ev1([{ a: x, t: 'خلط متشابه', cf: 'البقرة 5' }], { id: 'z1' })) + ')');
  a.ev('st.ev.push(' + js(ev1([{ a: x + 1, t: 'خلط متشابه', cf: 'نص حر' }], { id: 'z2' })) + ')');
  const s = [...a.ev('mutSugs()')];
  const sx = s.find(q => q.a === x), sy = s.find(q => q.a === x + 1);
  assert.strictEqual(sx.b, a.ev('vid(2,5)'));
  assert.strictEqual(sy.b, null);
  const html = hub(a);
  assert.ok(html.includes('إضافة كمتشابه شخصي') && html.includes('حدّد الموضع الآخر'));
  a.click('[data-act=mpsel]');
  assert.strictEqual(a.d.getElementById('pa-a').value, String(a.ev('V[' + (x + 1) + '-1][1]')) , 'لم يُملأ الموضع الأول');
  await a.close();
});

test('الحالة: «متقن» بآخر اختبارين صحيحين بلا خلط بعدهما، وإلا «يحتاج مراجعة»', async () => {
  const { a } = await app();
  const g = G0(a), a0 = g.u[0], b0 = g.ds[0][0];
  const conf = t => a.ev('st.mx.push({id:"c' + t + '",t:' + t + ',d:"2026-11-20",k:"confuse",a:' + a0 + ',b:' + b0 + '})');
  const q = (t, ok) => a.ev('st.mx.push({id:"q' + t + '",t:' + t + ',d:"2026-11-20",k:"quiz",a:' + a0 + ',b:null,ok:' + ok + ',g:"' + g.key + '",qt:"A"})');
  const S = () => a.ev('(()=>{const s=mutStats().get("' + g.key + '");return{m:s.mastered,c:s.conf,n:s.qn,o:s.qok}})()');
  conf(1000); assert.deepStrictEqual({ ...S() }, { m: false, c: 1, n: 0, o: 0 });
  q(2000, true); assert.strictEqual(S().m, false, 'اختبار واحد لا يكفي');
  q(3000, true); assert.strictEqual(S().m, true, 'اختباران صحيحان بعد الخلط');
  conf(4000); assert.strictEqual(S().m, false, 'خلط بعد الاختبارين يُسقط الإتقان');
  q(5000, true); assert.strictEqual(S().m, false, 'صحيح قبل الخلط وصحيح بعده لا يكفي: يلزم اختباران بعد آخر خلط');
  q(6000, true); assert.strictEqual(S().m, true);
  q(7000, false); assert.deepStrictEqual([S().m, S().c], [false, 3], 'الخطأ في الاختبار خلط ويُسقط الإتقان');
  q(8000, true); assert.strictEqual(S().m, false, 'صحيح واحد بعد الخطأ');
  q(9000, true); assert.strictEqual(S().m, true);
  assert.deepStrictEqual([S().n, S().o], [7, 6]);
  await a.close();
});

test('الاختبار: تدفق كامل بنوعيه، خطأ الاختيار وخطأ الإكمال يُسجَّلان خلطًا', async () => {
  const { a } = await app();
  const g = G0(a);
  // نحتاج عائلة في المركز لتظهر لها أزرار «اختبرني»: نسجّل خلطًا يدويًا أولًا
  hub(a); setPick(a, 'pa', g.u[0]); setPick(a, 'pb', g.ds[0][0]); a.click('[data-act=mxadd]');
  a.click('[data-act=mqzf][data-key="' + g.key + '"]');
  const n = a.ev('qz.items.length');
  assert.ok(n >= 2 && n <= 6, 'عدد الأسئلة ' + n);
  const kinds = [...a.ev('qz.items.map(i=>i.kind)')];
  assert.ok(kinds.includes('A'), 'لا سؤال من النوع الأول');
  let right = 0, saw = { A: 0, B: 0 };
  for (let i = 0; i < n; i++) {
    const kind = a.ev('qz.items[qz.i].kind'); saw[kind]++;
    const html = a.d.getElementById('app').innerHTML;
    if (kind === 'A') {
      assert.ok(html.includes('من أيّ موضع هذه الآية؟'));
      const x = a.ev('qz.items[qz.i].ps.indexOf(qz.items[qz.i].x)');
      a.click('[data-act=mqzo][data-o="' + x + '"]'); right++;
      assert.ok(a.d.getElementById('app').innerHTML.includes('صحيح'));
    } else {
      assert.ok(html.includes('أكمل من حفظك') && html.includes('أظهر ما يليه'));
      assert.ok(!html.includes('data-act="mqzy"'), 'ظهرت الإجابة قبل الطلب');
      a.click('[data-act=mqzs]'); a.click('[data-act=mqzy]'); right++;
    }
    a.click('[data-act=mqzn]');
  }
  assert.ok(a.d.getElementById('app').innerHTML.includes('أصبتَ ' + right + ' من ' + n));
  const qs = [...a.ev('st.mx.filter(m=>m.k==="quiz")')];
  assert.strictEqual(qs.length, n);
  assert.ok(qs.every(m => m.ok === true && m.g === g.key && m.b === null && ['A', 'B'].includes(m.qt) && m.src === 'quiz'));
  assert.strictEqual(a.ev('mutStats().get("' + g.key + '").conf'), 1, 'الإجابات الصحيحة لا تُحسب خلطًا');
  a.click('[data-act=mqzx]');
  assert.ok(a.d.getElementById('app').innerHTML.includes('ما يكثر الخلط فيه'), 'لم نرجع إلى المركز');
  // جولة ثانية بأخطاء
  a.click('[data-act=mqzf][data-key="' + g.key + '"]');
  const before = a.ev('mutStats().get("' + g.key + '").conf');
  let wrongs = 0;
  for (let i = 0; i < a.ev('qz.items.length'); i++) {
    const it = a.ev('qz.items[qz.i]');
    if (it.kind === 'A') {
      const bad = [...it.opts].find(o => it.ps[o] !== it.x);
      a.click('[data-act=mqzo][data-o="' + bad + '"]'); wrongs++;
      assert.ok(a.d.getElementById('app').innerHTML.includes('خطأ ✗'));
      const m = a.ev('st.mx[st.mx.length-1]');
      assert.deepStrictEqual([m.ok, m.b], [false, it.ps[bad][0]]);
    } else {
      a.click('[data-act=mqzs]'); a.click('[data-act=mqzw]'); wrongs++;
      const m = a.ev('st.mx[st.mx.length-1]');
      assert.deepStrictEqual([m.ok, m.b], [false, it.y[0]]);
    }
    a.click('[data-act=mqzn]');
  }
  assert.strictEqual(a.ev('mutStats().get("' + g.key + '").conf'), before + wrongs);
  assert.strictEqual(a.ev('mutStats().get("' + g.key + '").mastered'), false);
  void saw;
  await a.close();
});

test('«اختبرني في الأضعف» يختار من العائلات التي تحتاج مراجعة فقط', async () => {
  const { a } = await app();
  const g = G0(a);
  hub(a);
  assert.ok(a.d.querySelector('[data-act=mqza]').disabled, 'يجب أن يُعطَّل بلا عائلات');
  setPick(a, 'pa', g.u[0]); setPick(a, 'pb', g.ds[0][0]); a.click('[data-act=mxadd]');
  assert.ok(!a.d.querySelector('[data-act=mqza]').disabled);
  a.click('[data-act=mqza]');
  const gs = new Set(a.ev('qz.items.map(i=>i.g)'));
  assert.deepStrictEqual([...gs], [g.key]);
  // تبديل التبويب يخرج من الاختبار
  a.click('[data-tab=log]'); assert.strictEqual(a.ev('qz'), null);
  await a.close();
});

test('المركز: التبويب موجود، وتُرسم الشاشة فارغةً ومع بيانات بلا أخطاء', async () => {
  const { a } = await app();
  assert.ok([...a.d.querySelectorAll('#tabs button')].some(b => b.dataset.tab === 'mut' && b.textContent === 'المتشابهات'));
  a.click('[data-tab=mut]');
  let html = a.d.getElementById('app').innerHTML;
  assert.ok(html.includes('لا شيء بعد') && html.includes('موضعان متشابهان') && html.includes('اختبار الفرق بين موضعين'));
  assert.strictEqual(a.d.querySelectorAll('#pa-s option').length, 114);
  a.ev('tab="set";R()'); a.click('[data-act=demo]');
  a.ev('tab="mut";R()');
  html = a.d.getElementById('app').innerHTML;
  assert.ok(html.length > 1500);
  // فتح بطاقة عائلة
  const g = G0(a); hub(a); setPick(a, 'pa', g.u[0]); setPick(a, 'pb', g.ds[0][0]); a.click('[data-act=mxadd]');
  a.click('[data-act=mc]');
  assert.ok(a.d.getElementById('app').innerHTML.includes('class="mc"'), 'لم تظهر بطاقة المتشابه');
  await a.close();
});

test('الاستعادة: ملف فيه pm وmx يُقبل وتعمل متشابهاته الشخصية فورًا', async () => {
  const { a } = await app();
  const [x, y] = unlisted(a);
  const st = V3({ pm: [{ id: 'p1', vs: [x, y], n: '', t: 5 }], mx: [{ id: 'm1', t: 5, d: '2026-11-20', k: 'confuse', a: x, b: y }] });
  a.ev('tab="set";R()'); a.d.getElementById('bk').value = js(st); a.click('[data-act=restore]');
  assert.strictEqual(a.ev('st.pm.length'), 1);
  assert.ok(a.ev('!!MI[' + x + ']'), 'لم تُبنَ MI بعد الاستعادة');
  const key = a.ev('fkey([[' + x + '],[' + y + ']])');
  assert.strictEqual(a.ev('mutStats().get("' + key + '").conf'), 1);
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
