/* Chai merchant calculators: shared helpers (formatting, summaries, copy and email). */
window.ChaiCalc = (function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function num(el) { var v = parseFloat(el.value); return isNaN(v) || v < 0 ? 0 : v; }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  var LOCALE = { USD: 'en-US', EUR: 'en-IE' };
  function money(n, cur) {
    return new Intl.NumberFormat(LOCALE[cur] || 'en-GB', { style: 'currency', currency: cur }).format(n);
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mdy(d) { return two(d.getMonth() + 1) + '/' + two(d.getDate()) + '/' + String(d.getFullYear()).slice(2); }
  function isoToMdy(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    return m ? m[2] + '/' + m[3] + '/' + m[1].slice(2) : '';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  // rows: [label, value] pairs; null leaves a gap
  function pad(label, value, w) {
    return label + new Array(Math.max(1, w - label.length - value.length) + 1).join(' ') + value;
  }
  function plain(o) {
    var W = 52, bar = new Array(W + 1).join('-'), out = [];
    out.push('Chai Travel Advisors');
    out.push(o.title + '  ' + mdy(new Date()));
    out.push(bar);
    o.rows.forEach(function (r) { out.push(r ? pad(r[0], r[1], W) : ''); });
    out.push(bar);
    out.push(pad(o.total[0].toUpperCase(), o.total[1], W));
    out.push(bar);
    if (o.note) out.push(o.note);
    return out.join('\n');
  }
  // Pasted into email: Chai document styling (Arial, charcoal and greys, hairline rules, bold total with a rule above)
  function html(o) {
    var f = 'font-family:Arial,Helvetica,sans-serif;';
    var tr = o.rows.map(function (r) {
      if (!r) return '<tr><td colspan="2" style="height:10px;border-bottom:1px solid #D6D5D5;"></td></tr>';
      return '<tr><td style="' + f + 'padding:6px 12px 6px 0;font-size:13px;color:#5E5B5C;border-bottom:1px solid #D6D5D5;">' + esc(r[0]) +
        '</td><td style="' + f + 'padding:6px 0;font-size:13px;color:#242021;text-align:right;border-bottom:1px solid #D6D5D5;">' + esc(r[1]) + '</td></tr>';
    }).join('');
    return '<div style="' + f + 'color:#242021;max-width:520px;">' +
      '<div style="' + f + 'font-size:16px;font-weight:bold;color:#242021;">Chai Travel Advisors</div>' +
      '<div style="' + f + 'font-size:12px;color:#5E5B5C;margin:2px 0 10px;">' + esc(o.title) + ' &middot; ' + mdy(new Date()) + '</div>' +
      '<table cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border-top:1px solid #D6D5D5;">' + tr +
      '<tr><td style="' + f + 'padding:9px 12px 9px 0;font-size:14px;font-weight:bold;color:#242021;border-top:2px solid #242021;">' + esc(o.total[0]) +
      '</td><td style="' + f + 'padding:9px 0;font-size:14px;font-weight:bold;color:#242021;text-align:right;border-top:2px solid #242021;">' + esc(o.total[1]) + '</td></tr>' +
      '</table>' +
      (o.note ? '<div style="' + f + 'font-size:11px;color:#5E5B5C;margin-top:8px;">' + esc(o.note) + '</div>' : '') +
      '</div>';
  }

  function copyFallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }
  function copyPlain(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(false); }, function () { copyFallback(text); done(false); });
    } else { copyFallback(text); done(false); }
  }
  function copyRich(h, p, done) {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      try {
        navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([h], { type: 'text/html' }),
          'text/plain': new Blob([p], { type: 'text/plain' })
        })]).then(function () { done(true); }, function () { copyPlain(p, done); });
        return;
      } catch (e) {}
    }
    copyPlain(p, done);
  }

  // opts: summary() -> {title, rows, total:[label,value], note}, ready() -> '' or a message, subject() -> string, clear()
  function wire(opts) {
    $('copyBtn').addEventListener('click', function () {
      var why = opts.ready(); if (why) { toast(why); return; }
      var s = opts.summary();
      copyRich(html(s), plain(s), function (rich) { toast(rich ? 'Copied (formatted)' : 'Copied'); });
    });
    $('emailBtn').addEventListener('click', function () {
      var why = opts.ready(); if (why) { toast(why); return; }
      var s = opts.summary(), p = plain(s);
      copyRich(html(s), p, function () {
        toast('Summary copied. Paste it into the email.');
        setTimeout(function () {
          window.location.href = 'mailto:?subject=' + encodeURIComponent(opts.subject()) + '&body=' + encodeURIComponent(p);
        }, 150);
      });
    });
    $('clearBtn').addEventListener('click', opts.clear);
  }

  function locator(el) {
    el.addEventListener('input', function () {
      this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    });
  }
  function digits(el, n) {
    el.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, n); });
  }

  return { $: $, num: num, round2: round2, money: money, mdy: mdy, isoToMdy: isoToMdy, toast: toast,
           plain: plain, html: html, wire: wire, locator: locator, digits: digits };
})();
