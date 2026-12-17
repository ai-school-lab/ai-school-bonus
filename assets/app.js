/* 特典LP共通：コピー（ボタン経由）／軽いコピー制限／カード描画
 * コピー制限は「抑える」だけの軽いもの。ブラウザの開発者ツールや画面メモは防げません。 */
(function () {
  "use strict";
  var LINE_URL = "https://lin.ee/qbprsNL";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  // 軽いコピー制限（右クリック・選択・ドラッグ・通常のコピー操作を抑える）
  function guard() {
    document.body.classList.add("guard");
    ["contextmenu", "selectstart", "dragstart", "copy", "cut"].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); });
    });
    document.addEventListener("keydown", function (e) {
      var k = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === "c" || k === "x" || k === "s" || k === "u" || k === "a" || k === "p")) {
        e.preventDefault();
      }
    });
  }

  function pickHtml(p, i) {
    return '<article class="pick"><h3><span class="no">' + (i + 1) + "</span>" + esc(p.title) + "</h3>" +
      '<p class="meta">所要 約' + esc(p.min) + "分／" + esc(p.cat) + "</p>" +
      (p.why ? '<p class="why">' + esc(p.why) + "</p>" : "") +
      '<div class="prompt">' + esc(p.prompt) + "</div>" +
      '<button class="more" type="button" aria-expanded="false">▼ タップで全文を表示（コピーすると全文が入ります）</button>' +
      '<div class="btn-row"><button class="btn btn-copy" type="button" data-copy="' + esc(p.id) + '">全文をコピーする</button></div></article>';
  }

  function cardHtml(p) {
    return '<article class="card"><h3>' + esc(p.title) + "</h3>" +
      '<p class="meta">' + esc(p.cat) + "／約" + esc(p.min) + "分</p>" +
      '<div class="prompt">' + esc(p.prompt) + "</div>" +
      '<div class="btn-row"><button class="btn btn-copy" type="button" data-copy="' + esc(p.id) + '">コピーする</button></div>' +
      (p.tip ? '<p class="tip"><b>ひとこと：</b>' + esc(p.tip) + "</p>" : "") + "</article>";
  }

  function init(opts) {
    guard();
    var all = opts.items;
    var byId = {};
    all.forEach(function (p) { byId[p.id] = p; });

    var picks = document.getElementById("picks");
    if (picks) picks.innerHTML = opts.picks.map(function (id, i) { return pickHtml(byId[id], i); }).join("");

    var list = document.getElementById("list");
    var tabs = document.getElementById("tabs");
    var cats = [];
    all.forEach(function (p) { if (p.group && cats.indexOf(p.group) < 0) cats.push(p.group); });

    function render(cat) {
      if (!list) return;
      list.innerHTML = all.filter(function (p) { return !cat || p.group === cat; }).map(cardHtml).join("");
    }
    if (tabs && cats.length) {
      tabs.innerHTML = '<button class="tab" type="button" aria-pressed="true" data-cat="">すべて</button>' +
        cats.map(function (c) { return '<button class="tab" type="button" aria-pressed="false" data-cat="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
      tabs.addEventListener("click", function (e) {
        var b = e.target.closest(".tab");
        if (!b) return;
        Array.prototype.forEach.call(tabs.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        render(b.getAttribute("data-cat"));
      });
    }
    render("");

    // おすすめ3選：省略表示を、タップで全文に切り替える
    document.addEventListener("click", function (e) {
      var t = e.target.closest(".pick .prompt, .pick .more");
      if (!t) return;
      var pick = t.closest(".pick");
      var box = pick.querySelector(".prompt"), more = pick.querySelector(".more");
      var open = box.classList.toggle("open");
      more.setAttribute("aria-expanded", open ? "true" : "false");
      more.textContent = open ? "▲ 閉じる" : "▼ タップで全文を表示（コピーすると全文が入ります）";
    });

    // ページ内のLINEボタン（下部）が見えている間は、固定ボタンを隠して重なりを避ける
    var sticky = document.querySelector(".sticky"), inline = document.querySelector(".limit .btn-line, footer");
    if (sticky && inline && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        var seen = es.some(function (x) { return x.isIntersecting; });
        sticky.classList.toggle("hide", seen);
      }).observe(document.querySelector(".limit") || inline);
    }

    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-copy]");
      if (!b) return;
      var p = byId[b.getAttribute("data-copy")];
      if (!p) return;
      var label = b.getAttribute("data-label") || b.textContent;
      b.setAttribute("data-label", label);
      copyText(p.prompt).then(function () {
        b.textContent = "コピーしました";
        b.classList.add("done");
        toast("コピーしました。AIの入力欄に貼り付けてください");
        setTimeout(function () { b.textContent = label; b.classList.remove("done"); }, 1800);
      }, function () { toast("コピーできませんでした。もう一度お試しください"); });
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-line]"), function (a) { a.href = LINE_URL; });
  }

  window.BonusLP = { init: init };
})();
