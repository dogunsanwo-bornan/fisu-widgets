/*!
 * WUG2027 – Competition Schedule grid widget
 * Replicates the AOSHI WRS grid at https://test-wrs.changchun2027.com.cn/schedule/total
 *
 * Usage:
 *   <div class="wug2027-schedule"
 *        data-lang="ENG"                                         (ENG | CHI)
 *        data-api="https://test-infoapi.changchun2027.com.cn"    (optional)
 *        data-site="https://test-wrs.changchun2027.com.cn"       (optional)
 *        data-target="_blank"></div>                             (optional: _self | _blank)
 *   <script src="wug2027-schedule-widget.js" defer></script>
 *
 * Data is read live from the same public API the results site uses, so the grid
 * stays in sync with the official site. Styles are isolated in a Shadow DOM,
 * so the host page's CSS does not affect the widget (and vice versa).
 */
(function () {
  'use strict';

  var DEFAULTS = {
    api: 'https://test-infoapi.changchun2027.com.cn',
    site: 'https://test-wrs.changchun2027.com.cn',
    lang: 'ENG',
    target: '_blank',
    opening: '2027-01-15',
    closing: '2027-01-25'
  };

  var I18N = {
    ENG: {
      countTips: 'Number of gold medals per day (awarded / scheduled)',
      medal: 'Medal Day', flag: 'Competition Day',
      opening: 'Opening Ceremony', closing: 'Closing Ceremony',
      ceremonies: 'Ceremonies', noData: 'No data', error: 'Schedule could not be loaded.'
    },
    CHI: {
      countTips: '每日金牌数（已产生 / 计划）',
      medal: '决赛日', flag: '比赛日',
      opening: '开幕式', closing: '闭幕式',
      ceremonies: '开/闭幕式', noData: '暂无数据', error: '赛程加载失败。'
    }
  };

  var CSS = [
    ':host{all:initial;display:block;font-family:D-DINCondensed,"DIN Condensed","Roboto Condensed",-apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,"Segoe UI",Arial,"PingFang SC","Microsoft Yahei",sans-serif;',
    '--brand:#00469A;--brand-1:#f0f3ff;--brand-2:#e7edff;--t2:#909399;--t3:#606266;--t4:#303133;--border:#f2f6fc;--white:#fff}',
    '*{box-sizing:border-box}',
    '.card{background:#fff;border-radius:20px;box-shadow:0 0 10px rgba(54,54,54,.09);padding:10px 10px 30px;position:relative}',
    '.root{position:relative}',
    '.scroll{overflow-x:auto;overflow-y:hidden;scrollbar-width:none}',
    '.scroll::-webkit-scrollbar{display:none}',
    'table{width:100%;border-collapse:collapse;font-size:12px}',
    'th{background:#fff;height:65px;border-bottom:1px solid var(--border);font-weight:400}',
    'td{height:60px;background:#fff;text-align:center;border-bottom:1px solid var(--border);transition:background .2s}',
    'td:first-child,th:first-child{min-width:300px;position:sticky;left:0;z-index:5;font-weight:600;color:var(--t4);font-size:16px;text-align:left}',
    '.date{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;cursor:pointer;text-decoration:none}',
    '.day{width:50px;height:50px;margin:0 0 5px;text-align:center;color:var(--t3)}',
    '.num{padding-top:5px;font-size:16px;font-weight:600;line-height:20px}',
    '.week{font-size:12px;line-height:18px}',
    '.count td{font-size:16px;color:var(--t4)}',
    '.disc{display:flex;align-items:center;padding-left:20px;text-decoration:none;color:inherit}',
    '.disc img{width:40px;height:40px;flex-shrink:0;object-fit:contain}',
    '.disc span{font-size:16px;padding-left:15px}',
    'a.disc:hover span{color:var(--brand)}',
    '.cell{display:inline-flex;align-items:center;justify-content:center;height:32px}',
    '.cell img{height:32px;width:auto}',
    '.cell a{display:inline-flex}',
    '.mascot{width:41px!important;height:41px!important}',
    'tr.hl td:not(:first-child),td.hl{background:var(--brand-1)!important}',
    'tr.hl td.hl{background:var(--brand-2)!important}',
    '.legend{display:flex;flex-wrap:wrap;gap:8px 16px;padding:20px 0 10px 20px;font-size:12px;color:var(--t4)}',
    '.legend div{display:flex;align-items:center;white-space:nowrap}',
    '.legend img{height:28px;margin-right:5px}',
    '.legend img.m{width:32px;object-fit:contain}',
    '.fade{position:absolute;top:-10px;bottom:-10px;right:-10px;width:20px;background:linear-gradient(to right,rgba(255,255,255,0),#b7d4f7);border-radius:0 20px 20px 0;pointer-events:none;z-index:10;transition:opacity .25s}',
    '.pop{position:fixed;z-index:9999;min-width:200px;max-width:calc(100vw - 20px);transform:translate(-50%,10px)}',
    '.pop-in{overflow-y:auto;max-height:300px;background:#fff;padding:10px;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,.15)}',
    '.pop-h{display:flex;align-items:center;border-bottom:1px solid var(--brand);padding-bottom:8px;margin-bottom:8px}',
    '.pop-h img{width:38px;height:38px;object-fit:contain}',
    '.pop-h div{padding-left:10px}',
    '.pop-d{font-weight:600;font-size:16px;color:var(--t4)}',
    '.pop-s{font-size:12px;color:var(--t2)}',
    '.pop ul{list-style:none;margin:0;padding:0}',
    '.pop li{display:flex;align-items:center;min-height:22px;margin:5px 0;padding-left:5px;font-size:12px;color:var(--t4)}',
    '.pop li img{width:8px;height:8px;margin:4px;flex-shrink:0}',
    '.pop li span{padding-left:10px}',
    '.msg{padding:40px;text-align:center;color:var(--t2);font-size:14px}',
    '@media (max-width:960px){',
    ' table{font-size:10px}',
    ' th{height:40px;min-width:40px}td{height:48px}',
    ' td:first-child,th:first-child{min-width:150px;font-size:14px}',
    ' .disc{padding-left:0}.disc img{width:30px;height:30px}.disc span{padding-left:8px;font-size:14px}',
    ' .day{width:35px;height:35px;margin:0 0 2px}.num{padding-top:2px;font-size:14px;line-height:16px}',
    ' .count td{font-size:14px}.cell,.cell img{height:28px}.legend{padding:10px 0}',
    '}'
  ].join('');

  var WEEK_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WEEK_ZH = ['日', '一', '二', '三', '四', '五', '六'];
  var MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function parts(d) { var p = d.split('-'); return { y: +p[0], m: +p[1], d: +p[2], wd: new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay() }; }
  function getJSON(url) {
    return fetch(url, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function Widget(host) {
    var ds = host.dataset;
    this.cfg = {
      api: (ds.api || DEFAULTS.api).replace(/\/$/, ''),
      site: (ds.site || DEFAULTS.site).replace(/\/$/, ''),
      lang: (ds.lang || DEFAULTS.lang).toUpperCase() === 'CHI' ? 'CHI' : 'ENG',
      target: ds.target || DEFAULTS.target,
      opening: ds.opening || DEFAULTS.opening,
      closing: ds.closing || DEFAULTS.closing
    };
    this.t = I18N[this.cfg.lang];
    this.root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    this.root.innerHTML = '<style>' + CSS + '</style><div class="card"><div class="msg">…</div></div>';
    this.card = this.root.querySelector('.card');
    this.load();
  }

  Widget.prototype.img = function (path) { return this.cfg.site + path; };
  Widget.prototype.link = function (path, q) {
    var qs = Object.keys(q || {}).filter(function (k) { return q[k] != null; })
      .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&');
    return this.cfg.site + path + (qs ? '?' + qs : '');
  };
  Widget.prototype.a = function (href, inner, cls) {
    var rel = this.cfg.target === '_blank' ? ' rel="noopener"' : '';
    return '<a href="' + esc(href) + '" target="' + esc(this.cfg.target) + '"' + rel + (cls ? ' class="' + cls + '"' : '') + '>' + inner + '</a>';
  };

  Widget.prototype.load = function () {
    var self = this, api = this.cfg.api + '/api/crs/';
    Promise.all([
      getJSON(api + 'commonCode/discipline'),
      getJSON(api + 'scheduleDate/getDays'),
      getJSON(api + 'scheduleDate')
    ]).then(function (r) {
      var disciplines = (r[0].Result && r[0].Result.Items) || [];
      var dates = r[1].Result || [];
      var schedule = ((r[2].Result && r[2].Result.Items) || []).filter(function (x) { return x.IsOfficial; });
      self.build(disciplines, dates, schedule);
    }).catch(function (e) {
      console.error('[wug2027-schedule]', e);
      self.card.innerHTML = '<div class="msg">' + esc(self.t.error) + '</div>';
    });
  };

  Widget.prototype.build = function (disciplines, dates, schedule) {
    var self = this, cfg = this.cfg, t = this.t, L = cfg.lang;
    if (!dates.length) { this.card.innerHTML = '<div class="msg">' + esc(t.noData) + '</div>'; return; }

    // Rows: Ceremonies + every discipline (same order the API returns)
    var ceremonyDates = {}; ceremonyDates[cfg.opening] = 'OPENING'; ceremonyDates[cfg.closing] = 'CLOSING';
    var rows = [{ code: 'GEN', name: t.ceremonies, Date: ceremonyDates }];
    var byCode = {};
    disciplines.forEach(function (d) {
      var row = { code: d.Id, name: d[L + '_Description'], Date: {} };
      rows.push(row); byCode[d.Id] = row;
    });

    // Per-day medal totals
    var perDay = {}; dates.forEach(function (d) { perDay[d] = { f: 0, done: 0 }; });
    schedule.forEach(function (s) {
      var row = byCode[s.Discipline]; if (!row) return;
      var d = s.Date.substring(0, 10);
      if (perDay[d]) { perDay[d].f += s.FinalCount || 0; perDay[d].done += s.FinishedFinalCount || 0; }
      row.Date[d] = s;
    });
    var totF = 0, totDone = 0;
    Object.keys(perDay).forEach(function (k) { totF += perDay[k].f; totDone += perDay[k].done; });
    this.rows = rows;

    var h = '<div class="root"><div class="scroll"><table><thead><tr><th></th>';
    dates.forEach(function (d) {
      var p = parts(d);
      var wk = L === 'CHI' ? WEEK_ZH[p.wd] : WEEK_EN[p.wd];
      h += '<th data-col="' + d + '">' + self.a(self.link('/schedule/daily', { date: d }),
        '<div class="day"><div class="num">' + p.d + '</div><div class="week">' + wk + '</div></div>', 'date') + '</th>';
    });
    h += '<th><div style="display:flex;justify-content:center"><img src="' + self.img('/image/logo_color.png') + '" alt="" style="width:40px;height:40px;object-fit:contain"></div></th></tr></thead><tbody>';

    h += '<tr class="count"><td><div class="disc">' + esc(t.countTips) + '</div></td>';
    dates.forEach(function (d) { h += '<td>' + perDay[d].done + ' / ' + perDay[d].f + '</td>'; });
    h += '<td>' + totDone + ' / ' + totF + '</td></tr>';

    rows.forEach(function (row, i) {
      var icon = '<img src="' + self.img('/image/discipline/' + row.code + '.png') + '" alt="" onerror="this.onerror=null;this.src=\'' + self.img('/image/logo_color.png') + '\'"><span>' + esc(row.name) + '</span>';
      h += '<tr data-row="' + i + '"><td>' + (row.code === 'GEN' ? '<div class="disc">' + icon + '</div>'
        : self.a(self.link('/discipline/' + row.code), icon, 'disc')) + '</td>';
      dates.forEach(function (d) {
        var v = row.Date[d], inner = '';
        if (v === 'OPENING') inner = '<img class="mascot" src="' + self.img('/image/mascot_bing.png') + '" title="' + esc(t.opening) + '" alt="' + esc(t.opening) + '">';
        else if (v === 'CLOSING') inner = '<img class="mascot" src="' + self.img('/image/mascot_xue.png') + '" title="' + esc(t.closing) + '" alt="' + esc(t.closing) + '">';
        else if (v && v.FinalCount > 0) inner = self.a(self.link('/discipline/' + row.code, { date: d }), '<img src="' + self.img('/image/svg/schedule_medal.svg') + '" alt="' + esc(t.medal) + '">');
        else if (v) inner = self.a(self.link('/discipline/' + row.code, { date: d }), '<img src="' + self.img('/image/svg/schedule_flag.svg') + '" alt="' + esc(t.flag) + '">');
        h += '<td data-col="' + d + '">' + (inner ? '<div class="cell" data-r="' + i + '" data-d="' + d + '">' + inner + '</div>' : '') + '</td>';
      });
      h += '<td></td></tr>';
    });
    h += '</tbody></table></div>';

    h += '<div class="legend">' +
      '<div><img src="' + self.img('/image/svg/schedule_medal.svg') + '" alt="">' + esc(t.medal) + '</div>' +
      '<div><img src="' + self.img('/image/svg/schedule_flag.svg') + '" alt="">' + esc(t.flag) + '</div>' +
      '<div><img class="m" src="' + self.img('/image/mascot_bing.png') + '" alt="">' + esc(t.opening) + '</div>' +
      '<div><img class="m" src="' + self.img('/image/mascot_xue.png') + '" alt="">' + esc(t.closing) + '</div>' +
      '</div><div class="fade"></div></div><div class="pop" hidden></div>';

    this.card.innerHTML = h;
    this.bind();
  };

  Widget.prototype.bind = function () {
    var self = this, card = this.card;
    var scroll = card.querySelector('.scroll'), fade = card.querySelector('.fade'), pop = card.querySelector('.pop');
    var timer = null;

    function updateFade() { fade.style.opacity = scroll.scrollLeft + scroll.clientWidth < scroll.scrollWidth - 1 ? '1' : '0'; }
    scroll.addEventListener('scroll', updateFade);
    window.addEventListener('resize', updateFade);
    updateFade();

    function clearHl() {
      card.querySelectorAll('.hl').forEach(function (el) { el.classList.remove('hl'); });
    }
    function hide() { timer = setTimeout(function () { clearHl(); pop.hidden = true; }, 100); }

    card.querySelectorAll('.cell').forEach(function (cell) {
      cell.addEventListener('mouseenter', function () {
        clearTimeout(timer); clearHl();
        var r = +cell.dataset.r, d = cell.dataset.d, row = self.rows[r];
        card.querySelector('tr[data-row="' + r + '"]').classList.add('hl');
        card.querySelectorAll('[data-col="' + d + '"]').forEach(function (el) { el.classList.add('hl'); });
        var v = row.Date[d];
        if (!v || typeof v !== 'object' || !(v.FinalCount > 0)) { pop.hidden = true; return; }
        var p = parts(d);
        var dateTxt = self.cfg.lang === 'CHI' ? p.m + '月' + p.d + '日' : (p.d < 10 ? '0' : '') + p.d + ' ' + MONTH_EN[p.m - 1];
        var items = (v.Events || []).map(function (e) {
          return '<li><img src="' + self.img('/image/gold.png') + '" alt=""><span>' + esc(e[self.cfg.lang + '_EventName']) + '</span></li>';
        }).join('');
        pop.innerHTML = '<div class="pop-in"><div class="pop-h"><img src="' + self.img('/image/discipline/' + row.code + '.png') + '" alt=""><div><div class="pop-d">' +
          esc(dateTxt) + '</div><div class="pop-s">' + esc(row.name) + '</div></div></div><ul>' + items + '</ul></div>';
        var b = cell.getBoundingClientRect();
        pop.style.left = (b.left + b.width / 2) + 'px'; pop.style.top = (b.top + b.height) + 'px';
        pop.hidden = false;
        var pb = pop.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height;
        if (pb.right > window.innerWidth - 10) x = window.innerWidth - pb.width / 2 - 10;
        if (pb.left < 10) x = pb.width / 2 + 10;
        if (pb.bottom > window.innerHeight - 10) y = b.top - pb.height - 20;
        pop.style.left = x + 'px'; pop.style.top = y + 'px';
      });
      cell.addEventListener('mouseleave', hide);
    });
    pop.addEventListener('mouseenter', function () { clearTimeout(timer); });
    pop.addEventListener('mouseleave', hide);
    scroll.addEventListener('scroll', function () { pop.hidden = true; });
    window.addEventListener('scroll', function () { pop.hidden = true; }, { passive: true });
  };

  function init() {
    document.querySelectorAll('.wug2027-schedule:not([data-ready])').forEach(function (el) {
      el.setAttribute('data-ready', '1');
      new Widget(el);
    });
  }
  window.WUG2027Schedule = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
