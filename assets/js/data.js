window.EMASID = (function () {
  "use strict";

  var SUBMITTED_KEY = "emasid_submitted_reports_v2";
  var VOTES_KEY = "emasid_votes_v1";

  var categories = [
    { key: "road", label: "Road / Pavement", short: "Road", icon: "fa-road" },
    { key: "drainage", label: "Drainage / Flooding", short: "Drainage", icon: "fa-water" },
    { key: "streetlight", label: "Streetlight", short: "Streetlight", icon: "fa-lightbulb" },
    { key: "garbage", label: "Garbage / Waste", short: "Garbage", icon: "fa-trash-can" },
    { key: "tree", label: "Tree / Vegetation", short: "Tree / Plants", icon: "fa-tree" },
    { key: "building", label: "Building / Structure", short: "Building", icon: "fa-building" },
    { key: "water", label: "Water Supply", short: "Water Supply", icon: "fa-droplet" },
    { key: "safety", label: "Public Safety", short: "Safety", icon: "fa-shield-halved" },
    { key: "other", label: "Other", short: "Other", icon: "fa-ellipsis" }
  ];

  var statuses = [
    { key: "active", label: "Active" },
    { key: "process", label: "Process" },
    { key: "resolved", label: "Resolve" }
  ];

  var statusMeta = {
    active: { key: "active", label: "Active", badge: "badge-active", icon: "fa-circle-exclamation" },
    process: { key: "process", label: "Process", badge: "badge-process", icon: "fa-arrows-rotate" },
    resolved: { key: "resolved", label: "Resolve", badge: "badge-resolved", icon: "fa-circle-check" },
    dismissed: { key: "dismissed", label: "Dismissed", badge: "badge-dismissed", icon: "fa-circle-xmark" }
  };

  var MAP_CENTER = { lat: 14.6028, lng: 121.1974 };
  var MAP_ZOOM = 14;

  var currentUser = {
    name: "Maria Santos",
    id: "R-1001",
    photo: "https://i.pravatar.cc/150?img=47"
  };

  var portraits = {
    "Maria Santos": "https://i.pravatar.cc/150?img=47",
    "Mark Anthony Reyes": "https://i.pravatar.cc/150?img=12",
    "Ramon Dela Cruz": "https://i.pravatar.cc/150?img=13",
    "Jomar Aquino": "https://i.pravatar.cc/150?img=14",
    "Liza Mercado": "https://i.pravatar.cc/150?img=44",
    "Carlo Bautista": "https://i.pravatar.cc/150?img=53",
    "Elena Torres": "https://i.pravatar.cc/150?img=45",
    "Grace Villanueva": "https://i.pravatar.cc/150?img=49",
    "Noel Ramos": "https://i.pravatar.cc/150?img=59",
    "Ana Marie Lopez": "https://i.pravatar.cc/150?img=32",
    "Miguel Soriano": "https://i.pravatar.cc/150?img=68"
  };

  function photoUrl(seed, width, height) {
    return "https://picsum.photos/seed/" + encodeURIComponent(seed) + "/" + (width || 800) + "/" + (height || 600);
  }

  function sampleImageUrl(index) {
    return photoUrl("emasid-sample-" + index, 320, 240);
  }

  function getPortrait(name) {
    return portraits[name] || "";
  }

  var now = Date.now();

  var seedReports = [
    {
      id: "BRG-000041",
      title: "Broken streetlight along Mabini Street",
      description: "The streetlight in front of the sari-sari store has been flickering for three nights and is now completely off. The area is very dark for residents walking home after 7 PM.",
      categoryKey: "streetlight",
      status: "process",
      author: "Maria Santos",
      authorId: "R-1001",
      rating: 3,
      latitude: 14.6054,
      longitude: 121.1932,
      upvotes: 24,
      downvotes: 2,
      createdAt: now - 152 * 3600000,
      media: [{ type: "photo", sample: true }, { type: "photo", sample: true }]
    },
    {
      id: "BRG-000040",
      title: "Pothole near Barangay Hall gate",
      description: "A deep pothole has formed near the main gate of the barangay hall. Tricycles and motorcycles swerve around it, which is risky during rush hour.",
      categoryKey: "road",
      status: "resolved",
      author: "Carlo Bautista",
      authorId: "R-1006",
      rating: 3,
      latitude: 14.604,
      longitude: 121.1982,
      upvotes: 31,
      downvotes: 1,
      createdAt: now - 192 * 3600000,
      media: [{ type: "photo", sample: true }]
    },
    {
      id: "BRG-000039",
      title: "Clogged drainage after heavy rain",
      description: "Water collects along Rizal Avenue after every heavy rain because the drainage cover is blocked by leaves and plastic. The water reaches the sidewalk.",
      categoryKey: "drainage",
      status: "active",
      author: "Liza Mercado",
      authorId: "R-1004",
      rating: 2,
      latitude: 14.602,
      longitude: 121.201,
      upvotes: 12,
      downvotes: 0,
      createdAt: now - 26 * 3600000,
      media: [{ type: "photo", sample: true }, { type: "photo", sample: true }, { type: "video", sample: true }]
    },
    {
      id: "BRG-000038",
      title: "Uncollected garbage near covered court",
      description: "Household waste has not been collected for four days near the covered court. Residents are worried about the smell and stray animals.",
      categoryKey: "garbage",
      status: "process",
      author: "Elena Torres",
      authorId: "R-1009",
      rating: 3,
      latitude: 14.6002,
      longitude: 121.1962,
      upvotes: 18,
      downvotes: 3,
      createdAt: now - 50 * 3600000,
      media: [{ type: "photo", sample: true }]
    },
    {
      id: "BRG-000037",
      title: "Leaning acacia branch over daycare fence",
      description: "A large acacia branch hangs low over the fence of the daycare center. It creaks whenever the wind picks up and could fall on the play area.",
      categoryKey: "tree",
      status: "active",
      author: "Ramon Dela Cruz",
      authorId: "R-1012",
      rating: 3,
      latitude: 14.6064,
      longitude: 121.2008,
      upvotes: 9,
      downvotes: 1,
      createdAt: now - 5 * 3600000,
      media: [{ type: "photo", sample: true }, { type: "photo", sample: true }]
    },
    {
      id: "BRG-000036",
      title: "Low water pressure on Sampaguita Lane",
      description: "Water pressure drops to a thin trickle every morning between 6 AM and 9 AM. Several households on Sampaguita Lane are affected.",
      categoryKey: "water",
      status: "active",
      author: "Jomar Aquino",
      authorId: "R-1015",
      rating: 2,
      latitude: 14.6032,
      longitude: 121.2032,
      upvotes: 7,
      downvotes: 0,
      createdAt: now - 11 * 3600000,
      media: [{ type: "photo", sample: true }]
    },
    {
      id: "BRG-000035",
      title: "Cracked waiting shed roof at the plaza",
      description: "The roof of the waiting shed beside the plaza leaks badly whenever it rains. The wooden bench underneath stays soaked all day.",
      categoryKey: "building",
      status: "resolved",
      author: "Grace Villanueva",
      authorId: "R-1018",
      rating: 3,
      latitude: 14.5994,
      longitude: 121.198,
      upvotes: 14,
      downvotes: 1,
      createdAt: now - 240 * 3600000,
      media: [{ type: "photo", sample: true }, { type: "photo", sample: true }]
    },
    {
      id: "BRG-000034",
      title: "Stray dogs near the elementary school gate",
      description: "Three stray dogs gather near the school gate every afternoon when classes are dismissed. Parents are worried about children walking home.",
      categoryKey: "safety",
      status: "process",
      author: "Noel Ramos",
      authorId: "R-1021",
      rating: 2,
      latitude: 14.608,
      longitude: 121.1958,
      upvotes: 21,
      downvotes: 4,
      createdAt: now - 74 * 3600000,
      media: [{ type: "photo", sample: true }]
    },
    {
      id: "BRG-000033",
      title: "Overgrown grass along Purok 2 footpath",
      description: "The footpath connecting Purok 2 to the main road is almost covered by tall grass. It becomes slippery and hard to see at night.",
      categoryKey: "tree",
      status: "resolved",
      author: "Ana Marie Lopez",
      authorId: "R-1024",
      rating: 3,
      latitude: 14.5984,
      longitude: 121.1936,
      upvotes: 6,
      downvotes: 0,
      createdAt: now - 290 * 3600000,
      media: [{ type: "photo", sample: true }]
    },
    {
      id: "BRG-000032",
      title: "Pothole along Del Pilar Street",
      description: "A wide pothole sits on the eastbound lane of Del Pilar Street. Drivers brake suddenly to avoid it during the morning rush.",
      categoryKey: "road",
      status: "active",
      author: "Mark Anthony Reyes",
      authorId: "R-1027",
      rating: 2,
      latitude: 14.601,
      longitude: 121.1912,
      upvotes: 15,
      downvotes: 2,
      createdAt: now - 3 * 3600000,
      media: [{ type: "photo", sample: true }, { type: "photo", sample: true }]
    }
  ];

  seedReports.forEach(function (report) {
    report.media.forEach(function (item, index) {
      if (item.type === "photo") {
        item.image = photoUrl("emasid-" + report.id.toLowerCase() + "-" + (index + 1));
      }
    });
  });

  var officialPosts = [
    {
      id: "OFF-2026-001",
      title: "Barangay assembly on December 20",
      description: "All residents are invited to the quarterly barangay assembly at the covered court on December 20 at 9:00 AM. Agenda: drainage projects, peace and order, and the 2027 budget consultation.",
      category: "Announcement",
      author: "Miguel Soriano",
      authorRole: "Barangay Secretary",
      createdAt: now - 40 * 3600000
    },
    {
      id: "OFF-2026-002",
      title: "Holiday garbage collection schedule",
      description: "Garbage collection follows a holiday schedule from December 24 to January 2. Regular collection resumes on January 3. Please segregate waste properly and keep bins inside your gate on non-collection days.",
      category: "Advisory",
      author: "Miguel Soriano",
      authorRole: "Barangay Secretary",
      createdAt: now - 20 * 3600000
    }
  ];

  function isKnownCategory(key) {
    return categories.some(function (category) {
      return category.key === key;
    });
  }

  function getCategory(key) {
    return (
      categories.find(function (category) {
        return category.key === key;
      }) || categories[categories.length - 1]
    );
  }

  function getCategoryByLabel(label) {
    var target = String(label || "").toLowerCase();
    return (
      categories.find(function (category) {
        return category.label.toLowerCase() === target;
      }) || null
    );
  }

  function getReportCategoryLabel(report) {
    if (report && report.categoryKey === "other" && report.categoryCustom) {
      return report.categoryCustom;
    }
    return getCategory(report ? report.categoryKey : "other").label;
  }

  function getCategoryBadge(report) {
    var key = report && isKnownCategory(report.categoryKey) ? report.categoryKey : "other";
    return "cat-" + key;
  }

  function getStatusMeta(key) {
    return statusMeta[key] || statusMeta.active;
  }

  function relativeTime(timestamp) {
    var diff = Date.now() - Number(timestamp || 0);
    if (!isFinite(diff) || diff < 0) {
      diff = 0;
    }
    var minutes = Math.floor(diff / 60000);
    if (minutes < 1) {
      return "Just now";
    }
    if (minutes < 60) {
      return minutes + (minutes === 1 ? " minute ago" : " minutes ago");
    }
    var hours = Math.floor(minutes / 60);
    if (hours < 24) {
      return hours + (hours === 1 ? " hour ago" : " hours ago");
    }
    var days = Math.floor(hours / 24);
    if (days < 7) {
      return days + (days === 1 ? " day ago" : " days ago");
    }
    var weeks = Math.floor(days / 7);
    if (weeks < 5) {
      return weeks + (weeks === 1 ? " week ago" : " weeks ago");
    }
    var months = Math.floor(days / 30);
    if (months < 12) {
      return months + (months === 1 ? " month ago" : " months ago");
    }
    var years = Math.floor(days / 365);
    return years + (years === 1 ? " year ago" : " years ago");
  }

  function validCoordinate(value, limit) {
    if (value === null || value === undefined || value === "") {
      return null;
    }
    var number = Number(value);
    if (!isFinite(number) || Math.abs(number) > limit) {
      return null;
    }
    return number;
  }

  function normalizeStoredReport(raw) {
    if (!raw || typeof raw !== "object" || !raw.id || !raw.title) {
      return null;
    }
    var id = String(raw.id);
    var categoryKey = isKnownCategory(raw.categoryKey) ? raw.categoryKey : "other";
    var status = statusMeta[raw.status] ? raw.status : "active";
    var media = Array.isArray(raw.media)
      ? raw.media.slice(0, 5).map(function (item, index) {
          var type = item && item.type === "video" ? "video" : "photo";
          return {
            type: type,
            sample: Boolean(item && item.sample),
            image: type === "photo" ? photoUrl("emasid-" + id.toLowerCase() + "-" + (index + 1)) : ""
          };
        })
      : [];
    if (!media.length) {
      media = [{ type: "photo", sample: false, image: photoUrl("emasid-" + id.toLowerCase() + "-1") }];
    }
    return {
      id: id,
      title: String(raw.title),
      description: String(raw.description || ""),
      categoryKey: categoryKey,
      categoryCustom: String(raw.categoryCustom || ""),
      status: status,
      author: String(raw.author || currentUser.name),
      authorId: String(raw.authorId || currentUser.id),
      rating: 3,
      latitude: validCoordinate(raw.latitude, 90),
      longitude: validCoordinate(raw.longitude, 180),
      upvotes: Math.max(0, parseInt(raw.upvotes, 10) || 0),
      downvotes: Math.max(0, parseInt(raw.downvotes, 10) || 0),
      createdAt: Number(raw.createdAt) || Date.now(),
      media: media,
      isSubmitted: true
    };
  }

  function readSubmittedRaw() {
    try {
      var raw = localStorage.getItem(SUBMITTED_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function getSubmittedReports() {
    return readSubmittedRaw()
      .map(normalizeStoredReport)
      .filter(Boolean);
  }

  function getAllReports() {
    return getSubmittedReports().concat(seedReports);
  }

  function getReport(id) {
    return (
      getAllReports().find(function (report) {
        return report.id === id;
      }) || null
    );
  }

  function nextReference() {
    var highest = 0;
    getAllReports().forEach(function (report) {
      var match = /^BRG-(\d+)$/.exec(String(report.id));
      if (match) {
        highest = Math.max(highest, parseInt(match[1], 10));
      }
    });
    return "BRG-" + String(highest + 1).padStart(6, "0");
  }

  function saveSubmittedReport(data) {
    var record = normalizeStoredReport({
      title: data.title,
      description: data.description,
      categoryKey: data.categoryKey,
      categoryCustom: data.categoryCustom || "",
      status: "active",
      author: currentUser.name,
      authorId: currentUser.id,
      latitude: data.latitude,
      longitude: data.longitude,
      upvotes: 0,
      downvotes: 0,
      createdAt: Date.now(),
      media: data.media,
      id: nextReference()
    });
    var list = readSubmittedRaw();
    list.unshift(record);
    try {
      localStorage.setItem(SUBMITTED_KEY, JSON.stringify(list.slice(0, 25)));
    } catch (error) {
      return record;
    }
    return record;
  }

  function getVotes() {
    try {
      var raw = localStorage.getItem(VOTES_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      var clean = {};
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        Object.keys(parsed).forEach(function (id) {
          if (parsed[id] === "up" || parsed[id] === "down") {
            clean[id] = parsed[id];
          }
        });
      }
      return clean;
    } catch (error) {
      return {};
    }
  }

  function setVote(id, direction) {
    var votes = getVotes();
    if ((direction !== "up" && direction !== "down") || votes[id]) {
      return votes;
    }
    votes[id] = direction;
    try {
      localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
    } catch (error) {
      return votes;
    }
    return votes;
  }

  return {
    categories: categories,
    statuses: statuses,
    statusMeta: statusMeta,
    officialPosts: officialPosts,
    currentUser: currentUser,
    mapCenter: MAP_CENTER,
    mapZoom: MAP_ZOOM,
    getPortrait: getPortrait,
    photoUrl: photoUrl,
    sampleImageUrl: sampleImageUrl,
    getCategory: getCategory,
    getCategoryByLabel: getCategoryByLabel,
    getReportCategoryLabel: getReportCategoryLabel,
    getCategoryBadge: getCategoryBadge,
    getStatusMeta: getStatusMeta,
    relativeTime: relativeTime,
    getSubmittedReports: getSubmittedReports,
    saveSubmittedReport: saveSubmittedReport,
    getAllReports: getAllReports,
    getReport: getReport,
    nextReference: nextReference,
    getVotes: getVotes,
    setVote: setVote
  };
})();
