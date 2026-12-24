/* mcad ユーザーマニュアルの動き（外部のライブラリは使わない）: 目次の引き出し、全文検索、検索語の強調。
   索引 assets/search_index.js（window.MANUAL_INDEX）は tools/build_manual.py が作る。 */
(function () {
  'use strict';
  var doc = document;
  doc.documentElement.classList.add('js');

  /* ---- 目次（幅が狭いときは引き出し） ---- */
  var toc = doc.getElementById('toc');
  var box = toc ? toc.querySelector('.toc-box') : null;
  var toggle = doc.querySelector('.toc-toggle');
  var narrow = window.matchMedia('(max-width: 900px)');
  if (box) { box.open = true; }
  function closeToc() {
    doc.body.classList.remove('toc-open');
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); }
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      doc.body.classList.add('toc-anim');
      var open = doc.body.classList.toggle('toc-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (narrow.addEventListener) {
    narrow.addEventListener('change', function () { if (!narrow.matches) { closeToc(); } });
  }
  if (toc) {
    toc.addEventListener('click', function (ev) {
      if (narrow.matches && ev.target.closest && ev.target.closest('a')) { closeToc(); }
    });
    var cur = toc.querySelector('.current');
    if (cur && cur.scrollIntoView) { cur.scrollIntoView({ block: 'nearest' }); }
  }

  /* ---- 全文検索（日本語は語に区切らず、空白で区切った語がすべて含まれる節を探す） ----
     索引の 1 件: [場所, 章の題, 節の題, 本文, ふだんの言葉, コマンド検索の言葉]。後の 2 つは画面に出さない
     （本文に無い言い方（「重さ」「三面図」）で打っても、その節が見つかる）。 */
  var input = doc.getElementById('q');
  var panel = doc.getElementById('search-results');
  var index = (window.MANUAL_INDEX && window.MANUAL_INDEX.entries) || [];
  var cache = null;
  var active = -1;

  function isKatakana(c) { return c !== undefined && c >= '\u30a1' && c <= '\u30fc'; }
  /* 比べるための形と、その位置 → 元の文字の位置の表。全角・半角、大文字・小文字、片仮名・平仮名を区別しない（ネジ = ねじ）。
     語の終わりの長音（プリンター = プリンタ。「キー」のような短い語は残す）と、日本語の間の空白（ホーム ビュー = ホームビュー）も落とす */
  function latin(c) { return c !== undefined && /[A-Za-z0-9]/.test(c); }
  function mapped(text) {
    var out = [], map = [], i = 0;
    text = String(text);
    while (i < text.length) {
      var ch = String.fromCodePoint(text.codePointAt(i));
      var tail = ch === '\u30fc' && isKatakana(text[i - 1]) && isKatakana(text[i - 2]) && !isKatakana(text[i + 1]);
      var gap = /\s/.test(ch) && !(latin(text[i - 1]) && latin(text[i + 1]));
      var n = tail || gap ? '' : ch.normalize('NFKC').toLowerCase();
      for (var k = 0; k < n.length; k++) {
        var c = n.charAt(k);
        if (c >= '\u30a1' && c <= '\u30f6') { c = String.fromCharCode(c.charCodeAt(0) - 0x60); }
        out.push(c); map.push(i);
      }
      i += ch.length;
    }
    return { s: out.join(''), map: map, text: text };
  }
  function norm(s) { return mapped(s).s; }
  function squeeze(s) { return norm(s).replace(/\s+/g, ''); }
  function terms(q) { return String(q).split(/\s+/).map(squeeze).filter(function (t) { return t.length > 0; }); }
  /* 文のように打った言葉を、助詞で分ける（「図面の作り方」→「図面」「作り方」）。前後が漢字・片仮名・英数字のときだけ分ける */
  function pieces(q) {
    var solid = '[\u30a1-\u30fc\u4e00-\u9fff\u3005A-Za-z0-9]';
    return terms(String(q).normalize('NFKC')
      .replace(new RegExp('(' + solid + ')[\u306e\u304c\u306b\u3067\u3068\u306f\u3078](?=' + solid + ')', 'g'), '$1 ')
      .replace(/(.)\u3092/g, '$1 '));
  }
  function build() {
    cache = index.map(function (e) {
      return { url: e[0], page: e[1], title: e[2], body: mapped(e[3]), nt: norm(e[2]), np: norm(e[1]), sq: squeeze(e[2]),
               words: (e[4] || []).map(squeeze), names: (e[5] || []).map(squeeze), appendix: e[1].indexOf('\u4ed8\u9332') === 0 };
    });
  }
  /* hay の中の t の位置（from から）。英字の言葉は、英字の途中（「Ra」と「Draft」）では一致しない */
  function find(hay, t, from) {
    var i = hay.indexOf(t, from), word = /^[a-z]/.test(t);
    while (word && i > 0 && /[a-z0-9]/.test(hay.charAt(i - 1))) { i = hay.indexOf(t, i + 1); }
    return i;
  }
  function count(hay, t) {
    var n = 0, i = find(hay, t, 0);
    while (i >= 0 && n < 20) { n++; i = find(hay, t, i + t.length); }
    return n;
  }
  function has(list, t) { return list.some(function (w) { return find(w, t, 0) >= 0; }); }
  /* 打った文 full の中にある、節の題・ふだんの言葉のうち一番長いものの字数（「部品の重さを知りたい」の「重さ」。1 字の言葉は見ない） */
  function inside(e, full) {
    return [e.sq].concat(e.words, e.names).reduce(function (n, w) {
      return w.length > Math.max(n, 1) && find(full, w, 0) >= 0 ? w.length : n;
    }, 0);
  }
  /* 節 e の点（0 は出さない）。full は打った文字全体（空白なし）: ふだんの言葉・節の題とちょうど同じなら、本文に無くても出す。
     mode: 'all' = ts の全部がある節、'text' = 文のように打ったとき（全部があるか、文の中に節の題・ふだんの言葉がある節）、
     'some' = ts のどれかがある節（ほかに無いとき） */
  function scoreOf(e, ts, full, mode) {
    var s = 0, found = 0;
    if (e.words.indexOf(full) >= 0) { s += 400; }
    if (e.names.indexOf(full) >= 0) { s += 150; }
    if (e.sq === full) { s += 300; }
    if (mode !== 'all') { s += inside(e, full) * 50; }
    var exact = s > 0;
    for (var k = 0; k < ts.length; k++) {
      var t = ts[k];
      var inTitle = count(e.nt, t), inPage = count(e.np, t), inText = count(e.body.s, t);
      var inWords = has(e.words, t) || has(e.names, t);
      if (!inTitle && !inPage && !inText && !inWords) { continue; }
      found++;
      s += (e.nt === t ? 60 : 0) + inTitle * 30 + inPage * 4 + Math.min(inText, 8) + (inWords ? 10 : 0);
    }
    var all = found === ts.length;
    if (!exact && !(mode === 'some' ? found > 0 : all)) { return 0; }
    return (s + (mode === 'some' ? found * 100 : mode === 'text' && all ? 60 : 0)) * (e.appendix ? 0.4 : 1);
  }
  function rank(ts, full, mode) {
    var out = [];
    if (!cache) { build(); }
    cache.forEach(function (e) {
      var s = scoreOf(e, ts, full, mode);
      if (s > 0) { out.push({ e: e, score: s }); }
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.slice(0, 40).map(function (x) { return x.e; });
  }
  /* 画面の文をそのまま写したとき: 文には名前・ファイルの場所・数が入るので、全部がそのままある節は無い（表では「…」と書いてある）。
     runs は、文 s と本文 hay の両方にある、続いた文字（5 字以上。長い順、重なりなし） */
  function runs(s, hay) {
    var len = [], out = [], n = 0, i, j;
    for (i = 0; i < s.length; i++) {
      n = Math.max(n - 1, 0);                             /* 1 つ前から始まる続きの長さ - 1 より短くはならない */
      while (i + n < s.length && hay.indexOf(s.slice(i, i + n + 1)) >= 0) { n++; }
      len.push(n);
    }
    for (;;) {
      i = len.indexOf(Math.max.apply(null, len));
      n = len[i];
      if (!(n >= 5)) { return out; }
      out.push(s.slice(i, i + n));
      for (j = 0; j < i + n; j++) { len[j] = j < i ? Math.min(len[j], i - j) : 0; }
    }
  }
  /* 画面の文に近い節と、その続き。8 字以上続いて同じ所があるか、2 つ以上の続きで文の 6 割が同じ節を、続きの長さの 2 乗の和の順に出す（知らせの表の
     ある第 20 章を先に）。画面の文は「です・ます」で書いてあるので、そうでない言葉（「ボルトの長さを変える」）では探さない */
  function rankMessage(q) {
    var s = norm(q).trim().slice(0, 150), found = [], words = [];
    if (s.length < 10 || !/(ます|です|ません|ました|ください)/.test(s)) { return { hits: [], terms: [] }; }
    cache.forEach(function (e) {
      var r = runs(s, e.body.s);
      if (!r.length || (r[0].length < 8 && (r.length < 2 || r.join('').length < s.length * 0.6))) { return; }
      var sum = r.reduce(function (n, w) { return n + w.length * w.length; }, 0);
      found.push({ e: e, runs: r, score: sum * (e.url.indexOf('20_') === 0 ? 1.5 : e.appendix ? 0.4 : 1) });
    });
    found.sort(function (a, b) { return b.score - a.score; });
    found = found.filter(function (x) { return x.score * 2 >= found[0].score; }).slice(0, 5);
    found.forEach(function (x) { x.runs.forEach(function (w) { if (words.indexOf(w) < 0) { words.push(w); } }); });
    words.sort(function (a, b) { return b.length - a.length; });
    return { hits: found.map(function (x) { return x.e; }), terms: words };
  }
  /* 探す: 打ったとおり（語がばらばらにあるだけなら、画面の文に近い節を先に）→ 画面の文 → 文を助詞で分けて → 分けた言葉のどれか（near = 近い節だけ）。打ったとおりの節が 1〜2 件しか無いときは、
     分けて探した節を後ろに足す（「ファイルが開けない」が 1 か所にだけ書いてあっても、「開けない」の節も出す） */
  function search(q) {
    var ts = terms(q), full = squeeze(q);
    if (!ts.length) { return { hits: [], terms: ts, near: false }; }
    var hits = rank(ts, full, 'all'), parts = pieces(q), message = { hits: [], terms: [] };
    var others = function (list) { return message.hits.concat(list.filter(function (e) { return message.hits.indexOf(e) < 0; })); };
    if (!hits.length || (ts.length > 1 && !hits.some(function (e) { return e.body.s.indexOf(norm(q).trim()) >= 0; }))) {
      message = rankMessage(q);
    }
    if (hits.length) {
      hits = others(hits);
      if (hits.length < 3) {
        hits = hits.concat(rank(parts, full, 'text').filter(function (e) { return hits.indexOf(e) < 0; }));
      }
      return { hits: hits, terms: message.terms.concat(ts), near: false };
    }
    hits = others(rank(parts, full, 'text'));
    if (hits.length) { return { hits: hits, terms: message.terms.concat(parts), near: true }; }
    /* 名詞らしい言葉（漢字 2 字・片仮名・英数字 2 字以上）だけで探す。「作る」「する」などでは探さない */
    var nouns = pieces(String(q)).filter(function (t) { return /[\u4e00-\u9fff]{2}|[a-z0-9]{2}/.test(t) || (t.length > 2 && !/[\u4e00-\u9fff]/.test(t)); });
    hits = nouns.length ? rank(nouns, full, 'some') : [];
    return { hits: hits, terms: nouns, near: hits.length > 0 };
  }
  /* m（mapped）の from〜to（比べる形の位置）を parent に足し、ts の語を強調する。文字は元のまま（語の後ろの空白は強調しない） */
  function show(parent, m, from, to, ts) {
    var at = function (i) { return i < m.map.length ? m.map[i] : m.text.length; };
    var pos = from, raw = at(from), stop = at(to);
    var plain = function (end) { if (end > raw) { parent.appendChild(doc.createTextNode(m.text.slice(raw, end))); raw = end; } };
    while (pos < to) {
      var best = -1, len = 0;
      for (var k = 0; k < ts.length; k++) {
        var i = find(m.s, ts[k], pos);
        if (i >= 0 && i + ts[k].length <= to && (best < 0 || i < best)) { best = i; len = ts[k].length; }
      }
      if (best < 0) { break; }
      plain(at(best));
      pos = best + len;
      var word = m.text.slice(raw, at(pos)).replace(/\s+$/, '');
      var mk = doc.createElement('mark');
      mk.textContent = word;
      parent.appendChild(mk);
      raw += word.length;
    }
    plain(stop);
  }
  /* 本文の抜粋（最初の語の前後。語が本文に無ければ節の初め） */
  function snippet(parent, e, ts) {
    var at = -1;
    for (var k = 0; k < ts.length && at < 0; k++) { at = find(e.body.s, ts[k], 0); }
    var from = Math.max(0, at < 0 ? 0 : at - 40), to = Math.min(e.body.s.length, from + 140);
    if (from > 0) { parent.appendChild(doc.createTextNode('\u2026')); }
    show(parent, e.body, from, to, ts);
  }
  function hrefOf(e, q) {
    var parts = e.url.split('#');
    return parts[0] + '?q=' + encodeURIComponent(q) + (parts[1] ? '#' + parts[1] : '');
  }
  function headText(r) {
    if (!r.hits.length) { return '見つかりません。短い言葉（「穴」「寸法」など）に変えるか、目次から探してください。'; }
    var n = r.hits.length + ' 件' + (r.hits.length >= 40 ? '（上位 40 件）' : '');
    return r.near ? '打った言葉がそのままある節はありません。近い節: ' + n : n;
  }
  function render(q) {
    var r = search(q), hits = r.hits, ts = r.terms;
    panel.textContent = '';
    active = -1;
    if (!terms(q).length) { panel.hidden = true; return; }
    var head = doc.createElement('p');
    head.className = 'count';
    head.textContent = headText(r);
    panel.appendChild(head);
    hits.forEach(function (e) {
      var a = doc.createElement('a');
      a.className = 'hit';
      a.href = hrefOf(e, q);
      var t = doc.createElement('span');
      t.className = 'hit-title';
      var name = mapped(e.title || e.page);
      show(t, name, 0, name.s.length, ts);
      var p = doc.createElement('span');
      p.className = 'hit-page';
      p.textContent = e.title ? e.page : '';
      var x = doc.createElement('span');
      x.className = 'hit-text';
      snippet(x, e, ts);
      a.appendChild(t); a.appendChild(p); a.appendChild(x);
      panel.appendChild(a);
    });
    panel.hidden = false;
  }
  function move(delta) {
    var items = panel.querySelectorAll('a.hit');
    if (!items.length) { return; }
    if (active >= 0) { items[active].classList.remove('active'); }
    active = (active + delta + items.length) % items.length;
    items[active].classList.add('active');
    items[active].scrollIntoView({ block: 'nearest' });
  }
  window.MANUAL_SEARCH = search;            /* 試験（tests/arch/test_manual_search.py）が使う */
  if (input && panel) {
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('focus', function () { if (input.value) { render(input.value); } });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); move(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); move(-1); }
      else if (ev.key === 'Enter') {
        var items = panel.querySelectorAll('a.hit');
        var pick = active >= 0 ? items[active] : items[0];
        if (pick) { window.location.href = pick.href; }
      } else if (ev.key === 'Escape') { input.value = ''; panel.hidden = true; input.blur(); }
    });
    doc.addEventListener('click', function (ev) {
      if (!panel.hidden && ev.target !== input && !panel.contains(ev.target)) { panel.hidden = true; }
    });
    doc.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (ev.key === '/' && !ev.ctrlKey && !ev.altKey && !ev.metaKey && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        ev.preventDefault(); input.focus(); input.select();
      }
    });
  }

  /* ---- 検索から開いたページ: 検索語を強調する（?q=…） ---- */
  var m = /[?&]q=([^&#]*)/.exec(window.location.search);
  var main = doc.getElementById('main');
  if (m && main && doc.createTreeWalker) {
    var qs = decodeURIComponent(m[1].replace(/\+/g, ' ')).split(/\s+/).filter(Boolean);
    if (qs.length) {
      var esc = qs.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
      var re = new RegExp(esc, 'gi');
      var walker = doc.createTreeWalker(main, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) {
        var pt = n.parentNode && n.parentNode.nodeName;
        if (pt !== 'SCRIPT' && pt !== 'STYLE' && re.test(n.nodeValue)) { nodes.push(n); }
        re.lastIndex = 0;
      }
      nodes.slice(0, 400).forEach(function (tn) {
        var frag = doc.createDocumentFragment(), s = tn.nodeValue, last = 0, mm;
        re.lastIndex = 0;
        while ((mm = re.exec(s))) {
          if (mm.index > last) { frag.appendChild(doc.createTextNode(s.slice(last, mm.index))); }
          var mk = doc.createElement('mark');
          mk.textContent = mm[0];
          frag.appendChild(mk);
          last = mm.index + mm[0].length;
          if (mm[0].length === 0) { re.lastIndex++; }
        }
        if (last < s.length) { frag.appendChild(doc.createTextNode(s.slice(last))); }
        tn.parentNode.replaceChild(frag, tn);
      });
    }
  }
})();
