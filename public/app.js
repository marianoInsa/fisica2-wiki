const state = {
  meta: null,
  practica: null,
  demo: null,
  mc: null,
  progress: {}, // { item_id: { kind, unit, status, updated_at } }
  pin: localStorage.getItem("f2_sync_pin") || "",
  activeTab: "practica",
  filterStatus: "all",
  filterOrigin: "all",
  search: "",
  mcLimit: 30,
  simQuestions: [],
  simAnswers: {},
  simSubmitted: false,
};

const $main = document.getElementById("main");
const $nav = document.getElementById("nav-tree");
const $sidebar = document.getElementById("sidebar");
const $backdrop = document.getElementById("backdrop");
const $syncBadge = document.getElementById("sync-badge");

function setSyncBadge(text, cls) {
  $syncBadge.textContent = text;
  $syncBadge.className = `badge ${cls}`;
}

function loadLocalProgress() {
  try {
    return JSON.parse(localStorage.getItem("f2_progress") || "{}");
  } catch {
    return {};
  }
}

function saveLocalProgress() {
  localStorage.setItem("f2_progress", JSON.stringify(state.progress));
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  return res.json();
}

async function syncFromServer() {
  try {
    const data = await fetchJson("/api/progress");
    const serverItems = data.items || {};
    state.progress = { ...loadLocalProgress(), ...serverItems };
    saveLocalProgress();
    setSyncBadge(state.pin ? "Sincronizado (D1)" : "Solo lectura (sin PIN)", state.pin ? "badge-ok" : "badge-muted");
  } catch {
    state.progress = loadLocalProgress();
    setSyncBadge("Modo local", "badge-warn");
  }
}

async function updateItemStatus(itemId, kind, unit, status) {
  state.progress[itemId] = { kind, unit, status, updated_at: new Date().toISOString() };
  saveLocalProgress();

  if (!state.pin) {
    setSyncBadge("Solo local (sin PIN)", "badge-muted");
    return;
  }
  try {
    const res = await fetch(`/api/progress/${encodeURIComponent(itemId)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Sync-Pin": state.pin,
      },
      body: JSON.stringify({ kind, unit, status }),
    });
    if (res.status === 401) {
      setSyncBadge("PIN incorrecto", "badge-err");
      return;
    }
    if (!res.ok) throw new Error("Sync failed");
    setSyncBadge("Sincronizado (D1)", "badge-ok");
  } catch {
    setSyncBadge("Error de red (guardado local)", "badge-warn");
  }
}

function getStatus(itemId) {
  return state.progress[itemId]?.status || "pending";
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Protect LaTeX ($...$, $$...$$) and <img> tags before Markdown formatting
function renderMarkdown(md) {
  if (!md) return "";
  const tokens = [];
  const keep = (val) => {
    const id = `@@TOK${tokens.length}@@`;
    tokens.push(val);
    return id;
  };

  let s = md
    .replace(/<img\s+class="item-img"[^>]*>/g, (m) => keep(m))
    .replace(/\$\$[\s\S]*?\$\$/g, (m) => keep(escapeHtml(m)))
    .replace(/\$[^\n$]+?\$/g, (m) => keep(escapeHtml(m)));

  s = escapeHtml(s);

  // Tables
  s = s.replace(/(?:^\|.+\|\s*\n)+/gm, (block) => {
    const rows = block.trim().split("\n").filter((r) => !/^\|\s*[-:| ]+\|$/.test(r.trim()));
    if (!rows.length) return block;
    const htmlRows = rows
      .map((r, idx) => {
        const cells = r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const tag = idx === 0 ? "th" : "td";
        return `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join("")}</tr>`;
      })
      .join("");
    return `<table>${htmlRows}</table>`;
  });

  // Inline formatting
  s = s
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");

  // Lists & paragraphs
  const lines = s.split("\n");
  const out = [];
  let inList = false;
  for (const ln of lines) {
    const mLi = ln.match(/^\s*[-*]\s+(.+)$/) || ln.match(/^\s*\d+\.\s+(.+)$/);
    if (mLi) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${mLi[1]}</li>`);
    } else {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      if (ln.trim()) out.push(`<p>${ln}</p>`);
    }
  }
  if (inList) out.push("</ul>");

  let html = out.join("\n");
  html = html.replace(/@@TOK(\d+)@@/g, (_, idx) => tokens[Number(idx)]);
  return html;
}

