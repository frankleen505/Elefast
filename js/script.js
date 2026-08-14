(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var STAGE_LABELS = ["Order placed", "Picked up", "In transit", "Out for delivery", "Delivered"];

  /* ---------------- scroll reveal (generic, reusable for dynamic content) ---------------- */
  function observeReveal(nodeList) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      nodeList.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("in-view"); io.unobserve(entry.target); }
      });
    }, { threshold: 0.15 });
    nodeList.forEach(function (el) { io.observe(el); });
  }
  observeReveal(document.querySelectorAll(".reveal"));

  /* ---------------- animated stat counters ---------------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (prefersReducedMotion) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    var duration = 1400;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = target * eased;
      el.textContent = value.toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var countIo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach(function (el) { countIo.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------------- shared helpers ---------------- */
  function escapeHtml(str) {
    var div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  }

  function formatCheckpointTime(hoursAgo) {
    var d = new Date();
    d.setHours(d.getHours() - hoursAgo);
    return d.toLocaleDateString(undefined, { weekday: "short" }) + " " +
      d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }

  function renderStageList(stagesEl, stageIndex) {
    if (!stagesEl) return;
    var items = stagesEl.querySelectorAll("li");
    items.forEach(function (li, i) {
      li.classList.remove("done", "active");
      var timeEl = li.querySelector("time");
      if (i < stageIndex) {
        li.classList.add("done");
        if (timeEl) timeEl.textContent = formatCheckpointTime((stageIndex - i) * 6 + 2);
      } else if (i === stageIndex) {
        li.classList.add("active");
        if (timeEl) timeEl.textContent = "Now";
      } else {
        if (timeEl) timeEl.textContent = "—";
      }
    });
  }

  function setEta(el, daysFromNow) {
    if (!el) return;
    var d = new Date();
    d.setDate(d.getDate() + Math.max(0, daysFromNow));
    el.textContent = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  }

  function renderRouteProgress(fillEl, truckEl, stageIndex) {
    var pct = (stageIndex / (STAGE_LABELS.length - 1)) * 100;
    if (fillEl) fillEl.style.width = pct + "%";
    if (truckEl) truckEl.style.left = pct + "%";
  }

  /* ---------------- seed + render dynamic content from the store ---------------- */
  Store.seedIfEmpty();

  function renderServices() {
    var grid = document.getElementById("servicesGrid");
    if (!grid) return;
    var services = Store.services.getAll();
    grid.innerHTML = services.map(function (s) {
      var icon = ELEFAST_ICONS[s.icon] || ELEFAST_ICONS.road;
      return (
        '<a class="service-card reveal" href="service-details.html?code=' + encodeURIComponent(s.code) + '">' +
        '<span class="ticket-id">' + escapeHtml(s.code) + '</span>' +
        '<span class="service-icon" aria-hidden="true">' + icon + '</span>' +
        '<h3>' + escapeHtml(s.title) + '</h3>' +
        '<p>' + escapeHtml(s.description) + '</p>' +
        '</a>'
      );
    }).join("");
    observeReveal(grid.querySelectorAll(".reveal"));
  }

  function renderHubs() {
    var grid = document.getElementById("hubGrid");
    if (!grid) return;
    var hubs = Store.hubs.getAll();
    grid.innerHTML = hubs.map(function (h) {
      return (
        '<div class="hub reveal">' +
        '<span class="hub-code">' + escapeHtml(h.code) + '</span>' +
        '<span class="hub-name">' + escapeHtml(h.name) + '</span>' +
        '</div>'
      );
    }).join("");
    observeReveal(grid.querySelectorAll(".reveal"));
  }

  var testimonialSliderInit = null;

  function renderTestimonials() {
    var track = document.getElementById("testimonialTrack");
    if (track) {
      var testimonials = Store.testimonials.getAll();
      track.innerHTML = testimonials.map(function (t) {
        return (
          '<blockquote class="testimonial">' +
          '<p>"' + escapeHtml(t.quote) + '"</p>' +
          '<footer><strong>' + escapeHtml(t.name) + '</strong><span>' + escapeHtml(t.company) + '</span></footer>' +
          '</blockquote>'
        );
      }).join("");
      if (testimonialSliderInit) testimonialSliderInit();
    }

    var grid = document.getElementById("testimonialGrid");
    if (grid) {
      var all = Store.testimonials.getAll();
      grid.innerHTML = all.map(function (t) {
        return (
          '<blockquote class="testimonial reveal">' +
          '<p>"' + escapeHtml(t.quote) + '"</p>' +
          '<footer><strong>' + escapeHtml(t.name) + '</strong><span>' + escapeHtml(t.company) + '</span></footer>' +
          '</blockquote>'
        );
      }).join("");
      observeReveal(grid.querySelectorAll(".reveal"));
    }
  }

  renderServices();
  renderHubs();

  /* ---------------- hero demo tracker (homepage only) ---------------- */
  (function initHeroTracker() {
    var stagesEl = document.getElementById("trackerStages");
    if (!stagesEl) return;
    var demo = Store.shipments.getByWaybill("EF10293847") || Store.shipments.getAll()[0];
    if (!demo) return;
    var waybillEl = document.getElementById("demoWaybill");
    if (waybillEl) waybillEl.textContent = "WAYBILL " + demo.waybill;
    var originEl = document.getElementById("demoOrigin");
    if (originEl) originEl.textContent = demo.origin;
    var destEl = document.getElementById("demoDest");
    if (destEl) destEl.textContent = demo.destination;
    renderStageList(stagesEl, demo.stageIndex);
    renderRouteProgress(document.getElementById("routeFill"), document.getElementById("routeTruck"), demo.stageIndex);
    setEta(document.getElementById("trackerEta"), demo.etaDays);
  })();

  /* ---------------- track shipment: real lookup against the store (trc-details.html) ---------------- */
  var trackForm = document.getElementById("trackForm");
  var trackingInput = document.getElementById("trackingInput");
  var useSampleBtn = document.getElementById("useSampleBtn");
  var trackResult = document.getElementById("trackResult");
  var trackNotFound = document.getElementById("trackNotFound");

  function runTracking(rawValue) {
    var value = (rawValue || "").trim();
    var shipment = Store.shipments.getByWaybill(value);

    if (!shipment) {
      trackResult.hidden = true;
      trackNotFound.hidden = false;
      return;
    }
    trackNotFound.hidden = true;

    document.getElementById("resultWaybill").textContent = "WAYBILL " + shipment.waybill;
    document.getElementById("resultOrigin").textContent = shipment.origin;
    document.getElementById("resultDest").textContent = shipment.destination;
    renderStageList(document.getElementById("resultStages"), shipment.stageIndex);
    renderRouteProgress(document.getElementById("resultRouteFill"), document.getElementById("resultTruck"), shipment.stageIndex);
    setEta(document.getElementById("resultEta"), shipment.etaDays);

    trackResult.hidden = false;
    if (!prefersReducedMotion) {
      trackResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  if (trackForm) {
    trackForm.addEventListener("submit", function (e) {
      e.preventDefault();
      runTracking(trackingInput.value);
    });
  }
  if (useSampleBtn) {
    useSampleBtn.addEventListener("click", function () {
      trackingInput.value = "EF10293847";
      runTracking(trackingInput.value);
    });
  }

  /* ---------------- auto-track from a shared link, e.g. trc-details.html?id=EF10293847 ---------------- */
  if (trackForm && trackingInput) {
    var urlParams = new URLSearchParams(window.location.search);
    var sharedWaybill = urlParams.get("id");
    if (sharedWaybill) {
      trackingInput.value = sharedWaybill;
      runTracking(sharedWaybill);
    }
  }

  /* ---------------- testimonial slider (homepage only, re-init on re-render) ---------------- */
  testimonialSliderInit = function () {
    var track = document.getElementById("testimonialTrack");
    var prevBtn = document.getElementById("prevTestimonial");
    var nextBtn = document.getElementById("nextTestimonial");
    if (!track || !prevBtn || !nextBtn) return;
    if (track.dataset.sliderBound === "true") { track.style.transform = "translateX(0)"; return; }
    track.dataset.sliderBound = "true";

    var current = 0;
    function slideCount() { return track.children.length; }
    function goTo(index) {
      var count = slideCount();
      if (count === 0) return;
      current = (index + count) % count;
      track.style.transform = "translateX(-" + current * 100 + "%)";
    }
    prevBtn.addEventListener("click", function () { goTo(current - 1); });
    nextBtn.addEventListener("click", function () { goTo(current + 1); });

    var autoRotate;
    function startAuto() {
      if (prefersReducedMotion) return;
      autoRotate = setInterval(function () { goTo(current + 1); }, 6000);
    }
    function stopAuto() { clearInterval(autoRotate); }
    startAuto();
    var slider = track.closest(".testimonial-slider");
    if (slider) {
      slider.addEventListener("mouseenter", stopAuto);
      slider.addEventListener("mouseleave", startAuto);
    }
  };

  renderTestimonials();

  /* ---------------- FAQ accordion (faq.html only) ---------------- */
  var faqList = document.getElementById("faqList");
  if (faqList) {
    faqList.querySelectorAll(".faq-item").forEach(function (item) {
      var question = item.querySelector(".faq-question");
      question.addEventListener("click", function () {
        var wasOpen = item.classList.contains("open");
        faqList.querySelectorAll(".faq-item").forEach(function (i) { i.classList.remove("open"); });
        if (!wasOpen) item.classList.add("open");
      });
    });
  }

  /* ---------------- quote form: validates, then saves to the store (contact.html) ---------------- */
  var quoteForm = document.getElementById("quoteForm");
  if (quoteForm) {
    quoteForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = [
        { id: "qName", message: "Enter your full name." },
        { id: "qEmail", message: "Enter a valid email address.", type: "email" },
        { id: "qOrigin", message: "Enter an origin city." },
        { id: "qDest", message: "Enter a destination city." }
      ];
      var valid = true;

      fields.forEach(function (f) {
        var input = document.getElementById(f.id);
        var errorEl = quoteForm.querySelector('.form-error[data-for="' + f.id + '"]');
        var row = input.closest(".form-row");
        var value = input.value.trim();
        var ok = value.length > 0;
        if (ok && f.type === "email") {
          ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        }
        if (!ok) {
          valid = false;
          errorEl.textContent = f.message;
          row.classList.add("error");
        } else {
          errorEl.textContent = "";
          row.classList.remove("error");
        }
      });

      var successEl = document.getElementById("formSuccess");
      if (valid) {
        Store.quotes.add({
          name: document.getElementById("qName").value.trim(),
          email: document.getElementById("qEmail").value.trim(),
          origin: document.getElementById("qOrigin").value.trim(),
          destination: document.getElementById("qDest").value.trim(),
          mode: document.getElementById("qMode").value,
          notes: document.getElementById("qNotes").value.trim()
        });
        successEl.hidden = false;
        quoteForm.reset();
        setTimeout(function () { successEl.hidden = true; }, 6000);
      } else {
        successEl.hidden = true;
      }
    });
  }
})();
