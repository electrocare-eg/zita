/* زيطة — core: state, storage, time math, router */
(function () {
  'use strict';

  var RATE = 40; /* جنيه للساعة الكاملة */
  var STORE_KEY = 'zita.v1';
  var SCHEMA = 1;

  var CATS = [
    { id: 'hot', label: 'سخن' },
    { id: 'cold', label: 'بارد' },
    { id: 'soft', label: 'غازية' }
  ];

  /* المنيو مشروبات بس — أسعار بلال */
  var DEFAULT_MENU = [
    { id: 'm1', name: 'شاي', price: 15, cat: 'hot' },
    { id: 'm2', name: 'قهوة تركي', price: 20, cat: 'hot' },
    { id: 'm3', name: 'نسكافيه عادي', price: 20, cat: 'hot' },
    { id: 'm4', name: 'نسكافيه بلبن', price: 35, cat: 'hot' },
    { id: 'm5', name: 'سحلب', price: 30, cat: 'hot' },
    { id: 'm6', name: 'سحلب بفواكه', price: 40, cat: 'hot' },
    { id: 'm7', name: 'ينسون', price: 15, cat: 'hot' },
    { id: 'm8', name: 'قرفة', price: 15, cat: 'hot' },
    { id: 'm9', name: 'حلبة', price: 15, cat: 'hot' },
    { id: 'm10', name: 'كركديه', price: 15, cat: 'hot' },
    { id: 'm11', name: 'عصير — أي نوع', price: 45, cat: 'cold' },
    { id: 'm12', name: 'بيبسي', price: 30, cat: 'soft' },
    { id: 'm13', name: 'فيوري', price: 40, cat: 'soft' },
    { id: 'm14', name: 'ماكس', price: 25, cat: 'soft' },
    { id: 'm15', name: 'ريدبول', price: 60, cat: 'soft' },
    { id: 'm16', name: 'مياه', price: 10, cat: 'soft' }
  ];

  var Z = {};
  window.Z = Z;

  Z.RATE = RATE;
  Z.CATS = CATS;

  /* ---------------- numbers & text ---------------- */

  var AR = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 });

  Z.num = function (n) { return AR.format(Number(n) || 0); };
  Z.money = function (n) { return Z.num(n) + ' ج'; };

  Z.pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* 01:24:30 */
  Z.timer = function (ms) {
    if (!(ms > 0)) ms = 0;
    var s = Math.floor(ms / 1000);
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    return Z.pad(h) + ':' + Z.pad(m) + ':' + Z.pad(s % 60);
  };

  /* 01:24 */
  Z.timerHM = function (ms) {
    if (!(ms > 0)) ms = 0;
    var s2 = Math.floor(ms / 1000);
    return Z.pad(Math.floor(s2 / 3600)) + ':' + Z.pad(Math.floor((s2 % 3600) / 60));
  };

  /* 2:44 م */
  Z.clockText = function (d) {
    var h = d.getHours();
    var m = d.getMinutes();
    var suffix = h < 12 ? 'ص' : 'م';
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + Z.pad(m) + ' ' + suffix;
  };

  /* 1:20 م */
  Z.timeOf = function (ts) { return Z.clockText(new Date(ts)); };

  /* ساعة كاملة / ساعتين كاملين / ٣ ساعات كاملة */
  Z.hoursLabel = function (h) {
    if (h === 1) return 'ساعة كاملة';
    if (h === 2) return 'ساعتين كاملين';
    if (h >= 3 && h <= 10) return Z.num(h) + ' ساعات كاملة';
    return Z.num(h) + ' ساعة';
  };

  /* ١ ترابيزة / ترابيزتين / ٤ ترابيزات */
  Z.tablesCount = function (n) {
    if (n === 1) return 'ترابيزة واحدة';
    if (n === 2) return 'ترابيزتين';
    if (n >= 3 && n <= 10) return Z.num(n) + ' ترابيزات';
    return Z.num(n) + ' ترابيزة';
  };

  /* ١ ساعة / ساعتين / ٤ ساعات */
  Z.hoursCount = function (h) {
    if (h === 1) return 'ساعة';
    if (h === 2) return 'ساعتين';
    if (h >= 3 && h <= 10) return 'ساعات';
    return 'ساعة';
  };

  Z.uid = function () {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  /* ---------------- state ---------------- */

  function emptyState() {
    return {
      schema: SCHEMA,
      createdAt: Date.now(),
      rooms: [1, 2, 3, 4].map(function (i) {
        return { id: i, label: 'غرفة ' + Z.num(i), name: null, startedAt: null, orders: [] };
      }),
      tables: [],
      menu: DEFAULT_MENU.map(function (m) { return { id: m.id, name: m.name, price: m.price, cat: m.cat, available: true }; }),
      expenses: [],
      expenseCats: ['خامات', 'استهلاك'],
      bills: [],
      demo: false
    };
  }
  Z.emptyState = emptyState;

  function dayStart(ts) {
    var d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }
  Z.dayStart = dayStart;

  function demoState() {
    var s = emptyState();
    var now = Date.now();
    s.demo = true;

    /* غرفة ١ شغالة من ساعة و٢٤ دقيقة + ٣ أصناف (زي شاشة الخطة) */
    s.rooms[0].name = 'محمد';
    s.rooms[0].startedAt = now - 84 * 60000;
    s.rooms[0].orders = [
      { id: Z.uid(), itemId: 'm1', name: 'شاي', price: 15, qty: 1, at: now - 80 * 60000 },
      { id: Z.uid(), itemId: 'm2', name: 'قهوة تركي', price: 20, qty: 1, at: now - 70 * 60000 },
      { id: Z.uid(), itemId: 'm12', name: 'بيبسي', price: 30, qty: 1, at: now - 40 * 60000 }
    ];

    /* غرفة ٣ شغالة من ١٢ دقيقة */
    s.rooms[2].startedAt = now - 12 * 60000;

    /* حساب مقفول النهارده */
    var closed = Math.max(dayStart(now) + 30 * 60000, now - 130 * 60000);
    var started = closed - 70 * 60000;
    s.bills.push({
      id: Z.uid(),
      roomId: 2,
      roomName: 'غرفة ' + Z.num(2),
      startedAt: started,
      closedAt: closed,
      minutes: 70,
      hours: 2,
      timeAmount: 80,
      orders: [
        { name: 'نسكافيه بلبن', price: 35, qty: 1 },
        { name: 'مياه', price: 10, qty: 1 }
      ],
      ordersAmount: 45,
      total: 125,
      payment: 'نقدي'
    });

    s.tables = [
      { id: 't1', label: 'ترابيزة ' + Z.num(1), name: 'الركن', orders: [
        { id: Z.uid(), itemId: 'm12', name: 'بيبسي', price: 30, qty: 2, at: now - 25 * 60000 },
        { id: Z.uid(), itemId: 'm1', name: 'شاي', price: 15, qty: 1, at: now - 20 * 60000 }
      ] },
      { id: 't2', label: 'ترابيزة ' + Z.num(2), name: null, orders: [] }
    ];

    s.expenses = [
      { id: Z.uid(), title: 'شاي وبن', amount: 80, cat: 'خامات', at: now - 6 * 3600000 },
      { id: Z.uid(), title: 'عصير', amount: 40, cat: 'خامات', at: now - 5 * 3600000 },
      { id: Z.uid(), title: 'أكواب ومياه', amount: 30, cat: 'استهلاك', at: now - 4 * 3600000 }
    ];
    return s;
  }

  function normalize(data) {
    var s = emptyState();
    if (!data || typeof data !== 'object') return s;
    if (Array.isArray(data.rooms) && data.rooms.length) {
      s.rooms = data.rooms.slice(0, 8).map(function (r, i) {
        var rid = r.id || i + 1;
        var label = 'غرفة ' + Z.num(rid);
        var nm = r.name || null;
        if (nm === label) nm = null;
        return {
          id: rid,
          label: label,
          name: nm,
          startedAt: r.startedAt || null,
          orders: Array.isArray(r.orders) ? r.orders : []
        };
      });
    }
    if (Array.isArray(data.tables)) {
      s.tables = data.tables.slice(0, 60).map(function (t, i) {
        var label = t.label || ('ترابيزة ' + Z.num(i + 1));
        var nm = t.name || null;
        if (nm === label) nm = null;
        return { id: t.id || ('tb' + (i + 1)), label: label, name: nm, orders: Array.isArray(t.orders) ? t.orders : [] };
      });
    }
    if (Array.isArray(data.menu) && data.menu.length) s.menu = data.menu;
    if (Array.isArray(data.expenses)) s.expenses = data.expenses;
    if (Array.isArray(data.expenseCats) && data.expenseCats.length) s.expenseCats = data.expenseCats;
    if (Array.isArray(data.bills)) s.bills = data.bills;
    s.demo = !!data.demo;
    s.createdAt = data.createdAt || Date.now();
    return s;
  }
  Z.normalize = normalize;

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(Z.state));
    } catch (e) {
      Z.toast('مش قادر أحفظ على الموبايل — المساحة مليانة');
    }
  }
  Z.save = save;

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try { return normalize(JSON.parse(raw)); } catch (e) { return null; }
  }

  Z.state = load() || demoState();
  if (!localStorage.getItem(STORE_KEY)) save();

  Z.ui = {
    tab: 'rooms',
    view: { name: 'rooms' },
    stack: [{ name: 'rooms' }],
    filter: 'all',
    menuEdit: false,
    addMode: null,
    draft: {},
    expFilter: 'all',
    notice: true
  };

  /* ---------------- time math ---------------- */

  Z.elapsed = function (room) {
    if (!room || !room.startedAt) return 0;
    return Math.max(0, Date.now() - room.startedAt);
  };

  /* أي ساعة تبدأ بتتحسب كاملة */
  Z.hoursFor = function (ms) {
    return Math.max(1, Math.ceil(ms / 3600000));
  };

  Z.roomTotals = function (room) {
    var ms = Z.elapsed(room);
    var ordersAmount = (room.orders || []).reduce(function (a, o) { return a + o.price * o.qty; }, 0);
    var hours = room.startedAt ? Z.hoursFor(ms) : 0;
    var timeAmount = hours * RATE;
    return {
      ms: ms,
      hours: hours,
      timeAmount: timeAmount,
      ordersAmount: ordersAmount,
      ordersCount: (room.orders || []).length,
      total: timeAmount + ordersAmount
    };
  };

  /* ---------- تعديل الإجمالي ---------- */
  Z.bill = function (id) {
    for (var i = 0; i < Z.state.bills.length; i++) {
      if (Z.state.bills[i].id === id) return Z.state.bills[i];
    }
    return null;
  };
  Z.billSubtotal = function (b) {
    return (b && b.subtotal != null) ? b.subtotal : (b ? b.total : 0);
  };
  Z.billTotal = function (b) {
    var sub = Z.billSubtotal(b);
    var a = b && b.adjust;
    if (!a || !(a.amount > 0)) return sub;
    return a.kind === 'discount' ? sub - a.amount : sub + a.amount;
  };

  Z.todayReport = function () {
    var from = dayStart(Date.now());
    var bills = Z.state.bills.filter(function (b) { return b.closedAt >= from; });
    var exps = Z.state.expenses.filter(function (e) { return e.at >= from; });
    var roomRev = 0, cafeRev = 0, hours = 0, discounts = 0, extras = 0;
    bills.forEach(function (b) {
      roomRev += b.timeAmount || 0;
      cafeRev += b.ordersAmount || 0;
      hours += b.hours || 0;
      var a = b.adjust;
      if (a && a.amount > 0) {
        if (a.kind === 'discount') discounts += a.amount;
        else extras += a.amount;
      }
    });
    var exp = exps.reduce(function (a, e) { return a + (Number(e.amount) || 0); }, 0);
    return {
      bills: bills,
      expenses: exps,
      roomRev: roomRev,
      cafeRev: cafeRev,
      discounts: discounts,
      extras: extras,
      expensesTotal: exp,
      hours: hours,
      net: roomRev + cafeRev + extras - discounts - exp
    };
  };

  /* ---------------- router ---------------- */

  Z.nav = function (view) {
    Z.ui.stack.push(view);
    Z.ui.view = view;
    try { history.pushState({ i: Z.ui.stack.length }, ''); } catch (e) {}
    Z.render();
  };

  Z.back = function () {
    if (Z.ui.stack.length > 1) {
      try { history.back(); return; } catch (e) {}
      Z.ui.stack.pop();
      Z.ui.view = Z.ui.stack[Z.ui.stack.length - 1];
      Z.render();
    } else {
      Z.setTab('rooms');
    }
  };

  Z.setTab = function (tab) {
    Z.ui.tab = tab;
    Z.ui.stack = [{ name: tab }];
    Z.ui.view = { name: tab };
    Z.ui.menuEdit = false;
    Z.ui.tableEdit = false;
    Z.ui.addMode = null;
    Z.ui.draft = {};
    Z.render();
  };

  window.addEventListener('popstate', function () {
    if (Z.ui.stack.length > 1) {
      Z.ui.stack.pop();
      Z.ui.view = Z.ui.stack[Z.ui.stack.length - 1];
      Z.ui.menuEdit = false;
      Z.ui.addMode = null;
      Z.render();
    }
  });

  /* ---------------- rendering ---------------- */

  Z.el = function (sel) { return document.querySelector(sel); };

  Z.toast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(Z._toastT);
    Z._toastT = setTimeout(function () { t.hidden = true; }, 2200);
  };

  Z.render = function () {
    var v = Z.ui.view;
    var html = '';
    if (v.name === 'room') html = Z.views.room(v.roomId);
    else if (v.name === 'menu') html = Z.views.menu();
    else if (v.name === 'bill') html = Z.views.bill(v.billId);
    else if (v.name === 'reports') html = Z.views.reports();
    else if (v.name === 'tables') html = Z.views.tables();
    else if (v.name === 'table') html = Z.views.table(v.tableId);
    else html = Z.views.rooms();

    var view = document.getElementById('view');
    view.innerHTML = html;

    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === Z.ui.tab;
      tabs[i].classList.toggle('active', on);
    }
    Z.tick();
  };

  /* ---------------- live tick ---------------- */

  function updateClock() {
    var c = document.getElementById('clock');
    if (c) c.textContent = Z.clockText(new Date());
  }

  Z.tick = function () {
    updateClock();
    var nodes = document.querySelectorAll('[data-timer]');
    for (var i = 0; i < nodes.length; i++) {
      var id = Number(nodes[i].getAttribute('data-room'));
      var room = Z.room(id);
      var ms2 = room && room.startedAt ? Z.elapsed(room) : 0;
      nodes[i].textContent = nodes[i].getAttribute('data-hm') ? Z.timerHM(ms2) : Z.timer(ms2);
    }
    var amts = document.querySelectorAll('[data-amt]');
    for (var j = 0; j < amts.length; j++) {
      var rid = Number(amts[j].getAttribute('data-room'));
      var r2 = Z.room(rid);
      amts[j].textContent = r2 && r2.startedAt ? Z.money(Z.roomTotals(r2).timeAmount) : '';
    }
    var hrs = document.querySelectorAll('[data-hours]');
    for (var k = 0; k < hrs.length; k++) {
      var rid3 = Number(hrs[k].getAttribute('data-room'));
      var r3 = Z.room(rid3);
      if (r3 && r3.startedAt) {
        hrs[k].textContent = 'الوقت — ' + Z.hoursLabel(Z.roomTotals(r3).hours);
      }
    }
  };

  Z.display = function (r) { return (r && (r.name || r.label)) || ''; };

  Z.room = function (id) {
    for (var i = 0; i < Z.state.rooms.length; i++) {
      if (Z.state.rooms[i].id === Number(id)) return Z.state.rooms[i];
    }
    return null;
  };

  Z.table = function (id) {
    for (var i = 0; i < Z.state.tables.length; i++) {
      if (Z.state.tables[i].id === id) return Z.state.tables[i];
    }
    return null;
  };

  Z.item = function (id) {
    for (var i = 0; i < Z.state.menu.length; i++) {
      if (Z.state.menu[i].id === id) return Z.state.menu[i];
    }
    return null;
  };

  setInterval(function () {
    if (Z.ui.view.name === 'bill') return; /* الحساب واقف بعد القفل */
    Z.tick();
  }, 1000);

  /* service worker */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
