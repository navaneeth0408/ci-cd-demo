// Records synced from the BranchFlow FastAPI backend
let records = [];

// Recent activity feed stored in browser memory
const activities = [
  {
    title: "Updated SOC 2 Evidence Collection",
    detail: "Status changed to Completed in Compliance",
    time: "15 minutes ago",
  },
  {
    title: "Submitted Production Firewall Rule Review",
    detail: "Moved to In Review for infrastructure sign-off",
    time: "2 hours ago",
  },
  {
    title: "Created Quarterly Access Control Audit",
    detail: "Added under Access Control with status Active",
    time: "Yesterday",
  },
  {
    title: "Verified Database Backup Verification",
    detail: "Marked Completed in Operations",
    time: "2 days ago",
  },
];

function calculateRecordStats(records) {
  if (!Array.isArray(records)) {
    return {
      total: 0,
      active: 0,
      inReview: 0,
      completed: 0,
    };
  }

  const total = records.length;
  const active = records.filter((item) => item && item.status === "Active").length;
  const inReview = records.filter((item) => item && item.status === "In Review").length;
  const completed = records.filter((item) => item && item.status === "Completed").length;

  return {
    total,
    active,
    inReview,
    completed,
  };
}

if (typeof document !== "undefined") {
// DOM elements
const navItems = document.querySelectorAll(".nav-item[data-page]");
const dashboardSection = document.getElementById("dashboard-section");
const recordsSection = document.getElementById("records-section");

const topbarTitle = document.getElementById("topbar-title");
const topbarSubtitle = document.getElementById("topbar-subtitle");
const sidebarRecordsBadge = document.getElementById("sidebar-records-badge");

const statTotal = document.getElementById("stat-total");
const statActive = document.getElementById("stat-active");
const statReview = document.getElementById("stat-review");
const statCompleted = document.getElementById("stat-completed");

const activityList = document.getElementById("activity-list");
const recordsTableBody = document.getElementById("records-table-body");
const recordsSearchInput = document.getElementById("records-search-input");
const recordsErrorBanner = document.getElementById("records-error-banner");
const recordsErrorMessage = document.getElementById("records-error-message");
const recordsRetryBtn = document.getElementById("records-retry-btn");

const goToRecordsBtn = document.getElementById("go-to-records-btn");
const topbarAddBtn = document.getElementById("topbar-add-btn");
const recordsAddBtn = document.getElementById("records-add-btn");

const modalOverlay = document.getElementById("record-modal");
const modalTitle = document.getElementById("modal-title");
const modalSubtitle = document.getElementById("modal-subtitle");
const modalSubmitBtn = document.getElementById("modal-submit-btn");
const modalCloseBtn = document.getElementById("modal-close-btn");
const modalCancelBtn = document.getElementById("modal-cancel-btn");
const addRecordForm = document.getElementById("add-record-form");
const titleInput = document.getElementById("record-title");
const descriptionInput = document.getElementById("record-description");
const categorySelect = document.getElementById("record-category");
const statusSelect = document.getElementById("record-status");
const formError = document.getElementById("form-error");

const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const sidebarOpenBtn = document.getElementById("sidebar-open-btn");
const sidebarCloseBtn = document.getElementById("sidebar-close-btn");
// Version B: Updated dashboard configuration
// Version A: Dashboard configuration
const pageMeta = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Production dashboard — system status and activity overview",
  },
  records: {
    title: "Records",
    subtitle: "Manage operational records synced with the BranchFlow API",
  },
};

let isLoadingRecords = false;
let recordsError = "";
let editingRecordId = null;
let isSubmittingRecord = false;

function getStatusClass(status) {
  if (status === "Active") return "status-active";
  if (status === "In Review") return "status-review";
  return "status-completed";
}

function renderSummary() {
  const { total, active, inReview, completed } = calculateRecordStats(records);

  statTotal.textContent = String(total);
  statActive.textContent = String(active);
  statReview.textContent = String(inReview);
  statCompleted.textContent = String(completed);
  sidebarRecordsBadge.textContent = String(total);
}

function renderActivities() {
  activityList.textContent = "";

  for (const entry of activities.slice(0, 6)) {
    const li = document.createElement("li");
    li.className = "activity-item";

    const main = document.createElement("div");
    main.className = "activity-main";

    const dot = document.createElement("span");
    dot.className = "activity-dot";
    dot.setAttribute("aria-hidden", "true");

    const textWrap = document.createElement("div");

    const title = document.createElement("p");
    title.className = "activity-title";
    title.textContent = entry.title;

    const detail = document.createElement("p");
    detail.className = "activity-detail";
    detail.textContent = entry.detail;

    textWrap.appendChild(title);
    textWrap.appendChild(detail);
    main.appendChild(dot);
    main.appendChild(textWrap);

    const time = document.createElement("span");
    time.className = "activity-time";
    time.textContent = entry.time;

    li.appendChild(main);
    li.appendChild(time);
    activityList.appendChild(li);
  }
}

