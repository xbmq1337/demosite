"use strict";
(() => {
  const AUTH_KEY = "bline_demo_admin_authenticated";
  const form = document.getElementById("demo-admin-login");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = String(form.elements.username.value || "").trim();
    const password = String(form.elements.password.value || "");
    const error = document.getElementById("login-error");
    if (username === "123" && password === "123") {
      try { sessionStorage.setItem(AUTH_KEY, "1"); } catch (_) {}
      window.location.href = "/admin-panel.html";
      return;
    }
    if (error) error.hidden = false;
    form.elements.password.value = "";
    form.elements.password.focus();
  });
})();
