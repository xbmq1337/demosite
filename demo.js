"use strict";
(() => {
  const form = document.getElementById("booking-form");
  const year = document.getElementById("current-year");
  if (year) year.textContent = String(new Date().getFullYear());
  if (!form) return;

  const button = document.getElementById("submit-booking");
  const message = document.getElementById("form-message");
  const value = (name) => String(form.elements[name]?.value || "").trim();
  const valid = () => (
    value("name").length >= 2 &&
    value("phone").replace(/\D/g, "").length >= 7 &&
    value("problem").length >= 5 &&
    Boolean(form.elements.consent?.checked) &&
    Boolean(form.elements.adult_confirmation?.checked) &&
    !value("website")
  );
  const update = () => { if (button) button.disabled = !valid(); };
  const showMessage = (text, type) => {
    if (!message) return;
    message.textContent = text;
    message.className = "form-message " + type;
  };

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!valid()) {
      showMessage("Проверьте обязательные поля и отметьте оба согласия.", "error");
      update();
      return;
    }
    if (!window.BlineDemoStorage) {
      showMessage("Не удалось загрузить локальное хранилище. Обновите страницу.", "error");
      return;
    }
    window.BlineDemoStorage.runMaintenance();
    const saved = window.BlineDemoStorage.addRequest({
      name: value("name"),
      phone: value("phone"),
      plate: value("plate"),
      service: value("service"),
      problem: value("problem"),
      comment: value("comment"),
      consentGiven: Boolean(form.elements.consent.checked),
      adultConfirmed: Boolean(form.elements.adult_confirmation.checked),
      consentAt: new Date().toISOString()
    });
    if (!saved) {
      showMessage("Браузер не смог сохранить заявку. Возможно, локальное хранилище переполнено или отключено.", "error");
      return;
    }
    form.reset();
    update();
    showMessage("Заявка сохранена в этом браузере. Это демонстрационный режим: владелец сайта не получит её с другого устройства.", "info");
  });

  const params = new URLSearchParams(window.location.search);
  const requestedService = params.get("service");
  const serviceSelect = form.elements.service;
  if (requestedService && serviceSelect) {
    const option = Array.from(serviceSelect.options).find((item) => item.value === requestedService);
    if (option) serviceSelect.value = option.value;
  }
  if (window.BlineDemoStorage) window.BlineDemoStorage.runMaintenance();
  update();
})();