function filterRecords(query) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return records;
  }

  return records.filter((record) =>
    [record.title, record.description, record.category, record.status].some((field) =>
      String(field).toLowerCase().includes(normalizedQuery)
    )
  );
}

function renderErrorBanner() {
  if (recordsError) {
    recordsErrorMessage.textContent = recordsError;
    recordsErrorBanner.classList.remove("hidden");
  } else {
    recordsErrorMessage.textContent = "";
    recordsErrorBanner.classList.add("hidden");
  }
}

async function loadRecords() {
  isLoadingRecords = true;
  recordsError = "";
  renderErrorBanner();
  renderRecordsTable();

  try {
    records = await fetchRecords();
  } catch (error) {
    recordsError =
      error instanceof Error && error.message
        ? error.message
        : "Unable to load records from the backend API.";
  } finally {
    isLoadingRecords = false;
    renderSummary();
    renderErrorBanner();
    renderRecordsTable();
  }
}

function renderTableMessageRow(contentNode) {
  const row = document.createElement("tr");
  row.className = "empty-row";

  const cell = document.createElement("td");
  cell.colSpan = 5;
  cell.className = "records-empty-cell";

  if (typeof contentNode === "string") {
    cell.textContent = contentNode;
  } else {
    cell.appendChild(contentNode);
  }

  row.appendChild(cell);
  recordsTableBody.appendChild(row);
}

function renderRecordsTable(searchQuery = recordsSearchInput ? recordsSearchInput.value : "") {
  recordsTableBody.textContent = "";

  if (isLoadingRecords) {
    const loadingWrap = document.createElement("div");
    loadingWrap.className = "loading-indicator";

    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = "Loading records...";

    loadingWrap.appendChild(spinner);
    loadingWrap.appendChild(label);
    renderTableMessageRow(loadingWrap);
    return;
  }

  if (recordsError && records.length === 0) {
    renderTableMessageRow(
      "Unable to load records. Ensure the backend server is running and click Retry."
    );
    return;
  }

  if (records.length === 0) {
    renderTableMessageRow('No records yet. Click "Add Record" to create your first record.');
    return;
  }

  const filteredRecords = filterRecords(searchQuery);

  if (filteredRecords.length === 0) {
    renderTableMessageRow("No records found. Try a different search term.");
    return;
  }

  for (const record of filteredRecords) {
    const row = document.createElement("tr");

    const titleCell = document.createElement("td");
    titleCell.className = "record-title-cell";
    titleCell.textContent = record.title;

    const descCell = document.createElement("td");
    descCell.className = "record-desc-cell";
    descCell.textContent = record.description;

    const categoryCell = document.createElement("td");
    const categoryBadge = document.createElement("span");
    categoryBadge.className = "category-badge";
    categoryBadge.textContent = record.category;
    categoryCell.appendChild(categoryBadge);

    const statusCell = document.createElement("td");
    const statusPill = document.createElement("span");
    statusPill.className = `status-pill ${getStatusClass(record.status)}`;
    statusPill.textContent = record.status;
    statusCell.appendChild(statusPill);

    const actionsCell = document.createElement("td");
    actionsCell.className = "record-actions-cell";

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "table-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-action";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openEditModal(record));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-action btn-action-danger";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => handleDeleteRecord(record, [editBtn, deleteBtn]));

    actionsWrap.appendChild(editBtn);
    actionsWrap.appendChild(deleteBtn);
    actionsCell.appendChild(actionsWrap);

    row.appendChild(titleCell);
    row.appendChild(descCell);
    row.appendChild(categoryCell);
    row.appendChild(statusCell);
    row.appendChild(actionsCell);
    recordsTableBody.appendChild(row);
  }
}

function navigateTo(pageName, options = {}) {
  const isDashboard = pageName === "dashboard";

  dashboardSection.classList.toggle("hidden", !isDashboard);
  recordsSection.classList.toggle("hidden", isDashboard);

  topbarTitle.textContent = pageMeta[pageName].title;
  topbarSubtitle.textContent = pageMeta[pageName].subtitle;

  for (const item of navItems) {
    const isActive = item.dataset.page === pageName;
    item.classList.toggle("active", isActive);
    if (isActive) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  }

  closeMobileSidebar();

  if (pageName === "records" && !options.skipFetch) {
    loadRecords();
  }
}

function openMobileSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.remove("hidden");
}

function closeMobileSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.add("hidden");
}

