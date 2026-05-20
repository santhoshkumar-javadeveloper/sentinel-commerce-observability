const state = {
  token: localStorage.getItem("sentinelToken") || "",
  pages: { products: 0, customers: 0, orders: 0 },
  pageSize: 10,
  pendingDelete: null,
};

const messageBox = document.getElementById("messageBox");
const alertBanner = document.getElementById("alertBanner");
const authState = document.getElementById("authState");
const authView = document.getElementById("authView");
const dashboardView = document.getElementById("dashboardView");
const mainNav = document.getElementById("mainNav");
const deleteModal = document.getElementById("deleteModal");

function show(message, data, type = "info") {
  const text = data ? `${message}\n${JSON.stringify(data, null, 2)}` : message;
  if (messageBox) {
    messageBox.textContent = text;
  }
  if (alertBanner) {
    alertBanner.textContent = message.replace(/^Error:\s*/, "");
    alertBanner.className = `alert-banner ${type}`;
    alertBanner.hidden = false;
  }
  const lastEvent = document.getElementById("lastEvent");
  if (lastEvent) {
    lastEvent.textContent = message.replace(/^Error:\s*/, "");
  }
}

function setSummary(id, value) {
  const target = document.getElementById(id);
  if (target) {
    target.textContent = value;
  }
}

function setAuth(token) {
  state.token = token || "";
  if (state.token) {
    localStorage.setItem("sentinelToken", state.token);
    authState.textContent = "Authenticated";
    authState.classList.remove("warn");
    authView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    mainNav.classList.remove("hidden");
  } else {
    localStorage.removeItem("sentinelToken");
    authState.textContent = "Not authenticated";
    authState.classList.add("warn");
    authView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
    mainNav.classList.add("hidden");
  }
}

async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(path, { ...options, headers });
  const text = await response.text();
  let body = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { message: text };
    }
  }
  if (!response.ok) {
    const err = new Error(body?.message || `${response.status} ${response.statusText}`);
    err.status = response.status;
    err.body = body;
    throw err;
  }
  return body;
}

async function authenticate(mode) {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const data = await api(`/api/auth/${mode}`, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setAuth(data.token);
  show(`${mode} successful`, { email }, "success");
  await refreshAll();
}

function bindAuth() {
  document.getElementById("registerBtn").addEventListener("click", () => authenticate("register").catch(handleError));
  document.getElementById("loginBtn").addEventListener("click", () => authenticate("login").catch(handleError));
  document.getElementById("logoutBtn").addEventListener("click", () => {
    setAuth("");
    show("Logged out.", null, "info");
  });
}

function bindTabs() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab, .tab-panel").forEach((node) => node.classList.remove("active"));
      button.classList.add("active");
      document.getElementById(button.dataset.tab).classList.add("active");
    });
  });
}

function rowButton(label, className, onClick) {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = className || "secondary";
  button.addEventListener("click", onClick);
  return button;
}

function writeCell(row, value) {
  const td = document.createElement("td");
  if (value instanceof Node) {
    td.appendChild(value);
  } else {
    td.textContent = value;
  }
  row.appendChild(td);
}

function statusPill(status) {
  const span = document.createElement("span");
  span.className = `status-pill ${String(status).toLowerCase()}`;
  span.textContent = status;
  return span;
}

function renderRows(targetId, items, columns, onEdit, onDelete, emptyText) {
  const target = document.getElementById(targetId);
  target.innerHTML = "";

  if (!items.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.className = "empty-row";
    td.colSpan = columns.length + 1;
    td.textContent = emptyText;
    tr.appendChild(td);
    target.appendChild(tr);
    return;
  }

  items.forEach((item) => {
    const tr = document.createElement("tr");
    columns.forEach((column) => {
      const value = column === "status" ? statusPill(item[column]) : item[column];
      writeCell(tr, value);
    });
    const actions = document.createElement("td");
    const actionWrap = document.createElement("span");
    actionWrap.className = "row-actions";
    actionWrap.append(
      rowButton("Edit", "secondary", () => onEdit(item)),
      rowButton("Delete", "danger", () => onDelete(item))
    );
    actions.appendChild(actionWrap);
    tr.appendChild(actions);
    target.appendChild(tr);
  });
}

function updatePagination(resource, data) {
  const page = data.number ?? 0;
  const totalPages = Math.max(1, data.totalPages ?? 1);
  state.pages[resource] = page;
  const label = document.getElementById(`${resource}PageLabel`);
  const prev = document.getElementById(`${resource}Prev`);
  const next = document.getElementById(`${resource}Next`);
  if (label) {
    label.textContent = `Page ${page + 1} of ${totalPages} (${data.totalElements ?? 0} total)`;
  }
  if (prev) {
    prev.disabled = page <= 0;
  }
  if (next) {
    next.disabled = page >= totalPages - 1;
  }
}

