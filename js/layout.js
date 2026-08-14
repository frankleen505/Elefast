(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function currentPage() {
    var path = window.location.pathname.split("/").pop();
    return path === "" ? "index.html" : path;
  }

  function loadPartial(url, targetId, afterInject) {
    var target = document.getElementById(targetId);
    if (!target) return;
    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("Failed to load " + url);
        return res.text();
      })
      .then(function (html) {
        target.innerHTML = html;
        if (afterInject) afterInject();
      })
      .catch(function (err) {
        console.error(err);
        target.innerHTML = '<p style="padding:16px;color:#B4453C;">Layout failed to load — make sure this page is served over http:// (e.g. via Live Server), not opened directly as a file.</p>';
      });
  }

  function initHeader() {
    var page = currentPage();
    document.querySelectorAll(".main-nav a[data-page]").forEach(function (link) {
      if (link.getAttribute("data-page") === page) link.classList.add("active-link");
    });

    var navToggle = document.getElementById("navToggle");
    var mainNav = document.getElementById("mainNav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function () {
        var isOpen = mainNav.classList.toggle("open");
        navToggle.classList.toggle("open", isOpen);
        navToggle.setAttribute("aria-expanded", String(isOpen));
      });
      mainNav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          mainNav.classList.remove("open");
          navToggle.classList.remove("open");
          navToggle.setAttribute("aria-expanded", "false");
        });
      });
    }

    document.dispatchEvent(new CustomEvent("elefast:header-ready"));
  }

  function initFooter() {
    var yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    var backToTop = document.getElementById("backToTop");
    if (backToTop) {
      window.addEventListener("scroll", function () {
        if (window.scrollY > 600) backToTop.classList.add("visible");
        else backToTop.classList.remove("visible");
      });
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    }

    var newsletterForm = document.getElementById("newsletterForm");
    if (newsletterForm && window.Store) {
      newsletterForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var emailInput = document.getElementById("newsletterEmail");
        var successEl = document.getElementById("newsletterSuccess");
        Store.subscribers.add(emailInput.value.trim());
        successEl.hidden = false;
        newsletterForm.reset();
        setTimeout(function () { successEl.hidden = true; }, 6000);
      });
    }

    document.dispatchEvent(new CustomEvent("elefast:footer-ready"));
  }

  loadPartial("partials/header.html", "headerPlaceholder", initHeader);
  loadPartial("partials/footer.html", "footerPlaceholder", initFooter);
})();
