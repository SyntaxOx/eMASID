(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var feed = document.getElementById("report-feed");
    if (!feed || !window.EMASID || !window.App) {
      return;
    }

    var esc = App.escapeHtml;
    var state = { mode: "residents", status: "active", query: "" };
    var votes = EMASID.getVotes();
    var lightbox = { reportId: null, index: 0 };

    var searchInput = document.getElementById("feed-search");
    var statusSelect = document.getElementById("status-filter");
    var modeButtons = Array.prototype.slice.call(document.querySelectorAll("[data-mode]"));
    var resultCount = document.getElementById("feed-count");
    var pinCount = document.getElementById("pin-count");
    var mapCanvas = document.getElementById("community-map");
    var popup = document.getElementById("map-popup");
    var map = App.createMap(mapCanvas, {
      center: [EMASID.mapCenter.lat, EMASID.mapCenter.lng],
      zoom: EMASID.mapZoom,
      scrollWheelZoom: false
    });
    var markersLayer = map && window.L ? L.layerGroup().addTo(map) : null;

    var params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "officials") {
      state.mode = "officials";
    }
    var statusParam = params.get("status");
    if (statusParam === "active" || statusParam === "process" || statusParam === "resolved") {
      state.status = statusParam;
    }
    if (searchInput && params.get("q")) {
      state.query = params.get("q").trim();
      searchInput.value = state.query;
    }
    if (statusSelect) {
      statusSelect.value = state.status;
    }

    function truncate(text, length) {
      if (!text) {
        return "";
      }
      return text.length > length ? text.slice(0, length).trim() + "..." : text;
    }

    function categoryLabel(report) {
      return EMASID.getReportCategoryLabel(report);
    }

    function categoryIcon(report) {
      return EMASID.getCategory(report.categoryKey).icon;
    }

    function categoryBadge(report) {
      return EMASID.getCategoryBadge(report);
    }

    function mediaClass(report) {
      return "media-" + EMASID.getCategory(report.categoryKey).key;
    }

    function statusLabel(key) {
      return EMASID.getStatusMeta(key).label;
    }

    function ratingStars(rating) {
      var count = Math.min(3, Math.max(1, parseInt(rating, 10) || 3));
      var stars = "";
      for (var index = 1; index <= 3; index += 1) {
        stars += index <= count ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-regular fa-star"></i>';
      }
      return (
        '<span class="rating" title="Resident rating: ' +
        count +
        ' of 3" aria-label="Rated ' +
        count +
        ' of 3">' +
        stars +
        "</span>"
      );
    }

    function voteCount(report, direction) {
      var base = direction === "up" ? report.upvotes : report.downvotes;
      return base + (votes[report.id] === direction ? 1 : 0);
    }

    function voteButtonHtml(report, direction) {
      var cast = votes[report.id];
      var active = cast === direction;
      var locked = Boolean(cast);
      var isUp = direction === "up";
      var label = isUp ? (active ? "Upvoted" : "Upvote") : active ? "Downvoted" : "Downvote";
      var icon = isUp ? "fa-arrow-up" : "fa-arrow-down";
      var title = active
        ? "You " + label.toLowerCase() + " this report"
        : "You already voted on this report";
      return (
        '<button class="vote-btn vote-' +
        direction +
        (active ? " on" : "") +
        '" type="button" data-vote="' +
        direction +
        '" data-id="' +
        esc(report.id) +
        '"' +
        (locked ? ' disabled title="' + esc(title) + '"' : "") +
        ' aria-pressed="' +
        (active ? "true" : "false") +
        '"><i class="fa-solid ' +
        icon +
        '"></i> <span>' +
        label +
        '</span> <span class="vote-pill">' +
        voteCount(report, direction) +
        "</span></button>"
      );
    }

    function mediaTag(item) {
      if (item.type === "video") {
        return item.sample ? "Sample video" : "Video";
      }
      return item.sample ? "Sample photo" : "Photo";
    }

    function mediaInner(item, report) {
      if (item.type === "video") {
        return '<span class="photo-play"><i class="fa-solid fa-play"></i></span>';
      }
      return '<i class="fa-solid ' + categoryIcon(report) + '"></i>';
    }

    function photoImageHtml(item) {
      if (item.type !== "photo" || !item.image) {
        return "";
      }
      return (
        '<img class="photo-img" src="' +
        esc(item.image) +
        '" alt="" loading="lazy" onerror="this.remove()">'
      );
    }

    function avatarHtml(name, sizeClass) {
      var portrait = EMASID.getPortrait(name);
      return (
        '<span class="avatar ' +
        (sizeClass ? sizeClass + " " : "") +
        App.avatarColor(name) +
        '">' +
        (portrait
          ? '<img class="avatar-img" src="' + esc(portrait) + '" alt="" loading="lazy" onerror="this.remove()">'
          : "") +
        esc(App.initials(name)) +
        "</span>"
      );
    }

    function photoGridHtml(report) {
      var items = (report.media || []).slice(0, 5);
      if (!items.length) {
        return "";
      }
      var tiles = items
        .map(function (item, index) {
          var tag = mediaTag(item);
          return (
            '<button class="photo-tile ' +
            mediaClass(report) +
            (item.type === "video" ? " is-video" : "") +
            '" type="button" data-lightbox-id="' +
            esc(report.id) +
            '" data-lightbox-index="' +
            index +
            '" aria-label="Open ' +
            esc(tag.toLowerCase()) +
            " " +
            (index + 1) +
            " of " +
            items.length +
            '"><span class="sr-only">' +
            esc(report.title) +
            "</span>" +
            mediaInner(item, report) +
            photoImageHtml(item) +
            '<span class="media-chip">' +
            tag +
            "</span></button>"
          );
        })
        .join("");
      return '<div class="photo-grid pg-' + items.length + '">' + tiles + "</div>";
    }

    function reportCardHtml(report) {
      var meta = EMASID.getStatusMeta(report.status);
      return (
        '<article class="report-card" data-report-card="' +
        esc(report.id) +
        '">' +
        '<div class="report-card-head">' +
        '<div class="report-author">' +
        avatarHtml(report.author, "avatar-sm") +
        '<div class="report-author-text">' +
        '<div class="report-author-name"><span>' +
        esc(report.author) +
        "</span>" +
        ratingStars(report.rating) +
        "</div>" +
        '<div class="report-meta"><i class="fa-solid fa-location-dot"></i> San Luis, Antipolo &middot; ' +
        esc(EMASID.relativeTime(report.createdAt)) +
        "</div>" +
        "</div>" +
        "</div>" +
        '<div class="report-badges">' +
        '<span class="badge ' +
        meta.badge +
        '"><i class="fa-solid ' +
        meta.icon +
        '"></i> ' +
        esc(meta.label) +
        "</span>" +
        '<span class="badge ' +
        categoryBadge(report) +
        '"><i class="fa-solid ' +
        categoryIcon(report) +
        '"></i> ' +
        esc(categoryLabel(report)) +
        "</span>" +
        "</div>" +
        "</div>" +
        '<div class="report-body">' +
        '<h2 class="report-title">' +
        esc(report.title) +
        "</h2>" +
        '<p class="report-desc">' +
        esc(truncate(report.description, 200)) +
        "</p>" +
        photoGridHtml(report) +
        "</div>" +
        '<div class="report-actions">' +
        voteButtonHtml(report, "up") +
        '<button class="act-btn" type="button" data-map-id="' +
        esc(report.id) +
        '"><i class="fa-solid fa-location-dot"></i> View Map</button>' +
        voteButtonHtml(report, "down") +
        "</div>" +
        "</article>"
      );
    }

    function officialCardHtml(post) {
      return (
        '<article class="report-card official-card" data-report-card="' +
        esc(post.id) +
        '">' +
        '<div class="report-card-head">' +
        '<div class="report-author">' +
        avatarHtml(post.author, "avatar-sm") +
        '<div class="report-author-text">' +
        '<div class="report-author-name"><span>' +
        esc(post.author) +
        '</span><span class="official-label"><i class="fa-solid fa-badge-check"></i> Official</span></div>' +
        '<div class="report-meta"><i class="fa-regular fa-building"></i> Barangay San Luis &middot; ' +
        esc(EMASID.relativeTime(post.createdAt)) +
        "</div>" +
        "</div>" +
        "</div>" +
        '<div class="report-badges"><span class="badge badge-official"><i class="fa-solid fa-bullhorn"></i> ' +
        esc(post.category) +
        "</span></div>" +
        "</div>" +
        '<div class="report-body">' +
        '<h2 class="report-title">' +
        esc(post.title) +
        "</h2>" +
        '<p class="report-desc">' +
        esc(truncate(post.description, 220)) +
        "</p>" +
        "</div>" +
        '<div class="report-actions">' +
        '<span class="official-label"><i class="fa-solid fa-badge-check"></i> Official Post</span>' +
        '<span class="official-by">' +
        esc(post.author) +
        " &middot; " +
        esc(post.authorRole) +
        "</span>" +
        "</div>" +
        "</article>"
      );
    }

    function emptyState(residentMode) {
      if (!residentMode) {
        return (
          '<div class="card empty-state">' +
          '<i class="fa-regular fa-bullhorn"></i>' +
          "<h3>No Official Posts Yet</h3>" +
          "<p>Barangay announcements and advisories will appear here.</p>" +
          "</div>"
        );
      }
      if (state.query) {
        return (
          '<div class="card empty-state">' +
          '<i class="fa-regular fa-folder-open"></i>' +
          "<h3>No Reports Yet</h3>" +
          "<p>No " +
          esc(statusLabel(state.status).toLowerCase()) +
          " reports match your search. Try a different keyword or switch status above.</p>" +
          "</div>"
        );
      }
      return (
        '<div class="card empty-state">' +
        '<i class="fa-regular fa-folder-open"></i>' +
        "<h3>No Reports Yet</h3>" +
        "<p>Be the first to report an issue in your community!</p>" +
        '<a class="btn btn-primary" href="report.html"><i class="fa-solid fa-plus"></i> Report an Issue</a>' +
        "</div>"
      );
    }

    function reportMatches(report) {
      if (report.status !== state.status) {
        return false;
      }
      if (!state.query) {
        return true;
      }
      return (
        [report.title, report.description, categoryLabel(report), report.author, report.id]
          .join(" ")
          .toLowerCase()
          .indexOf(state.query.toLowerCase()) !== -1
      );
    }

    function officialMatches(post) {
      if (!state.query) {
        return true;
      }
      return (
        [post.title, post.description, post.category, post.author, post.id]
          .join(" ")
          .toLowerCase()
          .indexOf(state.query.toLowerCase()) !== -1
      );
    }

    function visibleReports() {
      return EMASID.getAllReports()
        .filter(function (report) {
          return report.status !== "dismissed" && reportMatches(report);
        })
        .sort(function (first, second) {
          if (second.createdAt !== first.createdAt) {
            return second.createdAt - first.createdAt;
          }
          return String(second.id).localeCompare(String(first.id));
        });
    }

    function visibleOfficials() {
      return EMASID.officialPosts
        .filter(officialMatches)
        .slice()
        .sort(function (first, second) {
          return second.createdAt - first.createdAt;
        });
    }

    function hasLocation(report) {
      return (
        report &&
        typeof report.latitude === "number" &&
        isFinite(report.latitude) &&
        typeof report.longitude === "number" &&
        isFinite(report.longitude)
      );
    }

    function findPin(reportId) {
      if (!mapCanvas) {
        return null;
      }
      var pins = mapCanvas.querySelectorAll("[data-pin-id]");
      for (var index = 0; index < pins.length; index += 1) {
        if (pins[index].getAttribute("data-pin-id") === reportId) {
          return pins[index];
        }
      }
      return null;
    }

    function hidePopup() {
      if (!popup) {
        return;
      }
      popup.hidden = true;
      popup.innerHTML = "";
      popup.classList.remove("below");
    }

    function renderPins(reports) {
      var pinned = reports.filter(hasLocation);
      if (markersLayer && map && window.L) {
        markersLayer.clearLayers();
        pinned.forEach(function (report) {
          var meta = EMASID.getStatusMeta(report.status);
          var marker = L.marker([report.latitude, report.longitude], {
            keyboard: false,
            icon: L.divIcon({
              className: "map-pin-wrap",
              html:
                '<button class="map-pin status-' +
                esc(report.status) +
                '" type="button" data-pin-id="' +
                esc(report.id) +
                '" aria-label="' +
                esc(report.title + " - " + meta.label) +
                '"><span class="pin-tip">' +
                esc(truncate(report.title, 36)) +
                "</span></button>",
              iconSize: [15, 15],
              iconAnchor: [7.5, 7.5]
            })
          });
          marker.on("click", function () {
            showPinPopup(report.id);
          });
          markersLayer.addLayer(marker);
        });
      }
      if (pinCount) {
        pinCount.textContent = pinned.length + (pinned.length === 1 ? " pin" : " pins");
      }
    }

    function showPinPopup(reportId) {
      if (!popup || !mapCanvas || !map) {
        return;
      }
      var report = EMASID.getReport(reportId);
      if (!report || !hasLocation(report) || !findPin(reportId)) {
        return;
      }
      var meta = EMASID.getStatusMeta(report.status);
      popup.innerHTML =
        '<button class="map-popup-close" type="button" data-popup-close aria-label="Close preview"><i class="fa-solid fa-xmark"></i></button>' +
        '<div class="map-popup-badges"><span class="badge ' +
        meta.badge +
        '">' +
        esc(meta.label) +
        '</span><span class="badge ' +
        categoryBadge(report) +
        '">' +
        esc(categoryLabel(report)) +
        "</span></div>" +
        "<strong>" +
        esc(truncate(report.title, 70)) +
        "</strong>" +
        '<span class="map-popup-meta"><i class="fa-solid fa-arrow-up"></i> ' +
        voteCount(report, "up") +
        " upvotes &middot; " +
        esc(EMASID.relativeTime(report.createdAt)) +
        "</span>";
      popup.classList.remove("below");
      popup.hidden = false;
      var canvasRect = mapCanvas.getBoundingClientRect();
      var popupRect = popup.getBoundingClientRect();
      var point = map.latLngToContainerPoint([report.latitude, report.longitude]);
      var px = point.x;
      var py = point.y;
      var half = popupRect.width / 2;
      var left = Math.min(canvasRect.width - half - 6, Math.max(half + 6, px));
      var gap = 14;
      var pad = 4;
      var height = popupRect.height;
      var maxTop = Math.max(pad, canvasRect.height - height - pad);
      var below = false;
      var visibleTop;
      if (py - height - gap >= pad) {
        visibleTop = py - height - gap;
      } else if (py + gap + height <= canvasRect.height - pad) {
        below = true;
        visibleTop = py + gap;
      } else if (py < canvasRect.height / 2) {
        below = true;
        visibleTop = Math.min(py + gap, maxTop);
      } else {
        visibleTop = Math.max(pad, Math.min(maxTop, py - height - gap));
      }
      popup.classList.toggle("below", below);
      popup.style.left = left + "px";
      popup.style.top = (below ? visibleTop - gap : visibleTop + height + gap) + "px";
      var arrow = Math.min(popupRect.width - 16, Math.max(16, px - (left - half)));
      popup.style.setProperty("--arrow-x", arrow + "px");
    }

    function focusPin(reportId) {
      var report = EMASID.getReport(reportId);
      if (!report || !hasLocation(report)) {
        App.toast("This report does not have a map location.", "info");
        return;
      }
      var pin = findPin(reportId);
      if (!pin) {
        App.toast("This report is not on the map for the selected status.", "info");
        return;
      }
      if (map) {
        map.setView([report.latitude, report.longitude], Math.max(map.getZoom(), 15), { animate: false });
      }
      if (mapCanvas) {
        mapCanvas.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      pin.classList.add("flash");
      window.setTimeout(function () {
        pin.classList.remove("flash");
      }, 1600);
      showPinPopup(reportId);
    }

    function handleVote(reportId, direction) {
      var report = EMASID.getReport(reportId);
      if (!report || votes[reportId]) {
        return;
      }
      votes = EMASID.setVote(reportId, direction);
      render();
      App.toast(direction === "up" ? "You upvoted this report." : "You downvoted this report.", "success");
    }

    function renderLightbox() {
      var report = EMASID.getReport(lightbox.reportId);
      var dialog = document.getElementById("app-modal");
      if (!report || !dialog) {
        return;
      }
      var items = (report.media || []).slice(0, 5);
      var item = items[lightbox.index];
      if (!item) {
        return;
      }
      dialog.querySelector(".modal-title").textContent = "Evidence " + (lightbox.index + 1) + " of " + items.length;
      var subtitle = dialog.querySelector(".modal-subtitle");
      subtitle.textContent = report.title;
      subtitle.style.display = "block";
      var captionText;
      if (item.sample && item.type === "photo") {
        captionText =
          "Sample photo loaded from the Lorem Picsum placeholder image API. Every person, report, and photo in this prototype is fictional or for demonstration only.";
      } else if (item.sample) {
        captionText =
          "Labeled placeholder for the sample video attached to this report. No real videos are included in the prototype.";
      } else {
        captionText =
          "A " +
          (item.type === "video" ? "video" : "photo") +
          " was attached to this report. Uploaded files are previewed in the form only and are not stored in this browser demo.";
      }
      var mediaMarkup = mediaInner(item, report);
      if (item.type === "photo" && item.image) {
        mediaMarkup +=
          '<img class="lightbox-img" src="' + esc(item.image) + '" alt="" onerror="this.remove()">';
      }
      dialog.querySelector(".modal-body").innerHTML =
        '<div class="lightbox-media ' +
        mediaClass(report) +
        '">' +
        mediaMarkup +
        '</div><p class="lightbox-caption">' +
        esc(captionText) +
        "</p>";
      var prev = document.getElementById("lightbox-prev");
      var next = document.getElementById("lightbox-next");
      if (prev) {
        prev.disabled = lightbox.index === 0;
      }
      if (next) {
        next.disabled = lightbox.index === items.length - 1;
      }
    }

    function stepLightbox(step) {
      var report = EMASID.getReport(lightbox.reportId);
      if (!report) {
        return;
      }
      var items = (report.media || []).slice(0, 5);
      var nextIndex = lightbox.index + step;
      if (nextIndex < 0 || nextIndex >= items.length) {
        return;
      }
      lightbox.index = nextIndex;
      renderLightbox();
    }

    function openLightbox(reportId, index) {
      var report = EMASID.getReport(reportId);
      if (!report) {
        return;
      }
      var items = (report.media || []).slice(0, 5);
      if (!items.length) {
        return;
      }
      lightbox.reportId = reportId;
      lightbox.index = Math.min(items.length - 1, Math.max(0, index));
      App.openModal({
        title: "Evidence",
        subtitle: report.title,
        body: "",
        footer:
          '<button class="btn btn-secondary" type="button" id="lightbox-prev"><i class="fa-solid fa-chevron-left"></i> Previous</button>' +
          '<button class="btn btn-secondary" type="button" data-close-modal>Close</button>' +
          '<button class="btn btn-primary" type="button" id="lightbox-next">Next <i class="fa-solid fa-chevron-right"></i></button>',
        onMount: function (refs) {
          refs.footer.querySelector("#lightbox-prev").addEventListener("click", function () {
            stepLightbox(-1);
          });
          refs.footer.querySelector("#lightbox-next").addEventListener("click", function () {
            stepLightbox(1);
          });
          renderLightbox();
        }
      });
    }

    function render() {
      var residentMode = state.mode === "residents";
      modeButtons.forEach(function (button) {
        var active = button.getAttribute("data-mode") === state.mode;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (statusSelect) {
        statusSelect.disabled = !residentMode;
      }
      if (searchInput) {
        searchInput.placeholder = residentMode ? "Search reports..." : "Search official posts...";
      }
      hidePopup();

      if (residentMode) {
        var reports = visibleReports();
        feed.innerHTML = reports.length ? reports.map(reportCardHtml).join("") : emptyState(true);
        if (resultCount) {
          resultCount.innerHTML =
            "Showing <strong>" +
            reports.length +
            "</strong> " +
            (reports.length === 1 ? "report" : "reports") +
            " &middot; " +
            esc(statusLabel(state.status));
        }
        renderPins(reports);
      } else {
        var officials = visibleOfficials();
        feed.innerHTML = officials.length ? officials.map(officialCardHtml).join("") : emptyState(false);
        if (resultCount) {
          resultCount.innerHTML =
            "Showing <strong>" +
            officials.length +
            "</strong> " +
            (officials.length === 1 ? "official post" : "official posts");
        }
        renderPins([]);
      }
    }

    feed.addEventListener("click", function (event) {
      var voteButton = event.target.closest("[data-vote]");
      if (voteButton) {
        handleVote(voteButton.getAttribute("data-id"), voteButton.getAttribute("data-vote"));
        return;
      }
      var mapButton = event.target.closest("[data-map-id]");
      if (mapButton) {
        focusPin(mapButton.getAttribute("data-map-id"));
        return;
      }
      var photoButton = event.target.closest("[data-lightbox-id]");
      if (photoButton) {
        openLightbox(
          photoButton.getAttribute("data-lightbox-id"),
          parseInt(photoButton.getAttribute("data-lightbox-index"), 10) || 0
        );
      }
    });

    if (map) {
      map.on("click", hidePopup);
    }

    if (popup) {
      popup.addEventListener("click", function (event) {
        event.stopPropagation();
        if (event.target.closest("[data-popup-close]")) {
          hidePopup();
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = searchInput.value.trim();
        render();
      });
    }

    if (statusSelect) {
      statusSelect.addEventListener("change", function () {
        state.status = statusSelect.value;
        render();
      });
    }

    modeButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        state.mode = button.getAttribute("data-mode");
        render();
      });
    });

    render();
  });
})();