function applyMath(el) {
  if (typeof window.renderMathInElement === "function") {
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
    });
  }
}

function countStats(items) {
  let done = 0;
  let review = 0;
  for (const it of items) {
    const st = getStatus(it.id);
    if (st === "done") done++;
    else if (st === "review") review++;
  }
  return { total: items.length, done, review, pending: items.length - done - review };
}

function renderSidebar() {
  const hash = location.hash || "#dashboard";
  let html = `
    <a href="#dashboard" class="nav-link ${hash === "#dashboard" ? "active" : ""}">Dashboard</a>
    <a href="#simulacro" class="nav-link ${hash === "#simulacro" ? "active" : ""}">Simulacro (4 MC)</a>
  `;
  for (const b of state.meta.bloques) {
    html += `<div class="nav-group"><div class="nav-group-title">${escapeHtml(b.name)}</div>`;
    for (const utNum of b.uts) {
      const u = state.meta.units.find((x) => x.ut === utNum);
      const href = `#ut-${utNum}`;
      html += `<a href="${href}" class="nav-link ${hash === href ? "active" : ""}">
        <span>UT ${utNum} · ${escapeHtml(u.name)}</span>
      </a>`;
    }
    html += `</div>`;
  }
  $nav.innerHTML = html;
}

function renderStatusButtons(itemId, kind, unit) {
  const cur = getStatus(itemId);
  const labels = { pending: "Pendiente", review: "Repasar", done: "Dominado" };
  return `<div class="status-group" data-id="${itemId}" data-kind="${kind}" data-unit="${unit}">
    ${["pending", "review", "done"]
      .map((st) => `<button class="status-btn ${cur === st ? "active" : ""}" data-st="${st}">${labels[st]}</button>`)
      .join("")}
  </div>`;
}

