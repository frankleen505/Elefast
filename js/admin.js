(function () {
  "use strict";

  Store.seedIfEmpty();

  var STAGE_LABELS = ["Order placed", "Picked up", "In transit", "Out for delivery", "Delivered"];

  /* ============================================================
     AUTH
     ============================================================ */
  var loginScreen = document.getElementById("loginScreen");
  var dashboard = document.getElementById("dashboard");
  var loginForm = document.getElementById("loginForm");
  var loginError = document.getElementById("loginError");

  function showDashboard() {
    loginScreen.hidden = true;
    dashboard.hidden = false;
    renderAll();
  }
  function showLogin() {
    dashboard.hidden = true;
    loginScreen.hidden = false;
  }

  if (Store.admin.isLoggedIn()) showDashboard();
  else showLogin();

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var username = document.getElementById("loginUsername").value.trim();
    var password = document.getElementById("loginPassword").value;
    if (Store.admin.authenticate(username, password)) {
      loginError.textContent = "";
      Store.admin.login();
      loginForm.reset();
      showDashboard();
    } else {
      loginError.textContent = "Username or password is incorrect.";
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", function () {
    Store.admin.logout();
    showLogin();
  });

  /* ============================================================
     TAB NAVIGATION
     ============================================================ */
  var tabButtons = document.querySelectorAll("#adminTabs button");
  var panels = document.querySelectorAll(".admin-panel");

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      tabButtons.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var target = btn.getAttribute("data-tab");
      panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== target; });
      if (target === "dashboard" && typeof renderDashboard === "function") renderDashboard();
    });
  });

  /* ============================================================
     SHARED: escape, format date, modal, confirm dialog
     ============================================================ */
  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }
  function formatDate(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) +
      " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  function renderRows(tbodyEl, items, rowFn, colspan, emptyMessage) {
    if (!items.length) {
      tbodyEl.innerHTML = '<tr class="empty-row"><td colspan="' + colspan + '">' + escapeHtml(emptyMessage) + "</td></tr>";
      return;
    }
    tbodyEl.innerHTML = items.map(rowFn).join("");
  }

  /* ---- generic add/edit modal ---- */
  var modalOverlay = document.getElementById("modalOverlay");
  var modalTitle = document.getElementById("modalTitle");
  var modalFields = document.getElementById("modalFields");
  var modalForm = document.getElementById("modalForm");
  var modalError = document.getElementById("modalError");

  function fieldHtml(field, value) {
    var v = value == null ? "" : value;
    var label = '<label style="display:block;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--graphite);margin-bottom:6px;">' + escapeHtml(field.label) + "</label>";
    var wrap = '<div class="form-row">';
    if (field.type === "textarea") {
      return wrap + label + '<textarea data-key="' + field.key + '" rows="3">' + escapeHtml(v) + "</textarea></div>";
    }
    if (field.type === "select") {
      var opts = field.options.map(function (o) {
        var selected = String(o.value) === String(v) ? " selected" : "";
        return '<option value="' + escapeHtml(o.value) + '"' + selected + ">" + escapeHtml(o.label) + "</option>";
      }).join("");
      return wrap + label + '<select data-key="' + field.key + '">' + opts + "</select></div>";
    }
    if (field.type === "icon-picker") {
      var icons = Object.keys(ELEFAST_ICONS).map(function (key) {
        var checked = key === v ? " checked" : "";
        return (
          '<label><input type="radio" name="modal-icon" value="' + key + '" data-key="' + field.key + '"' + checked + ">" +
          '<span style="color:var(--teal-deep);display:inline-flex;">' + ELEFAST_ICONS[key] + "</span></label>"
        );
      }).join("");
      return wrap + label + '<div class="icon-picker">' + icons + "</div></div>";
    }
    var type = field.type || "text";
    return wrap + label + '<input type="' + type + '" data-key="' + field.key + '" value="' + escapeHtml(v) + '"' +
      (field.placeholder ? ' placeholder="' + escapeHtml(field.placeholder) + '"' : "") +
      (field.step ? ' step="' + field.step + '"' : "") + "></div>";
  }

  var activeModalSave = null;

  function openModal(opts) {
    modalTitle.textContent = opts.title;
    modalError.textContent = "";
    modalFields.innerHTML = opts.fields.map(function (f) {
      return fieldHtml(f, opts.initial ? opts.initial[f.key] : (f.defaultValue || ""));
    }).join("");
    activeModalSave = function (values) { return opts.onSave(values); };
    modalOverlay.hidden = false;
  }
  function closeModal() { modalOverlay.hidden = true; activeModalSave = null; }

  document.getElementById("modalClose").addEventListener("click", closeModal);
  document.getElementById("modalCancel").addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", function (e) { if (e.target === modalOverlay) closeModal(); });

  modalForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var values = {};
    modalFields.querySelectorAll("[data-key]").forEach(function (el) {
      if (el.type === "radio") { if (el.checked) values[el.dataset.key] = el.value; return; }
      values[el.dataset.key] = el.value;
    });
    try {
      if (activeModalSave) activeModalSave(values);
      closeModal();
    } catch (err) {
      modalError.textContent = err && err.message ? err.message : "Couldn't save. Check the fields and try again.";
    }
  });

  /* ---- confirm dialog ---- */
  var confirmOverlay = document.getElementById("confirmOverlay");
  var confirmTitle = document.getElementById("confirmTitle");
  var confirmBody = document.getElementById("confirmBody");
  var confirmOkBtn = document.getElementById("confirmOk");
  var activeConfirmAction = null;

  function openConfirm(opts) {
    confirmTitle.textContent = opts.title;
    confirmBody.textContent = opts.body;
    activeConfirmAction = opts.onConfirm;
    confirmOverlay.hidden = false;
  }
  function closeConfirm() { confirmOverlay.hidden = true; activeConfirmAction = null; }

  document.getElementById("confirmCancel").addEventListener("click", closeConfirm);
  confirmOverlay.addEventListener("click", function (e) { if (e.target === confirmOverlay) closeConfirm(); });
  confirmOkBtn.addEventListener("click", function () {
    if (activeConfirmAction) activeConfirmAction();
    closeConfirm();
  });

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function escapeHtmlDash(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function renderDashboard() {
    var shipments = Store.shipments.getAll();
    var quotes = Store.quotes.getAll();
    var subscribers = Store.subscribers.getAll();
    var inTransit = shipments.filter(function (s) { return s.stageIndex > 0 && s.stageIndex < 4; });
    var delivered = shipments.filter(function (s) { return s.stageIndex === 4; });

    document.getElementById("dashShipments").textContent = shipments.length;
    document.getElementById("dashShipmentsSub").textContent = delivered.length + " delivered";
    document.getElementById("dashInTransit").textContent = inTransit.length;
    document.getElementById("dashQuotes").textContent = quotes.length;
    document.getElementById("dashSubscribers").textContent = subscribers.length;

    var recentQuotesEl = document.getElementById("dashRecentQuotes");
    var recentQuotes = quotes.slice().sort(function (a, b) { return b.submittedAt - a.submittedAt; }).slice(0, 5);
    if (!recentQuotes.length) {
      recentQuotesEl.innerHTML = '<li class="dash-empty">No quote requests yet.</li>';
    } else {
      recentQuotesEl.innerHTML = recentQuotes.map(function (q) {
        return "<li><span>" + escapeHtmlDash(q.name) + "</span><span class=\"dash-muted\">" +
          escapeHtmlDash(q.origin) + " &rarr; " + escapeHtmlDash(q.destination) + "</span></li>";
      }).join("");
    }

    var recentShipmentsEl = document.getElementById("dashRecentShipments");
    if (!inTransit.length) {
      recentShipmentsEl.innerHTML = '<li class="dash-empty">Nothing currently in transit.</li>';
    } else {
      recentShipmentsEl.innerHTML = inTransit.slice(0, 5).map(function (s) {
        return "<li><span>" + escapeHtmlDash(s.waybill) + "</span><span class=\"dash-muted\">" +
          STAGE_LABELS[s.stageIndex] + "</span></li>";
      }).join("");
    }
  }

  /* ============================================================
     SHIPMENTS
     ============================================================ */
  function renderShipments() {
    var tbody = document.getElementById("shipmentsBody");
    var items = Store.shipments.getAll().slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    renderRows(tbody, items, function (s) {
      var stageOptions = STAGE_LABELS.map(function (label, i) {
        return '<option value="' + i + '"' + (i === s.stageIndex ? " selected" : "") + ">" + escapeHtml(label) + "</option>";
      }).join("");
      return (
        "<tr>" +
        '<td class="cell-mono">' + escapeHtml(s.waybill) + "</td>" +
        "<td>" + escapeHtml(s.origin) + " &rarr; " + escapeHtml(s.destination) + "</td>" +
        '<td><select class="stage-select stage-' + s.stageIndex + '" data-action="stage" data-id="' + s.id + '">' + stageOptions + "</select></td>" +
        '<td class="cell-muted">' + (s.stageIndex === 4 ? "Delivered" : s.etaDays + " day" + (s.etaDays === 1 ? "" : "s")) + "</td>" +
        '<td><div class="row-actions">' +
        '<button data-action="edit" data-id="' + s.id + '">Edit</button>' +
        '<button data-action="delete" data-id="' + s.id + '" class="danger">Delete</button>' +
        "</div></td>" +
        "</tr>"
      );
    }, 5, "No shipments yet — add one to get started.");
    updateQuoteBadge();
  }

  document.getElementById("shipmentsBody").addEventListener("change", function (e) {
    if (e.target.dataset.action === "stage") {
      var id = e.target.dataset.id;
      Store.shipments.update(id, { stageIndex: parseInt(e.target.value, 10), updatedAt: Date.now() });
      renderShipments();
    }
  });

  document.getElementById("shipmentsBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.dataset.id;
    var shipment = Store.shipments.getAll().find(function (s) { return s.id === id; });
    if (!shipment) return;

    if (btn.dataset.action === "edit") {
      openModal({
        title: "Edit shipment",
        initial: shipment,
        fields: [
          { key: "waybill", label: "Waybill number" },
          { key: "origin", label: "Origin city" },
          { key: "destination", label: "Destination city" },
          { key: "etaDays", label: "ETA (days from now)", type: "number", step: "1" }
        ],
        onSave: function (values) {
          if (!values.waybill.trim()) throw new Error("Waybill number is required.");
          Store.shipments.update(id, {
            waybill: values.waybill.trim(),
            origin: values.origin.trim(),
            destination: values.destination.trim(),
            etaDays: parseInt(values.etaDays, 10) || 0,
            updatedAt: Date.now()
          });
          renderShipments();
        }
      });
    }
    if (btn.dataset.action === "delete") {
      openConfirm({
        title: "Remove this shipment?",
        body: "Waybill " + shipment.waybill + " will no longer be trackable on the site.",
        onConfirm: function () { Store.shipments.remove(id); renderShipments(); }
      });
    }
  });

  document.getElementById("addShipmentBtn").addEventListener("click", function () {
    openModal({
      title: "Add shipment",
      fields: [
        { key: "waybill", label: "Waybill number", placeholder: "e.g. EF20394857" },
        { key: "origin", label: "Origin city" },
        { key: "destination", label: "Destination city" },
        { key: "etaDays", label: "ETA (days from now)", type: "number", step: "1", defaultValue: "3" }
      ],
      onSave: function (values) {
        if (!values.waybill.trim() || !values.origin.trim() || !values.destination.trim()) {
          throw new Error("Waybill, origin and destination are all required.");
        }
        Store.shipments.add({
          waybill: values.waybill.trim(),
          origin: values.origin.trim(),
          destination: values.destination.trim(),
          stageIndex: 0,
          etaDays: parseInt(values.etaDays, 10) || 3,
          updatedAt: Date.now()
        }, "shp");
        renderShipments();
      }
    });
  });

  /* ============================================================
     SERVICES
     ============================================================ */
  function renderServices() {
    var tbody = document.getElementById("servicesBody");
    var items = Store.services.getAll();
    renderRows(tbody, items, function (s) {
      return (
        "<tr>" +
        '<td class="cell-mono">' + escapeHtml(s.code) + "</td>" +
        '<td class="cell-icon">' + (ELEFAST_ICONS[s.icon] || "") + "</td>" +
        "<td>" + escapeHtml(s.title) + "</td>" +
        '<td class="cell-muted">' + escapeHtml((s.description || "").slice(0, 70)) + (s.description.length > 70 ? "…" : "") + "</td>" +
        '<td><div class="row-actions">' +
        '<button data-action="edit" data-id="' + s.id + '">Edit</button>' +
        '<button data-action="delete" data-id="' + s.id + '" class="danger">Delete</button>' +
        "</div></td>" +
        "</tr>"
      );
    }, 5, "No services yet — add one to get started.");
  }

  document.getElementById("servicesBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.dataset.id;
    var item = Store.services.getAll().find(function (s) { return s.id === id; });
    if (!item) return;

    if (btn.dataset.action === "edit") {
      openModal({
        title: "Edit service",
        initial: item,
        fields: [
          { key: "code", label: "Code", placeholder: "e.g. ROAD-01" },
          { key: "icon", label: "Icon", type: "icon-picker" },
          { key: "title", label: "Title" },
          { key: "description", label: "Description", type: "textarea" }
        ],
        onSave: function (values) {
          if (!values.title.trim()) throw new Error("Title is required.");
          Store.services.update(id, {
            code: values.code.trim() || item.code,
            icon: values.icon || item.icon,
            title: values.title.trim(),
            description: values.description.trim()
          });
          renderServices();
        }
      });
    }
    if (btn.dataset.action === "delete") {
      openConfirm({
        title: "Remove this service?",
        body: '"' + item.title + '" will disappear from the site immediately.',
        onConfirm: function () { Store.services.remove(id); renderServices(); }
      });
    }
  });

  document.getElementById("addServiceBtn").addEventListener("click", function () {
    openModal({
      title: "Add service",
      fields: [
        { key: "code", label: "Code", placeholder: "e.g. RAIL-07" },
        { key: "icon", label: "Icon", type: "icon-picker", defaultValue: "road" },
        { key: "title", label: "Title" },
        { key: "description", label: "Description", type: "textarea" }
      ],
      onSave: function (values) {
        if (!values.title.trim()) throw new Error("Title is required.");
        Store.services.add({
          code: (values.code || "NEW-00").trim(),
          icon: values.icon || "road",
          title: values.title.trim(),
          description: (values.description || "").trim()
        }, "svc");
        renderServices();
      }
    });
  });

  /* ============================================================
     TESTIMONIALS
     ============================================================ */
  function renderTestimonials() {
    var tbody = document.getElementById("testimonialsBody");
    var items = Store.testimonials.getAll();
    renderRows(tbody, items, function (t) {
      return (
        "<tr>" +
        '<td class="cell-muted">' + escapeHtml((t.quote || "").slice(0, 80)) + (t.quote.length > 80 ? "…" : "") + "</td>" +
        "<td>" + escapeHtml(t.name) + "</td>" +
        '<td class="cell-muted">' + escapeHtml(t.company) + "</td>" +
        '<td><div class="row-actions">' +
        '<button data-action="edit" data-id="' + t.id + '">Edit</button>' +
        '<button data-action="delete" data-id="' + t.id + '" class="danger">Delete</button>' +
        "</div></td>" +
        "</tr>"
      );
    }, 4, "No testimonials yet — add one to get started.");
  }

  document.getElementById("testimonialsBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.dataset.id;
    var item = Store.testimonials.getAll().find(function (t) { return t.id === id; });
    if (!item) return;

    if (btn.dataset.action === "edit") {
      openModal({
        title: "Edit testimonial",
        initial: item,
        fields: [
          { key: "quote", label: "Quote", type: "textarea" },
          { key: "name", label: "Client name" },
          { key: "company", label: "Company / role" }
        ],
        onSave: function (values) {
          if (!values.quote.trim() || !values.name.trim()) throw new Error("Quote and client name are required.");
          Store.testimonials.update(id, { quote: values.quote.trim(), name: values.name.trim(), company: values.company.trim() });
          renderTestimonials();
        }
      });
    }
    if (btn.dataset.action === "delete") {
      openConfirm({
        title: "Remove this testimonial?",
        body: "The quote from " + item.name + " will be removed from the site.",
        onConfirm: function () { Store.testimonials.remove(id); renderTestimonials(); }
      });
    }
  });

  document.getElementById("addTestimonialBtn").addEventListener("click", function () {
    openModal({
      title: "Add testimonial",
      fields: [
        { key: "quote", label: "Quote", type: "textarea" },
        { key: "name", label: "Client name" },
        { key: "company", label: "Company / role" }
      ],
      onSave: function (values) {
        if (!values.quote.trim() || !values.name.trim()) throw new Error("Quote and client name are required.");
        Store.testimonials.add({ quote: values.quote.trim(), name: values.name.trim(), company: (values.company || "").trim() }, "tst");
        renderTestimonials();
      }
    });
  });

  /* ============================================================
     HUBS
     ============================================================ */
  function renderHubs() {
    var tbody = document.getElementById("hubsBody");
    var items = Store.hubs.getAll();
    renderRows(tbody, items, function (h) {
      return (
        "<tr>" +
        '<td class="cell-mono">' + escapeHtml(h.code) + "</td>" +
        "<td>" + escapeHtml(h.name) + "</td>" +
        '<td><div class="row-actions">' +
        '<button data-action="edit" data-id="' + h.id + '">Edit</button>' +
        '<button data-action="delete" data-id="' + h.id + '" class="danger">Delete</button>' +
        "</div></td>" +
        "</tr>"
      );
    }, 3, "No hubs yet — add one to get started.");
  }

  document.getElementById("hubsBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action]");
    if (!btn) return;
    var id = btn.dataset.id;
    var item = Store.hubs.getAll().find(function (h) { return h.id === id; });
    if (!item) return;

    if (btn.dataset.action === "edit") {
      openModal({
        title: "Edit hub",
        initial: item,
        fields: [
          { key: "code", label: "Code", placeholder: "3–4 letters, e.g. LOS" },
          { key: "name", label: "City name" }
        ],
        onSave: function (values) {
          if (!values.code.trim() || !values.name.trim()) throw new Error("Code and city name are required.");
          Store.hubs.update(id, { code: values.code.trim().toUpperCase(), name: values.name.trim() });
          renderHubs();
        }
      });
    }
    if (btn.dataset.action === "delete") {
      openConfirm({
        title: "Remove this hub?",
        body: item.name + " will be removed from the network list.",
        onConfirm: function () { Store.hubs.remove(id); renderHubs(); }
      });
    }
  });

  document.getElementById("addHubBtn").addEventListener("click", function () {
    openModal({
      title: "Add hub",
      fields: [
        { key: "code", label: "Code", placeholder: "3–4 letters, e.g. JNB" },
        { key: "name", label: "City name" }
      ],
      onSave: function (values) {
        if (!values.code.trim() || !values.name.trim()) throw new Error("Code and city name are required.");
        Store.hubs.add({ code: values.code.trim().toUpperCase(), name: values.name.trim() }, "hub");
        renderHubs();
      }
    });
  });

  /* ============================================================
     QUOTE REQUESTS (read-only + delete)
     ============================================================ */
  function updateQuoteBadge() {
    var badge = document.getElementById("quoteBadge");
    var count = Store.quotes.getAll().length;
    if (count > 0) { badge.hidden = false; badge.textContent = count; }
    else badge.hidden = true;
  }

  function renderQuotes() {
    var tbody = document.getElementById("quotesBody");
    var items = Store.quotes.getAll().slice().sort(function (a, b) { return b.submittedAt - a.submittedAt; });
    renderRows(tbody, items, function (q) {
      return (
        "<tr>" +
        '<td class="cell-muted">' + formatDate(q.submittedAt) + "</td>" +
        "<td>" + escapeHtml(q.name) + "</td>" +
        "<td>" + escapeHtml(q.origin) + " &rarr; " + escapeHtml(q.destination) + "</td>" +
        '<td class="cell-muted">' + escapeHtml(q.mode) + "</td>" +
        '<td class="cell-mono">' + escapeHtml(q.email) + "</td>" +
        '<td><div class="row-actions"><button data-action="delete" data-id="' + q.id + '" class="danger">Delete</button></div></td>' +
        "</tr>"
      );
    }, 6, "No quote requests yet.");
    updateQuoteBadge();
  }

  document.getElementById("quotesBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action='delete']");
    if (!btn) return;
    openConfirm({
      title: "Delete this quote request?",
      body: "This removes it from your inbox permanently.",
      onConfirm: function () { Store.quotes.remove(btn.dataset.id); renderQuotes(); }
    });
  });

  /* ============================================================
     SUBSCRIBERS (read-only + delete)
     ============================================================ */
  function renderSubscribers() {
    var tbody = document.getElementById("subscribersBody");
    var items = Store.subscribers.getAll().slice().sort(function (a, b) { return b.subscribedAt - a.subscribedAt; });
    renderRows(tbody, items, function (s) {
      return (
        "<tr>" +
        '<td class="cell-mono">' + escapeHtml(s.email) + "</td>" +
        '<td class="cell-muted">' + formatDate(s.subscribedAt) + "</td>" +
        '<td><div class="row-actions"><button data-action="delete" data-id="' + s.id + '" class="danger">Delete</button></div></td>' +
        "</tr>"
      );
    }, 3, "No subscribers yet.");
  }

  document.getElementById("subscribersBody").addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-action='delete']");
    if (!btn) return;
    openConfirm({
      title: "Remove this subscriber?",
      body: "They'll stop appearing in your subscriber list.",
      onConfirm: function () { Store.subscribers.remove(btn.dataset.id); renderSubscribers(); }
    });
  });

  /* ============================================================
     SETTINGS
     ============================================================ */
  var settingsForm = document.getElementById("settingsForm");
  var settingsError = document.getElementById("settingsError");
  var settingsSuccess = document.getElementById("settingsSuccess");

  settingsForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var current = document.getElementById("stCurrentPassword").value;
    var newUsername = document.getElementById("stUsername").value.trim();
    var newPassword = document.getElementById("stNewPassword").value;

    var ok = Store.admin.changePassword(current, newUsername || null, newPassword || null);
    if (ok) {
      settingsError.textContent = "";
      settingsSuccess.hidden = false;
      settingsForm.reset();
      setTimeout(function () { settingsSuccess.hidden = true; }, 5000);
    } else {
      settingsSuccess.hidden = true;
      settingsError.textContent = "Current password is incorrect.";
    }
  });

  /* ============================================================
     INITIAL RENDER
     ============================================================ */
  function renderAll() {
    var greeting = document.getElementById("dashboardGreeting");
    if (greeting) {
      var hour = new Date().getHours();
      var part = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
      greeting.textContent = part + " — here's today's manifest";
    }
    renderDashboard();
    renderShipments();
    renderServices();
    renderTestimonials();
    renderHubs();
    renderQuotes();
    renderSubscribers();
  }
})();