/* زيطة — screens */
(function () {
  'use strict';
  var Z = window.Z;
  Z.views = {};

  function head(title, sub, right) {
    return '<div class="screen-head"><div><h1>' + title + '</h1>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' +
      (right || '') + '</div>';
  }

  function backTop(title, sub, badge) {
    return '<div class="detail-top">' +
      '<button class="back-btn" data-action="back" aria-label="رجوع">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>' +
      '<div style="flex:1 1 auto"><div class="detail-title">' + title + '</div>' +
      (sub ? '<div class="detail-sub">' + sub + '</div>' : '') + '</div>' +
      (badge || '') + '</div>';
  }

  /* ================= الغرف ================= */
  Z.views.rooms = function () {
    var s = Z.state;
    var running = s.rooms.filter(function (r) { return r.startedAt; }).length;
    var idle = s.rooms.length - running;

    var html = head(
      Z.num(s.rooms.length) + ' غرف',
      Z.num(running) + ' شغالة · ' + Z.num(idle) + ' فاضية'
    );

    if (s.demo && Z.ui.notice) {
      html += '<div class="notice"><div><b>دي نسخة تجريبية.</b> اللي جوه مثال، مش حسابات حقيقية.' +
        '<div class="notice-actions">' +
        '<button class="btn sm" data-action="reset-demo">امسح المثال وابدأ فاضي</button>' +
        '<button class="btn sm ghost" data-action="dismiss-notice">سيب المثال</button>' +
        '</div></div></div>';
    }

    html += '<div class="rooms-grid">';
    s.rooms.forEach(function (r) {
      if (r.startedAt) {
        var t = Z.roomTotals(r);
        html += '<div class="room-card running" data-action="open-room" data-room="' + r.id + '" role="button">' +
          '<div class="room-name"><span>' + Z.display(r) + '</span><span class="badge">شغالة</span></div>' +
          (r.name ? '<div class="room-sub">' + r.label + '</div>' : '') +
          '<div class="room-timer" data-timer data-room="' + r.id + '" data-hm="1">' + Z.timerHM(t.ms) + '</div>' +
          '<div class="room-meta"><span>بدأت ' + Z.timeOf(r.startedAt) + '</span>' +
          '<span class="room-amount" data-amt data-room="' + r.id + '">' + Z.money(t.timeAmount) + '</span></div>' +
          '</div>';
      } else {
        html += '<div class="room-card" data-action="open-room" data-room="' + r.id + '" role="button">' +
          '<div class="room-name"><span>' + r.label + '</span><span class="badge idle">فاضية</span></div>' +
          '<div class="room-timer dim">&#8212;</div>' +
          '<button class="room-start" data-action="start-room" data-room="' + r.id + '">ابدأ</button>' +
          '</div>';
      }
    });
    html += '</div>';

    return html;
  };

  /* ================= غرفة ================= */
  Z.views.room = function (roomId) {
    var r = Z.room(roomId);
    if (!r) return '<div class="empty">الغرفة مش موجودة</div>';

    if (!r.startedAt) {
      return backTop(r.label, '٤٠ جنيه للساعة الكاملة', '<span class="badge idle">فاضية</span>') +
        '<div class="card" style="text-align:center;padding:28px 18px">' +
        '<div style="font-size:15px;color:var(--muted);margin-bottom:6px">الغرفة فاضية</div>' +
        '<div style="font-size:22px;font-weight:700;margin-bottom:18px">العداد بيبدأ لما العميل يدخل</div>' +
        '<button class="btn block" data-action="start-room" data-room="' + r.id + '">ابدأ العداد</button>' +
        '</div>';
    }

    var t = Z.roomTotals(r);
    var html = backTop(Z.display(r), r.label + ' · بدأت ' + Z.timeOf(r.startedAt) + ' · ٤٠ جنيه للساعة الكاملة', '<span class="badge">شغالة</span>');

    html += '<div class="card">' +
      '<div class="big-timer" data-timer data-room="' + r.id + '">' + Z.timer(t.ms) + '</div>' +
      '<div class="line-item"><span class="li-name" data-hours data-room="' + r.id + '">الوقت &#8212; ' + Z.hoursLabel(t.hours) + '</span>' +
      '<span class="li-val" data-amt data-room="' + r.id + '">' + Z.money(t.timeAmount) + '</span></div>' +
      '</div>';

    html += '<div class="section-title"><span>الطلبات &#8212; ' + Z.num(t.ordersCount) + ' أصناف</span></div>';

    html += '<div class="card">';
    if (!r.orders.length) {
      html += '<div class="empty" style="padding:12px">مفيش طلبات على الغرفة</div>';
    } else {
      r.orders.forEach(function (o) {
        html += '<div class="line-item"><span class="li-name">' + o.name + ' <small>× ' + Z.num(o.qty) + '</small></span>' +
          '<span style="display:flex;align-items:center;gap:10px"><span class="li-val">' + Z.money(o.price * o.qty) + '</span>' +
          '<button class="del" data-action="del-order" data-room="' + r.id + '" data-order="' + o.id + '" aria-label="امسح" ' +
          'style="color:var(--muted);font-size:17px;padding:0 4px">&#215;</button></span></div>';
      });
    }
    html += '<div class="line-item total"><span>الإجمالي</span><span class="li-val">' + Z.money(t.total) + '</span></div>';
    html += '</div>';

    html += '<div class="row" style="margin-top:16px">' +
      '<button class="btn ghost" data-action="open-menu-add" data-room="' + r.id + '">+ طلب</button>' +
      '<button class="btn accent" data-action="close-room" data-room="' + r.id + '">اقفل الحساب</button>' +
      '</div>';

    return html;
  };

  /* ================= المنيو ================= */
  Z.views.menu = function () {
    var add = Z.ui.addMode;
    var s = Z.state;
    var html = '';

    if (add) {
      var room = add.kind === 'table' ? Z.table(add.id) : Z.room(add.id);
      var draftCount = 0, draftTotal = 0;
      Object.keys(Z.ui.draft).forEach(function (k) {
        var q = Z.ui.draft[k];
        var it = Z.item(k);
        if (it && q > 0) { draftCount += q; draftTotal += it.price * q; }
      });
      html += backTop('المنيو', 'أضف على ' + (room ? Z.display(room) : ''), '');
    } else {
      var count = s.menu.filter(function (m) { return m.available !== false; }).length;
      html += head('المنيو', Z.num(count) + ' أصناف',
        '<button class="btn sm ' + (Z.ui.menuEdit ? '' : 'ghost') + '" data-action="toggle-edit">' +
        (Z.ui.menuEdit ? 'خلصت' : 'تعديل') + '</button>');
    }

    /* التصنيفات */
    var cats = [{ id: 'all', label: 'الكل' }].concat(Z.CATS);
    html += '<div class="chips">';
    cats.forEach(function (c) {
      html += '<button class="chip ' + (Z.ui.filter === c.id ? 'on' : '') + '" data-action="filter" data-cat="' + c.id + '">' + c.label + '</button>';
    });
    html += '</div>';

    if (Z.ui.menuEdit && !add) {
      html += '<button class="btn ghost block" style="margin-bottom:12px" data-action="new-item">+ صنف جديد</button>';
    }

    var items = s.menu.filter(function (m) {
      return Z.ui.filter === 'all' || m.cat === Z.ui.filter;
    });
    if (add) items = items.filter(function (m) { return m.available !== false; });

    html += '<div class="menu-list">';
    if (!items.length) {
      html += '<div class="empty">مفيش أصناف في القسم ده</div>';
    }
    items.forEach(function (m) {
      if (Z.ui.menuEdit && !add) {
        html += '<div class="menu-item ' + (m.available === false ? 'off' : '') + '">' +
          '<span class="mi-name">' + m.name + '</span>' +
          '<span class="mi-price">' + Z.money(m.price) + '</span>' +
          '<button class="btn sm ghost" data-action="toggle-item" data-item="' + m.id + '">' + (m.available === false ? 'رجّعه' : 'خلص') + '</button>' +
          '<button class="btn sm" data-action="edit-item" data-item="' + m.id + '">تعديل</button>' +
          '</div>';
      } else if (add) {
        var q = Z.ui.draft[m.id] || 0;
        html += '<div class="menu-item" data-action="bump" data-item="' + m.id + '">' +
          '<span class="mi-name">' + m.name + '</span>' +
          '<span class="mi-price">' + Z.money(m.price) + '</span>' +
          (q > 0
            ? '<span class="step"><span class="mi-add minus" data-action="unbump" data-item="' + m.id + '">&#8722;</span>' +
              '<span class="mi-qty">' + Z.num(q) + '</span><span class="mi-add">+</span></span>'
            : '<span class="mi-add">+</span>') +
          '</div>';
      } else {
        html += '<button class="menu-item" data-action="add-one" data-item="' + m.id + '">' +
          '<span class="mi-name">' + m.name + '</span>' +
          '<span class="mi-price">' + Z.money(m.price) + '</span>' +
          '<span class="mi-add">+</span>' +
          '</button>';
      }
    });
    html += '</div>';

    if (add) {
      html += '<div style="height:96px"></div>';
      html += '<div class="add-bar"><div class="inner" style="flex-wrap:nowrap">' +
        '<div><div>' + (draftCount ? Z.num(draftCount) + ' أصناف · ' + Z.money(draftTotal) : 'اختار الأصناف') + '</div>' +
        '<div class="cnt">' + (room ? 'على ' + Z.display(room) : '') + '</div></div>' +
        '<button class="go" data-action="commit-add"' + (draftCount ? '' : ' disabled') + '>أضف</button>' +
        '</div></div>';
    }

    return html;
  };

  /* ================= الحساب ================= */
  Z.views.bill = function (billId) {
    var bill = null;
    for (var i = 0; i < Z.state.bills.length; i++) {
      if (Z.state.bills[i].id === billId) bill = Z.state.bills[i];
    }
    if (!bill) return '<div class="empty">الحساب مش موجود</div>';

    var html = backTop('حساب ' + (bill.name || bill.roomName),
      (bill.name ? bill.roomName + ' · ' : '') + 'اتقفل ' + Z.timeOf(bill.closedAt), '');

    html += '<div class="card">';
    if (bill.hours > 0) {
      html += '<div class="line-item"><span class="li-name">الوقت &#8212; ' + Z.hoursLabel(bill.hours) + '</span>' +
        '<span class="li-val">' + Z.money(bill.timeAmount) + '</span></div>';
    }
    bill.orders.forEach(function (o) {
      html += '<div class="line-item"><span class="li-name">' + o.name + ' <small>× ' + Z.num(o.qty) + '</small></span>' +
        '<span class="li-val">' + Z.money(o.price * o.qty) + '</span></div>';
    });
    var adj = bill.adjust;
    if (adj && adj.amount > 0) {
      var sign = adj.kind === 'discount' ? '&#8722;' : '+';
      html += '<div class="line-item adj"><span class="li-name">' + (adj.kind === 'discount' ? 'خصم' : 'زيادة') +
        (adj.reason ? ' <small>' + adj.reason + '</small>' : '') + '</span>' +
        '<span style="display:flex;align-items:center;gap:10px"><span class="li-val">' + sign + ' ' + Z.money(adj.amount) + '</span>' +
        (bill.payment ? '' : '<button class="del" data-action="clear-adjust" data-bill="' + bill.id + '" aria-label="امسح" ' +
          'style="color:var(--muted);font-size:17px;padding:0 4px">&#215;</button>') + '</span></div>';
    }
    html += '<div class="line-item total"><span>الإجمالي</span><span class="li-val">' + Z.money(Z.billTotal(bill)) + '</span></div>' +
      '</div>';

    if (!bill.payment) {
      html += '<button class="btn block ghost" style="margin-top:12px" data-action="open-adjust" data-bill="' + bill.id + '">' +
        (adj && adj.amount > 0 ? 'غيّر التعديل' : 'تعديل الإجمالي') + '</button>';
    }

    var isTbl = bill.kind === 'table';
    if (bill.payment) {
      html += '<div class="paid-stamp" style="margin-top:16px">تم الدفع ' + bill.payment + '</div>';
      html += '<button class="btn block ghost" style="margin-top:12px" data-action="' + (isTbl ? 'to-tables' : 'to-rooms') + '">' + (isTbl ? 'رجوع للصالة' : 'رجوع للغرف') + '</button>';
    } else {
      html += '<div class="pay-note">اقبض الأول، وبعدها ' + (isTbl ? 'الترابيزة تفضى' : 'الغرفة تفضى') + '</div>' +
        '<button class="pay-btn" data-action="pay" data-bill="' + bill.id + '" data-method="نقدي">تم الدفع نقدي</button>' +
        '<button class="pay-btn alt" data-action="pay" data-bill="' + bill.id + '" data-method="فودافون كاش">فودافون كاش</button>';
    }
    return html;
  };

  /* ================= التقارير ================= */
  Z.views.reports = function () {
    var rep = Z.todayReport();
    var s = Z.state;

    var html = head('تقرير النهارده', s.demo ? 'أرقام مثال' : '', 
      '<button class="btn sm ghost" data-action="open-settings" aria-label="النسخة والبيانات">' +
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="3.2"/>' +
      '<path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/></svg></button>');

    html += '<div class="card">' +
      '<div class="stat-row"><span class="k">إيراد الغرف</span><span class="v">' + Z.money(rep.roomRev) + '</span></div>' +
      '<div class="stat-row"><span class="k">طلبات الكافيه</span><span class="v">' + Z.money(rep.cafeRev) + '</span></div>' +
      (rep.discounts > 0 ? '<div class="stat-row"><span class="k">خصومات</span><span class="v">&#8722; ' + Z.money(rep.discounts) + '</span></div>' : '') +
      (rep.extras > 0 ? '<div class="stat-row"><span class="k">زيادات</span><span class="v">+ ' + Z.money(rep.extras) + '</span></div>' : '') +
      '<div class="stat-row"><span class="k">المصروفات</span><span class="v">' + Z.money(rep.expensesTotal) + '</span></div>' +
      '<div class="stat-row"><span class="k">ساعات اللعب</span><span class="v">' + Z.num(rep.hours) + ' ' + Z.hoursCount(rep.hours) + '</span></div>' +
      '<div class="stat-row net"><span class="k">صافي اليوم</span><span class="v">' + Z.money(rep.net) + '</span></div>' +
      '</div>';

    /* المصروفات */
    html += '<div class="section-title"><span>مصروفات النهارده</span>' +
      '<button class="btn sm ghost" data-action="new-cat">+ بند</button></div>';

    html += '<div class="chips">';
    var chips = [{ id: 'all', label: 'الكل' }].concat(s.expenseCats.map(function (c) { return { id: c, label: c }; }));
    chips.forEach(function (c) {
      html += '<button class="chip ' + (Z.ui.expFilter === c.id ? 'on' : '') + '" data-action="exp-filter" data-cat="' + c.id + '">' + c.label + '</button>';
    });
    html += '</div>';

    var exps = rep.expenses.filter(function (e) {
      return Z.ui.expFilter === 'all' || e.cat === Z.ui.expFilter;
    }).sort(function (a, b) { return b.at - a.at; });

    html += '<div class="card">';
    if (!exps.length) {
      html += '<div class="empty" style="padding:14px">مفيش مصروفات مسجلة</div>';
    } else {
      exps.forEach(function (e) {
        html += '<div class="exp-item"><div><div class="ex-name">' + e.title + '</div>' +
          '<div class="ex-cat">' + e.cat + ' · ' + Z.timeOf(e.at) + '</div></div>' +
          '<span class="ex-val">' + Z.money(e.amount) + '</span></div>';
      });
      var shownTotal = exps.reduce(function (a, e) { return a + (Number(e.amount) || 0); }, 0);
      html += '<div class="exp-total"><span>' + (Z.ui.expFilter === 'all' ? 'مجموع النهارده' : 'مجموع ' + Z.ui.expFilter) + '</span>' +
        '<span>' + Z.money(shownTotal) + '</span></div>';
    }
    html += '</div>';

    html += '<button class="btn block" style="margin-top:14px" data-action="new-expense">أضف مصروف</button>';

    /* حسابات النهارده */
    if (rep.bills.length) {
      html += '<div class="section-title"><span>حسابات النهارده &#8212; ' + Z.num(rep.bills.length) + '</span></div>';
      html += '<div class="card">';
      rep.bills.slice().sort(function (a, b) { return b.closedAt - a.closedAt; }).forEach(function (b) {
        html += '<button class="exp-item" style="width:100%;text-align:right" data-action="open-bill" data-bill="' + b.id + '">' +
          '<div><div class="ex-name">' + (b.name || b.roomName) + (b.hours ? ' · ' + Z.hoursLabel(b.hours) : '') + '</div>' +
          '<div class="ex-cat">' + (b.name ? b.roomName + ' · ' : '') + Z.timeOf(b.closedAt) + ' · ' + (b.payment || 'متدفعش') + (b.adjust ? ' · معدّل' : '') + '</div></div>' +
          '<span class="ex-val">' + Z.money(Z.billTotal(b)) + '</span></button>';
      });
      html += '</div>';
    }

    return html;
  };
})();
/* زيطة — actions */
(function () {
  'use strict';
  var Z = window.Z;

  /* ---------------- sheets ---------------- */
  function sheet(html) {
    var layer = document.getElementById('sheet');
    layer.innerHTML = '<div class="sheet">' + html + '</div>';
    layer.hidden = false;
  }
  function closeSheet() {
    var layer = document.getElementById('sheet');
    layer.hidden = true;
    layer.innerHTML = '';
  }
  Z.closeSheet = closeSheet;

  var X = '<button class="sheet-close" data-action="close-sheet" aria-label="اقفل">&#215;</button>';

  /* ---------------- helpers ---------------- */
  function startRoom(id) {
    var r = Z.room(id);
    if (!r || r.startedAt) return;
    r.startedAt = Date.now();
    r.orders = [];
    Z.save();
    Z.render();
    Z.toast('العداد بدأ في ' + Z.display(r));
  }

  function startSheet(roomId) {
    var r = Z.room(roomId);
    if (!r || r.startedAt) return;
    sheet(X + '<h2>اسم الغرفة</h2>' +
      '<p class="hint">اكتب اسم العميل أو أي حاجة تعرفها بيها. لو سيبته زي ما هو، هيفضل ' + r.label + '.</p>' +
      '<div class="field"><label>الاسم</label><input id="room-name" type="text" value="' + r.label + '" autocomplete="off"></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="confirm-start" data-room="' + r.id + '">ابدأ العداد</button></div>');
    setTimeout(function () {
      var el = document.getElementById('room-name');
      if (el) { el.focus(); try { el.select(); } catch (e) {} }
    }, 120);
  }

  function closeRoom(id) {
    var r = Z.room(id);
    if (!r || !r.startedAt) return;
    var t = Z.roomTotals(r);
    var bill = {
      id: Z.uid(),
      roomId: r.id,
      roomName: r.label,
      kind: 'room',
      name: r.name || null,
      startedAt: r.startedAt,
      closedAt: Date.now(),
      minutes: Math.floor(t.ms / 60000),
      hours: t.hours,
      timeAmount: t.timeAmount,
      orders: r.orders.map(function (o) { return { name: o.name, price: o.price, qty: o.qty }; }),
      ordersAmount: t.ordersAmount,
      subtotal: t.total,
      adjust: null,
      total: t.total,
      payment: null
    };
    Z.state.bills.push(bill);
    r.startedAt = null;
    r.orders = [];
    r.name = null;
    Z.save();
    Z.nav({ name: 'bill', billId: bill.id });
  }

  function addToRoom(roomId, itemId, qty) {
    var r = Z.room(roomId);
    var it = Z.item(itemId);
    if (!r || !it || !r.startedAt) return false;
    r.orders.push({ id: Z.uid(), itemId: it.id, name: it.name, price: it.price, qty: qty || 1, at: Date.now() });
    Z.save();
    return true;
  }

  function addToTarget(am, itemId, qty) {
    if (!am) return false;
    if (am.kind === 'table') {
      var t = Z.table(am.id);
      var it = Z.item(itemId);
      if (!t || !it) return false;
      t.orders.push({ id: Z.uid(), itemId: it.id, name: it.name, price: it.price, qty: qty || 1, at: Date.now() });
      Z.save();
      return true;
    }
    return addToRoom(am.id, itemId, qty);
  }

  function roomPicker(itemId) {
    var it = Z.item(itemId);
    if (!it) return;
    var running = Z.state.rooms.filter(function (r) { return r.startedAt; });
    var html = X + '<h2>' + it.name + '</h2><p class="hint">' + Z.money(it.price) + ' — أضف على أنهي غرفة؟</p>';
    if (!running.length && !Z.state.tables.length) {
      html += '<div class="empty">مفيش غرفة مفتوحة ولا ترابيزة. افتح غرفة أو ضيف ترابيزة الأول.</div>';
    } else {
      running.forEach(function (r) {
        var t = Z.roomTotals(r);
        html += '<button class="menu-item" style="margin-bottom:10px" data-action="add-to-room" data-room="' + r.id + '" data-item="' + itemId + '">' +
          '<span class="mi-name">' + Z.display(r) + '</span>' +
          '<span class="mi-price">' + Z.money(t.total) + '</span>' +
          '<span class="mi-add">+</span></button>';
      });
      Z.state.tables.forEach(function (tb) {
        var tot = tb.orders.reduce(function (a, o) { return a + o.price * o.qty; }, 0);
        html += '<button class="menu-item" style="margin-bottom:10px" data-action="add-to-table" data-table="' + tb.id + '" data-item="' + itemId + '">' +
          '<span class="mi-name">' + (tb.name || tb.label) + '</span>' +
          '<span class="mi-price">' + (tot ? Z.money(tot) : tb.label) + '</span>' +
          '<span class="mi-add">+</span></button>';
      });
    }
    sheet(html);
  }

  function expenseSheet() {
    var s = Z.state;
    Z.ui.sheetCat = Z.ui.sheetCat && s.expenseCats.indexOf(Z.ui.sheetCat) >= 0 ? Z.ui.sheetCat : s.expenseCats[0];
    var html = X + '<h2>مصروف جديد</h2><p class="hint">اسم المصروف والمبلغ، وتحت أي بند.</p>' +
      '<div class="field"><label>اسم المصروف</label><input id="exp-title" type="text" placeholder="مثال: شاي وبن" autocomplete="off"></div>' +
      '<div class="field"><label>المبلغ (جنيه)</label><input id="exp-amount" type="number" inputmode="decimal" min="0" step="0.5" placeholder="0"></div>' +
      '<div class="field"><label>البند</label><div class="cat-pick" id="exp-cats">';
    s.expenseCats.forEach(function (c) {
      html += '<button class="chip ' + (Z.ui.sheetCat === c ? 'on' : '') + '" data-action="pick-exp-cat" data-cat="' + c + '">' + c + '</button>';
    });
    html += '</div></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="save-expense">حفظ</button></div>';
    sheet(html);
  }

  function catSheet() {
    sheet(X + '<h2>بند مصروفات جديد</h2><p class="hint">أي بند تاني غير خامات واستهلاك — اكتبه هنا.</p>' +
      '<div class="field"><label>اسم البند</label><input id="cat-name" type="text" placeholder="مثال: صيانة" autocomplete="off"></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="save-cat">أضف البند</button></div>');
  }

  function itemSheet(itemId) {
    var it = itemId ? Z.item(itemId) : null;
    Z.ui.sheetItemCat = it ? it.cat : 'hot';
    var html = X + '<h2>' + (it ? 'تعديل صنف' : 'صنف جديد') + '</h2>' +
      '<div class="field"><label>اسم الصنف</label><input id="item-name" type="text" value="' + (it ? it.name : '') + '" autocomplete="off"></div>' +
      '<div class="field"><label>السعر (جنيه)</label><input id="item-price" type="number" inputmode="decimal" min="0" step="1" value="' + (it ? it.price : '') + '"></div>' +
      '<div class="field"><label>القسم</label><div class="cat-pick">';
    Z.CATS.forEach(function (c) {
      html += '<button class="chip ' + (Z.ui.sheetItemCat === c.id ? 'on' : '') + '" data-action="pick-item-cat" data-cat="' + c.id + '">' + c.label + '</button>';
    });
    html += '</div></div><div class="sheet-actions">' +
      '<button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="save-item" data-item="' + (itemId || '') + '">حفظ</button></div>';
    sheet(html);
  }

  function settingsSheet() {
    sheet(X + '<h2>النسخة والبيانات</h2>' +
      '<p class="hint">البيانات محفوظة على الموبايل ده بس. مفيش نت ومفيش حساب في النسخة دي.</p>' +
      '<button class="btn block ghost" style="margin-bottom:10px" data-action="export-data">نزّل نسخة احتياطية</button>' +
      '<button class="btn block ghost" style="margin-bottom:10px" data-action="pick-import">استرجع من ملف</button>' +
      '<button class="btn block accent" data-action="reset-all">صفّر البيانات وابدأ من جديد</button>' +
      '<input id="import-file" type="file" accept="application/json,.json" style="display:none">');
  }

  /* ---------------- data actions ---------------- */
  function exportData(quiet) {
    var blob = new Blob([JSON.stringify(Z.state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    var d = new Date();
    a.download = 'zita-backup-' + d.getFullYear() + '-' + Z.pad(d.getMonth() + 1) + '-' + Z.pad(d.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    if (!quiet) Z.toast('النسخة نزلت على الموبايل');
  }

  function realDataInfo() {
    var s = Z.state;
    var bills = (s.bills || []).length;
    var exps = (s.expenses || []).length;
    var openRooms = (s.rooms || []).filter(function (r) { return r.startedAt || (r.orders && r.orders.length); }).length;
    var openTables = (s.tables || []).filter(function (t) { return t.orders && t.orders.length; }).length;
    return {
      bills: bills,
      exps: exps,
      open: openRooms + openTables,
      total: bills + exps + openRooms + openTables,
      demo: !!s.demo
    };
  }

  function importConfirmSheet() {
    var info = realDataInfo();
    var pend = Z.ui.pendingImport;
    var html = X + '<h2>استيراد نسخة</h2>' +
      '<p class="hint">استيراد هيمسح بيانات الجهاز الحالية ويحط مكانها النسخة المستوردة.' +
      (Z.ui.pendingImportName ? ' الملف: ' + Z.ui.pendingImportName + '.' : '') + '</p>';

    if (info.total > 0) {
      var parts = [];
      if (info.bills) parts.push(Z.num(info.bills) + (info.bills === 1 ? ' حساب مقفول' : ' حسابات مقفولة'));
      if (info.exps) parts.push(Z.num(info.exps) + (info.exps === 1 ? ' مصروف' : ' مصروفات'));
      if (info.open) parts.push(Z.num(info.open) + (info.open === 1 ? ' طلب مفتوح' : ' طلبات مفتوحة'));
      html += '<div style="background:var(--accent-soft);color:var(--accent);border-radius:14px;padding:12px 14px;' +
        'font-size:14px;font-weight:600;line-height:1.7;margin-bottom:14px">' +
        'الجهاز فيه دلوقتي ' + parts.join(' و ') + '. الاستيراد هيمسحها كلها.' +
        (info.demo ? ' (وفيها بيانات المثال اللي لسه ما اتمسحتش.)' : '') + '</div>';
    } else {
      html += '<div style="background:var(--accent-soft);color:var(--accent);border-radius:14px;padding:12px 14px;' +
        'font-size:14px;font-weight:600;line-height:1.7;margin-bottom:14px">' +
        'الجهاز مفيهوش حسابات ولا مصروفات مسجّلة، فهيمسح الأصناف والأسعار والإعدادات.</div>';
    }

    if (Z.ui.importExported) {
      html += '<div style="background:#EAF7EE;color:#1F6B3A;border-radius:14px;padding:10px 14px;font-size:13px;' +
        'font-weight:600;margin-bottom:14px">النسخة نزلت على الموبايل ✓</div>';
    }

    html += '<button class="btn block ghost" style="margin-bottom:10px" data-action="import-export-first">' +
      (Z.ui.importExported ? 'نزّل نسخة تانية' : 'نزّل نسخة من الحالي الأول') + '</button>' +
      '<button class="btn block accent" style="margin-bottom:10px" data-action="confirm-import"' + (pend ? '' : ' disabled') + '>' +
      'استورد وامسح الحالي</button>' +
      '<button class="btn block ghost" data-action="close-sheet">إلغاء</button>';
    sheet(html);
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { Z.toast('الملف مش مقروء'); return; }
      if (!data || !Array.isArray(data.rooms)) { Z.toast('الملف مش نسخة من زيطة'); return; }
      Z.ui.pendingImport = Z.normalize(data);
      Z.ui.pendingImportName = file && file.name ? file.name : '';
      Z.ui.importExported = false;
      importConfirmSheet();
    };
    reader.readAsText(file);
  }

  function resetAll() {
    Z.state = Z.emptyState();
    Z.save();
    Z.ui.notice = true;
    closeSheet();
    Z.setTab('rooms');
    Z.toast('اتصفّر — ابدأ من أول وجديد');
  }

  /* ---------------- click delegation ---------------- */
  function adjustSheet(billId) {
    var bill = Z.bill(billId);
    if (!bill) return;
    var cur = bill.adjust && bill.adjust.amount > 0 ? bill.adjust : null;
    var kind = cur ? cur.kind : (Z.ui.adjKind || 'discount');
    Z.ui.adjKind = kind;
    sheet(X + '<h2>تعديل الإجمالي</h2>' +
      '<p class="hint">الإجمالي دلوقتي ' + Z.money(Z.billSubtotal(bill)) + '. اخصم منه أو زوّد عليه.</p>' +
      '<div class="chips" id="adj-kind-chips">' +
      '<button class="chip ' + (kind === 'discount' ? 'on' : '') + '" data-action="adj-kind" data-kind="discount">خصم</button>' +
      '<button class="chip ' + (kind === 'extra' ? 'on' : '') + '" data-action="adj-kind" data-kind="extra">زيادة</button>' +
      '</div>' +
      '<div class="field"><label>المبلغ (جنيه)</label><input id="adj-amount" type="number" inputmode="decimal" min="0" step="1" value="' +
      (cur ? cur.amount : '') + '" placeholder="0"></div>' +
      '<div class="field"><label>السبب (اختياري)</label><input id="adj-reason" type="text" value="' +
      (cur && cur.reason ? cur.reason : '') + '" placeholder="مثال: العميل صاحبي" autocomplete="off"></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="save-adjust" data-bill="' + bill.id + '">حفظ</button></div>');
    setTimeout(function () {
      var el = document.getElementById('adj-amount');
      if (el) { el.focus(); try { el.select(); } catch (e) {} }
    }, 120);
  }

  document.addEventListener('click', function (e) {
    var layer = document.getElementById('sheet');
    if (!layer.hidden && e.target === layer) { closeSheet(); return; }

    var t = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!t) return;
    var a = t.getAttribute('data-action');
    var d = t.dataset || {};

    switch (a) {
      case 'tab':
        closeSheet();
        Z.setTab(d.tab);
        break;
      case 'back':
        Z.back();
        break;
      case 'to-rooms':
        Z.setTab('rooms');
        break;
      case 'to-tables':
        Z.setTab('tables');
        break;
      case 'open-room':
        Z.nav({ name: 'room', roomId: Number(d.room) });
        break;
      case 'start-room':
        e.stopPropagation();
        startSheet(Number(d.room));
        break;
      case 'confirm-start': {
        var cr = Z.room(Number(d.room));
        var typed = ((document.getElementById('room-name') || {}).value || '').trim();
        if (cr) cr.name = (typed && typed !== cr.label) ? typed : null;
        closeSheet();
        startRoom(Number(d.room));
        break;
      }
      case 'close-room':
        closeRoom(Number(d.room));
        break;
      case 'del-order': {
        var r = Z.room(Number(d.room));
        if (r) {
          r.orders = r.orders.filter(function (o) { return o.id !== d.order; });
          Z.save();
          Z.render();
        }
        break;
      }
      case 'open-menu-add':
        Z.ui.addMode = { kind: 'room', id: Number(d.room) };
        Z.ui.draft = {};
        Z.ui.filter = 'all';
        Z.ui.menuEdit = false;
        Z.nav({ name: 'menu' });
        break;
      case 'filter':
        Z.ui.filter = d.cat;
        Z.render();
        break;
      case 'bump': {
        var id = d.item;
        var q = (Z.ui.draft[id] || 0) + 1;
        Z.ui.draft[id] = q;
        Z.render();
        break;
      }
      case 'unbump': {
        e.stopPropagation();
        var uid2 = d.item;
        var q2 = (Z.ui.draft[uid2] || 0) - 1;
        if (q2 <= 0) delete Z.ui.draft[uid2]; else Z.ui.draft[uid2] = q2;
        Z.render();
        break;
      }
      case 'commit-add': {
        var am = Z.ui.addMode;
        var n = 0;
        Object.keys(Z.ui.draft).forEach(function (k) {
          var qty = Z.ui.draft[k];
          if (qty > 0 && addToTarget(am, k, qty)) n += qty;
        });
        var tgt = am ? (am.kind === 'table' ? Z.table(am.id) : Z.room(am.id)) : null;
        var tgtName = tgt ? Z.display(tgt) : '';
        Z.ui.draft = {};
        Z.ui.addMode = null;
        if (n) Z.toast('اتضاف ' + Z.num(n) + (tgtName ? ' على ' + tgtName : ''));
        if (Z.ui.stack.length > 1) { try { history.back(); } catch (err) { Z.render(); } }
        else Z.setTab('menu');
        break;
      }
      case 'add-one':
        roomPicker(d.item);
        break;
      case 'add-to-room': {
        var ok = addToRoom(Number(d.room), d.item, 1);
        closeSheet();
        if (ok) {
          Z.toast('اتضاف على ' + Z.display(Z.room(Number(d.room))));
          if (Z.ui.view.name === 'room') Z.render();
        }
        break;
      }
      case 'pay': {
        var paidTbl = false;
        for (var i = 0; i < Z.state.bills.length; i++) {
          if (Z.state.bills[i].id === d.bill) {
            Z.state.bills[i].payment = d.method;
            paidTbl = Z.state.bills[i].kind === 'table';
          }
        }
        Z.save();
        Z.render();
        Z.toast('تم الدفع ' + d.method + ' — ' + (paidTbl ? 'الترابيزة فضيت' : 'الغرفة فضيت'));
        break;
      }
      case 'open-bill':
        Z.nav({ name: 'bill', billId: d.bill });
        break;
      case 'open-adjust':
        adjustSheet(d.bill);
        break;
      case 'adj-kind': {
        Z.ui.adjKind = d.kind;
        var achips = document.querySelectorAll('#adj-kind-chips .chip');
        for (var ci = 0; ci < achips.length; ci++) {
          achips[ci].classList.toggle('on', achips[ci].getAttribute('data-kind') === d.kind);
        }
        break;
      }
      case 'save-adjust': {
        var ab = Z.bill(d.bill);
        if (!ab || ab.payment) break;
        var amtEl = document.getElementById('adj-amount');
        var rsnEl = document.getElementById('adj-reason');
        var amt = Number((amtEl || {}).value || 0);
        if (!(amt > 0)) { Z.toast('اكتب مبلغ صح'); break; }
        if (Z.ui.adjKind === 'discount' && amt > Z.billSubtotal(ab)) { Z.toast('الخصم أكبر من الإجمالي'); break; }
        ab.adjust = { kind: Z.ui.adjKind, amount: amt, reason: (rsnEl && rsnEl.value ? rsnEl.value.trim() : '') };
        Z.save();
        closeSheet();
        Z.render();
        Z.toast('الإجمالي بقى ' + Z.money(Z.billTotal(ab)));
        break;
      }
      case 'clear-adjust': {
        var cb = Z.bill(d.bill);
        if (!cb || cb.payment) break;
        cb.adjust = null;
        Z.save();
        Z.render();
        Z.toast('رجع الإجمالي ' + Z.money(Z.billTotal(cb)));
        break;
      }

      /* menu editing */
      case 'toggle-edit':
        Z.ui.menuEdit = !Z.ui.menuEdit;
        Z.render();
        break;
      case 'toggle-item': {
        var it = Z.item(d.item);
        if (it) {
          it.available = it.available === false;
          Z.save();
          Z.render();
          Z.toast(it.available === false ? 'اتقفل — هيرجع لما ترجعه' : 'رجع للمنيو');
        }
        break;
      }
      case 'edit-item':
        itemSheet(d.item);
        break;
      case 'new-item':
        itemSheet(null);
        break;
      case 'pick-item-cat':
        Z.ui.sheetItemCat = d.cat;
        Array.prototype.forEach.call(t.parentNode.children, function (c) { c.classList.remove('on'); });
        t.classList.add('on');
        break;
      case 'save-item': {
        var name = (document.getElementById('item-name') || {}).value || '';
        var price = Number((document.getElementById('item-price') || {}).value || 0);
        name = name.trim();
        if (!name) { Z.toast('اكتب اسم الصنف'); return; }
        if (!(price > 0)) { Z.toast('اكتب سعر صح'); return; }
        if (d.item) {
          var ex = Z.item(d.item);
          if (ex) { ex.name = name; ex.price = price; ex.cat = Z.ui.sheetItemCat; ex.available = true; }
        } else {
          Z.state.menu.push({ id: 'c' + Z.uid(), name: name, price: price, cat: Z.ui.sheetItemCat, available: true });
        }
        Z.save();
        closeSheet();
        Z.render();
        Z.toast('اتحفظ');
        break;
      }

      /* expenses */
      case 'exp-filter':
        Z.ui.expFilter = d.cat;
        Z.render();
        break;
      case 'new-expense':
        expenseSheet();
        break;
      case 'pick-exp-cat':
        Z.ui.sheetCat = d.cat;
        Array.prototype.forEach.call(t.parentNode.children, function (c) { c.classList.remove('on'); });
        t.classList.add('on');
        break;
      case 'save-expense': {
        var title = ((document.getElementById('exp-title') || {}).value || '').trim();
        var amount = Number((document.getElementById('exp-amount') || {}).value || 0);
        if (!title) { Z.toast('اكتب اسم المصروف'); return; }
        if (!(amount > 0)) { Z.toast('اكتب مبلغ صح'); return; }
        Z.state.expenses.push({ id: Z.uid(), title: title, amount: amount, cat: Z.ui.sheetCat, at: Date.now() });
        Z.save();
        closeSheet();
        Z.render();
        Z.toast('اتسجل المصروف');
        break;
      }
      case 'new-cat':
        catSheet();
        break;
      case 'save-cat': {
        var cname = ((document.getElementById('cat-name') || {}).value || '').trim();
        if (!cname) { Z.toast('اكتب اسم البند'); return; }
        if (Z.state.expenseCats.indexOf(cname) < 0) Z.state.expenseCats.push(cname);
        Z.ui.sheetCat = cname;
        Z.ui.expFilter = cname;
        Z.save();
        closeSheet();
        Z.render();
        Z.toast('اتضاف البند');
        break;
      }

      /* settings */
      case 'open-settings':
        settingsSheet();
        break;
      case 'export-data':
        exportData();
        break;
      case 'import-export-first':
        exportData(true);
        Z.ui.importExported = true;
        importConfirmSheet();
        break;
      case 'confirm-import': {
        if (!Z.ui.pendingImport) { Z.toast('مفيش ملف مستورد'); break; }
        Z.state = Z.ui.pendingImport;
        Z.ui.pendingImport = null;
        Z.ui.pendingImportName = '';
        Z.ui.importExported = false;
        Z.ui.notice = false;
        Z.save();
        closeSheet();
        Z.setTab('rooms');
        Z.toast('البيانات رجعت');
        break;
      }
      case 'pick-import': {
        var inp = document.getElementById('import-file');
        if (inp) {
          inp.onchange = function () {
            if (inp.files && inp.files[0]) importData(inp.files[0]);
          };
          inp.click();
        }
        break;
      }
      case 'reset-all':
        resetAll();
        break;
      case 'reset-demo':
        resetAll();
        break;
      case 'dismiss-notice':
        Z.ui.notice = false;
        Z.render();
        break;
      case 'close-sheet':
        closeSheet();
        break;
    }
  });

  Z.render();
})();

/* ================= الصالة ================= */
(function () {
  'use strict';
  var Z = window.Z;
  var X = '<button class="sheet-close" data-action="close-sheet" aria-label="اقفل">&#215;</button>';

  if (Z.ui.tableEdit === undefined) Z.ui.tableEdit = false;

  function head(title, sub, right) {
    return '<div class="screen-head"><div><h1>' + title + '</h1>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (right || '') + '</div>';
  }
  function backTop(title, sub, badge) {
    return '<div class="detail-top">' +
      '<button class="back-btn" data-action="back" aria-label="رجوع">' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>' +
      '<div style="flex:1 1 auto"><div class="detail-title">' + title + '</div>' +
      (sub ? '<div class="detail-sub">' + sub + '</div>' : '') + '</div>' +
      (badge || '') + '</div>';
  }
  function tot(t) { return (t.orders || []).reduce(function (a, o) { return a + o.price * o.qty; }, 0); }
  function cnt(t) { return (t.orders || []).reduce(function (a, o) { return a + o.qty; }, 0); }

  Z.views.tables = function () {
    var s = Z.state;
    var busy = s.tables.filter(function (t) { return t.orders.length; }).length;
    var html = head('الصالة', Z.tablesCount(s.tables.length) + ' · ' + Z.num(busy) + ' مشغولة',
      '<button class="btn sm ' + (Z.ui.tableEdit ? '' : 'ghost') + '" data-action="toggle-table-edit">' +
      (Z.ui.tableEdit ? 'خلصت' : 'تعديل') + '</button>');

    if (!s.tables.length) {
      html += '<div class="card"><div class="empty" style="padding:18px">مفيش ترابيزات لسه. ضيف أول ترابيزة تحت.</div></div>';
    }

    html += '<div class="rooms-grid">';
    s.tables.forEach(function (t) {
      var open = t.orders.length > 0;
      html += '<div class="room-card ' + (open ? 'running' : '') + '" data-action="open-table" data-table="' + t.id + '" role="button">' +
        '<div class="room-name"><span>' + (t.name || t.label) + '</span>' +
        '<span class="badge ' + (open ? '' : 'idle') + '">' + (open ? 'مشغولة' : 'فاضية') + '</span></div>' +
        (t.name ? '<div class="room-sub">' + t.label + '</div>' : '') +
        '<div class="room-timer ' + (open ? '' : 'dim') + '">' + (open ? Z.money(tot(t)) : '&#8212;') + '</div>' +
        '<div class="room-meta"><span>' + (open ? Z.num(cnt(t)) + ' أصناف' : 'مفيش طلبات') + '</span></div>' +
        (Z.ui.tableEdit
          ? '<div class="row" style="margin-top:8px">' +
            '<button class="btn sm ghost" data-action="rename-table" data-table="' + t.id + '">الاسم</button>' +
            '<button class="btn sm accent" data-action="remove-table" data-table="' + t.id + '">امسح</button></div>'
          : '') +
        '</div>';
    });
    html += '</div>';

    html += '<button class="btn block" style="margin-top:14px" data-action="add-table">+ ترابيزة</button>';
    return html;
  };

  Z.views.table = function (tableId) {
    var t = Z.table(tableId);
    if (!t) return '<div class="empty">الترابيزة مش موجودة</div>';
    var open = t.orders.length > 0;

    var html = backTop(t.name || t.label, (t.name ? t.label + ' · ' : '') + Z.num(cnt(t)) + ' أصناف',
      '<span class="badge ' + (open ? '' : 'idle') + '">' + (open ? 'مشغولة' : 'فاضية') + '</span>');

    html += '<div class="section-title"><span>الطلبات &#8212; ' + Z.num(cnt(t)) + ' أصناف</span></div>';
    html += '<div class="card">';
    if (!open) {
      html += '<div class="empty" style="padding:12px">مفيش طلبات على الترابيزة</div>';
    } else {
      t.orders.forEach(function (o) {
        html += '<div class="line-item"><span class="li-name">' + o.name + ' <small>× ' + Z.num(o.qty) + '</small></span>' +
          '<span style="display:flex;align-items:center;gap:10px"><span class="li-val">' + Z.money(o.price * o.qty) + '</span>' +
          '<button class="del" data-action="del-table-order" data-table="' + t.id + '" data-order="' + o.id + '" aria-label="امسح" ' +
          'style="color:var(--muted);font-size:17px;padding:0 4px">&#215;</button></span></div>';
      });
    }
    html += '<div class="line-item total"><span>الإجمالي</span><span class="li-val">' + Z.money(tot(t)) + '</span></div>';
    html += '</div>';

    html += '<div class="row" style="margin-top:16px">' +
      '<button class="btn ghost" data-action="open-menu-add-table" data-table="' + t.id + '">+ طلب</button>' +
      '<button class="btn accent" data-action="close-table" data-table="' + t.id + '"' + (open ? '' : ' disabled') + '>اقفل الحساب</button>' +
      '</div>';

    return html;
  };

  function tableSheet(id) {
    var t = id ? Z.table(id) : null;
    var def = t ? (t.name || t.label) : ('ترابيزة ' + Z.num(Z.state.tables.length + 1));
    var html = X + '<h2>' + (t ? 'اسم الترابيزة' : 'ترابيزة جديدة') + '</h2>' +
      '<p class="hint">' + (t ? 'غيّر الاسم اللي بيظهر على الشاشة.' : 'اكتب اسم الترابيزة، ولو سيبته هيفضل ' + def + '.') + '</p>' +
      '<div class="field"><label>الاسم</label><input id="table-name" type="text" value="' + def + '" autocomplete="off"></div>' +
      '<div class="sheet-actions"><button class="btn ghost" data-action="close-sheet">إلغاء</button>' +
      '<button class="btn" data-action="save-table" data-table="' + (id || '') + '">حفظ</button></div>';
    var layer = document.getElementById('sheet');
    layer.innerHTML = '<div class="sheet">' + html + '</div>';
    layer.hidden = false;
    setTimeout(function () {
      var el = document.getElementById('table-name');
      if (el) { el.focus(); try { el.select(); } catch (e) {} }
    }, 120);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!t) return;
    var a = t.getAttribute('data-action');
    var d = t.dataset || {};

    switch (a) {
      case 'open-table':
        Z.nav({ name: 'table', tableId: d.table });
        break;
      case 'toggle-table-edit':
        Z.ui.tableEdit = !Z.ui.tableEdit;
        Z.render();
        break;
      case 'add-table':
        tableSheet(null);
        break;
      case 'rename-table':
        tableSheet(d.table);
        break;
      case 'remove-table': {
        var rmt = Z.table(d.table);
        if (!rmt) break;
        if (rmt.orders.length) { Z.toast('اقفل حساب الترابيزة الأول'); break; }
        Z.state.tables = Z.state.tables.filter(function (x) { return x.id !== d.table; });
        Z.save();
        Z.render();
        Z.toast('اتمسحت');
        break;
      }
      case 'save-table': {
        var nm = ((document.getElementById('table-name') || {}).value || '').trim();
        if (d.table) {
          var ed = Z.table(d.table);
          if (ed) ed.name = (nm && nm !== ed.label) ? nm : null;
        } else {
          var label = 'ترابيزة ' + Z.num(Z.state.tables.length + 1);
          Z.state.tables.push({ id: 'tb' + Z.uid(), label: label, name: (nm && nm !== label) ? nm : null, orders: [] });
        }
        Z.save();
        Z.closeSheet();
        Z.render();
        Z.toast('اتحفظ');
        break;
      }
      case 'close-table': {
        var tb = Z.table(d.table);
        if (!tb || !tb.orders.length) break;
        var total = tot(tb);
        var bill = {
          id: Z.uid(),
          kind: 'table',
          roomId: null,
          roomName: tb.label,
          name: tb.name || null,
          startedAt: tb.orders[0].at || Date.now(),
          closedAt: Date.now(),
          minutes: 0,
          hours: 0,
          timeAmount: 0,
          orders: tb.orders.map(function (o) { return { name: o.name, price: o.price, qty: o.qty }; }),
          ordersAmount: total,
          subtotal: total,
          adjust: null,
          total: total,
          payment: null
        };
        Z.state.bills.push(bill);
        tb.orders = [];
        Z.save();
        Z.nav({ name: 'bill', billId: bill.id });
        break;
      }
      case 'del-table-order': {
        var dt = Z.table(d.table);
        if (dt) {
          dt.orders = dt.orders.filter(function (o) { return o.id !== d.order; });
          Z.save();
          Z.render();
        }
        break;
      }
      case 'open-menu-add-table':
        Z.ui.addMode = { kind: 'table', id: d.table };
        Z.ui.draft = {};
        Z.ui.filter = 'all';
        Z.ui.menuEdit = false;
        Z.nav({ name: 'menu' });
        break;
      case 'add-to-table': {
        var at = Z.table(d.table);
        var ai = Z.item(d.item);
        if (at && ai) {
          at.orders.push({ id: Z.uid(), itemId: ai.id, name: ai.name, price: ai.price, qty: 1, at: Date.now() });
          Z.save();
          Z.closeSheet();
          Z.toast('اتضاف على ' + (at.name || at.label));
          if (Z.ui.view.name === 'table') Z.render();
        }
        break;
      }
    }
  });
})();
