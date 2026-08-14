/* Shared service icon markup — keyed so both the public site and the
   admin panel's icon picker can render the same set. */
(function (global) {
  "use strict";

  var ICONS = {
    road: '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M4 24 L14 24 L17 17 L26 17 L29 24 L36 24 L36 29 L4 29 Z" fill="currentColor"/><circle cx="12" cy="31" r="3.5" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="28" cy="31" r="3.5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
    air: '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M20 3 L23 16 L36 20 L23 22 L22 34 L26 37 L20 36 L14 37 L18 34 L17 22 L4 20 L17 16 Z" fill="currentColor"/></svg>',
    sea: '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M8 20 V11 H28 V20" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M3 22 H33 L29 32 H7 Z" fill="currentColor"/><path d="M2 32 Q10 37 20 32 T38 32" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>',
    warehouse: '<svg viewBox="0 0 40 40" width="34" height="34"><path d="M4 17 L20 6 L36 17 V35 H4 Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 35 V22 H24 V35" fill="currentColor"/></svg>',
    customs: '<svg viewBox="0 0 40 40" width="34" height="34"><rect x="7" y="6" width="26" height="30" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M13 16 L18 21 L28 11" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><line x1="13" y1="27" x2="27" y2="27" stroke="currentColor" stroke-width="2.5"/></svg>',
    lastmile: '<svg viewBox="0 0 40 40" width="34" height="34"><rect x="8" y="8" width="24" height="24" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M8 17 H32 M17 8 V32" stroke="currentColor" stroke-width="2.5"/></svg>'
  };

  var ICON_LABELS = {
    road: "Road (truck)",
    air: "Air (plane)",
    sea: "Ocean (ship)",
    warehouse: "Warehouse",
    customs: "Customs (checklist)",
    lastmile: "Last-mile (box)"
  };

  global.ELEFAST_ICONS = ICONS;
  global.ELEFAST_ICON_LABELS = ICON_LABELS;
})(window);
