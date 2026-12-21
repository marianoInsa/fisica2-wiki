const state = {
  meta: null,
  teoria: null,
  practica: null,
  demo: null,
  mc: null,
  examenes: [],
  progress: {}, // { item_id: { kind, unit, status, updated_at } }
  pin: localStorage.getItem("f2_sync_pin") || "",
  activeTab: "practica",
  filterStatus: "all",
  filterOrigin: "all",
  search: "",
  teoriaSearch: "",
  macheteBlock: "all",
  macheteSearch: "",
  mcLimit: 30,
  simMode: "final",
  finalExam: null,
  timerSeconds: 3600,
  timerRunning: false,
  timerInterval: null,
  simQuestions: [],
  simAnswers: {},
  simSubmitted: false,
};

const $main = document.getElementById("main");
const $nav = document.getElementById("nav-tree");
const $sidebar = document.getElementById("sidebar");
const $backdrop = document.getElementById("backdrop");
const $syncBadge = document.getElementById("sync-badge");
const $topbar = document.getElementById("topbar");
const $menuBtn = document.getElementById("menu-btn");
const $navProgress = document.getElementById("nav-progress");
const $navProgressBar = document.getElementById("nav-progress-bar");
const $navProgressPct = document.getElementById("nav-progress-pct");
const mobileNav = window.matchMedia("(max-width: 820px)");
const EXAM_DATE_ISO = "2027-02-18";
const ROADMAP_WEEKS = [
  {
    id: "w1",
    start: "2026-12-21",
    end: "2026-12-27",
    label: "Semana 1 · 21/12 – 27/12",
    title: "Electrostática y Potencial",
    uts: [1, 2],
    focus: "Coulomb, Gauss integral/diferencial, hilo finito (Final 2026), esfera conductora/aislante y ΔV.",
  },
  {
    id: "w2",
    start: "2026-12-28",
    end: "2027-01-03",
    label: "Semana 2 · 28/12 – 03/01",
    title: "Capacitores y Electrodinámica",
    uts: [3, 4],
    focus: "Capacitor plano/cilíndrico/esférico, dieléctricos (con/sin batería), Kirchhoff, Ley de Joule y RC.",
  },
  {
    id: "w3",
    start: "2027-01-04",
    end: "2027-01-10",
    label: "Semana 3 · 04/01 – 10/01",
    title: "Fuerzas y Fuentes Magnéticas",
    uts: [5, 6],
    focus: "Lorentz, ciclotrón, Hall, Biot-Savart (hilo/espira), espira+hilo (Final 2026) y Ampère.",
  },
  {
    id: "w4",
    start: "2027-01-11",
    end: "2027-01-17",
    label: "Semana 4 · 11/01 – 17/01",
    title: "Faraday-Lenz y Medios Magnéticos",
    uts: [7, 8],
    focus: "Lenz con imán (Final 2026), espira rotatoria, varilla abierta/cerrada, L y B = μ₀(H + M).",
  },
  {
    id: "w5",
    start: "2027-01-18",
    end: "2027-01-24",
    label: "Semana 5 · 18/01 – 24/01",
    title: "Corriente Alterna y Maxwell",
    uts: [9, 10],
    focus: "Valor eficaz, desfase 90°, RLC serie/resonancia, 4 ecuaciones de Maxwell y Poynting + análisis dimensional.",
  },
  {
    id: "w6",
    start: "2027-01-25",
    end: "2027-01-31",
    label: "Semana 6 · 25/01 – 31/01",
    title: "Óptica Física Completa",
    uts: [11, 12, 13],
    focus: "Young (posiciones lineales), películas delgadas 2nt, difracción/Rayleigh, Malus y Brewster.",
  },
  {
    id: "w7",
    start: "2027-02-01",
    end: "2027-02-07",
    label: "Semana 7 · 01/02 – 07/02",
    title: "Termodinámica y Cierre de Brechas",
    uts: [14, 15],
    focus: "Calorimetría (Final 2026), cambios de fase, 1er Principio, Carnot, COP, entropía y limpieza de 'Repasar'.",
  },
  {
    id: "w8",
    start: "2027-02-08",
    end: "2027-02-18",
    label: "Semana 8 · 08/02 – 18/02",
    title: "Sprint Final a Libro Cerrado",
    uts: [],
    isSprint: true,
    focus: "Simulacros cronometrados de 60 min (≥ 6/10), memorizar Machete de Fórmulas y rehacer Final 16/04/2026 sin apuntes.",
  },
];

function parseLocalIsoDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getExamCountdown() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const exam = parseLocalIsoDate(EXAM_DATE_ISO);
  const daysLeft = Math.round((exam - today) / 86400000);
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  let label;
  if (daysLeft > 1) label = `Faltan ${daysLeft} días`;
  else if (daysLeft === 1) label = "¡Mañana es el final!";
  else if (daysLeft === 0) label = "¡Hoy es el final!";
  else label = `Examen rendido hace ${Math.abs(daysLeft)} día${Math.abs(daysLeft) === 1 ? "" : "s"}`;
  return { daysLeft, label, isPast: daysLeft < 0, todayIso };
}

function getCurrentRoadmapWeek(todayIso) {
  const found = ROADMAP_WEEKS.find((w) => todayIso >= w.start && todayIso <= w.end);
  if (found) return found;
  return todayIso < ROADMAP_WEEKS[0].start ? ROADMAP_WEEKS[0] : ROADMAP_WEEKS[ROADMAP_WEEKS.length - 1];
}

function setSyncBadge(text, cls) {
  $syncBadge.textContent = text;
  $syncBadge.className = `badge ${cls}`;
}

function syncTopbarHeight() {
  document.documentElement.style.setProperty("--topbar-h", `${$topbar.getBoundingClientRect().height}px`);
}
new ResizeObserver(syncTopbarHeight).observe($topbar);
syncTopbarHeight();

function syncSidebarToggle() {
  const open = mobileNav.matches
    ? $sidebar.classList.contains("open")
    : !$sidebar.classList.contains("collapsed");
  $menuBtn.textContent = open ? "✕" : "☰";
  $menuBtn.setAttribute("aria-label", open ? "Cerrar menú lateral" : "Abrir menú lateral");
  $menuBtn.setAttribute("aria-expanded", String(open));
}