function renderDashboard() {
  const allItems = [...state.practica, ...state.demo, ...state.mc];
  const g = countStats(allItems);
  const p = countStats(state.practica);
  const d = countStats(state.demo);
  const m = countStats(state.mc);
  const pct = (s) => (s.total ? Math.round((s.done / s.total) * 100) : 0);

  let html = `
    <h1>Progreso General</h1>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>Avance total: ${g.done} / ${g.total} (${pct(g)}%)</strong>
        <span class="muted">Repasar: ${g.review} · Pendiente: ${g.pending}</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct(g)}%"></div></div>
    </div>

    <div class="grid">
      <div class="card"><strong>1. Práctica</strong><div class="muted">${p.done}/${p.total} (${pct(p)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct(p)}%"></div></div></div>
      <div class="card"><strong>2. Desarrollo</strong><div class="muted">${d.done}/${d.total} (${pct(d)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct(d)}%"></div></div></div>
      <div class="card"><strong>3. Multiple Choice</strong><div class="muted">${m.done}/${m.total} (${pct(m)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct(m)}%"></div></div></div>
    </div>

    <h2>Por Bloque</h2>
    <div class="grid">
      ${state.meta.bloques
        .map((b) => {
          const bItems = allItems.filter((x) => x.bloque === b.name);
          const bs = countStats(bItems);
          return `<div class="card"><strong>${escapeHtml(b.name)}</strong>
            <div class="muted">${bs.done}/${bs.total} (${pct(bs)}%)</div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct(bs)}%"></div></div></div>`;
        })
        .join("")}
    </div>

    <h2>Por Unidad (UT 1–15)</h2>
    <div class="grid">
      ${state.meta.units
        .map((u) => {
          const uItems = allItems.filter((x) => x.ut === u.ut);
          const us = countStats(uItems);
          return `<a href="#ut-${u.ut}" class="card" style="text-decoration:none;color:inherit">
            <div class="item-id">UT ${u.ut}</div>
            <strong>${escapeHtml(u.name)}</strong>
            <div class="muted" style="font-size:0.82rem;margin-top:0.25rem">
              ${us.done}/${us.total} (${pct(us)}%) · P:${u.counts.practica} D:${u.counts.demo} MC:${u.counts.mc}
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct(us)}%"></div></div>
          </a>`;
        })
        .join("")}
    </div>
  `;
  $main.innerHTML = html;
}

function filterList(items) {
  const q = state.search.trim().toLowerCase();
  return items.filter((it) => {
    if (state.filterStatus !== "all" && getStatus(it.id) !== state.filterStatus) return false;
    if (state.activeTab === "mc") {
      if (state.filterOrigin === "pdf" && it.origin !== "pdf") return false;
      if (state.filterOrigin === "modelos" && it.origin !== "modelos") return false;
      if (state.filterOrigin === "moodle" && !it.nota_moodle) return false;
    }
    if (q) {
      const hay = `${it.id} ${it.title || ""} ${it.statement_md || ""} ${it.prompt_md || ""} ${it.question_md || ""} ${it.justification || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderUnit(utNum) {
  const uMeta = state.meta.units.find((x) => x.ut === utNum);
  if (!uMeta) return renderDashboard();

  const pList = state.practica.filter((x) => x.ut === utNum);
  const dList = state.demo.filter((x) => x.ut === utNum);
  const mList = state.mc.filter((x) => x.ut === utNum);

  const curRaw = state.activeTab === "practica" ? pList : state.activeTab === "demo" ? dList : mList;
  const filtered = filterList(curRaw);

  let html = `
    <div class="item-id">${escapeHtml(uMeta.bloque)}</div>
    <h1 style="margin-top:0.2rem">UT ${utNum} — ${escapeHtml(uMeta.name)}</h1>

    <div class="tabs">
      <button class="tab-btn ${state.activeTab === "practica" ? "active" : ""}" data-tab="practica">1. Práctica (${pList.length})</button>
      <button class="tab-btn ${state.activeTab === "demo" ? "active" : ""}" data-tab="demo">2. Desarrollo (${dList.length})</button>
      <button class="tab-btn ${state.activeTab === "mc" ? "active" : ""}" data-tab="mc">3. Multiple Choice (${mList.length})</button>
    </div>

    <input id="search-box" class="search-input" type="search" placeholder="Buscar en esta pestaña…" value="${escapeHtml(state.search)}" />

    <div class="filters">
      ${[
        ["all", "Todos"],
        ["pending", "Pendiente"],
        ["review", "Repasar"],
        ["done", "Dominado"],
      ]
        .map(([k, lbl]) => `<button class="btn btn-sm ${state.filterStatus === k ? "btn-primary" : ""}" data-fstatus="${k}">${lbl}</button>`)
        .join("")}
      ${
        state.activeTab === "mc"
          ? [
              ["all", "Todo origen"],
              ["pdf", "PDF Prof."],
              ["modelos", "Modelos"],
              ["moodle", "Nota Moodle"],
            ]
              .map(([k, lbl]) => `<button class="btn btn-sm ${state.filterOrigin === k ? "btn-primary" : ""}" data-forigin="${k}">${lbl}</button>`)
              .join("")
          : ""
      }
    </div>
  `;

  if (filtered.length === 0) {
    html += `<div class="card muted">No hay ítems que coincidan con el filtro actual.</div>`;
  } else if (state.activeTab === "practica") {
    html += filtered
      .map(
        (it) => `<article class="card">
          <div class="item-header">
            <div><div class="item-id">${it.id}</div><h3 class="item-title">${escapeHtml(it.title)}</h3></div>
            ${renderStatusButtons(it.id, "practica", it.ut)}
          </div>
          <div class="item-meta">Fuente: ${escapeHtml(it.source)}</div>
          <div class="md-body">${renderMarkdown(it.statement_md)}</div>
          <button class="btn btn-sm toggle-sol" style="margin-top:0.5rem">Ver resolución</button>
          <div class="solution-box hidden md-body">${renderMarkdown(it.solution_md)}</div>
        </article>`
      )
      .join("");
  } else if (state.activeTab === "demo") {
    html += filtered
      .map(
        (it) => `<article class="card">
          <div class="item-header">
            <div><div class="item-id">${it.id}</div><h3 class="item-title">${escapeHtml(it.title)}</h3></div>
            ${renderStatusButtons(it.id, "demo", it.ut)}
          </div>
          <div class="item-meta">Fuente: ${escapeHtml(it.source)}</div>
          <div class="md-body">${renderMarkdown(it.prompt_md)}</div>
          <button class="btn btn-sm toggle-sol" style="margin-top:0.5rem">Ver desarrollo</button>
          <div class="solution-box hidden md-body">${renderMarkdown(it.derivation_md)}</div>
        </article>`
      )
      .join("");
  } else {
    const slice = filtered.slice(0, state.mcLimit);
    html += slice.map((it) => renderMcCard(it)).join("");
    if (filtered.length > slice.length) {
      html += `<button id="load-more-mc" class="btn btn-block">Mostrar más (${slice.length} de ${filtered.length})</button>`;
    }
  }

  $main.innerHTML = html;
  applyMath($main);
}

function renderMcCard(it) {
  const imgsHtml = (it.images || [])
    .filter((im) => !(it.question_md || "").includes(im))
    .map((im) => `<img class="item-img" src="/img/${escapeHtml(im)}" alt="Figura ${it.id}" loading="lazy" />`)
    .join("");

  const optsHtml = (it.options || []).length
    ? `<div class="mc-options" data-correct="${escapeHtml((it.correct || []).join(","))}">
        ${it.options
          .map(
            (o) => `<button class="mc-opt" data-letra="${escapeHtml(o.letra)}">
              <strong>${escapeHtml(o.letra)})</strong> ${renderMarkdown(o.texto).replace(/<\/?p>/g, "")}
            </button>`
          )
          .join("")}
      </div>`
    : `<div class="item-meta">Respuesta: <strong>${escapeHtml(it.correct_text || (it.correct || []).join(", "))}</strong></div>`;

  return `<article class="card mc-card">
    <div class="item-header">
      <div class="item-id">${it.id} · ${it.origin === "pdf" ? "PDF Prof." : "Modelos"}${it.nota_moodle ? ' · <span class="badge badge-warn">Nota Moodle</span>' : ""}</div>
      ${renderStatusButtons(it.id, "mc", it.ut)}
    </div>
    <div class="item-meta">${escapeHtml(it.source)}</div>
    <div class="md-body">${renderMarkdown(it.question_md)}</div>
    ${imgsHtml}
    ${optsHtml}
    <button class="btn btn-sm toggle-mc-ans">Mostrar respuesta y justificación</button>
    <div class="mc-reveal hidden">
      <div class="just-box md-body">
        <strong>Correcta:</strong> ${escapeHtml((it.correct || []).join(", ") || it.correct_text || "-")}<br />
        ${renderMarkdown(it.justification)}
      </div>
      ${it.nota_moodle ? `<div class="moodle-note"><strong>Nota Moodle:</strong> ${escapeHtml(it.nota_moodle)}</div>` : ""}
    </div>
  </article>`;
}

