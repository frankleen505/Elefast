(function () {
  "use strict";

  Store.seedIfEmpty();

  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  var params = new URLSearchParams(window.location.search);
  var code = params.get("code");
  var services = Store.services.getAll();
  var current = services.find(function (s) { return s.code === code; }) || services[0];

  var mainEl = document.getElementById("detailMain");
  var sidebarEl = document.getElementById("detailSidebar");
  var heroTitle = document.getElementById("heroTitle");
  var breadcrumbTitle = document.getElementById("breadcrumbTitle");
  var pageTitle = document.getElementById("pageTitle");

  if (!current) {
    mainEl.innerHTML = '<div class="service-not-found"><p>No services have been added yet. Check back soon, or visit the admin panel to add one.</p></div>';
    heroTitle.textContent = "Service Details";
  } else {
    var icon = ELEFAST_ICONS[current.icon] || ELEFAST_ICONS.road;
    heroTitle.textContent = current.title;
    breadcrumbTitle.textContent = current.title;
    pageTitle.textContent = current.title + " — Elefast Transport & Logistics";

    mainEl.innerHTML =
      '<span class="ticket-id" style="background:var(--paper);color:var(--text-dark);border-color:var(--paper-line);">' + escapeHtml(current.code) + "</span>" +
      '<div class="service-icon" style="margin-top:20px;">' + icon + "</div>" +
      "<h1>" + escapeHtml(current.title) + "</h1>" +
      "<p>" + escapeHtml(current.description) + "</p>" +
      "<p>Every shipment on this lane gets its own waybill number, tracked live from pickup to delivery. " +
      "Rates depend on weight, volume and route — request a quote and a dispatcher will confirm pricing within one business day.</p>";

    sidebarEl.innerHTML = services.map(function (s) {
      var activeClass = s.code === current.code ? " current" : "";
      return '<a class="' + activeClass.trim() + '" href="service-details.html?code=' + encodeURIComponent(s.code) + '">' +
        escapeHtml(s.title) + '<span class="cell-mono" style="font-size:11px;">' + escapeHtml(s.code) + "</span></a>";
    }).join("");
  }
})();
