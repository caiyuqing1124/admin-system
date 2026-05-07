/* Patent Management System (MVP)
 * Pure front-end: stores data in localStorage (no server required).
 */

(() => {
  const STORAGE_KEY = "patents_v1";

  const statuses = [
    "Filed",
    "Published",
    "Granted",
    "Maintenance",
    "Rejected",
    "Abandoned",
  ];

  const statusPillClass = (status) => {
    if (status === "Granted" || status === "Maintenance") return "pill pill--good";
    if (status === "Rejected" || status === "Abandoned") return "pill pill--warn";
    if (status === "Published" || status === "Filed") return "pill pill--muted";
    return "pill";
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const els = {
    rows: $("#rows"),
    emptyState: $("#emptyState"),
    count: $("#count"),

    q: $("#q"),
    statusFilter: $("#status"),
    sortBy: $("#sortBy"),

    btnNew: $("#btnNew"),
    btnReset: $("#btnReset"),
    btnExport: $("#btnExport"),
    btnImport: $("#btnImport"),
    importFile: $("#importFile"),

    modalOverlay: $("#modalOverlay"),
    modal: $("#modal"),
    btnCloseModal: $("#btnCloseModal"),

    form: $("#form"),
    formError: $("#formError"),

    patentId: $("#patentId"),
    modalTitle: $("#modalTitle"),

    fTitle: $("#title"),
    fStatus: $("#formStatus"),
    fAppNo: $("#appNo"),
    fJurisdiction: $("#jurisdiction"),
    fAssignee: $("#assignee"),
    fInventors: $("#inventors"),
    fFilingDate: $("#filingDate"),
    fPriorityDate: $("#priorityDate"),
    fNotes: $("#notes"),

    btnCancel: $("#btnCancel"),
  };

  const nowIso = () => new Date().toISOString();

  const uid = () => {
    // UUID v4 (widely supported in modern browsers; fallback included).
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    const s4 = () => Math.floor((1 + Math.random()) * 0x10000).toString(16).slice(1);
    return `${s4()}${s4()}-${s4()}-${s4()}-${s4()}-${s4()}${s4()}${s4()}`;
  };

  const normalize = (s) => (s || "").toString().toLowerCase().trim();

  const parseDateToISO = (value) => {
    // value comes from <input type="date">, format: YYYY-MM-DD or "".
    if (!value) return "";
    // Store as YYYY-MM-DD (stable and sortable as string).
    return value;
  };

  const loadPatents = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.patents)) return [];
      return parsed.patents;
    } catch {
      return [];
    }
  };

  const savePatents = (patents) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, patents }));
  };

  const escapeHtml = (s) => {
    const str = (s ?? "").toString();
    return str
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  };

  const renderOptions = () => {
    // Status filter
    els.statusFilter.innerHTML = '<option value="">All</option>';
    for (const st of statuses) {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      els.statusFilter.appendChild(opt);
    }

    // Form status
    els.fStatus.innerHTML = "";
    for (const st of statuses) {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      els.fStatus.appendChild(opt);
    }
  };

  const getSearchQuery = () => normalize(els.q.value);
  const getSelectedStatus = () => els.statusFilter.value;
  const getSortKey = () => els.sortBy.value;

  const matchPatent = (patent, query, status) => {
    if (status && patent.status !== status) return false;
    if (!query) return true;

    const haystack = [
      patent.title,
      patent.applicationNo,
      patent.jurisdiction,
      patent.assignee,
      (patent.inventors || []).join(", "),
      patent.notes,
      patent.priorityDate,
      patent.filingDate,
      patent.status,
    ]
      .map(normalize)
      .join(" | ");

    return haystack.includes(query);
  };

  const sortPatents = (patents, sortKey) => {
    const arr = patents.slice();
    const getStr = (v) => (v || "").toString();
    const getDate = (v) => getStr(v);

    const cmpStr = (a, b) => getStr(a).localeCompare(getStr(b), undefined, { sensitivity: "base" });

    const cmpDesc = (a, b) => (getStr(b).localeCompare(getStr(a)) || 0);

    switch (sortKey) {
      case "filingDate_desc":
        arr.sort((a, b) => (getDate(b.filingDate).localeCompare(getDate(a.filingDate))));
        break;
      case "filingDate_asc":
        arr.sort((a, b) => (getDate(a.filingDate).localeCompare(getDate(b.filingDate))));
        break;
      case "title_asc":
        arr.sort((a, b) => cmpStr(a.title, b.title));
        break;
      case "updatedAt_desc":
      default:
        arr.sort((a, b) => getStr(b.updatedAt).localeCompare(getStr(a.updatedAt)));
        break;
    }

    return arr;
  };

  const render = () => {
    const patents = loadPatents();
    const query = getSearchQuery();
    const status = getSelectedStatus();
    const sortKey = getSortKey();

    const filtered = patents.filter((p) => matchPatent(p, query, status));
    const sorted = sortPatents(filtered, sortKey);

    els.count.textContent = `${sorted.length} patent${sorted.length === 1 ? "" : "s"}`;

    els.rows.innerHTML = "";
    if (sorted.length === 0) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    for (const p of sorted) {
      const tr = document.createElement("tr");

      const inventors = (p.inventors || []).join(", ");
      const safeTitle = escapeHtml(p.title);

      tr.innerHTML = `
        <td title="${safeTitle}">${safeTitle}</td>
        <td>${escapeHtml(p.applicationNo || "")}</td>
        <td>${escapeHtml(p.jurisdiction || "")}</td>
        <td>${escapeHtml(p.assignee || "")}</td>
        <td>${escapeHtml(inventors)}</td>
        <td><span class="${statusPillClass(p.status)}">${escapeHtml(p.status || "")}</span></td>
        <td>${escapeHtml(p.filingDate || "")}</td>
        <td>${escapeHtml(p.priorityDate || "")}</td>
        <td class="table__actions">
          <div class="row">
            <button class="btn" data-action="edit" data-id="${escapeHtml(p.id)}" type="button">Edit</button>
            <button class="btn btn-danger" data-action="delete" data-id="${escapeHtml(p.id)}" type="button">Delete</button>
          </div>
        </td>
      `;

      frag.appendChild(tr);
    }

    els.rows.appendChild(frag);
  };

  const setModalOpen = (open) => {
    if (open) {
      els.modalOverlay.hidden = false;
      els.modal.hidden = false;
      els.modalOverlay.classList.add("is-open");
    } else {
      els.modalOverlay.hidden = true;
      els.modal.hidden = true;
      els.modalOverlay.classList.remove("is-open");
    }
  };

  const clearFormError = () => {
    els.formError.hidden = true;
    els.formError.textContent = "";
  };

  const showFormError = (msg) => {
    els.formError.hidden = false;
    els.formError.textContent = msg;
  };

  const setFormFromPatent = (patent) => {
    els.patentId.value = patent.id || "";
    els.fTitle.value = patent.title || "";
    els.fStatus.value = patent.status || statuses[0];
    els.fAppNo.value = patent.applicationNo || "";
    els.fJurisdiction.value = patent.jurisdiction || "";
    els.fAssignee.value = patent.assignee || "";
    els.fInventors.value = (patent.inventors || []).join(", ");
    els.fFilingDate.value = parseDateToISO(patent.filingDate || "");
    els.fPriorityDate.value = parseDateToISO(patent.priorityDate || "");
    els.fNotes.value = patent.notes || "";
  };

  const clearForm = () => {
    els.patentId.value = "";
    els.fTitle.value = "";
    els.fStatus.value = statuses[0];
    els.fAppNo.value = "";
    els.fJurisdiction.value = "";
    els.fAssignee.value = "";
    els.fInventors.value = "";
    els.fFilingDate.value = "";
    els.fPriorityDate.value = "";
    els.fNotes.value = "";
  };

  const openCreateModal = () => {
    clearFormError();
    clearForm();
    els.modalTitle.textContent = "New Patent";
    setModalOpen(true);
    setTimeout(() => els.fTitle.focus(), 0);
  };

  const openEditModal = (patent) => {
    clearFormError();
    setFormFromPatent(patent);
    els.modalTitle.textContent = "Edit Patent";
    setModalOpen(true);
    setTimeout(() => els.fTitle.focus(), 0);
  };

  const getInventorsFromInput = () => {
    const raw = (els.fInventors.value || "").trim();
    if (!raw) return [];
    return raw
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 50);
  };

  const validateForm = () => {
    const title = (els.fTitle.value || "").trim();
    const status = els.fStatus.value;

    if (!title) return "Title is required.";
    if (!status) return "Status is required.";
    return "";
  };

  const submitForm = (ev) => {
    ev.preventDefault();
    clearFormError();

    const err = validateForm();
    if (err) {
      showFormError(err);
      return;
    }

    const patents = loadPatents();
    const id = els.patentId.value || uid();
    const existingIndex = patents.findIndex((p) => p.id === id);
    const isUpdate = existingIndex >= 0;

    const payload = {
      id,
      title: (els.fTitle.value || "").trim(),
      status: els.fStatus.value,
      applicationNo: (els.fAppNo.value || "").trim(),
      jurisdiction: (els.fJurisdiction.value || "").trim(),
      assignee: (els.fAssignee.value || "").trim(),
      inventors: getInventorsFromInput(),
      filingDate: parseDateToISO(els.fFilingDate.value),
      priorityDate: parseDateToISO(els.fPriorityDate.value),
      notes: (els.fNotes.value || "").trim(),
      createdAt: isUpdate ? patents[existingIndex].createdAt : nowIso(),
      updatedAt: nowIso(),
    };

    if (isUpdate) {
      patents[existingIndex] = payload;
    } else {
      patents.push(payload);
    }

    savePatents(patents);
    setModalOpen(false);
    render();
  };

  const onRowButtonClick = (ev) => {
    const btn = ev.target.closest("button");
    if (!btn) return;

    const action = btn.getAttribute("data-action");
    const id = btn.getAttribute("data-id");
    if (!action || !id) return;

    const patents = loadPatents();
    const patent = patents.find((p) => p.id === id);
    if (!patent) return;

    if (action === "edit") {
      openEditModal(patent);
      return;
    }

    if (action === "delete") {
      const ok = window.confirm("Delete this patent? This cannot be undone.");
      if (!ok) return;
      const next = patents.filter((p) => p.id !== id);
      savePatents(next);
      render();
      return;
    }
  };

  const exportPatents = () => {
    const patents = loadPatents();
    const out = {
      version: 1,
      exportedAt: nowIso(),
      patents,
    };
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `patents-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const importPatents = async (file) => {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const incoming = parsed && Array.isArray(parsed.patents) ? parsed.patents : null;
    if (!incoming) throw new Error("Invalid import format.");

    // Minimal validation / normalization
    const normalized = incoming
      .filter((p) => p && typeof p === "object")
      .map((p) => {
        const inventors = Array.isArray(p.inventors) ? p.inventors : [];
        return {
          id: p.id ? p.id.toString() : uid(),
          title: (p.title || "").toString().slice(0, 200),
          status: (p.status || "").toString(),
          applicationNo: (p.applicationNo || "").toString().slice(0, 60),
          jurisdiction: (p.jurisdiction || "").toString().slice(0, 60),
          assignee: (p.assignee || "").toString().slice(0, 120),
          inventors: inventors.map((x) => x.toString().trim()).filter(Boolean).slice(0, 50),
          filingDate: (p.filingDate || "").toString(),
          priorityDate: (p.priorityDate || "").toString(),
          notes: (p.notes || "").toString().slice(0, 2000),
          createdAt: p.createdAt || nowIso(),
          updatedAt: nowIso(),
        };
      });

    const err = normalized.some((p) => !p.title || !p.status);
    if (err) throw new Error("Import contains invalid patents (missing title/status).");

    const ok = window.confirm("Import will replace your current data. Continue?");
    if (!ok) return;

    savePatents(normalized);
    render();
  };

  const onImportFileChange = async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    try {
      await importPatents(file);
    } catch (e) {
      window.alert(`Import failed: ${e?.message || "unknown error"}`);
    }
  };

  const resetAll = () => {
    const ok = window.confirm("Reset all data? This will clear your saved patents.");
    if (!ok) return;
    localStorage.removeItem(STORAGE_KEY);
    render();
  };

  const bindEvents = () => {
    els.btnNew.addEventListener("click", openCreateModal);
    els.btnReset.addEventListener("click", resetAll);
    els.btnExport.addEventListener("click", exportPatents);
    els.btnImport.addEventListener("click", () => els.importFile.click());
    els.importFile.addEventListener("change", onImportFileChange);

    els.sortBy.addEventListener("change", render);
    els.statusFilter.addEventListener("change", render);
    els.q.addEventListener("input", () => {
      // simple debounce to avoid excessive re-render
      window.clearTimeout(bindEvents._qDebounce);
      bindEvents._qDebounce = window.setTimeout(render, 120);
    });

    els.rows.addEventListener("click", onRowButtonClick);

    els.btnCloseModal.addEventListener("click", () => setModalOpen(false));
    els.btnCancel.addEventListener("click", () => setModalOpen(false));
    els.modalOverlay.addEventListener("click", () => setModalOpen(false));
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !els.modal.hidden) setModalOpen(false);
    });

    els.form.addEventListener("submit", submitForm);
  };

  const init = () => {
    renderOptions();
    bindEvents();
    render();
  };

  init();
})();