function generateSimulacro(onlyPending) {
  const pool = onlyPending ? state.mc.filter((x) => getStatus(x.id) !== "done") : state.mc;
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  state.simQuestions = copy.slice(0, 4);
  state.simAnswers = {};
  state.simSubmitted = false;
}

function renderSimulacro() {
  if (!state.simQuestions.length) generateSimulacro(false);
  let score = 0;
  if (state.simSubmitted) {
    for (const q of state.simQuestions) {
      if ((q.correct || []).includes(state.simAnswers[q.id])) score++;
    }
  }

  let html = `
    <h1>Simulacro de Final (4 Multiple Choice)</h1>
    <div class="card" style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;justify-content:space-between">
      <div>
        <button id="sim-new-all" class="btn btn-sm btn-primary">Nuevo (todas)</button>
        <button id="sim-new-pend" class="btn btn-sm">Nuevo (no dominadas)</button>
      </div>
      ${state.simSubmitted ? `<strong class="badge badge-ok" style="font-size:0.95rem">Puntaje: ${score} / ${state.simQuestions.length}</strong>` : ""}
    </div>
  `;

  html += state.simQuestions
    .map((q, idx) => {
      const chosen = state.simAnswers[q.id];
      const opts = (q.options || [])
        .map((o) => {
          let cls = "mc-opt";
          if (state.simSubmitted) {
            if ((q.correct || []).includes(o.letra)) cls += " correct";
            else if (chosen === o.letra) cls += " wrong";
          } else if (chosen === o.letra) {
            cls += " selected";
          }
          return `<button class="${cls}" aria-pressed="${chosen === o.letra}" data-sim-q="${q.id}" data-sim-opt="${escapeHtml(o.letra)}">
            <strong>${escapeHtml(o.letra)})</strong> ${renderMarkdown(o.texto).replace(/<\/?p>/g, "")}
          </button>`;
        })
        .join("");

      const imgsHtml = (q.images || [])
        .filter((im) => !(q.question_md || "").includes(im))
        .map((im) => `<img class="item-img" src="/img/${escapeHtml(im)}" alt="Figura ${q.id}" loading="lazy" />`)
        .join("");

      return `<article class="card">
        <div class="item-id">Pregunta ${idx + 1} · UT ${q.ut} · ${q.id}</div>
        <div class="md-body">${renderMarkdown(q.question_md)}</div>
        ${imgsHtml}
        <div class="mc-options">${opts || `<div class="muted">Pregunta sin opciones de letra: ${escapeHtml(q.correct_text)}</div>`}</div>
        ${
          state.simSubmitted
            ? `<div class="just-box md-body"><strong>Correcta:</strong> ${escapeHtml((q.correct || []).join(", ") || q.correct_text)}<br/>${renderMarkdown(q.justification)}</div>`
            : ""
        }
      </article>`;
    })
    .join("");

  if (!state.simSubmitted) {
    html += `<button id="sim-submit" class="btn btn-primary btn-block">Corregir simulacro</button>`;
  }

  $main.innerHTML = html;
  applyMath($main);
}