function changePage(resource, delta) {
  state.pages[resource] = Math.max(0, state.pages[resource] + delta);
  if (resource === "products") {
    loadProducts().catch(handleError);
  } else if (resource === "customers") {
    loadCustomers().catch(handleError);
  } else {
    loadOrders().catch(handleError);
  }
}

function resetPage(resource) {
  state.pages[resource] = 0;
}

async function loadProducts() {
  const name = document.getElementById("productFilter").value.trim();
  const page = state.pages.products;
  const data = await api(
    `/api/products?page=${page}&size=${state.pageSize}${name ? `&name=${encodeURIComponent(name)}` : ""}`
  );
  const items = data.content || [];
  setSummary("productCount", data.totalElements ?? items.length);
  renderRows("productRows", items, ["id", "name", "price", "quantity"], editProduct, confirmDeleteProduct, "No products found.");
  updatePagination("products", data);
}

function editProduct(item) {
  document.getElementById("productId").value = item.id;
  document.getElementById("productName").value = item.name;
  document.getElementById("productPrice").value = item.price;
  document.getElementById("productQuantity").value = item.quantity;
}

async function saveProduct(event) {
  event.preventDefault();
  const id = document.getElementById("productId").value;
  const payload = {
    name: document.getElementById("productName").value,
    price: Number(document.getElementById("productPrice").value),
    quantity: Number(document.getElementById("productQuantity").value),
  };
  const data = await api(id ? `/api/products/${id}` : "/api/products", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  event.target.reset();
  document.getElementById("productId").value = "";
  show("Product saved", data, "success");
  await loadProducts();
}

function confirmDeleteProduct(item) {
  openDeleteModal("product", item.id, item.name, async () => {
    await api(`/api/products/${item.id}`, { method: "DELETE" });
    show(`Product ${item.id} deleted.`, null, "success");
    await loadProducts();
  });
}

async function loadCustomers() {
  const search = document.getElementById("customerFilter").value.trim();
  const page = state.pages.customers;
  const data = await api(
    `/api/customers?page=${page}&size=${state.pageSize}${search ? `&search=${encodeURIComponent(search)}` : ""}`
  );
  const items = data.content || [];
  setSummary("customerCount", data.totalElements ?? items.length);
  renderRows("customerRows", items, ["id", "name", "email"], editCustomer, confirmDeleteCustomer, "No customers found.");
  updatePagination("customers", data);
}

function editCustomer(item) {
  document.getElementById("customerId").value = item.id;
  document.getElementById("customerName").value = item.name;
  document.getElementById("customerEmail").value = item.email;
}

async function saveCustomer(event) {
  event.preventDefault();
  const id = document.getElementById("customerId").value;
  const payload = {
    name: document.getElementById("customerName").value,
    email: document.getElementById("customerEmail").value,
  };
  const data = await api(id ? `/api/customers/${id}` : "/api/customers", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  event.target.reset();
  document.getElementById("customerId").value = "";
  show("Customer saved", data, "success");
  await loadCustomers();
}

function confirmDeleteCustomer(item) {
  openDeleteModal("customer", item.id, item.name, async () => {
    await api(`/api/customers/${item.id}`, { method: "DELETE" });
    show(`Customer ${item.id} deleted.`, null, "success");
    await loadCustomers();
  });
}

async function loadOrders() {
  const search = document.getElementById("orderFilter").value.trim();
  const page = state.pages.orders;
  const data = await api(
    `/api/orders?page=${page}&size=${state.pageSize}${search ? `&search=${encodeURIComponent(search)}` : ""}`
  );
  const items = data.content || [];
  setSummary("orderCount", data.totalElements ?? items.length);
  renderRows("orderRows", items, ["id", "customerName", "totalAmount", "status"], editOrder, confirmDeleteOrder, "No orders found.");
  updatePagination("orders", data);
}

function editOrder(item) {
  document.getElementById("orderId").value = item.id;
  document.getElementById("orderCustomer").value = item.customerName;
  document.getElementById("orderTotal").value = item.totalAmount;
  document.getElementById("orderStatus").value = item.status;
}

async function saveOrder(event) {
  event.preventDefault();
  const id = document.getElementById("orderId").value;
  const payload = {
    customerName: document.getElementById("orderCustomer").value,
    totalAmount: Number(document.getElementById("orderTotal").value),
    status: document.getElementById("orderStatus").value,
  };
  const data = await api(id ? `/api/orders/${id}` : "/api/orders", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload),
  });
  event.target.reset();
  document.getElementById("orderId").value = "";
  show("Order saved", data, "success");
  await loadOrders();
}

