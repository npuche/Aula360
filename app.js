const STORAGE_KEY = "aula360-state-v2";

const demoState = {
  activeView: "home",
  selectedGroupId: "g-eso4-info",
  selectedGroupTab: "students",
  selectedLayoutId: "",
  selectedScreenId: "",
  configWidgetId: "",
  groups: [
    {
      id: "g-eso4-info",
      name: "4t ESO Informatica",
      subject: "Informatica",
      students: [
        { id: "st-1", firstName: "Aina", lastName: "Vidal", notes: "" },
        { id: "st-2", firstName: "Biel", lastName: "Soler", notes: "Prefereix instruccions escrites." },
        { id: "st-3", firstName: "Clara", lastName: "Roca", notes: "" },
        { id: "st-4", firstName: "Didac", lastName: "Marti", notes: "" },
        { id: "st-5", firstName: "Laia", lastName: "Ferrer", notes: "" }
      ],
      layouts: [
        { id: "lay-1", name: "Distribucio base", date: "2026-06-10", notes: "Parelles estables.", teacher: { x: 42, y: 6 }, items: [] }
      ],
      workGroups: [
        { id: "wg-1", name: "Projecte web", date: "2026-06-12", teams: [["Aina", "Biel"], ["Clara", "Didac", "Laia"]] }
      ]
    },
    {
      id: "g-bat1-dt",
      name: "1r BAT Dibuix Tecnic",
      subject: "Dibuix Tecnic",
      students: [
        { id: "st-6", firstName: "Mar", lastName: "Costa", notes: "" },
        { id: "st-7", firstName: "Nil", lastName: "Prats", notes: "" },
        { id: "st-8", firstName: "Ona", lastName: "Serra", notes: "" }
      ],
      layouts: [],
      workGroups: []
    }
  ],
  screens: [
    {
      id: "sc-inici",
      title: "Entrada a classe",
      groupId: "g-eso4-info",
      background: "light",
      widgets: [
        { id: "w-1", type: "text", x: 8, y: 8, content: "Obriu el projecte i escriviu l'objectiu d'avui." },
        { id: "w-2", type: "timer", x: 60, y: 9, minutes: 8, remaining: 480, running: false },
        { id: "w-3", type: "randomizer", x: 12, y: 58, groupId: "g-eso4-info", selected: "" }
      ]
    },
    {
      id: "sc-silenci",
      title: "Treball en silenci",
      groupId: "",
      background: "dark",
      widgets: [
        { id: "w-4", type: "text", x: 12, y: 16, content: "20 minuts de treball individual" },
        { id: "w-5", type: "timer", x: 62, y: 22, minutes: 20, remaining: 1200, running: false }
      ]
    }
  ],
  sessions: [
    {
      id: "se-1",
      date: "2026-06-18",
      groupId: "g-eso4-info",
      subject: "Informatica",
      topic: "Maquetacio d'una pagina personal",
      activities: "Revisio rapida, treball guiat i tancament amb demostracions.",
      screenId: "sc-inici",
      status: "planificada"
    }
  ],
  resources: [
    { id: "r-1", title: "Guia HTML i CSS", type: "Enllac", url: "https://developer.mozilla.org/", notes: "Referencia per consultes puntuals." }
  ],
  tasks: [
    { id: "t-1", title: "Preparar exemples de layout", due: "2026-06-17", groupId: "g-eso4-info", done: false, notes: "" }
  ]
};

