"use strict";
(() => {
  const AUTH_KEY = "bline_demo_admin_authenticated";
  const store = window.BlineDemoStorage;
  const login = () => { window.location.replace("/admin.html"); };
  try {
    if (sessionStorage.getItem(AUTH_KEY) !== "1") { login(); return; }
  } catch (_) { login(); return; }
  if (!store) { window.alert("Не удалось загрузить хранилище. Обновите страницу."); return; }

  const $ = (id) => document.getElementById(id);
  const activeList = $("request-list");
  const trashList = $("trash-list");
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const dateText = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Дата не указана" : date.toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
  };
  const statusText = (status) => ({ new: "Новая", in_progress: "В работе", done: "Обработана", trash: "В корзине" }[status] || "Новая");
  const button = (action, id, label, cls = "button button-secondary admin-action") =>
    `<button type="button" class="${cls}" data-action="${action}" data-id="${escapeHtml(id)}">${label}</button>`;

  const renderCard = (item, isTrash) => {
    const phoneDigits = String(item.phone || "").replace(/[^\d+]/g, "");
    const statusClass = item.status === "in_progress" ? "in_progress" : (item.status || "new");
    const actions = isTrash
      ? button("restore", item.id, "Восстановить") + button("delete", item.id, "Удалить навсегда", "admin-delete")
      : button("progress", item.id, "В работу") + button("done", item.id, "Обработана") + button("trash", item.id, "В корзину", "admin-delete");
    return `<article class="admin-request ${item.status === "done" ? "is-done" : ""} ${isTrash ? "admin-trash-request" : ""}">
      <div class="admin-request-head"><div class="admin-request-date">${dateText(item.createdAt)}<span class="admin-request-id">${escapeHtml(item.id)}</span></div><span class="admin-status ${statusClass}">${statusText(item.status)}</span></div>
      <div class="admin-request-grid">
        <div class="admin-request-main"><h3>${escapeHtml(item.name || "Без имени")}</h3><a class="admin-phone" href="tel:${escapeHtml(phoneDigits)}">${escapeHtml(item.phone || "Телефон не указан")}</a>${item.plate ? `<p class="admin-plate">Госномер: <strong>${escapeHtml(item.plate)}</strong></p>` : ""}${item.service ? `<p class="admin-plate">Услуга: <strong>${escapeHtml(item.service)}</strong></p>` : ""}</div>
        <div class="admin-request-description"><span>ОПИСАНИЕ ПРОБЛЕМЫ</span><p>${escapeHtml(item.problem || "Не указано")}</p></div>
        ${item.comment ? `<div class="admin-request-description admin-comment"><span>КОММЕНТАРИЙ</span><p>${escapeHtml(item.comment)}</p></div>` : ""}
      </div>
      <div class="admin-request-actions">${actions}</div>
    </article>`;
  };

  const render = () => {
    const all = store.getRequests();
    const active = all.filter((item) => item.status !== "trash").sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
    const trashed = all.filter((item) => item.status === "trash").sort((a,b) => new Date(b.trashedAt || b.createdAt) - new Date(a.trashedAt || a.createdAt));
    $("request-total").textContent = String(active.length);
    $("request-new").textContent = String(active.filter((item) => item.status === "new").length);
    $("request-done").textContent = String(active.filter((item) => item.status === "done").length);
    $("trash-count").textContent = String(trashed.length);
    activeList.innerHTML = active.length ? active.map((item) => renderCard(item, false)).join("") : `<div class="admin-empty"><span>✓</span><h3>Пока заявок нет</h3><p>Отправьте тестовую заявку на главной странице в этом же браузере — она появится здесь.</p></div>`;
    trashList.innerHTML = trashed.length ? trashed.map((item) => renderCard(item, true)).join("") : `<div class="admin-empty"><span>✓</span><h3>Корзина пуста</h3><p>Удалённые из списка записи появятся здесь и будут доступны для восстановления до 7 дней.</p></div>`;
    const backups = store.getBackups();
    const backupInfo = $("backup-info");
    if (backups.length) {
      const latest = backups.slice().sort((a,b) => Number(b.createdAt) - Number(a.createdAt))[0];
      backupInfo.innerHTML = `<span>✓</span><h3>Локальных снимков: ${backups.length}</h3><p>Последний снимок: ${dateText(latest.createdAt)}. Снимки доступны только в этом браузере.</p>`;
    }
  };

  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;
    if (!id) return;
    if (action === "delete" && !window.confirm("Удалить заявку навсегда? Восстановить её будет нельзя.")) return;
    if (action === "delete") {
      store.saveRequests(store.getRequests().filter((item) => item.id !== id));
    } else {
      store.updateRequest(id, (item) => {
        if (action === "progress") item.status = "in_progress";
        if (action === "done") item.status = "done";
        if (action === "trash") { item.previousStatus = item.status; item.status = "trash"; item.trashedAt = new Date().toISOString(); }
        if (action === "restore") { item.status = item.previousStatus || "new"; item.trashedAt = null; delete item.previousStatus; }
        return item;
      });
    }
    render();
  });

  const backupButton = $("demo-backup-create");
  if (backupButton) backupButton.addEventListener("click", () => {
    const data = store.exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "bline-demo-backup-" + new Date().toISOString().slice(0,10) + ".json";
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  });

  const logout = $("demo-admin-logout");
  if (logout) logout.addEventListener("click", () => {
    try { sessionStorage.removeItem(AUTH_KEY); } catch (_) {}
    window.location.href = "/admin.html";
  });

  store.runMaintenance();
  render();
})();
