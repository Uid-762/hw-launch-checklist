(function () {
  "use strict";

  const DATA = window.HW_CHECKLIST;
  if (!DATA) {
    document.body.innerHTML = "<p style='padding:2rem;font-family:monospace'>Checklist data failed to load.</p>";
    return;
  }

  const STORAGE_KEY = "hw-launch-checklist:v1";
  const WEIGHTS = { critical: 3, major: 2, minor: 1 };
  const phases = DATA.phases;
  const checks = DATA.checks;
  const phaseById = Object.fromEntries(phases.map((phase) => [phase.id, phase]));
  const checkById = Object.fromEntries(checks.map((check) => [check.id, check]));
  const checksByPhase = Object.fromEntries(phases.map((phase) => [phase.id, []]));
  for (const check of checks) checksByPhase[check.phase].push(check);

  const els = {
    rail: document.getElementById("rail"),
    navBackdrop: document.getElementById("navBackdrop"),
    menuButton: document.getElementById("menuButton"),
    projectInput: document.getElementById("projectInput"),
    revisionInput: document.getElementById("revisionInput"),
    saveStatus: document.getElementById("saveStatus"),
    phaseNav: document.getElementById("phaseNav"),
    overviewNavCount: document.getElementById("overviewNavCount"),
    railScore: document.getElementById("railScore"),
    railBar: document.getElementById("railBar"),
    railSummary: document.getElementById("railSummary"),
    exportRailButton: document.getElementById("exportRailButton"),
    jsonRailButton: document.getElementById("jsonRailButton"),
    resetButton: document.getElementById("resetButton"),
    breadcrumb: document.getElementById("breadcrumb"),
    searchInput: document.getElementById("searchInput"),
    importButton: document.getElementById("importButton"),
    exportButton: document.getElementById("exportButton"),
    printButton: document.getElementById("printButton"),
    overviewView: document.getElementById("overviewView"),
    phaseView: document.getElementById("phaseView"),
    searchView: document.getElementById("searchView"),
    heroProject: document.getElementById("heroProject"),
    checkTotalLabel: document.getElementById("checkTotalLabel"),
    phaseTotalLabel: document.getElementById("phaseTotalLabel"),
    scoreRing: document.getElementById("scoreRing"),
    scoreValue: document.getElementById("scoreValue"),
    scoreVerdict: document.getElementById("scoreVerdict"),
    scoreDone: document.getElementById("scoreDone"),
    scoreOpen: document.getElementById("scoreOpen"),
    scoreNa: document.getElementById("scoreNa"),
    criticalStat: document.getElementById("criticalStat"),
    phasesClearStat: document.getElementById("phasesClearStat"),
    openStat: document.getElementById("openStat"),
    updatedStat: document.getElementById("updatedStat"),
    phaseCards: document.getElementById("phaseCards"),
    criticalCount: document.getElementById("criticalCount"),
    criticalList: document.getElementById("criticalList"),
    phaseEyebrow: document.getElementById("phaseEyebrow"),
    phaseTitle: document.getElementById("phaseTitle"),
    phaseDescription: document.getElementById("phaseDescription"),
    phaseScore: document.getElementById("phaseScore"),
    phaseBar: document.getElementById("phaseBar"),
    phaseSummary: document.getElementById("phaseSummary"),
    statusFilters: document.getElementById("statusFilters"),
    severityFilters: document.getElementById("severityFilters"),
    clearFilters: document.getElementById("clearFilters"),
    checksList: document.getElementById("checksList"),
    searchTitle: document.getElementById("searchTitle"),
    searchDescription: document.getElementById("searchDescription"),
    searchResults: document.getElementById("searchResults"),
    reviewCriticalButton: document.getElementById("reviewCriticalButton"),
    overviewExportButton: document.getElementById("overviewExportButton"),
    clearSearchButton: document.getElementById("clearSearchButton"),
    printRoot: document.getElementById("printRoot"),
    toast: document.getElementById("toast"),
    fileInput: document.getElementById("fileInput"),
  };

  let state = {
    project: "Project Nighthawk",
    revision: "A",
    checks: {},
    updatedAt: null,
  };
  let currentView = "overview";
  let currentPhase = phases[0].id;
  let searchQuery = "";
  let statusFilter = "all";
  let severityFilter = "all";
  let searchReturn = {
    view: "overview",
    phase: phases[0].id,
    status: "all",
    severity: "all",
  };
  let saveTimer = null;
  let toastTimer = null;

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeState(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const normalized = {
      project: String(source.project || "Project Nighthawk").slice(0, 62),
      revision: String(source.revision || "A").slice(0, 14),
      checks: {},
      updatedAt: source.updatedAt || null,
    };
    if (source.checks && typeof source.checks === "object") {
      for (const check of checks) {
        const entry = source.checks[check.id];
        if (!entry) continue;
        const status = entry.status === "done" || entry.status === "na" ? entry.status : "open";
        const note = String(entry.note || "").slice(0, 240);
        if (status !== "open" || note) normalized.checks[check.id] = { status, note };
      }
    }
    return normalized;
  }

  function loadState() {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) state = normalizeState(JSON.parse(stored));
    } catch (error) {
      // Private browsing and file:// contexts can block localStorage.
    }
  }

  function saveStateNow() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      els.saveStatus.textContent = "SAVED " + shortTime(state.updatedAt);
    } catch (error) {
      els.saveStatus.textContent = "NOT SAVED";
    }
  }

  function persist() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveStateNow, 160);
  }

  function touch() {
    state.updatedAt = new Date().toISOString();
    els.saveStatus.textContent = "SAVING…";
    els.updatedStat.textContent = shortTime(state.updatedAt);
    persist();
  }

  function shortTime(iso) {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function toast(message, isError) {
    els.toast.textContent = message;
    els.toast.classList.toggle("error", Boolean(isError));
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2600);
  }

  function entryFor(id) {
    return state.checks[id] || { status: "open", note: "" };
  }

  function setStatus(id, status) {
    const existing = entryFor(id);
    const next = { status, note: existing.note || "" };
    if (next.status === "open" && !next.note) delete state.checks[id];
    else state.checks[id] = next;
    touch();
  }

  function setNote(id, note) {
    const existing = entryFor(id);
    const next = { status: existing.status || "open", note: String(note || "").slice(0, 240) };
    if (next.status === "open" && !next.note) delete state.checks[id];
    else state.checks[id] = next;
    touch();
  }

  function metricsFor(list) {
    let done = 0;
    let open = 0;
    let na = 0;
    let criticalOpen = 0;
    let weightedDone = 0;
    let weightedTotal = 0;
    for (const check of list) {
      const status = entryFor(check.id).status;
      if (status === "na") {
        na += 1;
        continue;
      }
      const weight = WEIGHTS[check.severity] || 1;
      weightedTotal += weight;
      if (status === "done") {
        done += 1;
        weightedDone += weight;
      } else {
        open += 1;
        if (check.severity === "critical") criticalOpen += 1;
      }
    }
    return {
      done,
      open,
      na,
      total: list.length,
      criticalOpen,
      score: weightedTotal ? Math.round((weightedDone / weightedTotal) * 100) : 0,
    };
  }

  function openCriticalChecks() {
    return checks.filter(
      (check) => check.severity === "critical" && entryFor(check.id).status === "open"
    );
  }

  function verdictFor(metrics) {
    if (metrics.criticalOpen > 0) return { text: "NOT READY", ready: false };
    if (metrics.score >= 100) return { text: "RELEASE CANDIDATE", ready: true };
    if (metrics.score >= 85) return { text: "CLOSING GAPS", ready: true };
    return { text: "EARLY REVIEW", ready: false };
  }

  function renderRail() {
    const metrics = metricsFor(checks);
    els.checkTotalLabel.textContent = String(checks.length);
    els.phaseTotalLabel.textContent = String(phases.length);
    const clearPhases = phases.filter((phase) => metricsFor(checksByPhase[phase.id]).criticalOpen === 0).length;
    els.railScore.textContent = metrics.score + "%";
    els.railBar.style.width = metrics.score + "%";
    els.railSummary.textContent = `${metrics.done} of ${metrics.total} checks complete`;
    els.overviewNavCount.textContent = `${metrics.done}/${metrics.total}`;
    els.criticalStat.textContent = String(metrics.criticalOpen);
    els.phasesClearStat.textContent = `${clearPhases} / ${phases.length}`;
    els.openStat.textContent = String(metrics.open);
    els.updatedStat.textContent = shortTime(state.updatedAt);
    els.updatedStat.title = state.updatedAt || "No local changes yet";
  }

  function renderNav() {
    const overviewButton = document.querySelector(".nav-overview");
    if (overviewButton) overviewButton.classList.toggle("active", currentView === "overview");
    els.phaseNav.innerHTML = phases
      .map((phase) => {
        const metrics = metricsFor(checksByPhase[phase.id]);
        const active = currentView === "phase" && currentPhase === phase.id ? " active" : "";
        return `
          <button class="nav-item${active}" type="button" data-phase="${escapeHtml(phase.id)}">
            <span class="nav-num">${phase.number}</span>
            <span class="nav-name">${escapeHtml(phase.short)}</span>
            <span class="nav-count">${metrics.done}/${metrics.total - metrics.na}</span>
            <span class="mini-bar" aria-hidden="true"><i style="width:${metrics.score}%"></i></span>
          </button>`;
      })
      .join("");
  }

  function renderOverview() {
    const metrics = metricsFor(checks);
    const verdict = verdictFor(metrics);
    const clearPhases = phases.filter((phase) => metricsFor(checksByPhase[phase.id]).criticalOpen === 0).length;

    els.scoreRing.style.setProperty("--score", String(metrics.score));
    els.scoreValue.textContent = String(metrics.score);
    els.scoreVerdict.textContent = verdict.text;
    els.scoreVerdict.classList.toggle("ready", verdict.ready);
    els.scoreDone.textContent = String(metrics.done);
    els.scoreOpen.textContent = String(metrics.open);
    els.scoreNa.textContent = String(metrics.na);
    els.criticalStat.textContent = String(metrics.criticalOpen);
    els.openStat.textContent = String(metrics.open);
    els.phasesClearStat.textContent = `${clearPhases} / ${phases.length}`;
    els.heroProject.textContent = state.project.toUpperCase();
    els.criticalCount.textContent = String(metrics.criticalOpen);

    els.phaseCards.innerHTML = phases
      .map((phase) => {
        const phaseMetrics = metricsFor(checksByPhase[phase.id]);
        const hasCritical = phaseMetrics.criticalOpen > 0;
        return `
          <button class="phase-card${hasCritical ? " has-critical" : ""}" type="button" data-phase="${escapeHtml(phase.id)}">
            <span class="phase-num">${phase.number}</span>
            <div>
              <h3>${escapeHtml(phase.title)}</h3>
              <small>${phaseMetrics.done} done · ${phaseMetrics.open} open${phaseMetrics.na ? ` · ${phaseMetrics.na} N/A` : ""}${
                hasCritical ? ` · <span class="critical-flag">${phaseMetrics.criticalOpen} critical</span>` : ""
              }</small>
            </div>
            <span class="phase-count">${phaseMetrics.score}%</span>
            <span class="phase-bar" aria-hidden="true"><i style="width:${phaseMetrics.score}%"></i></span>
          </button>`;
      })
      .join("");

    const criticals = openCriticalChecks();
    els.criticalList.innerHTML = criticals.length
      ? criticals
          .slice(0, 8)
          .map((check) => {
            const phase = phaseById[check.phase];
            return `
              <button class="critical-item" type="button" data-jump="${escapeHtml(check.id)}">
                <span>${phase.number}</span>
                <span>
                  <b>${escapeHtml(check.title)}</b>
                  <small>${escapeHtml(phase.short)} / ${escapeHtml(check.id)}</small>
                </span>
              </button>`;
          })
          .join("") +
        (criticals.length > 8
          ? `<div class="critical-more">+ ${criticals.length - 8} more in the phase view</div>`
          : "")
      : `<div class="critical-empty">No open critical checks.<br>Keep the evidence attached and re-check before the next gate.</div>`;

  }

  function matchesFilters(check) {
    const status = entryFor(check.id).status;
    if (statusFilter !== "all" && status !== statusFilter) return false;
    if (severityFilter !== "all" && check.severity !== severityFilter) return false;
    return true;
  }

  function matchesSearch(check, query) {
    if (!query) return true;
    const phase = phaseById[check.phase];
    return [
      check.id,
      check.title,
      check.why,
      check.evidence,
      check.tags.join(" "),
      phase.title,
      phase.short,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);
  }

  function renderCheckCard(check, options) {
    const entry = entryFor(check.id);
    const phase = phaseById[check.phase];
    const severityLabel = check.severity.toUpperCase();
    const toggleText = entry.status === "done" ? "✓" : entry.status === "na" ? "—" : "";
    const naText = entry.status === "na" ? "UNDO N/A" : "N/A";
    return `
      <article class="check-card severity-${escapeHtml(check.severity)} status-${escapeHtml(entry.status)}" data-check-id="${escapeHtml(check.id)}">
        <button class="check-toggle" type="button" data-action="toggle" aria-pressed="${entry.status === "done"}" aria-label="Toggle ${escapeHtml(check.title)}">${toggleText}</button>
        <div class="check-copy">
          ${options && options.showPhase ? `<span class="check-phase">${phase.number} / ${escapeHtml(phase.short)}</span>` : ""}
          <div class="check-top">
            <span class="severity severity-${escapeHtml(check.severity)}">${severityLabel}</span>
            <h3>${escapeHtml(check.title)}</h3>
          </div>
          <p class="check-why">${escapeHtml(check.why)}</p>
          <div class="check-evidence">
            <span>EVIDENCE</span>
            <p>${escapeHtml(check.evidence)}</p>
          </div>
          <div class="check-foot">
            <div class="tags">${check.tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}</div>
            <input class="check-note" data-action="note" value="${escapeHtml(entry.note || "")}" placeholder="Attach a note or evidence link…" aria-label="Note for ${escapeHtml(check.title)}">
          </div>
        </div>
        <button class="na-button" type="button" data-action="na">${naText}</button>
      </article>`;
  }

  function renderCheckList(target, list, options) {
    if (!list.length) {
      target.innerHTML =
        '<div class="empty-state"><b>Nothing here.</b>Change the filters or clear the search.</div>';
      return;
    }
    target.innerHTML = list.map((check) => renderCheckCard(check, options)).join("");
  }

  function updateFilterButtons() {
    for (const button of els.statusFilters.querySelectorAll(".filter")) {
      button.classList.toggle("active", button.dataset.status === statusFilter);
    }
    for (const button of els.severityFilters.querySelectorAll(".filter")) {
      button.classList.toggle("active", button.dataset.severity === severityFilter);
    }
  }

  function renderPhase() {
    const phase = phaseById[currentPhase] || phases[0];
    const phaseChecks = checksByPhase[phase.id];
    const metrics = metricsFor(phaseChecks);
    els.phaseEyebrow.textContent = `PHASE ${phase.number} / ${String(phases.length).padStart(2, "0")}`;
    els.phaseTitle.textContent = phase.title;
    els.phaseDescription.textContent = phase.description;
    els.phaseScore.textContent = metrics.score + "%";
    els.phaseBar.style.width = metrics.score + "%";
    els.phaseSummary.textContent = `${metrics.done} of ${metrics.total - metrics.na} complete${
      metrics.na ? ` · ${metrics.na} N/A` : ""
    } · ${metrics.criticalOpen} critical open`;
    updateFilterButtons();
    const filtered = phaseChecks.filter(matchesFilters);
    renderCheckList(els.checksList, filtered);
  }

  function renderSearch() {
    const query = searchQuery.toLowerCase();
    const filtered = checks.filter(
      (check) => matchesSearch(check, query) && matchesFilters(check)
    );
    els.searchTitle.textContent = query ? `“${searchQuery}”` : "Search results";
    els.searchDescription.textContent = `${filtered.length} match${filtered.length === 1 ? "" : "es"} across ${
      phases.length
    } phase gates.`;
    renderCheckList(els.searchResults, filtered, { showPhase: true });
  }

  function showOnly(view) {
    els.overviewView.hidden = view !== "overview";
    els.phaseView.hidden = view !== "phase";
    els.searchView.hidden = view !== "search";
  }

  function updateChrome() {
    if (currentView === "overview") {
      els.breadcrumb.textContent = `OVERVIEW / ${checks.length} CHECKS`;
      els.heroProject.textContent = state.project.toUpperCase();
    } else if (currentView === "phase") {
      const phase = phaseById[currentPhase];
      els.breadcrumb.textContent = `${phase.number} / ${phase.short.toUpperCase()}`;
    } else {
      els.breadcrumb.textContent = "SEARCH / ALL PHASES";
    }
    document.title = `${state.project} — Hardware Launch Checklist`;
  }

  function updateHash() {
    let hash = "#overview";
    if (currentView === "phase") hash = `#phase=${currentPhase}`;
    if (currentView === "search") hash = "#search";
    window.history.replaceState(null, "", hash);
  }

  function closeNav() {
    document.body.classList.remove("nav-open");
    els.navBackdrop.hidden = true;
  }

  function openNav() {
    document.body.classList.add("nav-open");
    els.navBackdrop.hidden = false;
  }

  function navigate(view, phaseId, options) {
    currentView = view;
    if (phaseId && phaseById[phaseId]) currentPhase = phaseId;
    if (view !== "search") {
      searchQuery = "";
      els.searchInput.value = "";
    }
    if (view === "overview") renderOverview();
    if (view === "phase") renderPhase();
    if (view === "search") renderSearch();
    showOnly(view);
    renderNav();
    renderRail();
    updateChrome();
    updateHash();
    closeNav();
    if (!options || options.scroll !== false) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function focusCheck(id) {
    const check = checkById[id];
    if (!check) return;
    statusFilter = "all";
    severityFilter = "all";
    navigate("phase", check.phase, { scroll: false });
    window.requestAnimationFrame(() => {
      const element = document.querySelector(`[data-check-id="${check.id}"]`);
      if (!element) return;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("highlight");
      window.setTimeout(() => element.classList.remove("highlight"), 1600);
    });
  }

  function applyHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash.startsWith("phase=")) {
      const id = hash.slice("phase=".length);
      if (phaseById[id]) {
        currentView = "phase";
        currentPhase = id;
      }
    } else if (hash === "search") {
      currentView = "search";
    } else {
      currentView = "overview";
    }
    if (currentView === "overview") renderOverview();
    if (currentView === "phase") renderPhase();
    if (currentView === "search") renderSearch();
    showOnly(currentView);
    renderNav();
    renderRail();
    updateChrome();
  }

  function renderEverything() {
    renderRail();
    renderNav();
    if (currentView === "overview") renderOverview();
    if (currentView === "phase") renderPhase();
    if (currentView === "search") renderSearch();
    updateChrome();
  }

  function exportMarkdown() {
    const metrics = metricsFor(checks);
    const date = new Date().toISOString().slice(0, 10);
    const lines = [
      `# Hardware Launch Review — ${state.project}`,
      "",
      `**Revision:** ${state.revision}  `,
      `**Date:** ${date}  `,
      `**Readiness:** ${metrics.score}% (severity-weighted)  `,
      `**Done:** ${metrics.done} / ${metrics.total}  `,
      `**Open:** ${metrics.open}  `,
      `**N/A:** ${metrics.na}  `,
      `**Open critical:** ${metrics.criticalOpen}`,
      "",
      "> This is a review aid, not a compliance certificate or a substitute for engineering judgment.",
      "",
      "## Phase gates",
      "",
      "| Phase | Score | Done | Open | N/A | Critical open |",
      "|---|---:|---:|---:|---:|---:|",
    ];
    for (const phase of phases) {
      const m = metricsFor(checksByPhase[phase.id]);
      lines.push(
        `| ${phase.number}. ${phase.title} | ${m.score}% | ${m.done} | ${m.open} | ${m.na} | ${m.criticalOpen} |`
      );
    }

    const criticals = openCriticalChecks();
    lines.push("", "## Open critical gaps", "");
    if (criticals.length) {
      for (const check of criticals) {
        const phase = phaseById[check.phase];
        lines.push(`- [ ] **${phase.short} / ${check.id}** — ${check.title}`);
        lines.push(`  - Why it matters: ${check.why}`);
        lines.push(`  - Evidence: ${check.evidence}`);
        const entry = entryFor(check.id);
        if (entry.note) lines.push(`  - Note: ${entry.note}`);
      }
    } else {
      lines.push("- None. Keep the evidence attached and re-check before the next gate.");
    }

    lines.push("", "## Full checklist", "");
    for (const phase of phases) {
      const m = metricsFor(checksByPhase[phase.id]);
      lines.push(`### ${phase.number}. ${phase.title} — ${m.score}%`, "");
      for (const check of checksByPhase[phase.id]) {
        const entry = entryFor(check.id);
        const box = entry.status === "done" ? "x" : entry.status === "na" ? "-" : " ";
        lines.push(`- [${box}] **${check.title}** \`${check.severity}\``);
        lines.push(`  - Evidence: ${check.evidence}`);
        if (entry.note) lines.push(`  - Note: ${entry.note}`);
      }
      lines.push("");
    }
    lines.push("---", "");
    lines.push("Generated by Hardware Launch Checklist. No account, no server, no telemetry.");
    lines.push("");
    downloadBlob(
      new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }),
      `hardware-launch-${slugify(state.project)}-${date}.md`
    );
    toast("Markdown report exported.");
  }

  function exportJson() {
    const payload = {
      schema: "hw-launch-checklist/v1",
      project: state.project,
      revision: state.revision,
      updatedAt: state.updatedAt,
      checks: state.checks,
    };
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }),
      `hardware-launch-${slugify(state.project)}.json`
    );
    toast("JSON backup exported.");
  }

  async function importJson(file) {
    try {
      const raw = JSON.parse(await file.text());
      if (!raw || typeof raw !== "object") throw new Error("Not an object");
      if (!raw.checks || typeof raw.checks !== "object") throw new Error("Missing checks map");
      const imported = normalizeState(raw);
      if (imported.project === "Project Nighthawk" && raw.project) {
        imported.project = String(raw.project).slice(0, 62);
      }
      state = imported;
      els.projectInput.value = state.project;
      els.revisionInput.value = state.revision;
      saveStateNow();
      renderEverything();
      toast(`Imported ${file.name}.`);
    } catch (error) {
      toast("That file is not a valid checklist backup.", true);
    }
  }

  function buildPrintReport() {
    const metrics = metricsFor(checks);
    const date = new Date().toLocaleDateString();
    const sections = phases
      .map((phase) => {
        const m = metricsFor(checksByPhase[phase.id]);
        const rows = checksByPhase[phase.id]
          .map((check) => {
            const entry = entryFor(check.id);
            const box = entry.status === "done" ? "✓" : entry.status === "na" ? "–" : "";
            return `
              <div class="print-check">
                <span class="print-box">${box}</span>
                <div>
                  <h3>${escapeHtml(check.title)} <small>[${escapeHtml(check.severity)}]</small></h3>
                  <p>${escapeHtml(check.evidence)}</p>
                  ${entry.note ? `<div class="print-note">Note: ${escapeHtml(entry.note)}</div>` : ""}
                </div>
              </div>`;
          })
          .join("");
        return `
          <section class="print-phase">
            <h2>${phase.number}. ${escapeHtml(phase.title)} — ${m.score}% · ${m.done}/${m.total - m.na} done · ${m.criticalOpen} critical open</h2>
            ${rows}
          </section>`;
      })
      .join("");
    els.printRoot.innerHTML = `
      <header class="print-header">
        <h1>Hardware Launch Review — ${escapeHtml(state.project)} (Rev ${escapeHtml(state.revision)})</h1>
        <p>${escapeHtml(date)} · ${metrics.score}% readiness · ${metrics.done}/${metrics.total} done · ${metrics.open} open · ${metrics.na} N/A · ${metrics.criticalOpen} critical open</p>
        <span>Review aid only. Verify against the exact design, standards, and test evidence.</span>
      </header>
      <div class="print-summary">
        <div><b>${metrics.score}%</b><span>READINESS</span></div>
        <div><b>${metrics.criticalOpen}</b><span>OPEN CRITICAL</span></div>
        <div><b>${metrics.open}</b><span>OPEN ITEMS</span></div>
        <div><b>${metrics.na}</b><span>NOT APPLICABLE</span></div>
      </div>
      ${sections}
      <footer class="print-footer">Generated by Hardware Launch Checklist · MIT · No account, no server, no telemetry.</footer>`;
  }

  function printReport() {
    buildPrintReport();
    const cleanup = () => window.removeEventListener("afterprint", cleanup);
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function slugify(value) {
    return (
      String(value || "project")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 50) || "project"
    );
  }

  function reviewCritical() {
    const criticals = openCriticalChecks();
    if (!criticals.length) {
      toast("No open critical checks. Review the phase gates for major/minor items.");
      return;
    }
    const first = criticals[0];
    statusFilter = "open";
    severityFilter = "critical";
    navigate("phase", first.phase);
    toast(`Showing ${criticals.length} open critical check${criticals.length === 1 ? "" : "s"}.`);
  }

  function startSearch() {
    if (currentView !== "search") {
      searchReturn = {
        view: currentView,
        phase: currentPhase,
        status: statusFilter,
        severity: severityFilter,
      };
    }
    statusFilter = "all";
    severityFilter = "all";
    if (currentView !== "search") {
      currentView = "search";
      showOnly("search");
      renderNav();
      updateChrome();
      updateHash();
    }
    renderSearch();
  }

  function leaveSearch() {
    statusFilter = searchReturn.status;
    severityFilter = searchReturn.severity;
    searchQuery = "";
    els.searchInput.value = "";
    navigate(searchReturn.view, searchReturn.phase);
  }

  function resetChecklist() {
    if (!window.confirm("Reset every check status and note in this browser? The project name will stay.")) return;
    state.checks = {};
    state.updatedAt = new Date().toISOString();
    saveStateNow();
    renderEverything();
    toast("Checklist reset.");
  }

  function bindEvents() {
    els.projectInput.addEventListener("input", () => {
      state.project = els.projectInput.value.slice(0, 62) || "Untitled Project";
      els.heroProject.textContent = state.project.toUpperCase();
      document.title = `${state.project} — Hardware Launch Checklist`;
      touch();
    });
    els.revisionInput.addEventListener("input", () => {
      state.revision = els.revisionInput.value.slice(0, 14) || "—";
      touch();
    });

    document.querySelector(".nav-overview").addEventListener("click", () => navigate("overview"));
    els.phaseNav.addEventListener("click", (event) => {
      const button = event.target.closest("[data-phase]");
      if (!button) return;
      navigate("phase", button.dataset.phase);
    });
    els.criticalList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-jump]");
      if (button) focusCheck(button.dataset.jump);
    });

    document.getElementById("content").addEventListener("click", (event) => {
      const action = event.target.closest("[data-action]");
      if (action) {
        const card = action.closest("[data-check-id]");
        if (!card) return;
        const id = card.dataset.checkId;
        if (action.dataset.action === "toggle") {
          const current = entryFor(id).status;
          setStatus(id, current === "done" ? "open" : "done");
          renderEverything();
          return;
        }
        if (action.dataset.action === "na") {
          const current = entryFor(id).status;
          setStatus(id, current === "na" ? "open" : "na");
          renderEverything();
          return;
        }
      }
      const phaseButton = event.target.closest(".phase-card[data-phase]");
      if (phaseButton) navigate("phase", phaseButton.dataset.phase);
    });

    document.getElementById("content").addEventListener("input", (event) => {
      if (!event.target.matches(".check-note")) return;
      const card = event.target.closest("[data-check-id]");
      if (!card) return;
      setNote(card.dataset.checkId, event.target.value);
    });

    els.statusFilters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-status]");
      if (!button) return;
      statusFilter = button.dataset.status;
      if (currentView === "search") renderSearch();
      else renderPhase();
    });
    els.severityFilters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-severity]");
      if (!button) return;
      severityFilter = button.dataset.severity;
      if (currentView === "search") renderSearch();
      else renderPhase();
    });
    els.clearFilters.addEventListener("click", () => {
      statusFilter = "all";
      severityFilter = "all";
      if (currentView === "search") renderSearch();
      else renderPhase();
    });

    els.searchInput.addEventListener("input", () => {
      searchQuery = els.searchInput.value.trim();
      if (!searchQuery) {
        if (currentView === "search") leaveSearch();
        return;
      }
      startSearch();
    });
    els.clearSearchButton.addEventListener("click", leaveSearch);

    els.reviewCriticalButton.addEventListener("click", reviewCritical);
    els.overviewExportButton.addEventListener("click", exportMarkdown);
    els.exportButton.addEventListener("click", exportMarkdown);
    els.exportRailButton.addEventListener("click", exportMarkdown);
    els.jsonRailButton.addEventListener("click", exportJson);
    els.printButton.addEventListener("click", printReport);
    els.importButton.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", () => {
      const file = els.fileInput.files && els.fileInput.files[0];
      if (file) importJson(file);
      els.fileInput.value = "";
    });
    els.resetButton.addEventListener("click", resetChecklist);

    els.menuButton.addEventListener("click", () => {
      if (document.body.classList.contains("nav-open")) closeNav();
      else openNav();
    });
    els.navBackdrop.addEventListener("click", closeNav);
    window.addEventListener("keydown", (event) => {
      if (event.key === "/" && document.activeElement !== els.searchInput) {
        event.preventDefault();
        els.searchInput.focus();
      }
      if (event.key === "Escape") {
        closeNav();
        if (document.activeElement === els.searchInput && els.searchInput.value) {
          leaveSearch();
        }
      }
    });
    window.addEventListener("hashchange", applyHash);
  }

  loadState();
  els.projectInput.value = state.project;
  els.revisionInput.value = state.revision;
  els.saveStatus.textContent = state.updatedAt ? "SAVED " + shortTime(state.updatedAt) : "LOCAL ONLY";
  els.searchInput.placeholder = `Search ${checks.length} checks…`;
  applyHash();
  bindEvents();
  window.HardwareLaunchChecklist = {
    getState: () => JSON.parse(JSON.stringify(state)),
    metrics: () => metricsFor(checks),
    data: DATA,
  };
})();