function closeMobileSidebar() {
  $sidebar.classList.remove("open");
  $backdrop.classList.add("hidden");
  syncSidebarToggle();
}

mobileNav.addEventListener("change", () => {
  $sidebar.classList.remove("open");
  $backdrop.classList.add("hidden");
  syncSidebarToggle();
});
syncSidebarToggle();

function getAllItems() {
  return [...state.teoria, ...state.practica, ...state.demo, ...state.mc];
}

function progressPct(stats) {
  return stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
}

function refreshNavProgress() {
  if (!state.meta) return;
  const stats = countStats(getAllItems());
  const pct = progressPct(stats);
  $navProgressBar.value = pct;
  $navProgressPct.textContent = `${pct}%`;
  $navProgress.title = `Progreso general: ${stats.done}/${stats.total} (${pct}%)`;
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
  refreshNavProgress();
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
    refreshNavProgress();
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
  const isTeoriaActive = hash === "#teoria" || /^#teoria\/ut-\d+$/.test(hash);
  let html = `
    <a href="#dashboard" class="nav-link ${hash === "#dashboard" ? "active" : ""}">Dashboard</a>
    <a href="#roadmap" class="nav-link ${hash === "#roadmap" ? "active" : ""}">Roadmap 18/02/2027</a>
    <a href="#teoria" class="nav-link ${isTeoriaActive ? "active" : ""}">Teoría</a>
    <a href="#teoria/machete" class="nav-link ${hash === "#teoria/machete" ? "active" : ""}">Machete de Fórmulas</a>
    <a href="#simulacro" class="nav-link ${hash === "#simulacro" ? "active" : ""}">Simulacro de Final</a>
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
  const allItems = getAllItems();
  const g = countStats(allItems);
  const t = countStats(state.teoria);
  const p = countStats(state.practica);
  const d = countStats(state.demo);
  const m = countStats(state.mc);
  const cd = getExamCountdown();
  const curWeek = getCurrentRoadmapWeek(cd.todayIso);

  let html = `
    <h1>Progreso General</h1>
    <div class="card roadmap-hero">
      <div class="item-header" style="margin-bottom:0.35rem">
        <div>
          <div class="item-id">Meta Final · 18/02/2027 · ${escapeHtml(curWeek.label)}</div>
          <strong>${escapeHtml(curWeek.title)}</strong>
        </div>
        <span class="badge ${cd.daysLeft <= 10 ? "badge-warn" : "badge-ok"}">${escapeHtml(cd.label)}</span>
      </div>
      <div class="muted" style="font-size:0.86rem;margin-bottom:0.6rem">${escapeHtml(curWeek.focus)}</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem">
        <a href="#roadmap" class="btn btn-sm btn-primary" style="text-decoration:none">Ver Roadmap completo</a>
        <a href="#simulacro" class="btn btn-sm" style="text-decoration:none">Simulacro Final (10 pts)</a>
      </div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>Avance total: ${g.done} / ${g.total} (${progressPct(g)}%)</strong>
        <span class="muted">Repasar: ${g.review} · Pendiente: ${g.pending}</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${progressPct(g)}%"></div></div>
    </div>

    <div class="grid">
      <a href="#teoria" class="card" style="text-decoration:none;color:inherit"><strong>0. Teoría</strong><div class="muted">${t.done}/${t.total} (${progressPct(t)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct(t)}%"></div></div></a>
      <div class="card"><strong>1. Práctica</strong><div class="muted">${p.done}/${p.total} (${progressPct(p)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct(p)}%"></div></div></div>
      <div class="card"><strong>2. Desarrollo</strong><div class="muted">${d.done}/${d.total} (${progressPct(d)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct(d)}%"></div></div></div>
      <div class="card"><strong>3. Multiple Choice</strong><div class="muted">${m.done}/${m.total} (${progressPct(m)}%)</div>
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct(m)}%"></div></div></div>
    </div>

    <h2>Por Bloque</h2>
    <div class="grid">
      ${state.meta.bloques
        .map((b) => {
          const bItems = allItems.filter((x) => x.bloque === b.name);
          const bs = countStats(bItems);
          return `<div class="card"><strong>${escapeHtml(b.name)}</strong>
            <div class="muted">${bs.done}/${bs.total} (${progressPct(bs)}%)</div>
            <div class="progress-track"><div class="progress-fill" style="width:${progressPct(bs)}%"></div></div></div>`;
        })
        .join("")}
    </div>

    <h2>Por Unidad (UT 1–15)</h2>
    <div class="grid">
      ${state.meta.units
        .map((u) => {
          const uItems = allItems.filter((x) => x.ut === u.ut);
          const us = countStats(uItems);
          const tDone = getStatus(`T-UT${String(u.ut).padStart(2, "0")}`) === "done";
          return `<a href="#ut-${u.ut}" class="card" style="text-decoration:none;color:inherit">
            <div class="item-id">UT ${u.ut}</div>
            <strong>${escapeHtml(u.name)}</strong>
            <div class="muted" style="font-size:0.82rem;margin-top:0.25rem">
              ${us.done}/${us.total} (${progressPct(us)}%) · T:${tDone ? "✓" : "·"} P:${u.counts.practica} D:${u.counts.demo} MC:${u.counts.mc}
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${progressPct(us)}%"></div></div>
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

function renderTeoriaArticle(t) {
  const formulasHtml = (t.formulas || [])
    .map(
      (f) => `<div class="formula-card">
        <div class="formula-name">${escapeHtml(f.name)}</div>
        <div class="formula-math">$$${escapeHtml(f.latex)}$$</div>
        <div class="md-body">${renderMarkdown(f.meaning)}</div>
        <div class="formula-intuition md-body"><strong>En criollo:</strong> ${renderMarkdown(f.intuition).replace(/^<p>|<\/p>$/g, "")}</div>
      </div>`
    )
    .join("");

  return `
    <article class="card">
      <div class="item-header">
        <div>
          <div class="item-id">${escapeHtml(t.id)} · ${escapeHtml(t.bloque)}</div>
          <h2 class="item-title">${escapeHtml(t.code)} — ${escapeHtml(t.title)}</h2>
        </div>
        ${renderStatusButtons(t.id, "teoria", t.ut)}
      </div>
      <div class="card teoria-oneliner md-body">${renderMarkdown(t.one_liner)}</div>

      <h3 class="teoria-section-title">Teoría bajada a tierra</h3>
      <div class="card md-body">
        ${(t.theory || []).map((p) => renderMarkdown(p)).join("")}
      </div>

      <h3 class="teoria-section-title">Ejemplo cotidiano</h3>
      <div class="card teoria-example md-body">${renderMarkdown(t.example)}</div>

      <h3 class="teoria-section-title">Fórmulas clave</h3>
      ${formulasHtml}

      <h3 class="teoria-section-title">Preguntas trampa y tips de final</h3>
      <div class="card teoria-tips md-body">
        <ul>${(t.tips || []).map((tip) => `<li>${renderMarkdown(tip).replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ul>
      </div>
    </article>
  `;
}

function teoriaMatchesQuery(t, q) {
  if (!q) return true;
  const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const needle = norm(q);
  const hay = norm(
    [
      t.code,
      t.title,
      t.bloque,
      t.one_liner,
      ...(t.theory || []),
      t.example,
      ...(t.formulas || []).map((f) => `${f.name} ${f.meaning} ${f.intuition}`),
      ...(t.tips || []),
    ].join(" ")
  );
  return hay.includes(needle);
}

function renderTeoriaHome() {
  const stats = countStats(state.teoria);
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
  const q = state.teoriaSearch.trim();
  const statusLabels = { pending: "Pendiente", review: "Repasar", done: "Dominado" };

  let blocksHtml = "";
  let matchedCount = 0;
  for (const b of state.meta.bloques) {
    const units = b.uts
      .map((ut) => state.teoria.find((x) => x.ut === ut))
      .filter((t) => t && teoriaMatchesQuery(t, q));
    if (!units.length) continue;
    matchedCount += units.length;
    const bStats = countStats(units);
    blocksHtml += `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem">
          <strong>${escapeHtml(b.name)}</strong>
          <span class="muted" style="font-size:0.82rem">${bStats.done}/${units.length} listas</span>
        </div>
        ${units
          .map((t) => {
            const st = getStatus(t.id);
            const badgeCls = st === "done" ? "badge-ok" : st === "review" ? "badge-warn" : "badge-muted";
            return `<a href="#teoria/ut-${t.ut}" class="teoria-unit-row">
              <span><strong>${escapeHtml(t.code)}</strong> · ${escapeHtml(t.title)}</span>
              <span class="badge ${badgeCls}">${statusLabels[st]}</span>
            </a>`;
          })
          .join("")}
      </div>
    `;
  }

  $main.innerHTML = `
    <h1>Teoría — Modo Sobrevivir al Final</h1>
    <div class="card">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem">
        <div>
          <strong>Camino al 6: ${stats.done} / ${stats.total} unidades (${pct}%)</strong>
          <div class="muted" style="font-size:0.85rem">Las 15 unidades canónicas resumidas y auditadas (sin Fotometría).</div>
        </div>
        <a href="#teoria/machete" class="btn btn-sm btn-primary" style="text-decoration:none">Machete de Fórmulas</a>
      </div>
      <div class="progress-track" style="margin-top:0.65rem"><div class="progress-fill" style="width:${pct}%"></div></div>
    </div>

    <input id="teoria-search" class="search-input" type="search" placeholder="Buscar tema, fórmula, tip en teoría…" value="${escapeHtml(state.teoriaSearch)}" />

    ${matchedCount ? `<div class="grid">${blocksHtml}</div>` : `<div class="card muted">No hay unidades de teoría que coincidan con "${escapeHtml(q)}".</div>`}
  `;
  applyMath($main);
}

function renderTeoriaUnit(utNum) {
  const order = state.meta.bloques.flatMap((b) => b.uts);
  const idx = order.indexOf(utNum);
  const t = state.teoria.find((x) => x.ut === utNum);
  if (!t || idx === -1) return renderTeoriaHome();

  const prevUt = idx > 0 ? state.teoria.find((x) => x.ut === order[idx - 1]) : null;
  const nextUt = idx < order.length - 1 ? state.teoria.find((x) => x.ut === order[idx + 1]) : null;

  $main.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.85rem">
      <a href="#teoria" class="btn btn-sm" style="text-decoration:none">← Volver a Teoría</a>
      <div style="display:flex;gap:0.4rem">
        <a href="#teoria/machete" class="btn btn-sm" style="text-decoration:none">Machete</a>
        <a href="#ut-${utNum}" class="btn btn-sm btn-primary" style="text-decoration:none">Practicar UT ${utNum} →</a>
      </div>
    </div>

    ${renderTeoriaArticle(t)}

    <div class="teoria-nav">
      ${
        prevUt
          ? `<a href="#teoria/ut-${prevUt.ut}" class="teoria-nav-btn">
              <span class="muted" style="font-size:0.78rem">← Unidad anterior</span>
              <strong>${escapeHtml(prevUt.code)}: ${escapeHtml(prevUt.title)}</strong>
            </a>`
          : `<div style="flex:1 1 220px"></div>`
      }
      ${
        nextUt
          ? `<a href="#teoria/ut-${nextUt.ut}" class="teoria-nav-btn" style="text-align:right">
              <span class="muted" style="font-size:0.78rem">Siguiente unidad →</span>
              <strong>${escapeHtml(nextUt.code)}: ${escapeHtml(nextUt.title)}</strong>
            </a>`
          : `<a href="#teoria/machete" class="teoria-nav-btn" style="text-align:right;border-color:var(--accent)">
              <span class="muted" style="font-size:0.78rem">¡Última unidad! →</span>
              <strong>Abrir Machete de Fórmulas</strong>
            </a>`
      }
    </div>
  `;
  applyMath($main);
}

function renderMachete() {
  const order = state.meta.bloques.flatMap((b) => b.uts);
  const q = state.macheteSearch.trim().toLowerCase();
  const orderedUnits = order
    .map((ut) => state.teoria.find((x) => x.ut === ut))
    .filter((t) => t && (state.macheteBlock === "all" || t.bloque === state.macheteBlock))
    .filter((t) => {
      if (!q) return true;
      const hay = [t.code, t.title, ...(t.formulas || []).map((f) => `${f.name} ${f.meaning} ${f.intuition}`)].join(" ").toLowerCase();
      return hay.includes(q);
    });

  const filterBtns = [
    `<button class="btn btn-sm ${state.macheteBlock === "all" ? "btn-primary" : ""}" data-mblock="all">Todos los bloques</button>`,
    ...state.meta.bloques.map(
      (b) => `<button class="btn btn-sm ${state.macheteBlock === b.name ? "btn-primary" : ""}" data-mblock="${escapeHtml(b.name)}">${escapeHtml(b.name)}</button>`
    ),
  ].join("");

  const listHtml = orderedUnits
    .map(
      (t) => `<div class="card">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.75rem">
          <div>
            <span class="item-id">${escapeHtml(t.bloque)} · ${escapeHtml(t.code)}</span>
            <h3 class="item-title">${escapeHtml(t.title)}</h3>
          </div>
          <div style="display:flex;gap:0.4rem">
            <a href="#teoria/ut-${t.ut}" class="btn btn-sm" style="text-decoration:none">Ver teoría</a>
            <a href="#ut-${t.ut}" class="btn btn-sm" style="text-decoration:none">Practicar</a>
          </div>
        </div>
        ${(t.formulas || [])
          .map(
            (f) => `<div class="machete-item">
              <div class="formula-name">${escapeHtml(f.name)}</div>
              <div class="formula-math">$$${escapeHtml(f.latex)}$$</div>
              <div class="md-body" style="font-size:0.86rem">${renderMarkdown(f.intuition)}</div>
            </div>`
          )
          .join("")}
      </div>`
    )
    .join("");

  $main.innerHTML = `
    <h1>Machete de Fórmulas (15 unidades)</h1>
    <p class="muted" style="margin-top:-0.4rem">Todas las fórmulas esenciales por unidad, filtrables por bloque y traducidas al criollo.</p>
    <input id="machete-search" class="search-input" type="search" placeholder="Filtrar fórmula o tema…" value="${escapeHtml(state.macheteSearch)}" />
    <div class="filters">${filterBtns}</div>
    ${listHtml || `<div class="card muted">No hay fórmulas que coincidan con el filtro actual.</div>`}
  `;
  applyMath($main);
}

function buildPracticaCopyText(it, unitName) {
  const statement = String(it.statement_md || "")
    .replace(/<img\b[^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const images = it.images || [];
  const imageNote = images.length
    ? `> Nota: este ejercicio requiere adjuntar al mensaje ${images.length === 1 ? "la siguiente imagen" : "las siguientes imágenes"}: ${images
        .map((name) => `\`${name}\``)
        .join(", ")}.`
    : "";

  let resolution;
  if (Array.isArray(it.resolution?.sections)) {
    resolution = it.resolution.sections
      .map((sec) => {
        const parts = [`### ${sec.title}`, sec.summary];
        for (const step of sec.steps || []) {
          parts.push(step.summary ? `**${step.label}:** ${step.summary}` : `**${step.label}**`);
          if (step.content_md) parts.push(step.content_md.trim());
          if (step.diagram?.caption) parts.push(`> Diagrama: ${step.diagram.caption}`);
        }
        return parts.filter(Boolean).join("\n\n");
      })
      .join("\n\n");
  } else {
    resolution = String(it.solution_md || "").trim();
  }

  return [
    `# Unidad ${it.ut}${unitName ? ` — ${unitName}` : ""}`,
    `## Tema: ${it.title}`,
    `## Enunciado\n${statement}`,
    imageNote,
    `## Resolución\n${resolution}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function legacyCopy(text) {
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement("textarea"), { value: text });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

const copyTimers = new WeakMap();
let lastCopyMessage = "";

function reportCopy(btn, ok) {
  const status = btn.nextElementSibling;
  clearTimeout(copyTimers.get(btn));
  const message = ok ? "Copiado ✓" : "Error al copiar";
  status.textContent = "";
  status.dataset.state = ok ? "ok" : "failed";
  btn.toggleAttribute("data-copied", ok);
  btn.toggleAttribute("data-failed", !ok);
  requestAnimationFrame(() => {
    let announced = message;
    if (announced === lastCopyMessage) announced += "\u00A0";
    lastCopyMessage = announced;
    status.textContent = announced;
  });
  copyTimers.set(
    btn,
    setTimeout(() => {
      status.textContent = "";
      delete status.dataset.state;
      btn.removeAttribute("data-copied");
      btn.removeAttribute("data-failed");
    }, 2000)
  );
}

async function copyPracticaText(btn, text) {
  if (!text) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    ok = legacyCopy(text);
  }
  reportCopy(btn, ok);
}

function renderPracticaSolution(it) {
  if (!it.resolution || !Array.isArray(it.resolution.sections)) {
    return `<div class="md-body">${renderMarkdown(it.solution_md)}</div>`;
  }
  const sectionsHtml = it.resolution.sections
    .map((sec) => {
      const stepsHtml = (sec.steps || [])
        .map((step) => {
          const diagramHtml = step.diagram
            ? `<figure class="fbd-figure">${step.diagram.svg}<figcaption class="fbd-caption">${escapeHtml(step.diagram.caption)}</figcaption></figure>`
            : "";
          const bodyHtml = step.content_md
            ? `<div class="sol-step-body md-body">${renderMarkdown(step.content_md)}</div>`
            : "";
          return `<li class="sol-step">
            <div class="sol-step-head">
              <span class="sol-step-badge">${escapeHtml(step.label)}</span>
              <p class="sol-step-summary">${escapeHtml(step.summary)}</p>
            </div>
            ${diagramHtml}
            ${bodyHtml}
          </li>`;
        })
        .join("");
      return `<section class="sol-section">
        <h4 class="sol-section-title">${escapeHtml(sec.title)}</h4>
        <p class="sol-section-summary">${escapeHtml(sec.summary)}</p>
        <ol class="sol-steps">${stepsHtml}</ol>
      </section>`;
    })
    .join("");
  return `<div class="sol-structured">${sectionsHtml}</div>`;
}

function renderUnit(utNum) {
  const uMeta = state.meta.units.find((x) => x.ut === utNum);
  if (!uMeta) return renderDashboard();

  const tItem = state.teoria.find((x) => x.ut === utNum);
  const pList = state.practica.filter((x) => x.ut === utNum);
  const dList = state.demo.filter((x) => x.ut === utNum);
  const mList = state.mc.filter((x) => x.ut === utNum);

  const curRaw = state.activeTab === "practica" ? pList : state.activeTab === "demo" ? dList : mList;
  const filtered = state.activeTab === "teoria" ? [] : filterList(curRaw);

  let html = `
    <div class="item-id">${escapeHtml(uMeta.bloque)}</div>
    <h1 style="margin-top:0.2rem">UT ${utNum} — ${escapeHtml(uMeta.name)}</h1>

    <div class="tabs">
      <button class="tab-btn ${state.activeTab === "teoria" ? "active" : ""}" data-tab="teoria">0. Teoría</button>
      <button class="tab-btn ${state.activeTab === "practica" ? "active" : ""}" data-tab="practica">1. Práctica (${pList.length})</button>
      <button class="tab-btn ${state.activeTab === "demo" ? "active" : ""}" data-tab="demo">2. Desarrollo (${dList.length})</button>
      <button class="tab-btn ${state.activeTab === "mc" ? "active" : ""}" data-tab="mc">3. Multiple Choice (${mList.length})</button>
    </div>
  `;

  if (state.activeTab === "teoria") {
    html += tItem ? renderTeoriaArticle(tItem) : `<div class="card muted">Sin teoría disponible para esta unidad.</div>`;
    html += `<div style="margin-top:0.5rem"><a href="#teoria/machete" class="btn btn-sm" style="text-decoration:none">Ver Machete completo de fórmulas →</a></div>`;
    $main.innerHTML = html;
    applyMath($main);
    return;
  }

  html += `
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
          <div class="practice-actions">
            <button type="button" class="btn btn-sm toggle-sol" aria-expanded="false" data-closed-label="Ver resolución">Ver resolución</button>
            <button type="button" class="btn btn-sm copy-practica" data-copy-id="${escapeHtml(it.id)}">Copiar</button>
            <span class="copy-status" role="status"></span>
          </div>
          <div class="solution-box hidden">${renderPracticaSolution(it)}</div>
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

function shuffleCopy(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function stopSimTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
  state.timerRunning = false;
}

function formatTimer(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function timerBadgeClass(sec) {
  if (sec <= 0) return "badge-err";
  if (sec <= 600) return "badge-warn";
  return "badge-ok";
}

function updateTimerDom() {
  const el = document.getElementById("sim-timer-display");
  if (el) {
    el.textContent = formatTimer(state.timerSeconds);
    el.className = `badge sim-timer ${timerBadgeClass(state.timerSeconds)}`;
  }
  const btn = document.getElementById("sim-timer-toggle");
  if (btn) btn.textContent = state.timerRunning ? "Pausar" : "Iniciar";
}

function toggleSimTimer() {
  if (state.timerRunning) {
    stopSimTimer();
    updateTimerDom();
    return;
  }
  if (state.timerSeconds <= 0) state.timerSeconds = 3600;
  state.timerRunning = true;
  state.timerInterval = setInterval(() => {
    state.timerSeconds = Math.max(0, state.timerSeconds - 1);
    if (state.timerSeconds === 0) stopSimTimer();
    updateTimerDom();
  }, 1000);
  updateTimerDom();
}

function generateFinalSimulacro(onlyPending) {
  const pickPool = (arr) => {
    if (!onlyPending) return arr;
    const pend = arr.filter((x) => getStatus(x.id) !== "done");
    return pend.length ? pend : arr;
  };

  const demoPool = shuffleCopy(pickPool(state.demo));
  const demo = demoPool[0] || state.demo[0];

  const pracPool = shuffleCopy(pickPool(state.practica));
  const p1 = pracPool[0] || state.practica[0];
  let p2 = pracPool.find((x) => x.id !== p1.id && x.bloque !== p1.bloque);
  if (!p2) p2 = state.practica.find((x) => x.id !== p1.id && x.bloque !== p1.bloque) || pracPool[1] || state.practica[1];

  const mcPool = shuffleCopy(pickPool(state.mc));
  const mcs = [];
  const usedUts = new Set();
  for (const q of mcPool) {
    if (mcs.length >= 4) break;
    if (!usedUts.has(q.ut)) {
      mcs.push(q);
      usedUts.add(q.ut);
    }
  }
  for (const q of mcPool) {
    if (mcs.length >= 4) break;
    if (!mcs.some((m) => m.id === q.id)) mcs.push(q);
  }

  stopSimTimer();
  state.timerSeconds = 3600;
  state.finalExam = {
    demo,
    practicas: [p1, p2].filter(Boolean),
    mcs,
    mcAnswers: {},
    selfScores: {},
    submitted: false,
  };
}

function calcFinalScore(ex) {
  let mcPts = 0;
  for (const q of ex.mcs) {
    if ((q.correct || []).includes(ex.mcAnswers[q.id])) mcPts++;
  }
  let openPts = ex.selfScores[ex.demo.id] || 0;
  for (const p of ex.practicas) openPts += ex.selfScores[p.id] || 0;
  return { mcPts, openPts, total: mcPts + openPts };
}

function renderSelfGradeControls(itemId, currentPts) {
  return `<div class="sim-self-grade">
    <span class="muted">Autoevaluación (pts):</span>
    ${[0, 1, 2]
      .map(
        (pts) =>
          `<button type="button" class="btn btn-sm ${currentPts === pts ? "btn-primary" : ""}" data-self-id="${escapeHtml(itemId)}" data-self-pts="${pts}">${pts} pt${pts === 1 ? "" : "s"}</button>`
      )
      .join("")}
  </div>`;
}

function renderFinalSimulacro() {
  if (!state.finalExam) generateFinalSimulacro(false);
  const ex = state.finalExam;
  const score = calcFinalScore(ex);

  let html = `
    <div class="card sim-toolbar">
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center">
        <button id="final-new-all" class="btn btn-sm btn-primary">Nuevo Final (todos)</button>
        <button id="final-new-pend" class="btn btn-sm">Nuevo Final (no dominados)</button>
      </div>
      <div class="sim-timer-group">
        <span id="sim-timer-display" class="badge sim-timer ${timerBadgeClass(state.timerSeconds)}">${formatTimer(state.timerSeconds)}</span>
        <button id="sim-timer-toggle" class="btn btn-sm">${state.timerRunning ? "Pausar" : "Iniciar"}</button>
        <button id="sim-timer-reset" class="btn btn-sm">Reiniciar 60:00</button>
      </div>
      ${
        ex.submitted
          ? `<div class="sim-verdict">
              <span class="badge ${score.total >= 6 ? "badge-ok" : "badge-err"}" style="font-size:0.92rem">
                Puntaje: ${score.total} / 10 — ${score.total >= 6 ? "APROBADO" : "A REPASAR"}
              </span>
              <span class="muted" style="font-size:0.82rem">MC: ${score.mcPts}/4 · Desarrollo+Práctica: ${score.openPts}/6</span>
            </div>`
          : `<div class="muted" style="font-size:0.82rem;flex-basis:100%">Formato real: 1 Desarrollo (2 pts) + 2 Práctica de bloques distintos (4 pts) + 4 Multiple Choice (4 pts). Se aprueba con 6/10 en ≤ 60 min.</div>`
      }
    </div>
  `;

  if (ex.demo) {
    const d = ex.demo;
    html += `
      <article class="card">
        <div class="item-header">
          <div>
            <div class="item-id">Consigna 1 · Desarrollo (2 pts) · UT ${d.ut} · ${escapeHtml(d.id)}</div>
            <h3 class="item-title">${escapeHtml(d.title)}</h3>
          </div>
          ${ex.submitted ? renderStatusButtons(d.id, "demo", d.ut) : ""}
        </div>
        <div class="md-body">${renderMarkdown(d.prompt_md)}</div>
        ${
          ex.submitted
            ? `${renderSelfGradeControls(d.id, ex.selfScores[d.id])}
               <div class="solution-box md-body">${renderMarkdown(d.derivation_md)}</div>`
            : ""
        }
      </article>
    `;
  }

  ex.practicas.forEach((p, idx) => {
    html += `
      <article class="card">
        <div class="item-header">
          <div>
            <div class="item-id">Consigna ${idx + 2} · Práctica (2 pts) · UT ${p.ut} (${escapeHtml(p.bloque)}) · ${escapeHtml(p.id)}</div>
            <h3 class="item-title">${escapeHtml(p.title)}</h3>
          </div>
          ${ex.submitted ? renderStatusButtons(p.id, "practica", p.ut) : ""}
        </div>
        <div class="md-body">${renderMarkdown(p.statement_md)}</div>
        ${
          ex.submitted
            ? `${renderSelfGradeControls(p.id, ex.selfScores[p.id])}
               <div class="solution-box">${renderPracticaSolution(p)}</div>`
            : ""
        }
      </article>
    `;
  });

  ex.mcs.forEach((q, idx) => {
    const chosen = ex.mcAnswers[q.id];
    const opts = (q.options || [])
      .map((o) => {
        let cls = "mc-opt";
        if (ex.submitted) {
          if ((q.correct || []).includes(o.letra)) cls += " correct";
          else if (chosen === o.letra) cls += " wrong";
        } else if (chosen === o.letra) {
          cls += " selected";
        }
        return `<button class="${cls}" aria-pressed="${chosen === o.letra}" data-final-mc="${escapeHtml(q.id)}" data-final-opt="${escapeHtml(o.letra)}">
          <strong>${escapeHtml(o.letra)})</strong> ${renderMarkdown(o.texto).replace(/<\/?p>/g, "")}
        </button>`;
      })
      .join("");

    const imgsHtml = (q.images || [])
      .filter((im) => !(q.question_md || "").includes(im))
      .map((im) => `<img class="item-img" src="/img/${escapeHtml(im)}" alt="Figura ${q.id}" loading="lazy" />`)
      .join("");

    html += `
      <article class="card">
        <div class="item-header">
          <div class="item-id">Consigna ${idx + 4} · Multiple Choice (1 pt) · UT ${q.ut} · ${escapeHtml(q.id)}</div>
          ${ex.submitted ? renderStatusButtons(q.id, "mc", q.ut) : ""}
        </div>
        <div class="md-body">${renderMarkdown(q.question_md)}</div>
        ${imgsHtml}
        <div class="mc-options">${opts || `<div class="muted">Pregunta sin opciones de letra: ${escapeHtml(q.correct_text)}</div>`}</div>
        ${
          ex.submitted
            ? `<div class="just-box md-body"><strong>Correcta:</strong> ${escapeHtml((q.correct || []).join(", ") || q.correct_text)}<br/>${renderMarkdown(q.justification)}</div>`
            : ""
        }
      </article>
    `;
  });

  if (!ex.submitted) {
    html += `<button id="final-submit" class="btn btn-primary btn-block">Corregir y revelar soluciones</button>`;
  }
  return html;
}

function renderExamenesReales() {
  if (!state.examenes.length) {
    return `<div class="card muted">No hay exámenes reales cargados todavía.</div>`;
  }
  const typeLabel = { demo: "Desarrollo", practica: "Práctica", mc: "Multiple Choice" };
  return state.examenes
    .map(
      (ex) => `
      <div class="card">
        <div class="item-header">
          <div>
            <div class="item-id">${escapeHtml(ex.date)} · ${ex.duration_min} min · ${ex.total_points} pts (aprueba con ${ex.pass_points})</div>
            <h2 class="item-title">${escapeHtml(ex.title)}</h2>
          </div>
          <div style="display:flex;gap:0.4rem">
            <button type="button" id="reales-open-all" class="btn btn-sm">Expandir todo</button>
            <button type="button" id="reales-close-all" class="btn btn-sm">Ocultar todo</button>
          </div>
        </div>
        <p class="muted" style="margin:0.25rem 0 0">${escapeHtml(ex.summary || "")}</p>
      </div>
      ${ex.items
        .map(
          (it) => `<article class="card">
            <div class="exam-item-meta">
              <span class="badge badge-muted">Consigna ${it.num} · ${it.points} pt${it.points === 1 ? "" : "s"}</span>
              <span class="badge badge-muted">${typeLabel[it.type] || it.type}</span>
              <a href="#ut-${it.ut}" class="btn btn-sm" style="text-decoration:none">Ir a UT ${it.ut}</a>
            </div>
            <h3 class="item-title">${escapeHtml(it.title)}</h3>
            <div class="md-body" style="margin-top:0.45rem">${renderMarkdown(it.prompt_md)}</div>
            ${
              it.diagram
                ? `<figure class="fbd-figure">${it.diagram.svg}<figcaption class="fbd-caption">${escapeHtml(it.diagram.caption)}</figcaption></figure>`
                : ""
            }
            <div class="practice-actions">
              <button type="button" class="btn btn-sm toggle-sol" aria-expanded="false" data-closed-label="Ver resolución">Ver resolución</button>
            </div>
            <div class="solution-box hidden md-body">${renderMarkdown(it.solution_md)}</div>
          </article>`
        )
        .join("")}
    `
    )
    .join("");
}

function generateSimulacro(onlyPending) {
  const pool = onlyPending ? state.mc.filter((x) => getStatus(x.id) !== "done") : state.mc;
  const copy = shuffleCopy(pool);
  state.simQuestions = copy.slice(0, 4);
  state.simAnswers = {};
  state.simSubmitted = false;
}

function renderMc4Simulacro() {
  if (!state.simQuestions.length) generateSimulacro(false);
  let score = 0;
  if (state.simSubmitted) {
    for (const q of state.simQuestions) {
      if ((q.correct || []).includes(state.simAnswers[q.id])) score++;
    }
  }

  let html = `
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
  return html;
}

function renderSimulacro() {
  const modeTabs = `
    <h1>Simulacro de Final</h1>
    <div class="tabs">
      <button type="button" class="tab-btn ${state.simMode === "final" ? "active" : ""}" data-sim-mode="final">Examen Final (10 pts · 60 min)</button>
      <button type="button" class="tab-btn ${state.simMode === "reales" ? "active" : ""}" data-sim-mode="reales">Exámenes Reales (${state.examenes.length})</button>
      <button type="button" class="tab-btn ${state.simMode === "mc4" ? "active" : ""}" data-sim-mode="mc4">Rápido (4 MC)</button>
    </div>
  `;

  let body = "";
  if (state.simMode === "final") body = renderFinalSimulacro();
  else if (state.simMode === "reales") body = renderExamenesReales();
  else body = renderMc4Simulacro();

  $main.innerHTML = modeTabs + body;
  applyMath($main);
}

function renderRoadmap() {
  const cd = getExamCountdown();
  const curWeek = getCurrentRoadmapWeek(cd.todayIso);
  const coreItems = [...state.teoria, ...state.practica, ...state.demo];
  const coreStats = countStats(coreItems);
  const mcStats = countStats(state.mc);
  const allStats = countStats(getAllItems());

  const weeksHtml = ROADMAP_WEEKS.map((w) => {
    const isCurrent = w.id === curWeek.id;
    if (w.isSprint) {
      const tStats = countStats(state.teoria);
      const pStats = countStats(state.practica);
      const dStats = countStats(state.demo);
      return `<article class="card roadmap-week ${isCurrent ? "current" : ""}">
        <div class="item-header">
          <div>
            <div class="item-id">${escapeHtml(w.label)}</div>
            <h3 class="item-title">${escapeHtml(w.title)}</h3>
          </div>
          <span class="badge ${isCurrent ? "badge-ok" : "badge-muted"}">${isCurrent ? "Semana actual" : "Recta final"}</span>
        </div>
        <p class="muted" style="margin:0.2rem 0 0.6rem;font-size:0.88rem">${escapeHtml(w.focus)}</p>
        <div class="roadmap-metrics">
          <span>Teoría: <strong>${tStats.done}/${tStats.total}</strong></span>
          <span>Práctica: <strong>${pStats.done}/${pStats.total}</strong></span>
          <span>Desarrollo: <strong>${dStats.done}/${dStats.total}</strong></span>
          <span>Repasar pendientes: <strong>${allStats.review}</strong></span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct(coreStats)}%"></div></div>
        <div class="roadmap-chips">
          <a href="#simulacro" class="roadmap-chip">Simulacro Final (10 pts · 60 min)</a>
          <a href="#teoria/machete" class="roadmap-chip">Machete a libro cerrado</a>
          <a href="#dashboard" class="roadmap-chip">Ver tablero general</a>
        </div>
      </article>`;
    }

    const utSet = new Set(w.uts);
    const wCore = coreItems.filter((x) => utSet.has(x.ut));
    const wMc = state.mc.filter((x) => utSet.has(x.ut));
    const cs = countStats(wCore);
    const ms = countStats(wMc);
    const corePct = progressPct(cs);
    const badgeCls = isCurrent ? "badge-ok" : corePct === 100 ? "badge-ok" : "badge-muted";
    const badgeText = isCurrent ? "Semana actual" : corePct === 100 ? "Core listo" : "Pendiente";

    const chips = w.uts
      .map(
        (ut) =>
          `<a href="#teoria/ut-${ut}" class="roadmap-chip">Teoría UT ${ut}</a><a href="#ut-${ut}" class="roadmap-chip">UT ${ut} · Práctica/Demos/MC</a>`
      )
      .join("");

    return `<article class="card roadmap-week ${isCurrent ? "current" : ""}">
      <div class="item-header">
        <div>
          <div class="item-id">${escapeHtml(w.label)}</div>
          <h3 class="item-title">${escapeHtml(w.title)}</h3>
        </div>
        <span class="badge ${badgeCls}">${badgeText}</span>
      </div>
      <p class="muted" style="margin:0.2rem 0 0.6rem;font-size:0.88rem">${escapeHtml(w.focus)}</p>
      <div class="roadmap-metrics">
        <span>Core (T+P+D): <strong>${cs.done}/${cs.total} (${corePct}%)</strong></span>
        <span>MC: <strong>${ms.done}/${ms.total} (${progressPct(ms)}%)</strong></span>
        <span>Repasar: <strong>${cs.review + ms.review}</strong></span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${corePct}%"></div></div>
      <div class="roadmap-chips">${chips}</div>
    </article>`;
  }).join("");

  $main.innerHTML = `
    <h1>Roadmap al Final — 18/02/2027</h1>
    <div class="card roadmap-hero">
      <div class="item-header" style="margin-bottom:0.4rem">
        <div>
          <div class="item-id">Objetivo: Aprobar (≥ 6/10) · 8 semanas</div>
          <strong>${escapeHtml(cd.label)} · ${escapeHtml(curWeek.label)}</strong>
        </div>
        <span class="badge ${cd.daysLeft <= 10 ? "badge-warn" : "badge-ok"}" style="font-size:0.9rem">${escapeHtml(cd.label)}</span>
      </div>
      <div class="roadmap-metrics">
        <span>Core (Teoría+Práctica+Demos): <strong>${coreStats.done}/${coreStats.total} (${progressPct(coreStats)}%)</strong></span>
        <span>Multiple Choice: <strong>${mcStats.done}/${mcStats.total} (${progressPct(mcStats)}%)</strong></span>
        <span>En Repasar: <strong>${allStats.review}</strong></span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${progressPct(coreStats)}%"></div></div>
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-top:0.65rem">
        <a href="#simulacro" class="btn btn-sm btn-primary" style="text-decoration:none">Simulacro Final (10 pts)</a>
        <a href="#teoria/machete" class="btn btn-sm" style="text-decoration:none">Machete de Fórmulas</a>
      </div>
    </div>
    ${weeksHtml}
  `;
}

function route() {
  const hash = location.hash || "#dashboard";
  if (hash !== "#simulacro") stopSimTimer();
  renderSidebar();
  refreshNavProgress();
  closeMobileSidebar();

  if (hash === "#roadmap") return renderRoadmap();
  if (hash === "#simulacro") return renderSimulacro();
  if (hash === "#teoria") return renderTeoriaHome();
  if (hash === "#teoria/machete") return renderMachete();
  const mt = hash.match(/^#teoria\/ut-(\d+)$/);
  if (mt) return renderTeoriaUnit(Number(mt[1]));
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

  const tabBtn = e.target.closest(".tab-btn[data-tab]");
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

  const mbBtn = e.target.closest("[data-mblock]");
  if (mbBtn) {
    state.macheteBlock = mbBtn.dataset.mblock;
    route();
    return;
  }

  const copyBtn = e.target.closest(".copy-practica");
  if (copyBtn) {
    const item = state.practica.find((x) => x.id === copyBtn.dataset.copyId);
    if (!item) return;
    const unitName = state.meta.units.find((u) => u.ut === item.ut)?.name || "";
    copyPracticaText(copyBtn, buildPracticaCopyText(item, unitName));
    return;
  }

  const solBtn = e.target.closest(".toggle-sol");
  if (solBtn) {
    const box = solBtn.closest("article").querySelector(".solution-box");
    box.classList.toggle("hidden");
    const isOpen = !box.classList.contains("hidden");
    const closedLabel = solBtn.dataset.closedLabel || (solBtn.textContent.includes("desarrollo") ? "Ver desarrollo" : "Ver resolución");
    solBtn.dataset.closedLabel = closedLabel;
    solBtn.setAttribute("aria-expanded", String(isOpen));
    solBtn.textContent = isOpen ? "Ocultar" : closedLabel;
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
  const simModeBtn = e.target.closest("[data-sim-mode]");
  if (simModeBtn) {
    state.simMode = simModeBtn.dataset.simMode;
    if (state.simMode !== "final") stopSimTimer();
    renderSimulacro();
    return;
  }
  if (e.target.id === "sim-timer-toggle") {
    toggleSimTimer();
    return;
  }
  if (e.target.id === "sim-timer-reset") {
    stopSimTimer();
    state.timerSeconds = 3600;
    updateTimerDom();
    return;
  }
  if (e.target.id === "final-new-all") {
    generateFinalSimulacro(false);
    renderSimulacro();
    return;
  }
  if (e.target.id === "final-new-pend") {
    generateFinalSimulacro(true);
    renderSimulacro();
    return;
  }
  if (e.target.id === "final-submit" && state.finalExam) {
    stopSimTimer();
    state.finalExam.submitted = true;
    renderSimulacro();
    return;
  }
  const finalMcOpt = e.target.closest("[data-final-mc]");
  if (finalMcOpt && state.finalExam && !state.finalExam.submitted) {
    state.finalExam.mcAnswers[finalMcOpt.dataset.finalMc] = finalMcOpt.dataset.finalOpt;
    renderSimulacro();
    return;
  }
  const selfBtn = e.target.closest("[data-self-id]");
  if (selfBtn && state.finalExam) {
    state.finalExam.selfScores[selfBtn.dataset.selfId] = Number(selfBtn.dataset.selfPts);
    renderSimulacro();
    return;
  }
  if (e.target.id === "reales-open-all" || e.target.id === "reales-close-all") {
    const open = e.target.id === "reales-open-all";
    $main.querySelectorAll(".solution-box").forEach((box) => box.classList.toggle("hidden", !open));
    $main.querySelectorAll(".toggle-sol").forEach((btn) => {
      const closedLabel = btn.dataset.closedLabel || "Ver resolución";
      btn.dataset.closedLabel = closedLabel;
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Ocultar" : closedLabel;
    });
    return;
  }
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
  if (e.target.id === "search-box" || e.target.id === "teoria-search" || e.target.id === "machete-search") {
    const id = e.target.id;
    const pos = e.target.selectionStart;
    if (id === "search-box") state.search = e.target.value;
    else if (id === "teoria-search") state.teoriaSearch = e.target.value;
    else state.macheteSearch = e.target.value;
    route();
    const box = document.getElementById(id);
    if (box) {
      box.focus();
      box.setSelectionRange(pos, pos);
    }
  }
});

// Topbar & Sidebar controls
$menuBtn.addEventListener("click", () => {
  if (mobileNav.matches) {
    const open = !$sidebar.classList.contains("open");
    $sidebar.classList.toggle("open", open);
    $backdrop.classList.toggle("hidden", !open);
  } else {
    $sidebar.classList.toggle("collapsed");
  }
  syncSidebarToggle();
});
$backdrop.addEventListener("click", closeMobileSidebar);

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
    const [meta, teoria, practica, demo, mc, examenes] = await Promise.all([
      fetchJson("/data/meta.json"),
      fetchJson("/data/teoria.json"),
      fetchJson("/data/practica.json"),
      fetchJson("/data/demostraciones.json"),
      fetchJson("/data/mc.json"),
      fetchJson("/data/examenes_reales.json").catch(() => []),
    ]);
    state.meta = meta;
    state.teoria = teoria;
    state.practica = practica;
    state.demo = demo;
    state.mc = mc;
    state.examenes = examenes;
    await syncFromServer();
    route();
  } catch (err) {
    $main.innerHTML = `<div class="card">Error al cargar la Wiki: ${escapeHtml(String(err))}</div>`;
  }
})();
