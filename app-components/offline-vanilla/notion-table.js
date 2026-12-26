/*
 * notion-table.js — Notion-style database table in plain JS: click-to-sort headers,
 * search, colored pills, "auto" badge on calculated columns, click a row to open it.
 * Pair with notion-table.css. No dependencies.
 *
 * Usage:
 *   NotionTable(container, {
 *     columns: [
 *       {h: "Name", title: true, get: r => r.name},
 *       {h: "Stage", auto: true, get: r => r.stage, html: r => NotionTable.pill(r.stage, "green")},
 *       {h: "Owed", num: true, get: r => r.owed, fmt: v => "$" + v.toFixed(2)},
 *     ],
 *     rows: data,
 *     onOpen: row => openSidePanel(row),
 *     onAdd: () => newRecord(),
 *     sort: {col: 0, dir: 1},
 *   });
 */
function NotionTable(el, {columns, rows, onOpen, onAdd, sort = {col: 0, dir: 1}, search = ""}) {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const blank = v => v === "" || v === null || v === undefined;
  function draw() {
    const q = search.toLowerCase(), key = columns[sort.col];
    const list = rows.filter(r => !q || columns.some(c => String(c.get(r) ?? "").toLowerCase().includes(q)));
    if (key) list.sort((a, b) => { const x = (key.sortv || key.get)(a), y = (key.sortv || key.get)(b); if (blank(x) && blank(y)) return 0; if (blank(x)) return 1; if (blank(y)) return -1; return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
    el.innerHTML = '<input class="nt-search" placeholder="Search…" value="' + esc(search) + '"><div class="nt-scroll"><table class="nt"><thead><tr>' +
      columns.map((c, i) => '<th data-i="' + i + '" class="' + (c.num ? "num" : "") + '">' + esc(c.h) + (c.auto ? '<span class="auto">auto</span>' : "") + (sort.col === i ? (sort.dir > 0 ? " ↑" : " ↓") : "") + '</th>').join("") +
      '</tr></thead><tbody>' + (list.length ? list.map((r, n) => '<tr class="row" data-n="' + rows.indexOf(r) + '">' + columns.map(c => '<td class="' + [c.num && "num", c.auto && "calc", c.title && "title"].filter(Boolean).join(" ") + '">' + (c.html ? c.html(r) : esc(c.fmt ? c.fmt(c.get(r), r) : c.get(r))) + '</td>').join("") + '</tr>').join("") : '<tr class="empty"><td colspan="' + columns.length + '">Nothing here yet</td></tr>') +
      '</tbody></table></div>' + (onAdd ? '<button class="nt-add">+ New</button>' : "");
    el.querySelectorAll("th").forEach(th => th.onclick = () => { const i = +th.dataset.i; sort = {col: i, dir: sort.col === i ? -sort.dir : 1}; draw(); });
    el.querySelectorAll("tr.row").forEach(tr => tr.onclick = () => onOpen && onOpen(rows[+tr.dataset.n]));
    const s = el.querySelector(".nt-search"); s.oninput = () => { search = s.value; const p = s.selectionStart; draw(); const n = el.querySelector(".nt-search"); n.focus(); n.setSelectionRange(p, p); };
    const add = el.querySelector(".nt-add"); if (add) add.onclick = onAdd;
  }
  draw();
  return {update: newRows => { rows = newRows; draw(); }};
}
NotionTable.pill = (text, color) => text ? '<span class="pill p-' + color + '">' + String(text).replace(/[&<>"']/g, "") + '</span>' : "";