function confirmDeleteOrder(item) {
  openDeleteModal("order", item.id, item.customerName, async () => {
    await api(`/api/orders/${item.id}`, { method: "DELETE" });
    show(`Order ${item.id} deleted.`, null, "success");
    await loadOrders();
  });
}

function openDeleteModal(type, id, label, action) {
  state.pendingDelete = action;
  document.getElementById("deleteModalText").textContent = `Delete ${type} #${id} (${label})? This cannot be undone.`;
  deleteModal.showModal();
}

async function runPendingDelete() {
  if (!state.pendingDelete) {
    return;
  }
  const action = state.pendingDelete;
  state.pendingDelete = null;
  await action();
}

async function triggerAnomaly() {
  const delayMs = document.getElementById("delayMs").value;
  const errorPercent = document.getElementById("errorPercent").value;
  const data = await api(`/api/anomaly?delayMs=${delayMs}&errorPercent=${errorPercent}`, { method: "GET" });
  show("Anomaly completed", data, "success");
}

async function triggerSlowQuery() {
  const iterations = document.getElementById("slowQueryIterations").value;
  const data = await api(`/api/anomaly/slow-query?iterations=${iterations}`, { method: "GET" });
  show("Slow query anomaly completed", data, "success");
}

async function seedDemoProducts() {
  for (let i = 1; i <= 12; i += 1) {
    await api("/api/products", {
      method: "POST",
      body: JSON.stringify({
        name: `Demo Product ${i}`,
        price: 9.99 + i,
        quantity: i,
      }),
    });
  }
  resetPage("products");
  await loadProducts();
  show("Seeded 12 demo products — use Next to demo pagination.", null, "success");
}

async function refreshAll() {
  if (!state.token) {
    return;
  }
  await Promise.all([loadProducts(), loadCustomers(), loadOrders()]);
}

function handleError(error) {
  let message = `Error: ${error.message}`;
  if (error.body?.fields) {
    const fieldLines = Object.entries(error.body.fields)
      .map(([field, msg]) => `${field}: ${msg}`)
      .join("; ");
    message = `Validation failed — ${fieldLines}`;
  }
  show(message, error.body, "error");
}

function bindCrud() {
  document.getElementById("productForm").addEventListener("submit", (event) => saveProduct(event).catch(handleError));
  document.getElementById("customerForm").addEventListener("submit", (event) => saveCustomer(event).catch(handleError));
  document.getElementById("orderForm").addEventListener("submit", (event) => saveOrder(event).catch(handleError));
  document.getElementById("productFilter").addEventListener("input", () => {
    resetPage("products");
    loadProducts().catch(handleError);
  });
  document.getElementById("customerFilter").addEventListener("input", () => {
    resetPage("customers");
    loadCustomers().catch(handleError);
  });
  document.getElementById("orderFilter").addEventListener("input", () => {
    resetPage("orders");
    loadOrders().catch(handleError);
  });
  document.getElementById("productPrev").addEventListener("click", () => changePage("products", -1));
  document.getElementById("productNext").addEventListener("click", () => changePage("products", 1));
  document.getElementById("customerPrev").addEventListener("click", () => changePage("customers", -1));
  document.getElementById("customerNext").addEventListener("click", () => changePage("customers", 1));
  document.getElementById("orderPrev").addEventListener("click", () => changePage("orders", -1));
  document.getElementById("orderNext").addEventListener("click", () => changePage("orders", 1));
  document.getElementById("anomalyBtn").addEventListener("click", () => triggerAnomaly().catch(handleError));
  document.getElementById("slowQueryBtn").addEventListener("click", () => triggerSlowQuery().catch(handleError));
  const seedBtn = document.getElementById("seedDemoBtn");
  if (seedBtn) {
    seedBtn.addEventListener("click", () => seedDemoProducts().catch(handleError));
  }
  document.getElementById("deleteCancelBtn").addEventListener("click", () => {
    state.pendingDelete = null;
    deleteModal.close();
  });
  document.getElementById("deleteConfirmBtn").addEventListener("click", () => {
    deleteModal.close();
    runPendingDelete().catch(handleError);
  });
}

bindTabs();
bindAuth();
bindCrud();
setAuth(state.token);
refreshAll().catch(handleError);
