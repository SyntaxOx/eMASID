(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("report-form");
    if (!form || !window.EMASID || !window.App) {
      return;
    }

    var esc = App.escapeHtml;
    var MAX_FILES = 5;
    var MAX_BYTES = 20 * 1024 * 1024;
    var ALLOWED_EXT = /\.(jpe?g|png|webp|mp4|mov|avi)$/i;
    var CATEGORY_ERROR = "Please select an issue category.";
    var CUSTOM_ERROR = "Please describe the issue type.";
    var EVIDENCE_REQUIRED = "Please upload at least 1 photo or video.";
    var EVIDENCE_INVALID = "Only JPG, PNG, WEBP, MP4, MOV, or AVI files are allowed.";
    var EVIDENCE_TOO_LARGE = "Each file must be 20MB or smaller.";
    var EVIDENCE_LIMIT = "You can attach up to 5 files.";

    var state = {
      categoryKey: "",
      latitude: null,
      longitude: null,
      evidence: [],
      sampleSeq: 0
    };
    var submitting = false;

    var categoryGrid = document.getElementById("category-grid");
    var categoryField = document.getElementById("category-field");
    var categoryError = document.getElementById("category-error");
    var customWrap = document.getElementById("custom-category-wrap");
    var customInput = document.getElementById("custom-category");
    var titleInput = document.getElementById("report-title");
    var titleField = document.getElementById("title-field");
    var descInput = document.getElementById("report-description");
    var descField = document.getElementById("description-field");
    var titleCount = document.getElementById("title-count");
    var descCount = document.getElementById("desc-count");
    var mapCanvas = document.getElementById("report-map");
    var pickerMap = App.createMap(mapCanvas, {
      center: [EMASID.mapCenter.lat, EMASID.mapCenter.lng],
      zoom: EMASID.mapZoom,
      scrollWheelZoom: false
    });
    var pickerMarker = null;
    var locationField = document.getElementById("location-field");
    var locText = document.getElementById("loc-result-text");
    var locClear = document.getElementById("loc-clear");
    var evidenceField = document.getElementById("evidence-field");
    var evidenceError = document.getElementById("evidence-error");
    var evidenceGrid = document.getElementById("evidence-grid");
    var evidenceCount = document.getElementById("evidence-count");
    var fileInput = document.getElementById("report-files");
    var dropZone = document.getElementById("drop-zone");
    var sampleButton = document.getElementById("use-sample-photo");
    var resetButton = document.getElementById("report-reset");
    var submitButton = document.getElementById("report-submit");
    var submitLabel = document.getElementById("submit-label");
    var submitIcon = document.getElementById("submit-icon");
    var overlay = document.getElementById("success-overlay");
    var successRef = document.getElementById("success-ref");
    var submitAnother = document.getElementById("submit-another");

    function clearFieldError(field) {
      if (field) {
        field.classList.remove("invalid");
      }
    }

    function clearAllErrors() {
      [categoryField, titleField, descField, locationField, evidenceField].forEach(clearFieldError);
      if (categoryError) {
        categoryError.textContent = CATEGORY_ERROR;
      }
      if (evidenceError) {
        evidenceError.textContent = EVIDENCE_REQUIRED;
      }
    }

    function updateCounter(input, counter) {
      if (!input || !counter) {
        return;
      }
      var max = parseInt(input.getAttribute("maxlength"), 10) || 0;
      var length = input.value.length;
      counter.textContent = length + "/" + max;
      counter.classList.toggle("limit", max > 0 && length >= Math.floor(max * 0.9));
    }

    function renderCategories() {
      EMASID.categories.forEach(function (category) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "cat-option";
        button.setAttribute("data-category", category.key);
        button.setAttribute("role", "radio");
        button.setAttribute("aria-checked", "false");
        button.innerHTML =
          '<span class="cat-icon"><i class="fa-solid ' +
          esc(category.icon) +
          '"></i></span><span class="cat-label">' +
          esc(category.short) +
          "</span>";
        categoryGrid.appendChild(button);
      });
    }

    function selectCategory(key) {
      state.categoryKey = key;
      Array.prototype.forEach.call(categoryGrid.querySelectorAll("[data-category]"), function (button) {
        var selected = button.getAttribute("data-category") === key;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-checked", selected ? "true" : "false");
        button.tabIndex = selected ? 0 : -1;
      });
      customWrap.classList.toggle("show", key === "other");
      clearFieldError(categoryField);
      if (categoryError) {
        categoryError.textContent = CATEGORY_ERROR;
      }
      if (key === "other") {
        window.setTimeout(function () {
          customInput.focus();
        }, 30);
      }
      renderEvidence();
    }

    function placePin(latitude, longitude) {
      var lat = Number(latitude);
      var lng = Number(longitude);
      if (!isFinite(lat) || !isFinite(lng)) {
        return;
      }
      state.latitude = Number(lat.toFixed(6));
      state.longitude = Number(lng.toFixed(6));
      if (pickerMap && window.L) {
        if (pickerMarker) {
          pickerMarker.setLatLng([state.latitude, state.longitude]);
        } else {
          pickerMarker = L.marker([state.latitude, state.longitude], {
            interactive: false,
            keyboard: false,
            icon: L.divIcon({
              className: "map-pin-wrap picker-pin-wrap",
              html: '<span class="map-pin picker-pin status-active" aria-hidden="true"></span>',
              iconSize: [18, 18],
              iconAnchor: [9, 9]
            })
          }).addTo(pickerMap);
        }
      }
      locText.classList.remove("placeholder");
      locText.innerHTML =
        "<strong>Location pinned</strong><span>Lat " +
        state.latitude.toFixed(6) +
        "&deg;, Lng " +
        state.longitude.toFixed(6) +
        "&deg;</span>";
      locClear.hidden = false;
      clearFieldError(locationField);
    }

    function clearLocation() {
      state.latitude = null;
      state.longitude = null;
      if (pickerMap && pickerMarker) {
        pickerMap.removeLayer(pickerMarker);
        pickerMarker = null;
      }
      locText.classList.add("placeholder");
      locText.innerHTML =
        "<strong>No location selected yet</strong><span>Tap the map to mark where the issue is.</span>";
      locClear.hidden = true;
    }

    function releasePreviews() {
      state.evidence.forEach(function (item) {
        if (item.preview) {
          try {
            URL.revokeObjectURL(item.preview);
          } catch (error) {
            return;
          }
        }
      });
    }

    function renderEvidence() {
      var count = state.evidence.length;
      evidenceGrid.hidden = count === 0;
      evidenceCount.hidden = count === 0;
      evidenceCount.textContent = count + " of " + MAX_FILES + " files attached";
      sampleButton.disabled = count >= MAX_FILES;
      if (!count) {
        evidenceGrid.innerHTML = "";
        return;
      }
      var gradient = "media-other";
      if (state.categoryKey && state.categoryKey !== "other") {
        gradient = "media-" + state.categoryKey;
      }
      evidenceGrid.innerHTML = state.evidence
        .map(function (item, index) {
          var remove =
            '<button class="thumb-remove" type="button" data-remove-evidence="' +
            index +
            '" aria-label="Remove ' +
            esc(item.name) +
            '"><i class="fa-solid fa-xmark"></i></button>';
          if (item.sample) {
            return (
              '<div class="evidence-thumb sample-thumb ' +
              gradient +
              '">' +
              (item.image
                ? '<img src="' + esc(item.image) + '" alt="Sample photo" loading="lazy" onerror="this.remove()">'
                : '<i class="fa-solid fa-camera"></i>') +
              '<span class="thumb-tag">Sample</span><span class="thumb-name">Sample photo</span>' +
              remove +
              "</div>"
            );
          }
          if (item.type === "video") {
            return (
              '<div class="evidence-thumb video-thumb"><i class="fa-solid fa-video"></i><span class="thumb-tag">Video</span><span class="thumb-name" title="' +
              esc(item.name) +
              '">' +
              esc(item.name) +
              "</span>" +
              remove +
              "</div>"
            );
          }
          return (
            '<div class="evidence-thumb"><img src="' +
            esc(item.preview) +
            '" alt="' +
            esc(item.name) +
            '"><span class="thumb-tag">Photo</span><span class="thumb-name" title="' +
            esc(item.name) +
            '">' +
            esc(item.name) +
            "</span>" +
            remove +
            "</div>"
          );
        })
        .join("");
    }

    function addEvidenceFiles(fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length) {
        return;
      }
      var added = 0;
      var rejectedType = 0;
      var rejectedSize = 0;
      var rejectedLimit = 0;
      files.forEach(function (file) {
        var name = file && file.name ? file.name : "";
        if (!ALLOWED_EXT.test(name)) {
          rejectedType += 1;
          return;
        }
        if (Number(file.size) > MAX_BYTES) {
          rejectedSize += 1;
          return;
        }
        if (state.evidence.length >= MAX_FILES) {
          rejectedLimit += 1;
          return;
        }
        var isVideo = (file.type && file.type.indexOf("video/") === 0) || /\.(mp4|mov|avi)$/i.test(name);
        var preview = null;
        if (!isVideo) {
          try {
            preview = URL.createObjectURL(file);
          } catch (error) {
            preview = null;
          }
        }
        state.evidence.push({
          type: isVideo ? "video" : "photo",
          sample: false,
          name: name,
          size: Number(file.size) || 0,
          preview: preview
        });
        added += 1;
      });
      renderEvidence();
      if (added > 0) {
        clearFieldError(evidenceField);
        evidenceError.textContent = EVIDENCE_REQUIRED;
        App.toast(added === 1 ? "1 file attached." : added + " files attached.", "success");
      }
      var message = "";
      if (rejectedType) {
        message = EVIDENCE_INVALID;
      } else if (rejectedSize) {
        message = EVIDENCE_TOO_LARGE;
      } else if (rejectedLimit) {
        message = EVIDENCE_LIMIT;
      }
      if (message) {
        App.toast(message, "error");
        if (added === 0) {
          evidenceError.textContent = message;
          evidenceField.classList.add("invalid");
        }
      }
    }

    function removeEvidence(index) {
      var item = state.evidence[index];
      if (!item) {
        return;
      }
      if (item.preview) {
        try {
          URL.revokeObjectURL(item.preview);
        } catch (error) {
          item.preview = null;
        }
      }
      state.evidence.splice(index, 1);
      renderEvidence();
      evidenceError.textContent = EVIDENCE_REQUIRED;
    }

    function setSubmitting(flag) {
      submitting = flag;
      submitButton.disabled = flag;
      resetButton.disabled = flag;
      submitLabel.textContent = flag ? "Submitting..." : "Submit report";
      submitIcon.className = flag ? "fa-solid fa-spinner fa-spin" : "fa-solid fa-paper-plane";
    }

    function resetForm() {
      releasePreviews();
      state = {
        categoryKey: "",
        latitude: null,
        longitude: null,
        evidence: [],
        sampleSeq: 0
      };
      form.reset();
      customWrap.classList.remove("show");
      Array.prototype.forEach.call(categoryGrid.querySelectorAll("[data-category]"), function (button) {
        button.classList.remove("selected");
        button.setAttribute("aria-checked", "false");
        button.tabIndex = 0;
      });
      updateCounter(titleInput, titleCount);
      updateCounter(descInput, descCount);
      clearLocation();
      dropZone.classList.remove("dragging");
      renderEvidence();
      clearAllErrors();
      setSubmitting(false);
    }

    function validate() {
      var firstInvalid = null;
      [categoryField, titleField, descField, locationField, evidenceField].forEach(clearFieldError);
      categoryError.textContent = CATEGORY_ERROR;
      evidenceError.textContent = EVIDENCE_REQUIRED;

      if (!state.categoryKey) {
        categoryError.textContent = CATEGORY_ERROR;
        categoryField.classList.add("invalid");
        firstInvalid = firstInvalid || categoryGrid.querySelector("[data-category]") || categoryGrid;
      } else if (state.categoryKey === "other" && !customInput.value.trim()) {
        categoryError.textContent = CUSTOM_ERROR;
        categoryField.classList.add("invalid");
        firstInvalid = firstInvalid || customInput;
      }

      if (!titleInput.value.trim()) {
        titleField.classList.add("invalid");
        firstInvalid = firstInvalid || titleInput;
      }

      if (!descInput.value.trim()) {
        descField.classList.add("invalid");
        firstInvalid = firstInvalid || descInput;
      }

      if (state.latitude === null || state.longitude === null) {
        locationField.classList.add("invalid");
        firstInvalid = firstInvalid || mapCanvas;
      }

      if (!state.evidence.length) {
        evidenceField.classList.add("invalid");
        firstInvalid = firstInvalid || fileInput;
      }

      if (firstInvalid && typeof firstInvalid.focus === "function") {
        firstInvalid.focus();
      }
      return !firstInvalid;
    }

    function dismissSuccess() {
      if (!overlay || overlay.hidden) {
        return;
      }
      overlay.hidden = true;
      document.body.classList.remove("success-open");
      resetForm();
      window.scrollTo({ top: 0, behavior: "smooth" });
      var firstCategory = categoryGrid.querySelector("[data-category]");
      if (firstCategory) {
        firstCategory.focus({ preventScroll: true });
      }
    }

    renderCategories();
    updateCounter(titleInput, titleCount);
    updateCounter(descInput, descCount);
    renderEvidence();

    categoryGrid.addEventListener("click", function (event) {
      var button = event.target.closest("[data-category]");
      if (button) {
        selectCategory(button.getAttribute("data-category"));
      }
    });

    categoryGrid.addEventListener("keydown", function (event) {
      var keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
      if (keys.indexOf(event.key) === -1) {
        return;
      }
      var options = Array.prototype.slice.call(categoryGrid.querySelectorAll("[data-category]"));
      var current = options.indexOf(document.activeElement);
      if (current === -1) {
        return;
      }
      event.preventDefault();
      var nextIndex = current;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIndex = (current + 1) % options.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIndex = (current - 1 + options.length) % options.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else {
        nextIndex = options.length - 1;
      }
      options[nextIndex].focus();
      selectCategory(options[nextIndex].getAttribute("data-category"));
    });

    customInput.addEventListener("input", function () {
      if (customInput.value.trim()) {
        clearFieldError(categoryField);
      }
    });

    titleInput.addEventListener("input", function () {
      updateCounter(titleInput, titleCount);
      if (titleInput.value.trim()) {
        clearFieldError(titleField);
      }
    });

    descInput.addEventListener("input", function () {
      updateCounter(descInput, descCount);
      if (descInput.value.trim()) {
        clearFieldError(descField);
      }
    });

    if (pickerMap) {
      pickerMap.on("click", function (event) {
        placePin(event.latlng.lat, event.latlng.lng);
      });
    }

    mapCanvas.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") {
        return;
      }
      event.preventDefault();
      if (!pickerMap) {
        return;
      }
      var center = pickerMap.getCenter();
      placePin(center.lat, center.lng);
    });

    locClear.addEventListener("click", clearLocation);

    sampleButton.addEventListener("click", function () {
      if (state.evidence.length >= MAX_FILES) {
        App.toast(EVIDENCE_LIMIT, "info");
        return;
      }
      state.sampleSeq += 1;
      state.evidence.push({
        type: "photo",
        sample: true,
        name: "Sample photo",
        size: 0,
        preview: null,
        image: EMASID.sampleImageUrl(state.sampleSeq)
      });
      renderEvidence();
      clearFieldError(evidenceField);
      evidenceError.textContent = EVIDENCE_REQUIRED;
      App.toast("Sample photo added.", "success");
    });

    evidenceGrid.addEventListener("click", function (event) {
      var remove = event.target.closest("[data-remove-evidence]");
      if (!remove) {
        return;
      }
      var index = parseInt(remove.getAttribute("data-remove-evidence"), 10);
      if (!isNaN(index)) {
        removeEvidence(index);
      }
    });

    fileInput.addEventListener("change", function () {
      addEvidenceFiles(fileInput.files);
      fileInput.value = "";
    });

    ["dragenter", "dragover"].forEach(function (name) {
      dropZone.addEventListener(name, function (event) {
        event.preventDefault();
        dropZone.classList.add("dragging");
      });
    });

    dropZone.addEventListener("dragleave", function (event) {
      if (event.relatedTarget && dropZone.contains(event.relatedTarget)) {
        return;
      }
      dropZone.classList.remove("dragging");
    });

    dropZone.addEventListener("drop", function (event) {
      event.preventDefault();
      dropZone.classList.remove("dragging");
      if (event.dataTransfer && event.dataTransfer.files) {
        addEvidenceFiles(event.dataTransfer.files);
      }
    });

    resetButton.addEventListener("click", function () {
      App.openConfirm({
        title: "Clear form?",
        body: "<p>Clear all form data? This cannot be undone.</p>",
        confirmText: "Clear form",
        cancelText: "Keep editing",
        tone: "danger",
        onConfirm: function () {
          resetForm();
          App.toast("Form cleared.", "info");
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (submitting) {
        return;
      }
      if (!validate()) {
        App.toast("Please fix the highlighted fields.", "error");
        return;
      }
      setSubmitting(true);
      window.setTimeout(function () {
        var report = {
          title: titleInput.value.trim(),
          description: descInput.value.trim(),
          categoryKey: state.categoryKey,
          categoryCustom: state.categoryKey === "other" ? customInput.value.trim() : "",
          latitude: state.latitude,
          longitude: state.longitude,
          media: state.evidence.map(function (item) {
            return { type: item.type, sample: Boolean(item.sample) };
          })
        };
        var saved = EMASID.saveSubmittedReport(report);
        setSubmitting(false);
        if (!saved) {
          App.toast("The report could not be saved. Please try again.", "error");
          return;
        }
        resetForm();
        successRef.textContent = saved.id;
        overlay.hidden = false;
        document.body.classList.add("success-open");
        submitAnother.focus();
      }, 550);
    });

    submitAnother.addEventListener("click", dismissSuccess);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay && !overlay.hidden) {
        dismissSuccess();
      }
    });
  });
})();