function openModal() {
  editingRecordId = null;
  addRecordForm.reset();
  modalTitle.textContent = "Add New Record";
  modalSubtitle.textContent = "Create a record and save it to the backend database.";
  modalSubmitBtn.textContent = "Save Record";
  modalSubmitBtn.disabled = false;
  formError.textContent = "";
  formError.classList.add("hidden");
  modalOverlay.classList.remove("hidden");
  titleInput.focus();
}

function openEditModal(record) {
  editingRecordId = record.id;
  addRecordForm.reset();

  titleInput.value = record.title;
  descriptionInput.value = record.description;

  const hasCategoryOption = Array.from(categorySelect.options).some(
    (option) => option.value === record.category
  );
  if (!hasCategoryOption && record.category) {
    const customOption = document.createElement("option");
    customOption.value = record.category;
    customOption.textContent = record.category;
    categorySelect.appendChild(customOption);
  }
  categorySelect.value = record.category;
  statusSelect.value = record.status;

  modalTitle.textContent = "Edit Record";
  modalSubtitle.textContent = "Update this record in the backend database.";
  modalSubmitBtn.textContent = "Update Record";
  modalSubmitBtn.disabled = false;
  formError.textContent = "";
  formError.classList.add("hidden");
  modalOverlay.classList.remove("hidden");
  titleInput.focus();
}

function closeModal() {
  editingRecordId = null;
  modalOverlay.classList.add("hidden");
}

async function handleDeleteRecord(record, buttonsToDisable) {
  const confirmed = window.confirm(`Delete "${record.title}"?`);
  if (!confirmed) {
    return;
  }

  for (const btn of buttonsToDisable) {
    btn.disabled = true;
  }

  recordsError = "";
  renderErrorBanner();

  try {
    await deleteRecord(record.id);
    activities.unshift({
      title: `Deleted ${record.title}`,
      detail: `Removed from ${record.category}`,
      time: "Just now",
    });
    renderActivities();
    await loadRecords();
  } catch (error) {
    recordsError =
      error instanceof Error && error.message
        ? error.message
        : "Unable to delete the record.";
    renderErrorBanner();
    for (const btn of buttonsToDisable) {
      btn.disabled = false;
    }
  }
}

// Navigation listeners
for (const item of navItems) {
  item.addEventListener("click", () => {
    navigateTo(item.dataset.page);
  });
}

goToRecordsBtn.addEventListener("click", () => navigateTo("records"));
sidebarOpenBtn.addEventListener("click", openMobileSidebar);
sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
sidebarBackdrop.addEventListener("click", closeMobileSidebar);

// Records search & retry listeners
recordsSearchInput.addEventListener("input", () => {
  renderRecordsTable();
});
recordsRetryBtn.addEventListener("click", () => {
  loadRecords();
});

// Modal listeners
topbarAddBtn.addEventListener("click", openModal);
recordsAddBtn.addEventListener("click", openModal);
modalCloseBtn.addEventListener("click", closeModal);
modalCancelBtn.addEventListener("click", closeModal);

modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modalOverlay.classList.contains("hidden")) {
    closeModal();
  }
});

// Add / Edit record submission
addRecordForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (isSubmittingRecord) {
    return;
  }

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category = categorySelect.value;
  const status = statusSelect.value;

  if (!title || !description) {
    formError.textContent = "Please enter both a title and a description.";
    formError.classList.remove("hidden");
    return;
  }

  const isEditing = editingRecordId !== null;
  const payload = { title, description, category, status };

  isSubmittingRecord = true;
  modalSubmitBtn.disabled = true;
  modalSubmitBtn.textContent = isEditing ? "Updating..." : "Saving...";
  formError.textContent = "";
  formError.classList.add("hidden");

  try {
    if (isEditing) {
      await updateRecord(editingRecordId, payload);
      activities.unshift({
        title: `Updated ${title}`,
        detail: `Saved in ${category} with status ${status}`,
        time: "Just now",
      });
    } else {
      await createRecord(payload);
      activities.unshift({
        title: `Added ${title}`,
        detail: `Created in ${category} with status ${status}`,
        time: "Just now",
      });
    }

    renderActivities();
    closeModal();
    navigateTo("records", { skipFetch: true });
    await loadRecords();
  } catch (error) {
    formError.textContent =
      error instanceof Error && error.message
        ? error.message
        : `Failed to ${isEditing ? "update" : "create"} record.`;
    formError.classList.remove("hidden");
    modalSubmitBtn.disabled = false;
    modalSubmitBtn.textContent = isEditing ? "Update Record" : "Save Record";
  } finally {
    isSubmittingRecord = false;
  }
});

// Initial render & fetch from backend
renderSummary();
renderActivities();
loadRecords();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateRecordStats };
}
