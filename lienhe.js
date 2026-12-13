(function () {
  "use strict";

  const shared = window.SkyPulseShared;

  // Cấu hình dịch vụ gửi email (giữ nguyên)
  const EMAILJS_SERVICE_ID = "service_cjxy99r";
  const EMAILJS_TEMPLATE_ID = "template_6u4bu31";
  const EMAILJS_PUBLIC_KEY = "-IMiquhHm_jWQsltF";
  let lastStatus = null;
  let isSending = false;

  function renderStatus() {
    const statusEl = document.getElementById("contact-form-status");
    if (!statusEl) return;
    if (!lastStatus) {
      statusEl.hidden = true;
      return;
    }
    statusEl.hidden = false;
    statusEl.className = "contact-status is-" + lastStatus.type;
    let msg = t(lastStatus.key);
    if (lastStatus.name) {
      msg = msg.replace("{name}", function () {
        return lastStatus.name;
      });
    }
    statusEl.textContent = msg;
  }

  function render() {
    document.documentElement.lang = currentLanguage;
    document.title = t("contactTitle") + " — SkyPulse";
    document.getElementById("contact-nav").setAttribute("aria-label", t("menuNavigation"));
    document.querySelectorAll("[data-contact-i18n]").forEach(function (node) {
      node.textContent = t(node.dataset.contactI18n);
    });
    document.querySelectorAll(".site-footer [data-i18n]").forEach(function (node) {
      node.textContent = t(node.dataset.i18n);
    });
    ["vi", "en"].forEach(function (lang) {
      const btn = document.getElementById("contact-lang-" + lang);
      const active = lang === currentLanguage;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    const submitButton = document.querySelector('#contact-form button[type="submit"]');
    if (submitButton) {
      submitButton.textContent = isSending ? t("contactSending") : t("contactFormSubmit");
    }
    renderStatus();
    if (shared) {
      shared.renderIcons();
      if (shared.refreshStyledSelect) shared.refreshStyledSelect(document.getElementById("fb-topic"));
    }
  }

  ["vi", "en"].forEach(function (lang) {
    document.getElementById("contact-lang-" + lang).addEventListener("click", function () {
      setLanguage(lang);
      render();
    });
  });

  const form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (isSending) return;
      const nameEl = document.getElementById("fb-name");
      const emailEl = document.getElementById("fb-email");
      const msgEl = document.getElementById("fb-message");
      const name = nameEl.value.trim();
      const email = emailEl.value.trim();
      const message = msgEl.value.trim();

      if (name.length > 120 || email.length > 254 || message.length > 4000) {
        lastStatus = { type: "error", key: "contactErrLength" };
        renderStatus();
        (name.length > 120 ? nameEl : email.length > 254 ? emailEl : msgEl).focus();
        return;
      }
      if (name.length < 2) {
        lastStatus = { type: "error", key: "contactErrName" };
        renderStatus();
        nameEl.focus();
        return;
      }
      const emailParts = email.split("@");
      const emailDomain = emailParts.length === 2 ? emailParts[1] : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.includes("..") || /^-|-$|\.-|-\./.test(emailDomain)) {
        lastStatus = { type: "error", key: "contactErrEmail" };
        renderStatus();
        emailEl.focus();
        return;
      }
      if (message.length < 10) {
        lastStatus = { type: "error", key: "contactErrMsg" };
        renderStatus();
        msgEl.focus();
        return;
      }

      if (!navigator.onLine) {
        lastStatus = { type: "error", key: "contactOffline" };
        renderStatus();
        return;
      }
      const topicEl = document.getElementById("fb-topic");
      const topic = topicEl.options[topicEl.selectedIndex].textContent.trim();
      const topicLabel = t("contactFormTopic");
      const controls = Array.from(form.querySelectorAll("input, select, textarea, button"));
      isSending = true;
      controls.forEach(function (control) {
        control.disabled = true;
      });
      lastStatus = { type: "pending", key: "contactSending" };
      render();
      const controller = new AbortController();
      const timeout = setTimeout(function () { controller.abort(); }, 15000);
      try {
        const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            service_id: EMAILJS_SERVICE_ID,
            template_id: EMAILJS_TEMPLATE_ID,
            user_id: EMAILJS_PUBLIC_KEY,
            template_params: {
              name: name,
              email: email,
              message: topicLabel + ": " + topic + "\n\n" + message
            }
          })
        });
        if (!response.ok) {
          const error = new Error("EmailJS request failed"); error.status = response.status; throw error;
        }
        form.reset();
        lastStatus = { type: "success", key: "contactSuccess", name: name };
      } catch (e) {
        lastStatus = { type: "error", key: e && e.status === 413 ? "contactErrLength" : e && e.status >= 400 && e.status < 500 ? "contactRejected" : "contactSendError" };
      } finally {
        clearTimeout(timeout);
        isSending = false;
        controls.forEach(function (control) {
          control.disabled = false;
        });
        render();
      }
    });
    form.addEventListener("input", function () {
      if (lastStatus && lastStatus.type !== "pending") {
        lastStatus = null;
        renderStatus();
      }
    });
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = false;
  }

  if (shared) {
    shared.applyStoredTheme();
    render();
    shared.centerActiveNav(document.getElementById("contact-nav"));
  } else {
    render();
  }
})();