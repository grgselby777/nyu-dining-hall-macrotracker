/* Tray: a dining hall macro tracker.
   Everything is saved in this browser (localStorage). No server, no accounts. */
(function () {
  'use strict';

  var STORE_KEY = 'tray.v1';

  /* ---------- Data you can edit ---------- */

  // The halls. x and y place the pin on the sketch map (map is 340 wide, 300 tall).
  var HALLS = [
    { id: 'downstein', name: 'Downstein', x: 96, y: 170 },
    { id: 'cafe370', name: 'Cafe 370', x: 232, y: 226 },
    { id: 'palladium', name: 'Palladium', x: 120, y: 84 },
    { id: 'Jasper-Kane', name: 'Jasper Kane', x: 270, y: 200 }
  ];

  // name, calories, protein g, carbs g, fat g, iron mg  (typical serving, rough estimates:
  // replace with the real numbers from the menu or label when you can)
  var RAW = [
    ['Scrambled eggs (2)', 180, 12, 2, 14, 1.8],
    ['Oatmeal', 150, 5, 27, 3, 1.6],
    ['Greek yogurt, plain', 130, 17, 6, 4, 0.1],
    ['Regular yogurt, plain', 150, 8, 17, 8, 0.1],
    ['Grilled chicken breast', 190, 35, 0, 4, 1.0],
    ['Fried chicken tenders', 340, 22, 20, 19, 1.2],
    ['Brown rice', 215, 5, 45, 2, 0.8],
    ['White rice', 205, 4, 45, 0, 1.9],
    ['Lentil soup', 230, 16, 38, 2, 4.9],
    ['Cheese pizza slice', 300, 13, 34, 12, 1.9],
    ['Pepperoni pizza slice', 330, 14, 34, 15, 2.0],
    ['Bag of chips', 150, 2, 15, 10, 0.3],
    ['Apple', 95, 1, 25, 0, 0.2],
    ['Banana', 105, 1, 27, 0, 0.3],
    ['Fruit cup', 80, 1, 20, 0, 0.4],
    ['Spinach salad', 90, 4, 9, 5, 2.2],
    ['Chicken Caesar salad', 330, 28, 12, 20, 1.5],
    ['Beef burger', 450, 26, 30, 25, 3.0],
    ['Veggie burger', 320, 15, 38, 12, 3.0],
    ['French fries', 320, 4, 42, 15, 0.9],
    ['Grilled salmon', 233, 25, 0, 14, 0.4],
    ['Tofu stir fry', 280, 16, 20, 15, 3.6],
    ['Black beans', 115, 8, 20, 1, 1.8],
    ['Chickpea curry', 310, 12, 40, 11, 4.0],
    ['Steamed broccoli', 55, 4, 11, 1, 1.0],
    ['Mac and cheese', 380, 14, 45, 16, 1.6],
    ['Pasta with marinara', 330, 12, 62, 4, 3.0],
    ['Turkey sandwich', 350, 24, 38, 10, 2.4],
    ['Peanut butter toast', 270, 10, 24, 16, 1.2],
    ['Bagel with cream cheese', 380, 12, 58, 11, 3.0],
    ['Pancakes (3)', 340, 8, 56, 9, 2.7],
    ['Cereal with milk', 220, 8, 40, 3, 6.0],
    ['Hummus and pita', 300, 10, 40, 11, 2.6],
    ['Chocolate milk', 160, 8, 26, 3, 0.5],
    ['Granola bar', 130, 2, 20, 5, 0.8],
    ['Chocolate chip cookie', 200, 2, 28, 9, 0.9]
  ];

  var FOODS = RAW.map(function (r, i) {
    return { id: 'f' + i, name: r[0], cal: r[1], p: r[2], c: r[3], f: r[4], fe: r[5], custom: false };
  });

  var TITLES = { today: 'Today', add: 'Add food', map: 'Map', calender : 'Calendar', plan: 'Plan' };

  var BARS = [
    { key: 'cal', label: 'Calories', unit: 'kcal', dec: 0, color: 'var(--macro-cal)' },
    { key: 'p', label: 'Protein', unit: 'g', dec: 0, color: 'var(--macro-protein)' },
    { key: 'c', label: 'Carbs', unit: 'g', dec: 0, color: 'var(--macro-carbs)' },
    { key: 'f', label: 'Fat', unit: 'g', dec: 0, color: 'var(--macro-fat)' },
    { key: 'fe', label: 'Iron', unit: 'mg', dec: 1, color: 'var(--macro-iron)' }
  ];

  /* ---------- Saved state ---------- */

  function defaults() {
    return {
      hall: 'downstein',
      log: [],
      basket: { hall: null, items: [] },
      custom: [],
      nextId: 1,
      targets: { cal: 2200, p: 120, c: 250, f: 70, fe: 18 },
      plan: { swipes: 84, dollars: 310, days: 62, pace: 2 },
      remindH: 2
    };
  }

  function load() {
    var d = defaults();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          ['log', 'custom'].forEach(function (k) { if (Array.isArray(s[k])) d[k] = s[k]; });
          ['targets', 'plan'].forEach(function (k) {
            if (s[k] && typeof s[k] === 'object') d[k] = Object.assign(d[k], s[k]);
          });
          if (s.basket && typeof s.basket === 'object' && Array.isArray(s.basket.items)) {
            var basketHall = HALLS.some(function (h) { return h.id === s.basket.hall; }) ? s.basket.hall : null;
            if (basketHall) {
              d.basket = {
                hall: basketHall,
                items: s.basket.items.filter(function (item) { return item && typeof item.name === 'string'; })
              };
            }
          }
          if (typeof s.nextId === 'number') d.nextId = s.nextId;
          if (typeof s.remindH !== 'undefined') d.remindH = s.remindH;
          if (HALLS.some(function (h) { return h.id === s.hall; })) d.hall = s.hall;
        }
      }
    } catch (e) { /* storage blocked: the app still works for this visit */ }
    return d;
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }

  var S = load();

  // Screen state that does not need saving.
  var U = {
    tab: 'today',
    query: '',
    portion: 1,
    fits: false,
    sheet: null,
    mapHall: S.hall,
    customOpen: false,
    customName: '',
    undo: null,

    calendarMonth: new Date(),
    selectedDate: '',
  };

  /* ---------- Small helpers ---------- */

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function num(v, fallback) {
    var n = parseFloat(v);
    return isFinite(n) ? n : fallback;
  }

  function r1(n) { return Math.round(n * 10) / 10; }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); }

  function clock(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function dayLabel(ts) {
    return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function hallById(id) {
    for (var i = 0; i < HALLS.length; i++) if (HALLS[i].id === id) return HALLS[i];
    return HALLS[0];
  }

  function allFoods() { return FOODS.concat(S.custom); }

  function foodById(id) {
    var list = allFoods();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function starsText(n) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += i <= n ? '★' : '☆';
    return out;
  }

  function starPath(r) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.45;
      var a = (-90 + i * 36) * Math.PI / 180;
      pts.push((rad * Math.cos(a)).toFixed(2) + ',' + (rad * Math.sin(a)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }

  /* ---------- Numbers ---------- */

  function dateKey(date) {
  var month = date.getMonth() + 1;
  var day = date.getDate();
  return date.getFullYear() + '-' +
    (month < 10 ? '0' : '') + month + '-' +
    (day < 10 ? '0' : '') + day;
}

function dateFromKey(key) {
  var parts = key.split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function entriesOnDate(key) {
  return S.log.filter(function (entry) {
    return dateKey(new Date(entry.ts)) === key;
  });
}

var initialCalendarDate = new Date();
U.calendarMonth = new Date(
  initialCalendarDate.getFullYear(),
  initialCalendarDate.getMonth(),
  1
);
U.selectedDate = dateKey(initialCalendarDate);

 function todayEntries() {
  return entriesOnDate(dateKey(new Date()));
}

  function totals(entries) {
    var t = { cal: 0, p: 0, c: 0, f: 0, fe: 0 };
    entries.forEach(function (e) {
      t.cal += e.cal; t.p += e.p; t.c += e.c; t.f += e.f; t.fe += e.fe;
    });
    return t;
  }

  function target(key) { return Math.max(0, num(S.targets[key], 0)); }

  function planMath() {
    var swipes = Math.max(0, Math.floor(num(S.plan.swipes, 0)));
    var days = Math.max(1, Math.floor(num(S.plan.days, 1)));
    var dollars = Math.max(0, num(S.plan.dollars, 0));
    var pace = num(S.plan.pace, 2);
    var base = Math.floor(swipes / days);
    var extra = swipes - base * days;
    var big, note;
    if (base === 0) {
      big = swipes > 0 ? '1' : '0';
      note = swipes > 0 ? 'swipe on ' + extra + ' of ' + days + ' days' : 'swipes left';
    } else {
      big = String(base);
      note = extra > 0 ? 'per day, plus 1 more on ' + extra + ' of ' + days + ' days' : 'per day';
    }
    var wk = swipes * 7 / days;
    var lo = Math.floor(wk);
    var hi = Math.ceil(wk);
    var needed = pace * days;
    return {
      swipes: swipes, days: days, dollars: dollars, pace: pace,
      big: big, note: note,
      week: lo === hi ? String(lo) : lo + '–' + hi,
      dollarsDay: dollars / days,
      dollarsWeek: dollars / days * 7,
      needed: needed,
      onTrack: swipes >= needed,
      lasts: Math.floor(swipes / pace)
    };
  }

  function elapsedInfo() {
    var latest = 0;
    S.log.forEach(function (e) { if (e.ts > latest) latest = e.ts; });
    if (!latest) {
      return { big: '–', sub: 'Log a meal to start the timer.', due: false };
    }
    var mins = Math.max(0, Math.floor((Date.now() - latest) / 60000));
    var big;
    if (mins < 1) big = 'Just now';
    else if (mins < 60) big = mins + ' min';
    else big = Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm';
    var h = num(S.remindH, 0);
    var due = h > 0 && mins >= h * 60;
    var sub = due
      ? 'It has been ' + h + ' hours or more. Eat something.'
      : 'Last meal logged at ' + clock(latest);
    return { big: big, sub: sub, due: due };
  }

  /* ---------- Screens ---------- */
function macroBars(entries) {
  var t = totals(entries);

  return BARS.map(function (b) {
    var cur = t[b.key];
    var tgt = target(b.key);
    var pct = tgt > 0 ? Math.min(100, cur / tgt * 100) : 0;
    var over = tgt > 0 && cur > tgt;
    var curText = b.dec ? r1(cur) : Math.round(cur);

    return '<div class="bar"><div class="bar-top"><span>' + b.label + '</span>' +
      '<span class="num">' + curText + ' / ' + tgt + ' ' + b.unit + '</span></div>' +
      '<div class="rule' + (over ? ' over' : '') + '">' +
      '<i style="--bar-color:' + b.color + ';width:' + pct + '%"></i></div></div>';
  }).join('');
}

  function calendarRings(entries) {
    var t = totals(entries);
    var radii = [20, 16, 12, 8, 4];

    var circles = BARS.map(function (b, i) {
      var radius = radii[i];
      var circumference = 2 * Math.PI * radius;
      var goal = target(b.key);
      var percent = goal > 0 ? Math.min(t[b.key] / goal * 100, 100) : 0;
      var emptyPart = circumference * (1 - percent / 100);

      return '<circle class="calendar-ring-track" cx="22" cy="22" r="' + radius + '"/>' +
        '<circle class="calendar-ring-progress" cx="22" cy="22" r="' + radius +
        '" stroke="' + b.color +
        '" stroke-dasharray="' + circumference +
        '" stroke-dashoffset="' + emptyPart +
        '" transform="rotate(-90 22 22)"/>';
    }).join('');

    return '<svg class="calendar-rings" viewBox="0 0 44 44" aria-hidden="true">' +
      circles + '</svg>';
  }

  function renderToday() {
    var pm = planMath();
    var entries = todayEntries().slice().sort(function (a, b) { return b.ts - a.ts; });
    var bars = macroBars(entries);

    var meals = entries.length ? '<ul class="list">' + entries.map(mealRow).join('') + '</ul>'
      : '<p class="empty">Nothing logged yet today. Tap Add food, add your items, then log them as one meal.</p>';

    return '' +
      '<button class="strip" data-action="goto" data-tab="plan">' +
        '<span><span class="eyebrow">Meal plan</span>' +
        '<b>' + pm.pace + ' swipes a day · ' + (pm.onTrack ? 'On track' : 'Runs out early') + '</b></span>' +
        '<span class="go">' + money(pm.dollarsDay) + '/day ›</span>' +
      '</button>' +
      '<section class="ticket" id="el-card" aria-label="Time since you last ate">' +
        '<div class="ticket-main"><p class="eyebrow">Since you last ate</p>' +
        '<p class="big num" id="el-big">–</p><p class="ticket-sub" id="el-sub"></p></div>' +
        '<div class="ticket-side"><label for="remind-h">Remind after</label>' +
        '<div class="inl"><input id="remind-h" type="number" min="0" step="0.5" inputmode="decimal" value="' + esc(S.remindH) + '"><span>h</span></div></div>' +
      '</section>' +
      '<section class="card"><div class="bars">' + bars + '</div></section>' +
      '<div class="row"><h2>Today’s meals</h2><button class="link" data-action="goto" data-tab="add">+ Add food</button></div>' +
      meals;
  }

  function mealRow(e) {
    var hall = hallById(e.hall).name;
    var rating = e.rating > 0
      ? '<span class="stars-show" aria-label="' + e.rating + ' out of 5 stars">' + starsText(e.rating) + '</span>' : '';
    var review = e.review ? '<p class="review">' + esc(e.review) + '</p>' : '';
    var foods = Array.isArray(e.items) && e.items.length
      ? '<span class="meta">' + e.items.map(function (item) {
        return esc(item.name) + (item.mult !== 1 ? ' × ' + item.mult : '');
      }).join(', ') + '</span>' : '';
    return '<li class="meal"><div class="meal-main">' +
      '<span class="name">' + esc(e.name) + (e.mult !== 1 ? ' × ' + e.mult : '') + '</span>' +
      '<span class="meta">' + clock(e.ts) + ' · ' + esc(hall) + ' · ' + Math.round(e.cal) + ' cal · ' + r1(e.p) + 'g protein · ' + r1(e.fe) + 'mg iron</span>' +
      foods +
      rating + review + '</div>' +
      '<div class="acts">' +
        '<button class="small" data-action="rate" data-id="' + e.id + '">' + (e.rating > 0 || e.review ? 'Edit' : 'Rate') + '</button>' +
        '<button class="small" data-action="remove" data-id="' + e.id + '" aria-label="Remove ' + esc(e.name) + '">Remove</button>' +
      '</div></li>';
  }

  function renderAdd() {
    var chips = HALLS.map(function (h) {
      return '<button class="chip" data-action="hall" data-id="' + h.id + '" aria-pressed="' + (S.hall === h.id) + '">' + esc(h.name) + '</button>';
    }).join('');

    var portions = [0.5, 1, 1.5, 2].map(function (n) {
      return '<button data-action="portion" data-n="' + n + '" aria-pressed="' + (U.portion === n) + '">' + n + '×</button>';
    }).join('');

    var custom = '';
    if (U.customOpen) {
      custom = '<section class="card" id="custom-form"><h2>Your own food</h2>' +
        '<div style="height:12px"></div>' +
        '<label class="field" for="cf-name">Name</label>' +
        '<input id="cf-name" type="text" maxlength="60" value="' + esc(U.customName) + '" placeholder="e.g. Greek yogurt, vanilla">' +
        '<div style="height:10px"></div><div class="field-grid">' +
        numField('cf-cal', 'Calories') + numField('cf-p', 'Protein (g)') + numField('cf-c', 'Carbs (g)') +
        numField('cf-f', 'Fat (g)') + numField('cf-fe', 'Iron (mg)') +
        '</div><div style="height:12px"></div>' +
        '<div class="row"><button class="ghost" data-action="customcancel">Cancel</button>' +
        '<button class="primary" data-action="customsave">Save food</button></div></section>';
    }

    return '' +
      '<div><p class="eyebrow" style="margin-bottom:8px">Eating at</p><div class="chips" role="group" aria-label="Dining hall">' + chips + '</div></div>' +
      basketHTML() +
      '<div><label class="field" for="q">Search any food</label>' +
      '<input id="q" type="search" placeholder="Try “salmon” or “yogurt”" value="' + esc(U.query) + '" autocomplete="off"></div>' +
      '<div class="row"><div class="seg" role="group" aria-label="Portion" style="flex:1">' + portions + '</div></div>' +
      '<div class="row"><button class="small' + (U.fits ? ' on' : '') + '" data-action="fits" aria-pressed="' + U.fits + '">What fits today?</button>' +
      '<button class="link" data-action="customopen">+ Your own food</button></div>' +
      custom +
      '<div id="results">' + resultsHTML() + '</div>' +
      '<p class="note">Menus are not pulled in automatically yet, so every food is searchable at every hall. Numbers are rough estimates: replace them with the menu or label values when you have them.</p>';
  }

  function basketHTML() {
    if (!S.basket.items.length) return '';
    var t = totals(S.basket.items);
    var rows = S.basket.items.map(function (item, index) {
      return '<li class="food"><div class="food-main"><span class="name">' + esc(item.name) +
        (item.mult !== 1 ? ' × ' + item.mult : '') + '</span><span class="meta">' +
        Math.round(item.cal) + ' cal · ' + r1(item.p) + 'g protein</span></div>' +
        '<button class="small" data-action="basketremove" data-index="' + index +
        '" aria-label="Remove ' + esc(item.name) + ' from meal basket">Remove</button></li>';
    }).join('');
    var count = S.basket.items.length;
    return '<section class="card"><div class="row"><h2>Meal basket</h2>' +
      '<button class="link" data-action="basketclear">Clear</button></div>' +
      '<p class="note" style="margin:4px 0 10px">Eating at ' + esc(hallById(S.basket.hall).name) +
      ' · ' + count + (count === 1 ? ' food' : ' foods') + '</p>' +
      '<ul class="list">' + rows + '</ul>' +
      '<p class="note" style="margin-top:10px">Basket total: ' + Math.round(t.cal) + ' cal · ' +
      r1(t.p) + 'g protein · ' + r1(t.c) + 'g carbs · ' + r1(t.f) + 'g fat · ' +
      r1(t.fe) + 'mg iron</p>' +
      '<button class="primary" style="width:100%;margin-top:10px" data-action="basketlog">Log this meal</button></section>';
  }

  function numField(id, label) {
    return '<div><label class="field" for="' + id + '">' + label + '</label>' +
      '<input id="' + id + '" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></div>';
  }

  function foodScore(f, t) {
    var remP = Math.max(target('p') - t.p, 0);
    var remFe = Math.max(target('fe') - t.fe, 0);
    return Math.min(f.p * U.portion, remP) + Math.min(f.fe * U.portion, remFe) * 5;
  }

  function recentFoods() {
    var seen = {};
    var out = [];
    var log = S.log.slice().sort(function (a, b) { return b.ts - a.ts; });
    for (var i = 0; i < log.length && out.length < 4; i++) {
      var e = log[i];
      if (e.hall !== S.hall) continue;
      var names = Array.isArray(e.items) ? e.items.map(function (item) { return item.name; }) : [e.name];
      for (var j = 0; j < names.length && out.length < 4; j++) {
        if (seen[names[j]]) continue;
        seen[names[j]] = true;
        var match = allFoods().filter(function (f) { return f.name === names[j]; })[0];
        if (match) out.push(match);
      }
    }
    return out;
  }

  function foodRow(f, fit) {
    var m = U.portion;
    return '<li class="food"><div class="food-main">' +
      '<span class="name">' + esc(f.name) + '</span>' +
      (f.custom ? '<span class="tag">Yours</span>' : '') +
      (fit ? '<span class="tag fit">Fits your gaps</span>' : '') +
      '<span class="meta">' + Math.round(f.cal * m) + ' cal · ' + r1(f.p * m) + 'g protein · ' + r1(f.fe * m) + 'mg iron</span></div>' +
      (f.custom ? '<button class="small" data-action="delcustom" data-id="' + f.id + '" aria-label="Delete ' + esc(f.name) + '">Delete</button>' : '') +
      '<button class="add" data-action="add" data-id="' + f.id + '" aria-label="Add ' + esc(f.name) + '">Add</button></li>';
  }

  function resultsHTML() {
    var q = U.query.trim().toLowerCase();
    var t = totals(todayEntries());
    var list = allFoods();
    if (q) list = list.filter(function (f) { return f.name.toLowerCase().indexOf(q) !== -1; });

    if (U.fits) {
      list = list.slice().sort(function (a, b) { return foodScore(b, t) - foodScore(a, t); });
    } else {
      list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
    var fitIds = U.fits ? list.slice(0, 2).map(function (f) { return f.id; }) : [];
    var rows = function (arr) {
      return '<ul class="list">' + arr.map(function (f) { return foodRow(f, fitIds.indexOf(f.id) !== -1); }).join('') + '</ul>';
    };

    var out = '';
    if (q) {
      out += '<h3 class="sub">' + list.length + (list.length === 1 ? ' match' : ' matches') + '</h3>';
      out += list.length ? rows(list) : '<p class="empty">Nothing matches “' + esc(U.query.trim()) + '”.</p>';
      out += '<div style="height:10px"></div><button class="primary" style="width:100%" data-action="customopen">Add “' + esc(U.query.trim()) + '” as your own food</button>';
    } else if (U.fits) {
      out += '<h3 class="sub">Best fit for what is left today</h3>' + rows(list);
    } else {
      var recent = recentFoods();
      if (recent.length) out += '<h3 class="sub">Recent at ' + esc(hallById(S.hall).name) + '</h3>' + rows(recent);
      out += '<h3 class="sub">All foods</h3>' + rows(list);
    }
    return out;
  }

  function hallStats(id) {
    var es = S.log.filter(function (e) { return e.hall === id; })
      .sort(function (a, b) { return b.ts - a.ts; });
    var rated = es.filter(function (e) { return e.rating > 0; });
    var avg = rated.length ? rated.reduce(function (a, e) { return a + e.rating; }, 0) / rated.length : 0;
    return { n: es.length, avg: avg, entries: es };
  }

  function renderMap() {
    var blocks = '';
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 5; c++) {
        blocks += '<rect class="blk" x="' + (11 + c * 66) + '" y="' + (20 + r * 68) + '" width="54" height="56" rx="6"/>';
      }
    }
    var sp = starPath(14);
    var pins = HALLS.map(function (h) {
      var st = hallStats(h.id);
      var sel = U.mapHall === h.id;
      var mark = st.n > 0 ? '<path class="star-on" d="' + sp + '"/>' : '<circle class="dot-off" r="9"/>';
      return '<g class="pin' + (sel ? ' sel' : '') + '" transform="translate(' + h.x + ' ' + h.y + ')" role="button" tabindex="0" ' +
        'data-action="maphall" data-id="' + h.id + '" aria-label="' + esc(h.name) + ', ' + st.n + (st.n === 1 ? ' meal' : ' meals') + ' logged">' +
        '<circle r="28" fill="transparent"/><circle class="ring" r="21"/>' + mark +
        '<text class="pin-label" y="34">' + esc(h.name) + '</text>' +
        '<text class="pin-sub" y="47">' + st.n + (st.n === 1 ? ' meal' : ' meals') + '</text></g>';
    }).join('');

    var hall = hallById(U.mapHall);
    var st = hallStats(hall.id);
    var list = st.entries.length ? '<ul class="list">' + st.entries.map(function (e) {
      var rating = e.rating > 0
        ? '<span class="stars-show" aria-label="' + e.rating + ' out of 5 stars">' + starsText(e.rating) + '</span>' : '';
      return '<li class="meal"><div class="meal-main"><span class="name">' + esc(e.name) + '</span>' +
        '<span class="meta">' + dayLabel(e.ts) + ' · ' + clock(e.ts) + '</span>' + rating +
        (e.review ? '<p class="review">' + esc(e.review) + '</p>' : '') + '</div>' +
        '<div class="acts"><button class="small" data-action="rate" data-id="' + e.id + '">' + (e.rating > 0 || e.review ? 'Edit' : 'Rate') + '</button></div></li>';
    }).join('') + '</ul>' : '<p class="empty">No meals logged at ' + esc(hall.name) + ' yet. A star appears on the map after your first one.</p>';

    return '' +
      '<div class="map-wrap"><svg viewBox="0 0 340 300" role="group" aria-label="Sketch map of your dining halls">' + blocks + pins + '</svg></div>' +
      '<p class="note">A star marks every hall where you have logged a meal. This is a sketch, not a street map. Move the pins by editing x and y in HALLS in app.js.</p>' +
      '<div class="row"><h2>' + esc(hall.name) + '</h2><span class="num" style="font-size:13px;color:var(--muted)">' +
        st.n + (st.n === 1 ? ' meal' : ' meals') + (st.avg ? ' · avg ' + r1(st.avg) + ' ★' : '') + '</span></div>' + list;
  }

  function planResultsHTML() {
    var pm = planMath();
    var paces = [1, 2, 3].map(function (n) {
      return '<button data-action="pace" data-n="' + n + '" aria-pressed="' + (pm.pace === n) + '">' + n + ' / day</button>';
    }).join('');
    var verdict = pm.onTrack
      ? '<div class="verdict ok">At ' + pm.pace + ' a day, your swipes cover all ' + pm.days + ' days with ' + (pm.swipes - pm.needed) + ' to spare.</div>'
      : '<div class="verdict warn">At ' + pm.pace + ' a day, you run out after ' + pm.lasts + ' days. That is ' + (pm.days - pm.lasts) + ' days early and ' + (pm.needed - pm.swipes) + ' swipes short.</div>';
    return '<div class="pair">' +
      '<div class="stat"><div class="n">Swipes to use</div><div class="v">' + pm.big + '</div><div class="n">' + esc(pm.note) + '</div><div class="n" style="margin-top:6px;font-weight:700;color:var(--ink)">' + pm.week + ' per week</div></div>' +
      '<div class="stat"><div class="n">Dining Dollars</div><div class="v">' + money(pm.dollarsDay) + '</div><div class="n">per day</div><div class="n" style="margin-top:6px;font-weight:700;color:var(--ink)">' + money(pm.dollarsWeek) + ' per week</div></div></div>' +
      '<div style="height:14px"></div><h2>Check your pace</h2><p class="note" style="margin:4px 0 10px">How many swipes do you actually use per day?</p>' +
      '<div class="seg" role="group" aria-label="Swipes per day">' + paces + '</div>' + verdict;
  }

  function stepLine(key, label, hint, step, min, inputmode, stepAttr) {
    return '<div class="line"><div><div class="name">' + label + '</div><div class="hint">' + hint + '</div></div>' +
      '<div class="stepper"><button class="small" data-action="bump" data-key="' + key + '" data-step="' + (-step) + '" data-min="' + min + '" aria-label="Decrease ' + label + '">−</button>' +
      '<input id="pl-' + key + '" type="number" min="' + min + '" step="' + stepAttr + '" inputmode="' + inputmode + '" value="' + esc(S.plan[key]) + '" aria-label="' + label + '">' +
      '<button class="small" data-action="bump" data-key="' + key + '" data-step="' + step + '" data-min="' + min + '" aria-label="Increase ' + label + '">+</button></div></div>';
  }

  function targetLine(key, label) {
    return '<div><label class="field" for="tg-' + key + '">' + label + '</label>' +
      '<input id="tg-' + key + '" type="number" min="0" step="any" inputmode="decimal" value="' + esc(S.targets[key]) + '"></div>';
  }

  function renderPlan() {
    return '' +
      '<section class="card"><h2>Swipes and Dining Dollars</h2><div style="height:6px"></div>' +
      stepLine('swipes', 'Swipes left', 'Whole numbers', 1, 0, 'numeric', '1') +
      stepLine('dollars', 'Dining Dollars', 'Dollars and cents', 5, 0, 'decimal', '0.01') +
      stepLine('days', 'Days left', 'Until the semester ends', 1, 1, 'numeric', '1') +
      '</section>' +
      '<section class="card" id="plan-results">' + planResultsHTML() + '</section>' +
      '<section class="card"><h2>Daily targets</h2><p class="note" style="margin:4px 0 12px">Set your own. Needs differ by person, so ask a doctor or dietitian about iron and calories.</p>' +
      '<div class="field-grid">' + targetLine('cal', 'Calories') + targetLine('p', 'Protein (g)') + targetLine('c', 'Carbs (g)') + targetLine('f', 'Fat (g)') + targetLine('fe', 'Iron (mg)') + '</div></section>' +
      '<p class="note">The balances shown are sample numbers. Enter your own, and Tray only does the math.</p>';
  }


  function renderCalendar() {
  var year = U.calendarMonth.getFullYear();
  var month = U.calendarMonth.getMonth();
  var firstDay = new Date(year, month, 1);
  var daysInMonth = new Date(year, month + 1, 0).getDate();

  var weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(function (label) {
    return '<span class="calendar-weekday">' + label + '</span>';
  }).join('');

  var cells = '';

  for (var blank = 0; blank < firstDay.getDay(); blank++) {
    cells += '<span class="calendar-blank" aria-hidden="true"></span>';
  }

  for (var day = 1; day <= daysInMonth; day++) {
    var date = new Date(year, month, day);
    var key = dateKey(date);
    var entries = entriesOnDate(key);
    var rings = calendarRings(entries);
    var selected = key === U.selectedDate ? ' selected' : '';
    var label = date.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });

    cells += '<button type="button" class="calendar-day' + selected +
      '" data-action="select-day" data-date="' + key +
      '" aria-label="' + esc(label) + ', ' + entries.length + ' meals">' +
      '<span>' + day + '</span>' +
      rings + '</button>';
  }

  var monthTitle = firstDay.toLocaleDateString([], {
    month: 'long',
    year: 'numeric'
  });

  var selectedDate = dateFromKey(U.selectedDate);
  var selectedEntries = entriesOnDate(U.selectedDate)
    .slice()
    .sort(function (a, b) { return b.ts - a.ts; });

  var meals = selectedEntries.length
    ? '<ul class="list">' + selectedEntries.map(mealRow).join('') + '</ul>'
    : '<p class="empty">No meals logged for this day.</p>';

  var legend = BARS.map(function (b) {
  return '<span class="calendar-legend-item"><i style="background:' +
    b.color + '"></i>' + b.label + '</span>';
  }).join('');

  return '<section class="card">' +
    '<div class="row">' +
      '<button class="small" data-action="calendar-prev" aria-label="Previous month">‹</button>' +
      '<h2>' + esc(monthTitle) + '</h2>' +
      '<button class="small" data-action="calendar-next" aria-label="Next month">›</button>' +
    '</div>' +
    '<div class="calendar-grid">' + weekdays + cells + '</div>' +
    '<p class="note">Rings go from outside to inside:</p>' +
    '<div class="calendar-legend">' + legend + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<h2>' + esc(selectedDate.toLocaleDateString([], {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })) + '</h2>' +
      '<div style="height:12px"></div>' +
      '<div class="bars">' + macroBars(selectedEntries) + '</div>' +
    '</section>' +
    '<div class="row"><h2>Meals</h2><span class="num">' +
      selectedEntries.length + '</span></div>' +
    meals;
}
  /* ---------- Painting ---------- */


  function render() {
    $('screen-title').textContent = TITLES[U.tab];
    $('today-label').textContent = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    var screens = { today: renderToday, 
      add: renderAdd, 
      map: renderMap, 
      calender: renderCalendar,
      plan: renderPlan};
    $('screen').innerHTML = screens[U.tab]();
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute('data-tab') === U.tab) tabs[i].setAttribute('aria-current', 'page');
      else tabs[i].removeAttribute('aria-current');
    }
    paintElapsed();
    paintSheet(false);
  }

  function paintElapsed() {
    var card = $('el-card');
    if (!card) return;
    var info = elapsedInfo();
    $('el-big').textContent = info.big;
    $('el-sub').textContent = info.sub;
    if (info.due) card.classList.add('due'); else card.classList.remove('due');
  }

  function paintPlanResults() {
    var box = $('plan-results');
    if (box) box.innerHTML = planResultsHTML();
  }

  function paintResults() {
    var box = $('results');
    if (box) box.innerHTML = resultsHTML();
  }

  function paintSheet(focus) {
    var root = $('sheet-root');
    if (!U.sheet) { root.innerHTML = ''; return; }
    var e = null;
    for (var i = 0; i < S.log.length; i++) if (S.log[i].id === U.sheet.id) e = S.log[i];
    if (!e) { U.sheet = null; root.innerHTML = ''; return; }
    var stars = '';
    for (var n = 1; n <= 5; n++) {
      stars += '<button class="star' + (U.sheet.rating >= n ? ' on' : '') + '" data-action="star" data-n="' + n + '" aria-pressed="' + (U.sheet.rating >= n) + '" aria-label="' + n + (n === 1 ? ' star' : ' stars') + '">★</button>';
    }
    root.innerHTML = '<div class="scrim" data-action="sheetclose"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1">' +
      '<div><h2 id="sheet-title">' + esc(e.name) + '</h2><span class="meta">' + esc(hallById(e.hall).name) + ' · ' + dayLabel(e.ts) + '</span></div>' +
      '<div class="stars" role="group" aria-label="Rating">' + stars + '</div>' +
      '<div><label class="field" for="rv">Review (optional)</label>' +
      '<textarea id="rv" rows="3" maxlength="300" placeholder="How was it? Would you get it again?">' + esc(U.sheet.review) + '</textarea></div>' +
      '<div class="row"><button class="ghost" data-action="sheetclose">Cancel</button><button class="primary" data-action="sheetsave">Save</button></div></div>';
    if (focus) root.querySelector('.sheet').focus();
  }

  var toastTimer = null;
  function toast(msg, undoFn) {
    var el = $('toast');
    U.undo = undoFn || null;
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (undoFn ? '<button data-action="undo">Undo</button>' : '');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, undoFn ? 5000 : 2000);
  }

  /* ---------- Actions ---------- */

  function addFood(id) {
    var f = foodById(id);
    if (!f) return;
    var m = U.portion;
    if (!S.basket.items.length) S.basket.hall = S.hall;
    S.basket.items.push({
      name: f.name, mult: m,
      cal: f.cal * m, p: f.p * m, c: f.c * m, f: f.f * m, fe: f.fe * m
    });
    save();
    render();
    toast('Added ' + f.name + (m !== 1 ? ' × ' + m : '') + ' to meal basket');
  }

  function logBasket() {
    if (!S.basket.items.length) return;
    var items = S.basket.items;
    var t = totals(items);
    var hall = S.basket.hall;
    var count = items.length;
    S.log.push({
      id: S.nextId++, ts: Date.now(), hall: hall,
      name: count === 1 ? items[0].name : 'Meal · ' + count + ' foods',
      items: items.slice(), mult: 1,
      cal: t.cal, p: t.p, c: t.c, f: t.f, fe: t.fe, rating: 0, review: ''
    });
    S.basket = { hall: null, items: [] };
    save();
    render();
    toast('Logged 1 meal with ' + count + (count === 1 ? ' food' : ' foods'));
  }

  function removeEntry(id) {
    for (var i = 0; i < S.log.length; i++) {
      if (S.log[i].id === id) {
        var gone = S.log.splice(i, 1)[0];
        save();
        render();
        toast('Removed ' + gone.name, function () {
          S.log.push(gone);
          S.log.sort(function (a, b) { return a.ts - b.ts; });
          save();
          render();
        });
        return;
      }
    }
  }

  function findEntry(id) {
    for (var i = 0; i < S.log.length; i++) if (S.log[i].id === id) return S.log[i];
    return null;
  }

  function handleAction(el) {
    var a = el.getAttribute('data-action');
    var id = el.getAttribute('data-id')
    var date = el.getAttribute('data-date');
    var n = num(el.getAttribute('data-n'), 0);
    switch (a) {
      case 'select-day':
  U.selectedDate = date;
  render();
  break;
case 'calendar-prev':
  U.calendarMonth = new Date(
    U.calendarMonth.getFullYear(),
    U.calendarMonth.getMonth() - 1,
    1
  );
  U.selectedDate = dateKey(U.calendarMonth);
  render();
  break;
case 'calendar-next':
  U.calendarMonth = new Date(
    U.calendarMonth.getFullYear(),
    U.calendarMonth.getMonth() + 1,
    1
  );
  U.selectedDate = dateKey(U.calendarMonth);
  render();
  break;
      case 'goto':
        U.tab = el.getAttribute('data-tab');
        if (U.tab === 'map') U.mapHall = S.hall;
        render();
        $('screen').scrollTop = 0;
        break;
      case 'hall':
        if (S.basket.items.length && id !== S.basket.hall) {
          toast('Log or clear your meal basket before switching halls');
          break;
        }
        S.hall = id; save(); render(); break;
      case 'portion':
        U.portion = n; render(); break;
      case 'fits':
        U.fits = !U.fits; render(); break;
      case 'add':
        addFood(id); break;
      case 'basketlog':
        logBasket(); break;
      case 'basketclear':
        S.basket = { hall: null, items: [] };
        save(); render(); toast('Cleared meal basket');
        break;
      case 'basketremove':
        var index = num(el.getAttribute('data-index'), -1);
        if (index >= 0 && index < S.basket.items.length) {
          var removedFood = S.basket.items.splice(index, 1)[0];
          if (!S.basket.items.length) S.basket.hall = null;
          save(); render(); toast('Removed ' + removedFood.name + ' from meal basket');
        }
        break;
      case 'remove':
        removeEntry(num(id, -1)); break;
      case 'undo':
        if (U.undo) { var fn = U.undo; U.undo = null; fn(); $('toast').classList.remove('show'); }
        break;
      case 'rate':
        var e = findEntry(num(id, -1));
        if (e) { U.sheet = { id: e.id, rating: e.rating || 0, review: e.review || '' }; paintSheet(true); }
        break;
      case 'star':
        if (U.sheet) {
          U.sheet.rating = n;
          var stars = document.querySelectorAll('.star');
          for (var i = 0; i < stars.length; i++) {
            var on = i + 1 <= n;
            stars[i].classList.toggle('on', on);
            stars[i].setAttribute('aria-pressed', String(on));
          }
        }
        break;
      case 'sheetsave':
        if (U.sheet) {
          var entry = findEntry(U.sheet.id);
          if (entry) {
            entry.rating = U.sheet.rating;
            entry.review = U.sheet.review.trim();
            save();
          }
          U.sheet = null;
          render();
          toast('Saved your rating');
        }
        break;
      case 'sheetclose':
        U.sheet = null; paintSheet(false); break;
      case 'maphall':
        U.mapHall = id; render(); break;
      case 'customopen':
        U.customName = U.query.trim();
        U.customOpen = true;
        render();
        var nf = $('cf-name');
        if (nf) nf.focus();
        break;
      case 'customcancel':
        U.customOpen = false; render(); break;
      case 'customsave':
        saveCustom(); break;
      case 'delcustom':
        S.custom = S.custom.filter(function (f) { return f.id !== id; });
        save(); render(); toast('Deleted your food');
        break;
      case 'pace':
        S.plan.pace = n; save(); render(); break;
      case 'bump':
        var key = el.getAttribute('data-key');
        var step = num(el.getAttribute('data-step'), 0);
        var min = num(el.getAttribute('data-min'), 0);
        S.plan[key] = Math.round(Math.max(min, num(S.plan[key], 0) + step) * 100) / 100;
        save(); render();
        break;
    }
  }

  function saveCustom() {
    var name = ($('cf-name').value || '').trim();
    if (!name) { toast('Give the food a name first'); return; }
    var g = function (id) { return Math.max(0, num($(id).value, 0)); };
    S.custom.push({
      id: 'u' + Date.now(), name: name,
      cal: g('cf-cal'), p: g('cf-p'), c: g('cf-c'), f: g('cf-f'), fe: g('cf-fe'), custom: true
    });
    U.customOpen = false;
    U.query = name;
    save();
    render();
    toast('Saved. Tap Add to log it.');
  }

  /* ---------- Events ---------- */

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (el) handleAction(el);
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && U.sheet) { U.sheet = null; paintSheet(false); return; }
    if (ev.key === 'Enter' || ev.key === ' ') {
      var t = ev.target;
      if (t && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName !== 'BUTTON') {
        ev.preventDefault();
        handleAction(t);
      }
    }
  });

  document.addEventListener('input', function (ev) {
    var t = ev.target;
    var id = t.id || '';
    if (id === 'q') { U.query = t.value; paintResults(); return; }
    if (id === 'rv') { if (U.sheet) U.sheet.review = t.value; return; }
    if (id === 'remind-h') { S.remindH = t.value; save(); paintElapsed(); return; }
    if (id.indexOf('pl-') === 0) { S.plan[id.slice(3)] = t.value; save(); paintPlanResults(); return; }
    if (id.indexOf('tg-') === 0) { S.targets[id.slice(3)] = t.value; save(); }
  });

  // Keep the "since you last ate" clock fresh.
  setInterval(paintElapsed, 30000);

  render();
})();