function route() {
  const hash = location.hash || "#dashboard";
  renderSidebar();
  $sidebar.classList.remove("open");
  $backdrop.classList.add("hidden");

  if (hash === "#simulacro") return renderSimulacro();
  const m = hash.match(/^#ut-(\d+)$/);
  if (m) return renderUnit(Number(m[1]));
  return renderDashboard();
}

// Event delegation
$main.addEventListener("click", (e) => {
  const stBtn = e.target.closest(".status-btn");
  if (stBtn) {
    const grp = stBtn.closest(".status-group");
    const st = stBtn.dataset.st;
    updateItemStatus(grp.dataset.id, grp.dataset.kind, Number(grp.dataset.unit), st);
    grp.querySelectorAll(".status-btn").forEach((b) => b.classList.toggle("active", b.dataset.st === st));
    return;
  }

  const tabBtn = e.target.closest(".tab-btn");
  if (tabBtn) {
    state.activeTab = tabBtn.dataset.tab;
    state.mcLimit = 30;
    route();
    return;
  }

  const fsBtn = e.target.closest("[data-fstatus]");
  if (fsBtn) {
    state.filterStatus = fsBtn.dataset.fstatus;
    route();
    return;
  }

  const foBtn = e.target.closest("[data-forigin]");
  if (foBtn) {
    state.filterOrigin = foBtn.dataset.forigin;
    route();
    return;
  }

  const solBtn = e.target.closest(".toggle-sol");
  if (solBtn) {
    const box = solBtn.nextElementSibling;
    box.classList.toggle("hidden");
    solBtn.textContent = box.classList.contains("hidden") ? "Ver resolución" : "Ocultar";
    return;
  }

  const mcOpt = e.target.closest(".mc-opt[data-letra]");
  if (mcOpt) {
    const card = mcOpt.closest(".mc-card");
    const correctList = (mcOpt.closest(".mc-options").dataset.correct || "").split(",").filter(Boolean);
    const letra = mcOpt.dataset.letra;
    mcOpt.closest(".mc-options").querySelectorAll(".mc-opt").forEach((b) => {
      if (correctList.includes(b.dataset.letra)) b.classList.add("correct");
      else if (b.dataset.letra === letra) b.classList.add("wrong");
    });
    card.querySelector(".mc-reveal").classList.remove("hidden");
    return;
  }

  const mcToggle = e.target.closest(".toggle-mc-ans");
  if (mcToggle) {
    const card = mcToggle.closest(".mc-card");
    const rev = card.querySelector(".mc-reveal");
    rev.classList.toggle("hidden");
    const optsWrap = card.querySelector(".mc-options");
    if (optsWrap && !rev.classList.contains("hidden")) {
      const correctList = (optsWrap.dataset.correct || "").split(",").filter(Boolean);
      optsWrap.querySelectorAll(".mc-opt").forEach((b) => {
        if (correctList.includes(b.dataset.letra)) b.classList.add("correct");
      });
    }
    return;
  }

  if (e.target.id === "load-more-mc") {
    state.mcLimit += 40;
    route();
    return;
  }

  // Simulacro events
  const simOpt = e.target.closest("[data-sim-q]");
  if (simOpt && !state.simSubmitted) {
    state.simAnswers[simOpt.dataset.simQ] = simOpt.dataset.simOpt;
    renderSimulacro();
    return;
  }
  if (e.target.id === "sim-submit") {
    state.simSubmitted = true;
    renderSimulacro();
    return;
  }
  if (e.target.id === "sim-new-all") {
    generateSimulacro(false);
    renderSimulacro();
    return;
  }
  if (e.target.id === "sim-new-pend") {
    generateSimulacro(true);
    renderSimulacro();
    return;
  }
});

$main.addEventListener("input", (e) => {
  if (e.target.id === "search-box") {
    state.search = e.target.value;
    const pos = e.target.selectionStart;
    route();
    const box = document.getElementById("search-box");
    if (box) {
      box.focus();
      box.setSelectionRange(pos, pos);
    }
  }
});

// Topbar & Sidebar controls
document.getElementById("menu-btn").addEventListener("click", () => {
  $sidebar.classList.toggle("open");
  $backdrop.classList.toggle("hidden");
});
$backdrop.addEventListener("click", () => {
  $sidebar.classList.remove("open");
  $backdrop.classList.add("hidden");
});

const savedTheme = localStorage.getItem("f2_theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
document.documentElement.dataset.theme = savedTheme;
document.getElementById("theme-btn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("f2_theme", next);
});

// PIN Modal
const $modal = document.getElementById("pin-modal");
const $pinInput = document.getElementById("pin-input");
document.getElementById("pin-btn").addEventListener("click", () => {
  $pinInput.value = state.pin;
  $modal.classList.remove("hidden");
  $pinInput.focus();
});
document.getElementById("pin-cancel").addEventListener("click", () => $modal.classList.add("hidden"));
document.getElementById("pin-clear").addEventListener("click", () => {
  state.pin = "";
  localStorage.removeItem("f2_sync_pin");
  $modal.classList.add("hidden");
  setSyncBadge("Solo lectura (sin PIN)", "badge-muted");
});
document.getElementById("pin-save").addEventListener("click", () => {
  state.pin = $pinInput.value.trim();
  if (state.pin) localStorage.setItem("f2_sync_pin", state.pin);
  else localStorage.removeItem("f2_sync_pin");
  $modal.classList.add("hidden");
  setSyncBadge(state.pin ? "PIN guardado" : "Solo lectura (sin PIN)", state.pin ? "badge-ok" : "badge-muted");
});

// Export / Import
document.getElementById("export-btn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state.progress, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `fisica2-progreso-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

document.getElementById("import-input").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    state.progress = { ...state.progress, ...imported };
    saveLocalProgress();
    if (state.pin) {
      const res = await fetch("/api/progress/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Sync-Pin": state.pin },
        body: JSON.stringify({ items: state.progress }),
      });
      if (res.ok) setSyncBadge("Importado y sincronizado", "badge-ok");
    }
    route();
  } catch {
    alert("Error al importar JSON de progreso.");
  }
});

window.addEventListener("hashchange", route);

(async () => {
  try {
    const [meta, practica, demo, mc] = await Promise.all([
      fetchJson("/data/meta.json"),
      fetchJson("/data/practica.json"),
      fetchJson("/data/demostraciones.json"),
      fetchJson("/data/mc.json"),
    ]);
    state.meta = meta;
    state.practica = practica;
    state.demo = demo;
    state.mc = mc;
    await syncFromServer();
    route();
  } catch (err) {
    $main.innerHTML = `<div class="card">Error al cargar la Wiki: ${escapeHtml(String(err))}</div>`;
  }
})();
