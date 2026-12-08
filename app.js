// Sample records stored in browser memory for the current session
const records = [
  {
    id: 1,
    title: "Quarterly Access Control Audit",
    description: "Review repository permissions and branch protection settings across engineering teams.",
    category: "Access Control",
    status: "Active",
  },
  {
    id: 2,
    title: "Production Firewall Rule Review",
    description: "Verify inbound and outbound network rules against the approved infrastructure baseline.",
    category: "Infrastructure",
    status: "In Review",
  },
  {
    id: 3,
    title: "SOC 2 Evidence Collection",
    description: "Compile quarterly change-management logs and deployment approvals for compliance reporting.",
    category: "Compliance",
    status: "Completed",
  },
  {
    id: 4,
    title: "Incident Response Runbook Update",
    description: "Refresh escalation contacts, triage checklists, and post-incident review templates.",
    category: "Documentation",
    status: "Active",
  },
  {
    id: 5,
    title: "Database Backup Verification",
    description: "Confirm automated nightly snapshot integrity and document restore timing benchmarks.",
    category: "Operations",
    status: "Completed",
  },
  {
    id: 6,
    title: "Third-Party Vendor Risk Summary",
    description: "Document data-handling scope and renewal dates for key SaaS integrations.",
    category: "Compliance",
    status: "In Review",
  },
];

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

const goToRecordsBtn = document.getElementById("go-to-records-btn");
const topbarAddBtn = document.getElementById("topbar-add-btn");
const recordsAddBtn = document.getElementById("records-add-btn");

const modalOverlay = document.getElementById("record-modal");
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
    subtitle: "Manage and add operational records in browser memory",
  },
};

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

function renderRecordsTable(searchQuery = recordsSearchInput ? recordsSearchInput.value : "") {
  recordsTableBody.textContent = "";

  const filteredRecords = filterRecords(searchQuery);

  if (filteredRecords.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.className = "empty-row";

    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 4;
    emptyCell.className = "records-empty-cell";
    emptyCell.textContent = "No records found. Try a different search term.";

    emptyRow.appendChild(emptyCell);
    recordsTableBody.appendChild(emptyRow);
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

    row.appendChild(titleCell);
    row.appendChild(descCell);
    row.appendChild(categoryCell);
    row.appendChild(statusCell);
    recordsTableBody.appendChild(row);
  }
}

function navigateTo(pageName) {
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
  addRecordForm.reset();
  formError.textContent = "";
  formError.classList.add("hidden");
  modalOverlay.classList.remove("hidden");
  titleInput.focus();
}

function closeModal() {
  modalOverlay.classList.add("hidden");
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

// Records search listener
recordsSearchInput.addEventListener("input", () => {
  renderRecordsTable();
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

// Add record submission
addRecordForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const category = categorySelect.value;
  const status = statusSelect.value;

  if (!title || !description) {
    formError.textContent = "Please enter both a title and a description.";
    formError.classList.remove("hidden");
    return;
  }

  const newRecord = {
    id: records.length + 1,
    title,
    description,
    category,
    status,
  };

  records.unshift(newRecord);
  activities.unshift({
    title: `Added ${title}`,
    detail: `Created in ${category} with status ${status}`,
    time: "Just now",
  });

  renderSummary();
  renderActivities();
  renderRecordsTable();
  closeModal();
  navigateTo("records");
});

// Initial render
renderSummary();
renderActivities();
renderRecordsTable();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { calculateRecordStats };
}
