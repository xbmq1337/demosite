"use strict";
(() => {
  const REQUESTS_KEY = "bline_demo_requests_v1";
  const META_KEY = "bline_demo_maintenance_v1";
  const BACKUPS_KEY = "bline_demo_backups_v1";
  const DAY = 24 * 60 * 60 * 1000;
  const safeRead = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) { return fallback; }
  };
  const safeWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (_) { return false; }
  };
  const getRequests = () => {
    const value = safeRead(REQUESTS_KEY, []);
    return Array.isArray(value) ? value : [];
  };
  const saveRequests = (items) => safeWrite(REQUESTS_KEY, items);
  const getBackups = () => {
    const value = safeRead(BACKUPS_KEY, []);
    return Array.isArray(value) ? value : [];
  };
  const runMaintenance = () => {
    const now = Date.now();
    const meta = safeRead(META_KEY, {});
    let records = getRequests();
    let backups = getBackups();
    let changed = false;

    // Create one local snapshot every four days. It remains in this same browser only.
    if (!meta.lastBackupAt || now - Number(meta.lastBackupAt) >= 4 * DAY) {
      backups.push({ createdAt: now, records: records.map((item) => ({ ...item })) });
      backups = backups.filter((item) => now - Number(item.createdAt || 0) <= 30 * DAY);
      safeWrite(BACKUPS_KEY, backups);
      meta.lastBackupAt = now;
    }

    // Retention cleanup is checked at most once per seven days.
    if (!meta.lastRetentionCheck || now - Number(meta.lastRetentionCheck) >= 7 * DAY) {
      records = records.filter((item) => {
        const created = new Date(item.createdAt || 0).getTime();
        if (item.status === "trash") {
          const trashed = new Date(item.trashedAt || item.createdAt || 0).getTime();
          return !Number.isFinite(trashed) || now - trashed < 7 * DAY;
        }
        return !Number.isFinite(created) || now - created < 30 * DAY;
      });
      saveRequests(records);
      backups = backups.filter((item) => now - Number(item.createdAt || 0) <= 30 * DAY);
      safeWrite(BACKUPS_KEY, backups);
      meta.lastRetentionCheck = now;
      changed = true;
    }
    safeWrite(META_KEY, meta);
    return { records, backups, meta, changed };
  };
  const addRequest = (fields) => {
    const items = getRequests();
    const request = {
      id: "BL-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      createdAt: new Date().toISOString(),
      status: "new",
      trashedAt: null,
      ...fields
    };
    items.unshift(request);
    if (!saveRequests(items)) return null;
    return request;
  };
  const updateRequest = (id, updater) => {
    const items = getRequests();
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return false;
    items[index] = updater({ ...items[index] });
    return saveRequests(items);
  };
  const exportBackup = () => ({
    app: "BLINE HTML demo",
    exportedAt: new Date().toISOString(),
    note: "Browser-local demo export; not a server database backup.",
    requests: getRequests(),
    backups: getBackups()
  });
  window.BlineDemoStorage = { getRequests, saveRequests, getBackups, runMaintenance, addRequest, updateRequest, exportBackup };
})();
