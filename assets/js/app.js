(function () {
  "use strict";

  var THEME_KEY = "emasid_theme";
  var currentUser = {
    name: "Maria Santos",
    firstName: "Maria",
    id: "R-1001",
    role: "Resident",
    initials: "MS",
    avatar: "av-green",
    photo: "https://i.pravatar.cc/150?img=47"
  };

  var MAP_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  var MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
  var maps = {};

  function getTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (error) {
      return "light";
    }
  }

  function applyTheme(theme) {
    var value = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = value;
    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      var icon = button.querySelector("i");
      if (icon) {
        icon.className = value === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
      }
      button.setAttribute("aria-label", value === "dark" ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("title", value === "dark" ? "Switch to light mode" : "Switch to dark mode");
    });
  }

  function setTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (error) {
      return;
    }
    applyTheme(theme);
  }

  function toggleTheme() {
    setTheme(getTheme() === "dark" ? "light" : "dark");
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[character];
    });
  }

  function initials(name) {
    return String(name || "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function avatarColor(name) {
    var palette = ["av-green", "av-gold", "av-blue", "av-purple", "av-red"];
    var total = 0;
    String(name || "").split("").forEach(function (character) {
      total += character.charCodeAt(0);
    });
    return palette[total % palette.length];
  }

  function ensureModals() {
    if (document.getElementById("app-modal")) {
      return;
    }
    var wrapper = document.createElement("div");
    wrapper.innerHTML =
      '<dialog class="modal" id="app-modal" aria-labelledby="app-modal-title">' +
      '<div class="modal-card">' +
      '<div class="modal-head">' +
      '<div><h2 class="modal-title" id="app-modal-title"></h2><p class="modal-subtitle" id="app-modal-subtitle"></p></div>' +
      '<button class="icon-btn modal-close" type="button" data-close-modal aria-label="Close dialog"><i class="fa-solid fa-xmark"></i></button>' +
      "</div>" +
      '<div class="modal-body" id="app-modal-body"></div>' +
      '<div class="modal-foot" id="app-modal-foot"></div>' +
      "</div>" +
      "</dialog>" +
      '<dialog class="modal" id="app-confirm" aria-labelledby="app-confirm-title">' +
      '<div class="modal-card modal-sm">' +
      '<div class="modal-head">' +
      '<div><h2 class="modal-title" id="app-confirm-title"></h2><p class="modal-subtitle" id="app-confirm-subtitle"></p></div>' +
      '<button class="icon-btn modal-close" type="button" data-close-confirm aria-label="Close dialog"><i class="fa-solid fa-xmark"></i></button>' +
      "</div>" +
      '<div class="modal-body" id="app-confirm-body"></div>' +
      '<div class="modal-foot" id="app-confirm-foot"></div>' +
      "</div>" +
      "</dialog>" +
      '<div class="toast-wrap" id="toast-wrap" aria-live="polite" aria-atomic="false"></div>';
    while (wrapper.firstChild) {
      document.body.appendChild(wrapper.firstChild);
    }

    document.getElementById("app-modal").addEventListener("click", function (event) {
      if (event.target === this) {
        closeModal();
      }
    });
    document.getElementById("app-confirm").addEventListener("click", function (event) {
      if (event.target === this) {
        closeConfirm();
      }
    });
    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-close-modal]")) {
        closeModal();
      }
      if (event.target.closest("[data-close-confirm]")) {
        closeConfirm();
      }
    });
  }

  function openModal(options) {
    ensureModals();
    var settings = options || {};
    var dialog = document.getElementById("app-modal");
    var card = dialog.querySelector(".modal-card");
    card.className = "modal-card" + (settings.size ? " modal-" + settings.size : "");
    dialog.querySelector(".modal-title").textContent = settings.title || "";
    var subtitle = dialog.querySelector(".modal-subtitle");
    subtitle.textContent = settings.subtitle || "";
    subtitle.style.display = settings.subtitle ? "block" : "none";
    var body = dialog.querySelector(".modal-body");
    body.innerHTML = settings.body || "";
    var footer = dialog.querySelector(".modal-foot");
    footer.innerHTML = settings.footer || "";
    footer.style.display = settings.footer ? "flex" : "none";
    if (!dialog.open) {
      dialog.showModal();
    }
    if (typeof settings.onMount === "function") {
      settings.onMount({ dialog: dialog, body: body, footer: footer });
    }
    return { dialog: dialog, body: body, footer: footer };
  }

  function closeModal() {
    var dialog = document.getElementById("app-modal");
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  function openConfirm(options) {
    ensureModals();
    var settings = options || {};
    var dialog = document.getElementById("app-confirm");
    dialog.querySelector(".modal-title").textContent = settings.title || "Please confirm";
    var subtitle = dialog.querySelector(".modal-subtitle");
    subtitle.textContent = settings.subtitle || "";
    subtitle.style.display = settings.subtitle ? "block" : "none";
    dialog.querySelector(".modal-body").innerHTML = settings.body || "";
    var footer = dialog.querySelector(".modal-foot");
    footer.innerHTML =
      '<button class="btn btn-secondary" type="button" data-confirm-cancel>' +
      escapeHtml(settings.cancelText || "Cancel") +
      "</button>" +
      '<button class="btn ' +
      (settings.tone === "danger" ? "btn-danger" : settings.tone === "gold" ? "btn-gold" : "btn-primary") +
      '" type="button" data-confirm-ok>' +
      escapeHtml(settings.confirmText || "Confirm") +
      "</button>";
    footer.style.display = "flex";
    footer.querySelector("[data-confirm-cancel]").addEventListener("click", closeConfirm);
    footer.querySelector("[data-confirm-ok]").addEventListener("click", function () {
      var result;
      if (typeof settings.onConfirm === "function") {
        result = settings.onConfirm();
      }
      if (result !== false) {
        closeConfirm();
      }
    });
    if (!dialog.open) {
      dialog.showModal();
    }
    return dialog;
  }

  function closeConfirm() {
    var dialog = document.getElementById("app-confirm");
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  function toast(message, type) {
    ensureModals();
    var wrap = document.getElementById("toast-wrap");
    if (!wrap) {
      return;
    }
    var variant = type || "success";
    var icon = variant === "error" ? "fa-circle-exclamation" : variant === "info" ? "fa-circle-info" : "fa-circle-check";
    var element = document.createElement("div");
    element.className = "toast " + variant;
    element.innerHTML = '<i class="fa-solid ' + icon + '"></i><span></span>';
    element.querySelector("span").textContent = message;
    wrap.appendChild(element);
    window.setTimeout(function () {
      element.classList.add("leaving");
      window.setTimeout(function () {
        element.remove();
      }, 220);
    }, 3600);
  }

  function renderHeader() {
    var header = document.getElementById("app-header");
    if (!header) {
      return;
    }
    header.className = "app-header";
    header.innerHTML =
      '<div class="app-header-inner">' +
      '<a class="brand" href="home.html" aria-label="eMASID home">' +
      '<img class="brand-mark" src="assets/img/logo.svg" alt="">' +
      '<span class="brand-text"><strong>eMASID</strong> <small>San Luis</small></span>' +
      "</a>" +
      '<div class="header-actions">' +
      '<button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle dark mode"><i class="fa-solid fa-moon"></i></button>' +
      '<div class="profile-btn resident-chip" title="Demo resident: ' +
      escapeHtml(currentUser.name) +
      '">' +
      '<span class="avatar avatar-sm ' +
      currentUser.avatar +
      '"><img class="avatar-img" src="' +
      escapeHtml(currentUser.photo) +
      '" alt="" onerror="this.remove()">' +
      currentUser.initials +
      '</span> <span class="profile-btn-text"><strong>' +
      escapeHtml(currentUser.name) +
      "</strong> <small>Resident &middot; " +
      escapeHtml(currentUser.id) +
      "</small></span>" +
      "</div>" +
      "</div>" +
      "</div>";
  }

  function renderFooter() {
    var footer = document.getElementById("app-footer");
    if (!footer) {
      return;
    }
    footer.className = "app-footer";
    footer.innerHTML =
      '<div class="footer-inner">' +
      "<div>&copy; 2026 eMASID Prototype &middot; Barangay San Luis, Antipolo City</div>" +
      '<div class="footer-links">' +
      '<a href="index.html">About the prototype</a>' +
      '<a href="home.html">Resident home</a>' +
      '<a href="report.html">File a report</a>' +
      "<span>Fictional data only</span>" +
      "</div>" +
      "</div>";
  }

  function bindGlobalEvents() {
    document.addEventListener("click", function (event) {
      var themeButton = event.target.closest("[data-theme-toggle]");
      if (themeButton) {
        toggleTheme();
        return;
      }

      var landingToggle = event.target.closest("[data-landing-toggle]");
      if (landingToggle) {
        var landingNav = document.querySelector(".landing-nav");
        if (landingNav) {
          var landingOpen = landingNav.classList.toggle("open");
          landingToggle.setAttribute("aria-expanded", landingOpen ? "true" : "false");
          landingToggle.setAttribute("aria-label", landingOpen ? "Close menu" : "Open menu");
          landingToggle.innerHTML = landingOpen
            ? '<i class="fa-solid fa-xmark"></i>'
            : '<i class="fa-solid fa-bars"></i>';
        }
        return;
      }

      if (event.target.closest(".landing-links a")) {
        var openLanding = document.querySelector(".landing-nav.open");
        if (openLanding) {
          openLanding.classList.remove("open");
          var toggle = openLanding.querySelector("[data-landing-toggle]");
          if (toggle) {
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open menu");
            toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
          }
        }
      }
    });
  }

  function createMap(element, options) {
    if (!element || !window.L) {
      return null;
    }
    var settings = options || {};
    var interactive = settings.interactive !== false;
    var map = L.map(element, {
      center: settings.center || [14.6028, 121.1974],
      zoom: typeof settings.zoom === "number" ? settings.zoom : 14,
      minZoom: typeof settings.minZoom === "number" ? settings.minZoom : 12,
      maxZoom: typeof settings.maxZoom === "number" ? settings.maxZoom : 18,
      zoomControl: settings.zoomControl === true || (settings.zoomControl !== false && interactive),
      attributionControl: settings.attributionControl !== false,
      scrollWheelZoom: Boolean(settings.scrollWheelZoom),
      dragging: interactive && settings.dragging !== false,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive
    });
    L.tileLayer(MAP_TILES, {
      maxZoom: 19,
      attribution: MAP_ATTRIBUTION
    }).addTo(map);
    if (element.id) {
      maps[element.id] = map;
    }
    return map;
  }

  function getMap(id) {
    return maps[id] || null;
  }

  function initHeroMap() {
    var element = document.getElementById("hero-map");
    if (!element || !window.L) {
      return;
    }
    var map = createMap(element, {
      center: [14.6028, 121.1974],
      zoom: 15,
      minZoom: 13,
      interactive: false,
      zoomControl: false,
      attributionControl: false
    });
    if (!map) {
      return;
    }
    [
      { lat: 14.6062, lng: 121.1942, status: "active" },
      { lat: 14.6035, lng: 121.1996, status: "process" },
      { lat: 14.5996, lng: 121.1962, status: "resolved" }
    ].forEach(function (pin) {
      L.marker([pin.lat, pin.lng], {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "hero-pin-wrap",
          html: '<span class="hero-pin status-' + pin.status + '"></span>',
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        })
      }).addTo(map);
    });
  }

  function init() {
    renderHeader();
    renderFooter();
    applyTheme(getTheme());
    bindGlobalEvents();
    initHeroMap();
  }

  window.App = {
    currentUser: currentUser,
    getTheme: getTheme,
    setTheme: setTheme,
    toggleTheme: toggleTheme,
    escapeHtml: escapeHtml,
    initials: initials,
    avatarColor: avatarColor,
    openModal: openModal,
    closeModal: closeModal,
    openConfirm: openConfirm,
    closeConfirm: closeConfirm,
    toast: toast,
    createMap: createMap,
    getMap: getMap
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