let state = loadState();
let timerInterval = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadState() {
  const savedV2 = localStorage.getItem(STORAGE_KEY);
  const savedV1 = localStorage.getItem("aula360-state-v1");
  const saved = savedV2 || savedV1;
  if (!saved) return structuredClone(demoState);

  try {
    const parsed = JSON.parse(saved);
    return {
      ...structuredClone(demoState),
      ...parsed,
      activeView: parsed.activeView === "dashboard" ? "home" : parsed.activeView || "home",
      selectedGroupTab: parsed.selectedGroupTab || "students",
      selectedLayoutId: parsed.selectedLayoutId || "",
      selectedScreenId: parsed.selectedScreenId || "",
      configWidgetId: parsed.configWidgetId || ""
    };
  } catch {
    return structuredClone(demoState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  const randomPart = crypto.randomUUID?.().slice(0, 8) || Math.random().toString(36).slice(2, 10);
  return `${prefix}-${randomPart}`;
}

function getGroup(id) {
  return state.groups.find((group) => group.id === id);
}

function getScreen(id) {
  return state.screens.find((screen) => screen.id === id);
}

function groupName(id) {
  return getGroup(id)?.name || "Sense grup";
}

function setView(view) {
  state.activeView = view;
  if (view !== "screens") state.selectedScreenId = state.selectedScreenId || "";
  saveState();
  render();
}

function render() {
  renderShell();
  renderHome();
  renderGroups();
  renderScreens();
  renderPlanning();
  renderResources();
  renderTasks();
}

function ensureTimerLoop() {
  if (timerInterval) return;

  timerInterval = setInterval(() => {
    let changed = false;
    state.screens.forEach((screen) => {
      screen.widgets.forEach((widget) => {
        if (widget.type !== "timer" || !widget.running) return;
        widget.remaining = Math.max(0, (widget.remaining ?? (widget.minutes || 5) * 60) - 1);
        if (widget.remaining === 0) widget.running = false;
        changed = true;
      });
    });

    if (!changed) return;
    saveState();
    updateVisibleTimers();
  }, 1000);
}

function updateVisibleTimers() {
  $$(".widget[data-widget-id]").forEach((element) => {
    const widget = findWidgetById(element.dataset.widgetId);
    const face = element.querySelector(".timer-face");
    if (widget?.type === "timer" && face) face.textContent = formatSeconds(widget.remaining ?? (widget.minutes || 5) * 60);
  });
}

function renderShell() {
  document.body.dataset.view = state.activeView;
  $$(".view").forEach((view) => view.classList.remove("active"));
  $(`#${state.activeView}-view`)?.classList.add("active");
}

function renderHome() {
  $("#home-resources-count").textContent = `${state.resources.length} elements guardats`;
  const pending = state.tasks.filter((task) => !task.done).length;
  $("#home-tasks-count").textContent = `${pending} pendents`;
}

function renderGroups() {
  $("#groups-list").innerHTML = state.groups.map((group) => `
    <button class="group-card ${group.id === state.selectedGroupId ? "active" : ""}" data-group-id="${group.id}">
      <strong>${group.name}</strong>
      <span class="item-meta">${group.subject || "Sense materia"}</span>
      <span class="item-meta">${group.students.length} alumnes · ${group.layouts.length} distribucions · ${group.workGroups.length} grups</span>
    </button>
  `).join("");

  const group = getGroup(state.selectedGroupId);
  const detail = $("#group-detail");
  if (!group) {
    detail.innerHTML = `<div class="empty-state">Crea o selecciona un grup.</div>`;
    return;
  }

  detail.innerHTML = `
    <div class="group-detail-head">
      <div>
        <p class="eyebrow">${group.subject || "Grup classe"}</p>
        <h3>${group.name}</h3>
      </div>
      <button class="danger-button" data-delete-group="${group.id}">Eliminar grup</button>
    </div>
    <div class="tabs">
      ${tabButton("students", "Alumnes")}
      ${tabButton("layouts", "Distribucions")}
      ${tabButton("workgroups", "Grups de treball")}
      ${tabButton("sessions", "Sessions")}
    </div>
    <div id="group-tab-content">${renderGroupTab(group)}</div>
  `;
}

function tabButton(tab, label) {
  return `<button class="tab ${state.selectedGroupTab === tab ? "active" : ""}" data-group-tab="${tab}">${label}</button>`;
}

function renderGroupTab(group) {
  if (state.selectedGroupTab === "students") {
    return `
      <form class="student-form compact-form">
        <input name="firstName" required placeholder="Nom" autocomplete="off" />
        <input name="lastName" placeholder="Cognoms" autocomplete="off" />
        <input name="notes" placeholder="Observacions privades" autocomplete="off" />
        <button class="primary-button" type="button" data-add-student>Afegir alumne</button>
      </form>
      <div class="student-table" role="table" aria-label="Llistat d'alumnes">
        <div class="student-row student-row-head" role="row">
          <span>#</span>
          <span>Nom</span>
          <span>Cognoms</span>
          <span>Observacions</span>
        </div>
        ${group.students.map((student) => `
          <div class="student-row" role="row">
            <span>${group.students.indexOf(student) + 1}</span>
            <strong>${student.firstName}</strong>
            <span>${student.lastName || ""}</span>
            <span class="item-meta">${student.notes || ""}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  if (state.selectedGroupTab === "layouts") {
    const selectedLayout = group.layouts.find((layout) => layout.id === state.selectedLayoutId);
    if (selectedLayout) return renderLayoutEditor(group, selectedLayout);

    return `
      <div class="tab-actions">
        <button class="primary-button" data-add-layout="${group.id}">Nova distribucio</button>
      </div>
      ${group.layouts.length
        ? `<div class="mini-grid">${group.layouts.map((layout) => `
        <article class="mini-card clickable-card" data-open-layout="${layout.id}">
          <strong>${layout.name}</strong>
          <p class="item-meta">${formatDate(layout.date)}</p>
          <p>${layout.notes || ""}</p>
        </article>
      `).join("")}</div>`
        : `<div class="empty-state">Encara no hi ha distribucions d'aula.</div>`}
    `;
  }

  if (state.selectedGroupTab === "workgroups") {
    return `
      <div class="tab-actions">
        <button class="primary-button" data-add-workgroup="${group.id}">Nou grup de treball</button>
      </div>
      ${group.workGroups.length
        ? `<div class="mini-grid">${group.workGroups.map((workGroup) => `
        <article class="mini-card">
          <strong>${workGroup.name}</strong>
          <p class="item-meta">${formatDate(workGroup.date)}</p>
          <p>${workGroup.teams.map((team, index) => `G${index + 1}: ${team.join(", ")}`).join(" · ")}</p>
        </article>
      `).join("")}</div>`
        : `<div class="empty-state">Encara no hi ha grups de treball guardats.</div>`}
    `;
  }

  const sessions = state.sessions.filter((session) => session.groupId === group.id);
  return sessions.length
    ? `<div class="session-grid">${sessions.map((session) => `
      <article class="mini-card">
        <strong>${session.topic}</strong>
        <p class="item-meta">${formatDate(session.date)} · ${session.status}</p>
        <p>${session.activities || ""}</p>
      </article>
    `).join("")}</div>`
    : `<div class="empty-state">Aquest grup encara no te sessions planificades.</div>`;
}

function renderLayoutEditor(group, layout) {
  normalizeLayout(group, layout);
  return `
    <div class="layout-head">
      <div>
        <p class="eyebrow">${formatDate(layout.date)}</p>
        <h3>${layout.name}</h3>
      </div>
      <button class="ghost-button" data-close-layout>Tornar a distribucions</button>
    </div>
    <div class="classroom-shell">
      <section class="classroom-board" data-layout-board="${layout.id}">
        <div
          class="classroom-item teacher-desk"
          data-layout-teacher="${layout.id}"
          style="left:${layout.teacher.x}%;top:${layout.teacher.y}%"
        >
          Taula professor
        </div>
        ${layout.items.map((item) => `
          <div
            class="classroom-item student-seat"
            data-layout-item="${item.studentId}"
            style="left:${item.x}%;top:${item.y}%"
          >
            ${item.label}
          </div>
        `).join("")}
      </section>
      <aside class="classroom-notes">
        <strong>Alumnes</strong>
        <p class="item-meta">Arrossega les targetes dins l'espai de classe. La taula del professor tambe es pot moure.</p>
        <div class="roster-stack">
          ${layout.items.map((item) => `<span>${item.label}</span>`).join("")}
        </div>
      </aside>
    </div>
  `;
}

function normalizeLayout(group, layout) {
  layout.teacher ||= { x: 42, y: 6 };
  layout.items ||= [];

  group.students.forEach((student, index) => {
    if (layout.items.some((item) => item.studentId === student.id)) return;
    layout.items.push({
      studentId: student.id,
      label: `${student.firstName} ${student.lastName}`.trim(),
      x: 8 + (index % 4) * 21,
      y: 34 + Math.floor(index / 4) * 16
    });
  });

  layout.items = layout.items
    .filter((item) => group.students.some((student) => student.id === item.studentId))
    .map((item) => {
      const student = group.students.find((entry) => entry.id === item.studentId);
      return { ...item, label: `${student.firstName} ${student.lastName}`.trim() };
    });
}

function renderScreens() {
  $("#screens-list").innerHTML = state.screens.map((screen) => `
    <article class="screen-card ${screen.id === state.selectedScreenId ? "active" : ""}" data-screen-id="${screen.id}" tabindex="0">
      <div class="preview-wrap">${renderStage(screen, true)}</div>
      <strong>${screen.title}</strong>
      <span class="item-meta">${screen.groupId ? groupName(screen.groupId) : "Pantalla generica"} · ${screen.widgets.length} widgets</span>
    </article>
  `).join("");

  const screen = getScreen(state.selectedScreenId);
  const editor = $("#screen-editor");
  if (!screen) {
    editor.innerHTML = "";
    return;
  }

  editor.innerHTML = `
    <div class="screen-workspace">
      <button class="floating-control back-control" data-close-screen aria-label="Tornar a la galeria">Tornar</button>
      <button class="floating-control project-control" id="project-current" aria-label="Projectar pantalla">Projectar</button>
      ${renderStage(screen)}
      <div class="widget-dock" aria-label="Eines de pantalla">
        ${dockButton("text", "Aa", "Text")}
        ${dockButton("timer", "00", "Timer")}
        ${dockButton("randomizer", "?", "Random")}
        ${dockButton("groups", "G", "Grups")}
        ${dockButton("video", ">", "Video")}
        ${dockButton("image", "[]", "Imatge")}
      </div>
      ${renderWidgetConfigModal(screen)}
    </div>
  `;
}

function renderWidgetConfigModal(screen) {
  const widget = screen.widgets.find((entry) => entry.id === state.configWidgetId);
  if (!widget || !["randomizer", "groups"].includes(widget.type)) return "";

  const group = getGroup(widget.groupId || state.selectedGroupId);
  widget.groupId ||= group?.id || state.groups[0]?.id || "";
  widget.excludedStudentIds ||= [];

  return `
    <div class="widget-config-modal">
      <div class="config-head">
        <strong>${widget.type === "randomizer" ? "Editar randomizer" : "Editar grups"}</strong>
        <button class="icon-button danger-icon" data-close-widget-config aria-label="Tancar">X</button>
      </div>
      <label class="config-field">
        Grup classe
        <select data-config-group="${widget.id}">
          ${state.groups.map((entry) => `<option value="${entry.id}" ${entry.id === widget.groupId ? "selected" : ""}>${entry.name}</option>`).join("")}
        </select>
      </label>
      ${widget.type === "groups" ? renderGroupsConfig(widget) : ""}
      <div class="config-students">
        <strong>Alumnes actius</strong>
        <div class="student-toggle-list">
          ${(group?.students || []).map((student) => {
            const isExcluded = widget.excludedStudentIds.includes(student.id);
            return `<button class="student-toggle ${isExcluded ? "off" : ""}" data-toggle-random-student="${widget.id}" data-student-id="${student.id}" title="${isExcluded ? "Exclos" : "Actiu"}">${student.firstName}</button>`;
          }).join("")}
        </div>
      </div>
    </div>
  `;
}

function renderGroupsConfig(widget) {
  widget.groupMode ||= "count";
  widget.groupCount ||= 2;
  widget.groupSize ||= 4;

  return `
    <div class="config-grid">
      <label class="config-choice">
        <input type="radio" name="group-mode-${widget.id}" value="count" data-group-mode="${widget.id}" ${widget.groupMode === "count" ? "checked" : ""} />
        Nombre de grups
      </label>
      <input data-group-count="${widget.id}" type="number" min="1" max="20" value="${widget.groupCount}" />
      <label class="config-choice">
        <input type="radio" name="group-mode-${widget.id}" value="size" data-group-mode="${widget.id}" ${widget.groupMode === "size" ? "checked" : ""} />
        Alumnes per grup
      </label>
      <input data-group-size="${widget.id}" type="number" min="1" max="12" value="${widget.groupSize}" />
    </div>
  `;
}

function dockButton(type, icon, label) {
  return `
    <button class="dock-tool" data-add-widget="${type}">
      <span>${icon}</span>
      <small>${label}</small>
    </button>
  `;
}

function renderStage(screen, preview = false) {
  return `
    <section class="stage ${screen.background}" data-stage-screen="${screen.id}">
      ${screen.widgets.map((widget) => renderWidget(widget, preview)).join("")}
    </section>
  `;
}

function renderWidget(widget, preview = false) {
  const style = `left:${widget.x}%;top:${widget.y}%`;
  let body = "";

  if (widget.type === "text") {
    body = preview
      ? `<div class="widget-text">${widget.content}</div>`
      : `
        <textarea class="postit-text" data-text-widget="${widget.id}" aria-label="Text del post-it">${widget.content || ""}</textarea>
      `;
  }
  if (widget.type === "timer") {
    widget.remaining ??= (widget.minutes || 5) * 60;
    body = `
      <div class="timer-widget">
        <div class="timer-face">${formatSeconds(widget.remaining)}</div>
        ${preview ? "" : `
          <div class="timer-controls">
            <input data-timer-minutes="${widget.id}" type="number" min="1" max="180" value="${widget.minutes || 5}" aria-label="Minuts del temporitzador" />
            <button class="small-button" data-timer-toggle="${widget.id}">${widget.running ? "Pausa" : "Inicia"}</button>
            <button class="small-button" data-timer-reset="${widget.id}">Reinicia</button>
          </div>
        `}
      </div>
    `;
  }
  if (widget.type === "randomizer") {
    const group = getGroup(widget.groupId || state.selectedGroupId);
    widget.excludedStudentIds ||= [];
    body = preview
      ? `<div class="random-face">${widget.selected || "Randomizer"}</div>`
      : `
      <div class="random-widget">
        <div class="widget-context">${group?.name || "Sense grup"}</div>
        <div class="random-face">${widget.selected || "Selecciona alumne"}</div>
        <button class="widget-primary-action" data-random-student="${widget.id}">Triar alumne</button>
      </div>
    `;
  }
  if (widget.type === "groups") {
    const group = getGroup(widget.groupId || state.selectedGroupId);
    body = `
      <div class="groups-widget">
        <div class="widget-context">${group?.name || "Sense grup"}</div>
        ${renderGeneratedGroups(widget)}
        ${preview ? "" : `<button class="widget-primary-action" data-make-groups="${widget.id}">Crear grups</button>`}
      </div>
    `;
  }
  if (widget.type === "video") body = `<div class="video-placeholder">${widget.url || "Video de YouTube"}</div>`;
  if (widget.type === "image") body = `<div class="image-placeholder">${widget.url ? `<img src="${escapeAttr(widget.url)}" alt="" />` : "Imatge"}</div>`;

  return `
    <article class="widget" style="${style}" data-widget-id="${widget.id}" ${preview ? "" : `data-widget-drag="${widget.id}"`}>
      ${preview ? `<div class="widget-title">${widget.type}</div>` : ""}
      ${body}
      ${preview ? "" : `
        <div class="widget-actions">
          ${["randomizer", "groups"].includes(widget.type) ? `<button class="icon-button text-icon" data-config-widget="${widget.id}" title="Editar" aria-label="Editar">Edit.</button>` : ""}
          ${widget.type === "groups" && widget.generatedTeams?.length ? `<button class="icon-button text-icon" data-save-workgroups="${widget.id}" title="Guardar" aria-label="Guardar">Guar.</button>` : ""}
          <button class="icon-button danger-icon" data-delete-widget="${widget.id}" title="Eliminar" aria-label="Eliminar">X</button>
        </div>
      `}
    </article>
  `;
}

function renderGeneratedGroups(widget) {
  if (!widget.generatedTeams?.length) return `<div class="empty-groups">Encara no hi ha grups creats</div>`;

  return `
    <div class="generated-groups">
      ${widget.generatedTeams.map((team, index) => `
        <section class="generated-group">
          <strong>Grup ${index + 1}</strong>
          <div>
            ${team.map((name) => `<span>${name}</span>`).join("")}
          </div>
        </section>
      `).join("")}
    </div>
  `;
}

function renderPlanning() {
  const select = $("#planning-group");
  select.innerHTML = state.groups.map((group) => `<option value="${group.id}" ${group.id === state.selectedGroupId ? "selected" : ""}>${group.name}</option>`).join("");
  const sessions = state.sessions.filter((session) => session.groupId === state.selectedGroupId);
  $("#sessions-list").innerHTML = sessions.length
    ? sessions.map((session) => `
      <article class="list-card">
        <strong>${session.topic}</strong>
        <p class="item-meta">${formatDate(session.date)} · ${groupName(session.groupId)} · ${session.status}</p>
        <p>${session.activities || "Sense activitats"}</p>
      </article>
    `).join("")
    : `<div class="empty-state">Aquest grup encara no te sessions planificades.</div>`;
}

function renderResources() {
  $("#resources-list").innerHTML = state.resources.map((resource) => `
    <article class="list-card">
      <strong>${resource.title}</strong>
      <p class="item-meta">${resource.type} · ${resource.url || "Sense URL"}</p>
      <p>${resource.notes || ""}</p>
    </article>
  `).join("");
}

function renderTasks() {
  $("#task-group").innerHTML = `<option value="">Sense grup</option>${state.groups.map((group) => `<option value="${group.id}">${group.name}</option>`).join("")}`;
  $("#tasks-list").innerHTML = state.tasks.map((task) => `
    <article class="list-card">
      <div class="group-detail-head">
        <strong>${task.title}</strong>
        <button class="small-button" data-toggle-task="${task.id}">${task.done ? "Reobrir" : "Feta"}</button>
      </div>
      <p class="item-meta">${task.due ? formatDate(task.due) : "Sense data"} · ${task.groupId ? groupName(task.groupId) : "Sense grup"}</p>
      <p>${task.notes || ""}</p>
    </article>
  `).join("");
}

function addGroup(event) {
  event.preventDefault();
  const name = $("#group-name").value.trim();
  const subject = $("#group-subject").value.trim();
  if (!name) return;

  const group = { id: uid("g"), name, subject, students: [], layouts: [], workGroups: [] };
  state.groups.unshift(group);
  state.selectedGroupId = group.id;
  state.selectedGroupTab = "students";
  event.target.reset();
  saveState();
  render();
}

function addStudentFromForm(form) {
  const group = getGroup(state.selectedGroupId);
  if (!group) return;

  const data = new FormData(form);
  const firstName = String(data.get("firstName") || "").trim();
  if (!firstName) {
    form.querySelector("[name='firstName']")?.focus();
    return;
  }

  group.students.push({
    id: uid("st"),
    firstName,
    lastName: String(data.get("lastName") || "").trim(),
    notes: String(data.get("notes") || "").trim()
  });
  form.reset();
  saveState();
  renderGroups();
}

function addStudent(event) {
  event.preventDefault();
  addStudentFromForm(event.target);
}

function addLayout(groupId) {
  const group = getGroup(groupId);
  if (!group) return;

  const name = prompt("Nom de la distribucio", "Nova distribucio");
  if (!name) return;

  group.layouts.unshift({
    id: uid("lay"),
    name,
    date: new Date().toISOString().slice(0, 10),
    notes: "Pendent de definir visualment.",
    teacher: { x: 42, y: 6 },
    items: []
  });
  state.selectedGroupTab = "layouts";
  state.selectedLayoutId = group.layouts[0].id;
  saveState();
  renderGroups();
}

function addWorkGroup(groupId) {
  const group = getGroup(groupId);
  if (!group) return;

  const name = prompt("Nom dels grups de treball", "Nova activitat");
  if (!name) return;

  group.workGroups.unshift({
    id: uid("wg"),
    name,
    date: new Date().toISOString().slice(0, 10),
    teams: []
  });
  state.selectedGroupTab = "workgroups";
  saveState();
  renderGroups();
}

function addScreen() {
  const screen = {
    id: uid("sc"),
    title: "Nova pantalla",
    groupId: "",
    background: "light",
    widgets: []
  };
  state.screens.unshift(screen);
  state.selectedScreenId = screen.id;
  state.activeView = "screens";
  saveState();
  render();
}

function addWidget(type) {
  const screen = getScreen(state.selectedScreenId);
  if (!screen) return;

  const base = { id: uid("w"), type, x: 10 + screen.widgets.length * 5, y: 10 + screen.widgets.length * 6 };
  const widget = {
    text: { ...base, content: "Escriu les instruccions aqui." },
    timer: { ...base, minutes: 5, remaining: 300, running: false },
    randomizer: { ...base, groupId: screen.groupId || state.selectedGroupId, selected: "" },
    groups: { ...base, groupId: screen.groupId || state.selectedGroupId, generated: "", groupMode: "count", groupCount: 2, groupSize: 4, excludedStudentIds: [] },
    video: { ...base, url: "" },
    image: { ...base, url: "" }
  }[type];

  screen.widgets.push(widget);
  saveState();
  renderScreens();
}

function updateScreenField(event) {
  if (!["screen-title-input", "screen-group-input", "screen-bg-input"].includes(event.target.id)) return;

  const screen = getScreen(state.selectedScreenId);
  if (!screen) return;

  if (event.target.id === "screen-title-input") screen.title = event.target.value;
  if (event.target.id === "screen-group-input") screen.groupId = event.target.value;
  if (event.target.id === "screen-bg-input") screen.background = event.target.value;
  if (event.target.id === "screen-title-input") {
    saveState();
  }
  if (["screen-group-input", "screen-bg-input"].includes(event.target.id)) {
    saveState();
    renderScreens();
  }
}

function editWidget(widgetId) {
  const widget = findWidget(widgetId);
  if (!widget) return;

  if (widget.type === "text") widget.content = prompt("Text", widget.content) ?? widget.content;
  if (widget.type === "timer") {
    const minutes = Number(prompt("Minuts", widget.minutes || 5));
    if (Number.isFinite(minutes) && minutes > 0) widget.minutes = minutes;
  }
  if (widget.type === "video" || widget.type === "image") widget.url = prompt("URL", widget.url || "") ?? widget.url;
  saveState();
  renderScreens();
}

function moveWidget(widgetId) {
  const widget = findWidget(widgetId);
  if (!widget) return;

  widget.x = (widget.x + 12) % 74;
  widget.y = (widget.y + 10) % 72;
  saveState();
  renderScreens();
}

function findWidget(widgetId) {
  return getScreen(state.selectedScreenId)?.widgets.find((widget) => widget.id === widgetId);
}

function findWidgetById(widgetId) {
  for (const screen of state.screens) {
    const widget = screen.widgets.find((entry) => entry.id === widgetId);
    if (widget) return widget;
  }
  return null;
}

function formatSeconds(totalSeconds) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateTextWidget(event) {
  const target = event.target.closest("[data-text-widget]");
  if (!target) return;

  const widget = findWidget(target.dataset.textWidget);
  if (!widget) return;

  widget.content = target.value;
  saveState();
}

function updateTimerMinutes(event) {
  const target = event.target.closest("[data-timer-minutes]");
  if (!target) return;

  const widget = findWidget(target.dataset.timerMinutes);
  const minutes = Number(target.value);
  if (!widget || !Number.isFinite(minutes) || minutes < 1) return;

  widget.minutes = minutes;
  widget.remaining = Math.round(minutes * 60);
  widget.running = false;
  saveState();
  renderScreens();
}

function updateRandomGroup(event) {
  const target = event.target.closest("[data-config-group]");
  if (!target) return;

  const widget = findWidget(target.dataset.configGroup);
  if (!widget) return;

  widget.groupId = target.value;
  widget.selected = "";
  widget.generatedTeams = [];
  widget.generated = "";
  widget.excludedStudentIds = [];
  saveState();
  renderScreens();
}

function updateGroupsConfig(event) {
  const modeTarget = event.target.closest("[data-group-mode]");
  const countTarget = event.target.closest("[data-group-count]");
  const sizeTarget = event.target.closest("[data-group-size]");
  const target = modeTarget || countTarget || sizeTarget;
  if (!target) return;

  const widgetId = target.dataset.groupMode || target.dataset.groupCount || target.dataset.groupSize;
  const widget = findWidget(widgetId);
  if (!widget) return;

  if (modeTarget) widget.groupMode = modeTarget.value;
  if (countTarget) widget.groupCount = Math.max(1, Number(countTarget.value) || 1);
  if (sizeTarget) widget.groupSize = Math.max(1, Number(sizeTarget.value) || 1);
  saveState();
}

function randomStudent(widgetId) {
  const widget = findWidget(widgetId);
  const group = getGroup(widget?.groupId || getScreen(state.selectedScreenId)?.groupId || state.selectedGroupId);
  if (!widget || !group || group.students.length === 0) return;

  widget.excludedStudentIds ||= [];
  const availableStudents = group.students.filter((student) => !widget.excludedStudentIds.includes(student.id));
  if (availableStudents.length === 0) {
    widget.selected = "Cap alumne actiu";
    saveState();
    renderScreens();
    return;
  }

  const student = availableStudents[Math.floor(Math.random() * availableStudents.length)];
  widget.selected = `${student.firstName} ${student.lastName}`.trim();
  saveState();
  renderScreens();
}

function makeGroups(widgetId) {
  const widget = findWidget(widgetId);
  const group = getGroup(widget?.groupId || getScreen(state.selectedScreenId)?.groupId || state.selectedGroupId);
  if (!widget || !group) return;

  widget.excludedStudentIds ||= [];
  const names = group.students
    .filter((student) => !widget.excludedStudentIds.includes(student.id))
    .sort(() => Math.random() - 0.5)
    .map((student) => `${student.firstName} ${student.lastName}`.trim());
  const teams = createTeams(names, widget);
  widget.generatedTeams = teams;
  widget.generated = teams.map((team, index) => `G${index + 1}: ${team.join(", ")}`).join(" · ");
  saveState();
  renderScreens();
}

function createTeams(names, widget) {
  if (names.length === 0) return [];

  if (widget.groupMode === "size") {
    const size = Math.max(1, Number(widget.groupSize) || 4);
    const teams = [];
    for (let index = 0; index < names.length; index += size) {
      teams.push(names.slice(index, index + size));
    }
    return teams;
  }

  const groupCount = Math.max(1, Math.min(names.length, Number(widget.groupCount) || 2));
  const teams = Array.from({ length: groupCount }, () => []);
  names.forEach((name, index) => {
    teams[index % groupCount].push(name);
  });
  return teams;
}

function saveWorkGroups(widgetId) {
  const widget = findWidget(widgetId);
  const group = getGroup(widget?.groupId || getScreen(state.selectedScreenId)?.groupId || state.selectedGroupId);
  if (!widget?.generatedTeams || !group) return;

  group.workGroups.unshift({
    id: uid("wg"),
    name: `Grups creats ${new Date().toLocaleDateString("ca-ES")}`,
    date: new Date().toISOString().slice(0, 10),
    teams: widget.generatedTeams
  });
  state.selectedGroupId = group.id;
  state.selectedGroupTab = "workgroups";
  saveState();
  render();
}

function addSession() {
  const group = getGroup(state.selectedGroupId) || state.groups[0];
  if (!group) return;

  const topic = prompt("Tema de la sessio", "Nova sessio");
  if (!topic) return;

  state.sessions.unshift({
    id: uid("se"),
    date: new Date().toISOString().slice(0, 10),
    groupId: group.id,
    subject: group.subject,
    topic,
    activities: "Activitats previstes",
    screenId: state.selectedScreenId || "",
    status: "planificada"
  });
  saveState();
  render();
}

function addResource(event) {
  event.preventDefault();
  state.resources.unshift({
    id: uid("r"),
    title: $("#resource-title").value.trim(),
    type: $("#resource-type").value,
    url: $("#resource-url").value.trim(),
    notes: $("#resource-notes").value.trim()
  });
  event.target.reset();
  saveState();
  render();
}

function addTask(event) {
  event.preventDefault();
  state.tasks.unshift({
    id: uid("t"),
    title: $("#task-title").value.trim(),
    due: $("#task-due").value,
    groupId: $("#task-group").value,
    notes: $("#task-notes").value.trim(),
    done: false
  });
  event.target.reset();
  saveState();
  render();
}

function projectCurrent() {
  const screen = getScreen(state.selectedScreenId);
  if (!screen) return;

  $("#projection-stage").innerHTML = renderStage(screen);
  $("#projection").classList.remove("hidden");
  document.documentElement.requestFullscreen?.();
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ca-ES", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function escapeAttr(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (target.closest("input, textarea, select")) return;

  const viewButton = target.closest("[data-view]");
  if (viewButton) setView(viewButton.dataset.view);

  const groupItem = target.closest(".group-card[data-group-id]");
  if (groupItem) {
    state.selectedGroupId = groupItem.dataset.groupId;
    state.selectedGroupTab = state.selectedGroupTab || "students";
    saveState();
    renderGroups();
    renderPlanning();
  }

  const tab = target.closest("[data-group-tab]");
  if (tab) {
    state.selectedGroupTab = tab.dataset.groupTab;
    if (state.selectedGroupTab !== "layouts") state.selectedLayoutId = "";
    saveState();
    renderGroups();
  }

  const openLayout = target.closest("[data-open-layout]");
  if (openLayout) {
    state.selectedLayoutId = openLayout.dataset.openLayout;
    state.selectedGroupTab = "layouts";
    saveState();
    renderGroups();
  }

  if (target.closest("[data-close-layout]")) {
    state.selectedLayoutId = "";
    saveState();
    renderGroups();
  }

  const screenItem = target.closest(".screen-card[data-screen-id]");
  if (screenItem) {
    state.selectedScreenId = screenItem.dataset.screenId;
    saveState();
    renderScreens();
  }

  if (target.closest("[data-close-screen]")) {
    state.selectedScreenId = "";
    state.configWidgetId = "";
    saveState();
    renderScreens();
  }

  const addWidgetButton = target.closest("[data-add-widget]");
  if (addWidgetButton) addWidget(addWidgetButton.dataset.addWidget);

  const deleteWidget = target.closest("[data-delete-widget]");
  if (deleteWidget) {
    const screen = getScreen(state.selectedScreenId);
    screen.widgets = screen.widgets.filter((widget) => widget.id !== deleteWidget.dataset.deleteWidget);
    if (state.configWidgetId === deleteWidget.dataset.deleteWidget) state.configWidgetId = "";
    saveState();
    renderScreens();
  }

  const configWidget = target.closest("[data-config-widget]");
  if (configWidget) {
    state.configWidgetId = configWidget.dataset.configWidget;
    saveState();
    renderScreens();
  }

  if (target.closest("[data-close-widget-config]")) {
    state.configWidgetId = "";
    saveState();
    renderScreens();
  }

  const timerToggle = target.closest("[data-timer-toggle]");
  if (timerToggle) {
    const widget = findWidget(timerToggle.dataset.timerToggle);
    if (widget) {
      widget.running = !widget.running;
      widget.remaining ??= (widget.minutes || 5) * 60;
      saveState();
      renderScreens();
    }
  }

  const timerReset = target.closest("[data-timer-reset]");
  if (timerReset) {
    const widget = findWidget(timerReset.dataset.timerReset);
    if (widget) {
      widget.running = false;
      widget.remaining = (widget.minutes || 5) * 60;
      saveState();
      renderScreens();
    }
  }

  const random = target.closest("[data-random-student]");
  if (random) randomStudent(random.dataset.randomStudent);

  const randomStudentToggle = target.closest("[data-toggle-random-student]");
  if (randomStudentToggle) {
    const widget = findWidget(randomStudentToggle.dataset.toggleRandomStudent);
    if (widget) {
      widget.excludedStudentIds ||= [];
      const studentId = randomStudentToggle.dataset.studentId;
      if (widget.excludedStudentIds.includes(studentId)) {
        widget.excludedStudentIds = widget.excludedStudentIds.filter((id) => id !== studentId);
      } else {
        widget.excludedStudentIds.push(studentId);
      }
      saveState();
      renderScreens();
    }
  }

  const groups = target.closest("[data-make-groups]");
  if (groups) makeGroups(groups.dataset.makeGroups);

  const saveGroups = target.closest("[data-save-workgroups]");
  if (saveGroups) saveWorkGroups(saveGroups.dataset.saveWorkgroups);

  const deleteGroup = target.closest("[data-delete-group]");
  if (deleteGroup && confirm("Eliminar aquest grup?")) {
    state.groups = state.groups.filter((group) => group.id !== deleteGroup.dataset.deleteGroup);
    state.selectedGroupId = state.groups[0]?.id || "";
    saveState();
    render();
  }

  const addLayoutButton = target.closest("[data-add-layout]");
  if (addLayoutButton) addLayout(addLayoutButton.dataset.addLayout);

  const addWorkGroupButton = target.closest("[data-add-workgroup]");
  if (addWorkGroupButton) addWorkGroup(addWorkGroupButton.dataset.addWorkgroup);

  const addStudentButton = target.closest("[data-add-student]");
  if (addStudentButton) {
    const form = addStudentButton.closest(".student-form");
    if (form) addStudentFromForm(form);
  }

  const deleteScreen = target.closest("[data-delete-screen]");
  if (deleteScreen && confirm("Eliminar aquesta pantalla?")) {
    state.screens = state.screens.filter((screen) => screen.id !== deleteScreen.dataset.deleteScreen);
    state.selectedScreenId = "";
    saveState();
    render();
  }

  const toggleTask = target.closest("[data-toggle-task]");
  if (toggleTask) {
    const task = state.tasks.find((item) => item.id === toggleTask.dataset.toggleTask);
    task.done = !task.done;
    saveState();
    render();
  }

  if (target.id === "project-current") projectCurrent();
});

document.addEventListener("input", updateScreenField);
document.addEventListener("input", updateTextWidget);
document.addEventListener("change", updateScreenField);
document.addEventListener("change", updateTimerMinutes);
document.addEventListener("change", updateRandomGroup);
document.addEventListener("input", updateGroupsConfig);
document.addEventListener("change", updateGroupsConfig);
document.addEventListener("pointerdown", startLayoutDrag);
document.addEventListener("pointerdown", startWidgetDrag);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;

  const form = event.target.closest(".student-form");
  if (!form) return;

  event.preventDefault();
  addStudentFromForm(form);
});
$("#group-form").addEventListener("submit", addGroup);
$("#add-screen").addEventListener("click", addScreen);
$("#add-session").addEventListener("click", addSession);
$("#resource-form").addEventListener("submit", addResource);
$("#task-form").addEventListener("submit", addTask);
$("#planning-group").addEventListener("change", (event) => {
  state.selectedGroupId = event.target.value;
  saveState();
  renderPlanning();
});
$("#close-projection").addEventListener("click", () => {
  $("#projection").classList.add("hidden");
  document.exitFullscreen?.();
});
document.addEventListener("submit", (event) => {
  if (event.target.classList.contains("student-form")) addStudent(event);
});

render();
ensureTimerLoop();

function startLayoutDrag(event) {
  if (event.target.closest("input, textarea, select, button")) return;

  const item = event.target.closest("[data-layout-item], [data-layout-teacher]");
  if (!item) return;

  const board = item.closest("[data-layout-board]");
  const group = getGroup(state.selectedGroupId);
  const layout = group?.layouts.find((entry) => entry.id === board?.dataset.layoutBoard);
  if (!board || !layout) return;

  event.preventDefault();
  item.setPointerCapture?.(event.pointerId);
  item.classList.add("dragging");
  const initialItemRect = item.getBoundingClientRect();
  const grabOffsetX = event.clientX - initialItemRect.left;
  const grabOffsetY = event.clientY - initialItemRect.top;

  const move = (moveEvent) => {
    const rect = board.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    const x = ((moveEvent.clientX - rect.left - grabOffsetX) / rect.width) * 100;
    const y = ((moveEvent.clientY - rect.top - grabOffsetY) / rect.height) * 100;
    const maxX = ((rect.width - itemRect.width) / rect.width) * 100;
    const maxY = ((rect.height - itemRect.height) / rect.height) * 100;
    const clampedX = Math.max(0, Math.min(maxX, x));
    const clampedY = Math.max(0, Math.min(maxY, y));

    item.style.left = `${clampedX}%`;
    item.style.top = `${clampedY}%`;

    if (item.dataset.layoutTeacher) {
      layout.teacher = { x: roundPosition(clampedX), y: roundPosition(clampedY) };
      return;
    }

    const layoutItem = layout.items.find((entry) => entry.studentId === item.dataset.layoutItem);
    if (layoutItem) {
      layoutItem.x = roundPosition(clampedX);
      layoutItem.y = roundPosition(clampedY);
    }
  };

  const stop = () => {
    item.classList.remove("dragging");
    saveState();
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", stop);
  };

  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
}

function roundPosition(value) {
  return Math.round(value * 10) / 10;
}

function startWidgetDrag(event) {
  if (event.target.closest("input, textarea, select, button, .widget-actions, .timer-controls")) return;

  const handle = event.target.closest("[data-widget-drag]");
  if (!handle) return;

  const widgetElement = handle.closest("[data-widget-id]") || handle;
  const stage = widgetElement?.closest(".stage");
  const widget = findWidget(handle.dataset.widgetDrag);
  if (!widgetElement || !stage || !widget) return;

  event.preventDefault();
  widgetElement.setPointerCapture?.(event.pointerId);
  widgetElement.classList.add("dragging");
  const initialWidgetRect = widgetElement.getBoundingClientRect();
  const grabOffsetX = event.clientX - initialWidgetRect.left;
  const grabOffsetY = event.clientY - initialWidgetRect.top;

  const move = (moveEvent) => {
    const rect = stage.getBoundingClientRect();
    const itemRect = widgetElement.getBoundingClientRect();
    const x = ((moveEvent.clientX - rect.left - grabOffsetX) / rect.width) * 100;
    const y = ((moveEvent.clientY - rect.top - grabOffsetY) / rect.height) * 100;
    const maxX = ((rect.width - itemRect.width) / rect.width) * 100;
    const maxY = ((rect.height - itemRect.height) / rect.height) * 100;
    const clampedX = Math.max(0, Math.min(maxX, x));
    const clampedY = Math.max(0, Math.min(maxY, y));

    widgetElement.style.left = `${clampedX}%`;
    widgetElement.style.top = `${clampedY}%`;
    widget.x = roundPosition(clampedX);
    widget.y = roundPosition(clampedY);
  };

  const stop = () => {
    widgetElement.classList.remove("dragging");
    saveState();
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", stop);
    document.removeEventListener("pointercancel", stop);
  };

  document.addEventListener("pointermove", move);
  document.addEventListener("pointerup", stop);
  document.addEventListener("pointercancel", stop);
}
