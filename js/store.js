/* =========================================================================
   ELEFAST — Store
   A small localStorage-backed "database" shared by the public site and the
   admin panel. Same pattern as a real API: read/write helpers per
   collection, plus a one-time seed so the site never starts empty.
   ========================================================================= */

(function (global) {
  "use strict";

  var KEYS = {
    services: "elefast_services_v1",
    testimonials: "elefast_testimonials_v1",
    hubs: "elefast_hubs_v1",
    shipments: "elefast_shipments_v1",
    quotes: "elefast_quotes_v1",
    subscribers: "elefast_subscribers_v1",
    admin: "elefast_admin_v1",
    session: "elefast_admin_session_v1"
  };

  function readList(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }
  function writeList(key, list) {
    localStorage.setItem(key, JSON.stringify(list));
    return list;
  }
  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 9999);
  }

  /* ---------------- seed defaults (only runs once, if a key is empty) ---------------- */

  function seedIfEmpty() {
    if (localStorage.getItem(KEYS.services) === null) {
      writeList(KEYS.services, [
        { id: uid("svc"), code: "ROAD-01", icon: "road", title: "Road Freight", description: "Full-truckload and less-than-truckload haulage across regional corridors, with live GPS on every trailer." },
        { id: uid("svc"), code: "AIR-02", icon: "air", title: "Air Freight", description: "Time-critical cargo on scheduled and chartered routes, cleared and moving within hours, not days." },
        { id: uid("svc"), code: "SEA-03", icon: "sea", title: "Ocean Freight", description: "FCL and LCL container shipping through partner ports, built for volume that doesn't need to fly." },
        { id: uid("svc"), code: "WHS-04", icon: "warehouse", title: "Warehousing & Fulfillment", description: "Bonded and non-bonded storage with pick-pack-ship handling, so your inventory keeps moving too." },
        { id: uid("svc"), code: "CUS-05", icon: "customs", title: "Customs Clearance", description: "Documentation and duty handling managed in-house, so shipments don't sit idle at the border." },
        { id: uid("svc"), code: "LMD-06", icon: "lastmile", title: "Last-Mile Delivery", description: "Doorstep drop-offs in dense urban routes, scheduled to the hour with SMS delivery windows." }
      ]);
    }

    if (localStorage.getItem(KEYS.testimonials) === null) {
      writeList(KEYS.testimonials, [
        { id: uid("tst"), quote: "Elefast picked up our export containers within the hour we booked. Customs clearance that used to take days took one afternoon.", name: "Bode Textiles Ltd", company: "Apparel manufacturer, Lagos" },
        { id: uid("tst"), quote: "We track every pallet from our warehouse door to the client's dock. No more calling to ask where a shipment is — we just look.", name: "Nkem Foods Export", company: "Agro-export, Port Harcourt" },
        { id: uid("tst"), quote: "Air freight on a Tuesday, cleared and on-site by Thursday. That turnaround kept our build on schedule.", name: "Vale Construction Group", company: "Infrastructure, Accra" }
      ]);
    }

    if (localStorage.getItem(KEYS.hubs) === null) {
      writeList(KEYS.hubs, [
        { id: uid("hub"), code: "LOS", name: "Lagos" },
        { id: uid("hub"), code: "PHC", name: "Port Harcourt" },
        { id: uid("hub"), code: "ACC", name: "Accra" },
        { id: uid("hub"), code: "DLA", name: "Douala" },
        { id: uid("hub"), code: "NBO", name: "Nairobi" },
        { id: uid("hub"), code: "DXB", name: "Dubai" },
        { id: uid("hub"), code: "RTM", name: "Rotterdam" },
        { id: uid("hub"), code: "SHA", name: "Shanghai" }
      ]);
    }

    if (localStorage.getItem(KEYS.shipments) === null) {
      var now = Date.now();
      writeList(KEYS.shipments, [
        { id: uid("shp"), waybill: "EF10293847", origin: "Lagos", destination: "Accra", stageIndex: 2, etaDays: 2, updatedAt: now },
        { id: uid("shp"), waybill: "EF88213045", origin: "Port Harcourt", destination: "Douala", stageIndex: 1, etaDays: 4, updatedAt: now },
        { id: uid("shp"), waybill: "EF55102938", origin: "Nairobi", destination: "Dubai", stageIndex: 4, etaDays: 0, updatedAt: now }
      ]);
    }

    if (localStorage.getItem(KEYS.quotes) === null) writeList(KEYS.quotes, []);
    if (localStorage.getItem(KEYS.subscribers) === null) writeList(KEYS.subscribers, []);

    if (localStorage.getItem(KEYS.admin) === null) {
      localStorage.setItem(KEYS.admin, JSON.stringify({ username: "admin", password: "admin123" }));
    }
  }

  /* ---------------- generic CRUD factory ---------------- */

  function makeCollection(key) {
    return {
      getAll: function () { return readList(key); },
      add: function (item, prefix) {
        var list = readList(key);
        var withId = Object.assign({ id: uid(prefix || "item") }, item);
        list.push(withId);
        writeList(key, list);
        return withId;
      },
      update: function (id, patch) {
        var list = readList(key);
        var next = list.map(function (it) { return it.id === id ? Object.assign({}, it, patch) : it; });
        writeList(key, next);
        return next.find(function (it) { return it.id === id; });
      },
      remove: function (id) {
        var list = readList(key);
        writeList(key, list.filter(function (it) { return it.id !== id; }));
        return true;
      }
    };
  }

  var Store = {
    KEYS: KEYS,
    seedIfEmpty: seedIfEmpty,

    services: makeCollection(KEYS.services),
    testimonials: makeCollection(KEYS.testimonials),
    hubs: makeCollection(KEYS.hubs),

    shipments: (function () {
      var base = makeCollection(KEYS.shipments);
      base.getByWaybill = function (code) {
        var normalized = (code || "").trim().toUpperCase();
        return readList(KEYS.shipments).find(function (s) { return s.waybill.toUpperCase() === normalized; }) || null;
      };
      return base;
    })(),

    quotes: (function () {
      var base = makeCollection(KEYS.quotes);
      base.add = function (item) {
        var list = readList(KEYS.quotes);
        var withMeta = Object.assign({ id: uid("qte"), submittedAt: Date.now(), handled: false }, item);
        list.push(withMeta);
        writeList(KEYS.quotes, list);
        return withMeta;
      };
      return base;
    })(),

    subscribers: (function () {
      var base = makeCollection(KEYS.subscribers);
      base.add = function (email) {
        var list = readList(KEYS.subscribers);
        var exists = list.some(function (s) { return s.email.toLowerCase() === email.toLowerCase(); });
        if (exists) return null;
        var withMeta = { id: uid("sub"), email: email, subscribedAt: Date.now() };
        list.push(withMeta);
        writeList(KEYS.subscribers, list);
        return withMeta;
      };
      return base;
    })(),

    admin: {
      authenticate: function (username, password) {
        var raw = localStorage.getItem(KEYS.admin);
        var record = raw ? JSON.parse(raw) : null;
        if (!record) return false;
        return record.username === username && record.password === password;
      },
      changePassword: function (currentPassword, newUsername, newPassword) {
        var raw = localStorage.getItem(KEYS.admin);
        var record = raw ? JSON.parse(raw) : null;
        if (!record || record.password !== currentPassword) return false;
        localStorage.setItem(KEYS.admin, JSON.stringify({ username: newUsername || record.username, password: newPassword || record.password }));
        return true;
      },
      isLoggedIn: function () { return localStorage.getItem(KEYS.session) === "true"; },
      login: function () { localStorage.setItem(KEYS.session, "true"); },
      logout: function () { localStorage.removeItem(KEYS.session); }
    }
  };

  global.Store = Store;
})(window);
