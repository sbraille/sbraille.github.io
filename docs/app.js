(function () {
  "use strict";

  var APP_URL = "https://ais-pre-e4cqysxmsd7opizot36qx3-370675377750.asia-east1.run.app/";
  var SITE_URL = "https://sbraille.github.io/";
  var WHATSAPP_NUMBER = "923005155202";

  var INSTALL_DATA = {
    braille: {
      title: "BrailleNote Touch Plus, Braille Sense 6 & Standalone Displays",
      note: "Built-in browsers like KeyWeb hide automatic install banners — use Google Chrome or Edge for Home screen install.",
      steps: [
        "Copy the SBraille link using the button below.",
        "Open Google Chrome (BrailleNote Touch / Touch Plus, Braille Sense 6, APH Monarch) or Microsoft Edge (ElBraille 40/14, InsideOne+).",
        "Paste the link into the address bar and press Enter.",
        "Open the browser menu (More options / three dots) and choose \"Add to Home screen\" or \"Install app\".",
        "If KeyWeb or your viewer blocks Home screen icons, download the Universal Launcher (.html) below or tap \"Save Offline Cache\" inside SBraille."
      ],
      image: "assets/android.jpg",
      alt: "SBraille running on a mobile Braille device with clear high-contrast tactile interface",
      shortcut: null
    },
    android: {
      title: "Android Phones & Tablets (TalkBack 8–17)",
      note: "Works cleanly with Google Chrome, Microsoft Edge, Samsung Internet, and Firefox.",
      steps: [
        "Launch SBraille in Google Chrome, Edge, or Samsung Internet on your Android phone or tablet.",
        "Tap \"Install App\" in the SBraille header, or open the browser menu (⋮).",
        "Select \"Install app\" or \"Add to Home screen\" and confirm.",
        "Open SBraille straight from your Home screen or app drawer — ready offline with welcome voices."
      ],
      image: "assets/android.jpg",
      alt: "SBraille displayed on an Android phone with Perkins-style touch entry",
      shortcut: null
    },
    ios: {
      title: "iPhone & iPad (Safari + VoiceOver)",
      note: "Full VoiceOver and Braille Screen Input (BSI) compatibility.",
      steps: [
        "Open SBraille in Apple Safari on your iPhone or iPad.",
        "Tap the Share button (square with upward arrow) in the Safari toolbar.",
        "Swipe down and double-tap \"Add to Home Screen\".",
        "Tap \"Add\" in the top-right corner to launch SBraille full-screen offline."
      ],
      image: "assets/apple.jpg",
      alt: "SBraille open on Apple iPhone and iPad with VoiceOver support",
      shortcut: null
    },
    windows: {
      title: "Windows 10 & 11 (NVDA, JAWS, Narrator & ElBraille)",
      note: "Adds a standalone Start Menu and Desktop app with zero browser clutter.",
      steps: [
        "Open SBraille in Microsoft Edge or Google Chrome on Windows.",
        "Click the Install icon in the right side of the address bar, or open menu → Apps → \"Install SBraille\".",
        "Pin SBraille to your Taskbar or Desktop for instant offline launching.",
        "Or download the ready-made Windows launcher shortcut (.url) or Universal Launcher (.html) below."
      ],
      image: "assets/windows.jpg",
      alt: "SBraille open on Windows desktop with Perkins keyboard support",
      shortcut: "windows"
    },
    macos: {
      title: "macOS (Safari 17+, Chrome & Edge)",
      note: "Adds SBraille directly to your Mac Dock with VoiceOver.",
      steps: [
        "In Safari (macOS Sonoma or newer): click File → \"Add to Dock…\" in the top menu bar.",
        "In Chrome or Edge: click the Install icon in the address bar or menu → Apps → \"Install SBraille\".",
        "Or download the macOS launcher shortcut (.webloc) below to keep on your Desktop."
      ],
      image: "assets/apple.jpg",
      alt: "SBraille running on macOS with crisp high-contrast layout",
      shortcut: "mac"
    },
    chromeos: {
      title: "Chromebook & Linux (ChromeVox & Orca)",
      note: "Installs directly to your App Launcher with offline tables and audio packs.",
      steps: [
        "Open SBraille in Chrome, Brave, or Edge.",
        "Click the Install icon in the address bar, or open menu → Apps → \"Install SBraille\".",
        "On Linux desktop, you can also download the SBraille.desktop launcher below."
      ],
      image: "assets/windows.jpg",
      alt: "SBraille running cleanly on a desktop workstation",
      shortcut: "linux"
    }
  };

  var PLANS = {
    "personal-pro": { name: "Personal Pro Plan", base: 50000, extra: 25000 },
    "ngo-plan": { name: "NGO Plan", base: 100000, extra: 50000 },
    "commercial-market": { name: "Commercial Market Plan", base: 150000, extra: 75000 }
  };

  function announce(msg) {
    var live = document.getElementById("live-status");
    if (live) {
      live.textContent = "";
      window.setTimeout(function () {
        live.textContent = msg;
      }, 40);
    }
  }

  function downloadFile(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function copyText(text, successMsg, fallbackMsg) {
    var statusEl = document.getElementById("installer-status");
    var done = function () {
      if (statusEl) statusEl.textContent = successMsg;
      announce(successMsg);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        if (statusEl) statusEl.textContent = fallbackMsg;
      });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (err) {
        if (statusEl) statusEl.textContent = fallbackMsg;
      }
      document.body.removeChild(ta);
    }
  }

  function detectVisitorPlatform() {
    var ua = navigator.userAgent || "";
    if (/BrailleNote|KeyWeb|TouchPlus|BrailleSense|Polaris|ElBraille|InsideOne|Monarch|Eurobraille|b\.note/i.test(ua)) {
      return { id: "braille", label: "Braille device / notetaker browser" };
    }
    if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
      return { id: "ios", label: "iPhone / iPad (iOS)" };
    }
    if (/Android/i.test(ua)) {
      return { id: "android", label: "Android" };
    }
    if (/CrOS/i.test(ua)) {
      return { id: "chromeos", label: "Chromebook (ChromeOS)" };
    }
    if (/Win/i.test(ua)) {
      return { id: "windows", label: "Windows" };
    }
    if (/Mac/i.test(ua)) {
      return { id: "macos", label: "macOS" };
    }
    if (/Linux/i.test(ua)) {
      return { id: "chromeos", label: "Linux" };
    }
    return { id: "braille", label: "BrailleNote & Displays" };
  }

  function renderInstaller(platformId) {
    var data = INSTALL_DATA[platformId] || INSTALL_DATA.braille;
    var titleEl = document.getElementById("installer-title");
    var noteEl = document.getElementById("installer-note");
    var stepsEl = document.getElementById("installer-steps");
    var imgEl = document.getElementById("installer-img");
    var shortcutBtn = document.getElementById("download-shortcut-btn");
    var statusEl = document.getElementById("installer-status");

    if (titleEl) titleEl.textContent = data.title;
    if (noteEl) noteEl.textContent = data.note;
    if (stepsEl) {
      stepsEl.innerHTML = "";
      data.steps.forEach(function (step) {
        var li = document.createElement("li");
        li.textContent = step;
        stepsEl.appendChild(li);
      });
    }
    if (imgEl) {
      imgEl.src = data.image;
      imgEl.alt = data.alt;
    }
    if (shortcutBtn) {
      if (data.shortcut === "windows") {
        shortcutBtn.hidden = false;
        shortcutBtn.textContent = "Windows Shortcut (.url)";
        shortcutBtn.dataset.kind = "windows";
      } else if (data.shortcut === "mac") {
        shortcutBtn.hidden = false;
        shortcutBtn.textContent = "Mac Shortcut (.webloc)";
        shortcutBtn.dataset.kind = "mac";
      } else if (data.shortcut === "linux") {
        shortcutBtn.hidden = false;
        shortcutBtn.textContent = "Linux Launcher (.desktop)";
        shortcutBtn.dataset.kind = "linux";
      } else {
        shortcutBtn.hidden = true;
      }
    }
    if (statusEl) statusEl.textContent = "";
  }

  function renderReadinessChecks() {
    var bar = document.getElementById("readiness-bar");
    if (!bar) return;
    var checks = [
      { label: "Service Worker", ok: "serviceWorker" in navigator },
      { label: "Offline Cache", ok: "caches" in window },
      { label: "USB-HID", ok: "hid" in navigator },
      { label: "WebSerial", ok: "serial" in navigator },
      { label: "Bluetooth LE", ok: "bluetooth" in navigator }
    ];
    bar.innerHTML = "";
    var heading = document.createElement("strong");
    heading.textContent = "Your browser readiness:";
    bar.appendChild(heading);
    checks.forEach(function (item) {
      var span = document.createElement("span");
      span.className = item.ok ? "readiness-ok" : "";
      span.textContent = item.label + ": " + (item.ok ? "Ready" : "Not supported here");
      bar.appendChild(span);
    });
  }

  function setupTabs(tablistSelector, onSelect) {
    var tablist = document.querySelector(tablistSelector);
    if (!tablist) return;
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll("[role='tab']"));
    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) {
          t.setAttribute("aria-selected", t === tab ? "true" : "false");
          t.tabIndex = t === tab ? 0 : -1;
        });
        onSelect(tab);
      });
      tab.addEventListener("keydown", function (e) {
        var nextIdx = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          nextIdx = (idx + 1) % tabs.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          nextIdx = (idx - 1 + tabs.length) % tabs.length;
        } else if (e.key === "Home") {
          nextIdx = 0;
        } else if (e.key === "End") {
          nextIdx = tabs.length - 1;
        }
        if (nextIdx >= 0) {
          e.preventDefault();
          tabs[nextIdx].focus();
          tabs[nextIdx].click();
        }
      });
    });
  }

  // Keep only one audio or video element playing at once for TalkBack clarity
  var mediaEls = Array.prototype.slice.call(document.querySelectorAll("audio, video"));
  mediaEls.forEach(function (el) {
    el.addEventListener("play", function () {
      mediaEls.forEach(function (other) {
        if (other !== el && !other.paused) {
          other.pause();
        }
      });
    });
  });

  // Tabs
  setupTabs("#installer-tabs", function (tab) {
    var id = tab.dataset.platform || "braille";
    renderInstaller(id);
    announce("Showing install instructions for " + tab.textContent.trim());
  });

  setupTabs("#pricing-tabs", function (tab) {
    var target = tab.dataset.pricing;
    ["panel-annual", "panel-payg"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el) el.hidden = pid !== target;
    });
    announce("Showing " + tab.textContent.trim());
  });

  setupTabs("#hardware-tabs", function (tab) {
    var target = tab.dataset.panel;
    ["panel-displays", "panel-embossers", "panel-notetakers"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el) el.hidden = pid !== target;
    });
    filterHardwareTables();
    announce("Showing " + tab.textContent.trim());
  });

  setupTabs("#changelog-tabs", function (tab) {
    var filter = tab.dataset.filter || "all";
    var items = document.querySelectorAll(".entry-item");
    items.forEach(function (item) {
      var cat = item.dataset.category;
      item.hidden = filter !== "all" && cat !== filter;
    });
    var blocks = document.querySelectorAll(".release-block");
    blocks.forEach(function (block) {
      var visibleCount = block.querySelectorAll(".entry-item:not([hidden])").length;
      block.hidden = visibleCount === 0;
    });
    announce("Filtered updates to " + tab.textContent.trim());
  });

  // Pricing Calculator
  function formatPkr(amount) {
    return "PKR " + Math.round(amount).toLocaleString("en-US");
  }

  function updateCalculator() {
    var planSelect = document.getElementById("calc-plan");
    var seatsInput = document.getElementById("calc-seats");
    var firstEl = document.getElementById("calc-first-year");
    var renewalEl = document.getElementById("calc-renewal");
    var waBtn = document.getElementById("calc-whatsapp-btn");
    if (!planSelect || !seatsInput) return;

    var plan = PLANS[planSelect.value] || PLANS["ngo-plan"];
    var seats = Math.max(1, Math.min(200, Math.floor(Number(seatsInput.value) || 1)));
    var extraSeats = Math.max(0, seats - 1);
    var firstYear = plan.base + extraSeats * plan.extra;
    var renewal = Math.round(firstYear * 0.5);

    if (firstEl) firstEl.textContent = formatPkr(firstYear);
    if (renewalEl) renewalEl.textContent = formatPkr(renewal);
    if (waBtn) {
      var msg =
        "Assalam-o-Alaikum, I would like to activate the SBraille " +
        plan.name +
        " for " +
        seats +
        (seats === 1 ? " seat" : " seats") +
        " (First year: " +
        formatPkr(firstYear) +
        ", Renewal: " +
        formatPkr(renewal) +
        "/yr). My SBraille username is: ";
      waBtn.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg);
    }
  }

  var planSelectEl = document.getElementById("calc-plan");
  var seatsInputEl = document.getElementById("calc-seats");
  if (planSelectEl) planSelectEl.addEventListener("change", updateCalculator);
  if (seatsInputEl) seatsInputEl.addEventListener("input", updateCalculator);
  updateCalculator();

  // Hardware live search
  function filterHardwareTables() {
    var input = document.getElementById("hardware-search");
    var status = document.getElementById("hardware-search-status");
    if (!input) return;
    var query = input.value.trim().toLowerCase();
    var activePanel = null;
    ["panel-displays", "panel-embossers", "panel-notetakers"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el && !el.hidden) activePanel = el;
    });
    if (!activePanel) return;

    var rows = Array.prototype.slice.call(activePanel.querySelectorAll("tbody tr"));
    var shown = 0;
    rows.forEach(function (row) {
      var match = !query || row.textContent.toLowerCase().indexOf(query) !== -1;
      row.hidden = !match;
      if (match) shown++;
    });

    if (status) {
      status.textContent = query
        ? shown === 0
          ? "No rows match \"" + input.value.trim() + "\" in this tab. Try another tab or clear the search."
          : "Showing " + shown + " matching row" + (shown === 1 ? "" : "s") + " for \"" + input.value.trim() + "\"."
        : "";
    }
  }

  var searchInput = document.getElementById("hardware-search");
  if (searchInput) {
    searchInput.addEventListener("input", filterHardwareTables);
  }

  // Installer Buttons
  var copyBtn = document.getElementById("copy-app-link-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      copyText(
        APP_URL,
        "SBraille link copied. Open Chrome or Edge and paste to install.",
        "Open in Chrome: " + APP_URL
      );
    });
  }

  var copyBookmarkBtn = document.getElementById("copy-bookmark-btn");
  if (copyBookmarkBtn) {
    copyBookmarkBtn.addEventListener("click", function () {
      var bm = "SBraille — Every Dot. Every Device. Everywhere. | " + APP_URL;
      copyText(bm, "Bookmark title and URL copied.", bm);
    });
  }

  var universalBtn = document.getElementById("download-universal-btn");
  if (universalBtn) {
    universalBtn.addEventListener("click", function () {
      var html =
        "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\" />\n" +
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n" +
        "<title>SBraille — Universal Launcher</title>\n" +
        "<meta http-equiv=\"refresh\" content=\"1;url=" + APP_URL + "\" />\n" +
        "<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#0f172a;color:#f8fafc;min-height:100vh;display:grid;place-items:center;padding:24px}" +
        "main{max-width:520px;width:100%;background:#152036;border:1px solid rgba(148,163,184,0.28);border-radius:16px;padding:28px}" +
        "h1{margin:0 0 10px;font-size:1.5rem}p{margin:0 0 18px;color:#cbd5e1;line-height:1.6}" +
        "a{display:inline-flex;align-items:center;min-height:46px;padding:10px 18px;border-radius:10px;font-weight:700;text-decoration:none;margin:4px 8px 4px 0}" +
        ".p{background:#f59e0b;color:#0f172a}.s{background:#1e293b;color:#f8fafc;border:1px solid rgba(148,163,184,0.35)}</style>\n</head>\n<body>\n" +
        "<main><h1>Opening SBraille…</h1><p>Every Dot. Every Device. Everywhere. If SBraille does not open automatically, select a button below.</p>" +
        "<a class=\"p\" href=\"" + APP_URL + "\">Launch SBraille App</a>" +
        "<a class=\"s\" href=\"" + SITE_URL + "\">Visit sbraille.github.io</a></main>\n</body>\n</html>\n";
      downloadFile(html, "SBraille_Universal_Launcher.html", "text/html;charset=utf-8");
      var statusEl = document.getElementById("installer-status");
      if (statusEl) statusEl.textContent = "Downloaded SBraille_Universal_Launcher.html — works on any device.";
      announce("Downloaded Universal HTML Launcher.");
    });
  }

  var shortcutBtn = document.getElementById("download-shortcut-btn");
  if (shortcutBtn) {
    shortcutBtn.addEventListener("click", function () {
      var statusEl = document.getElementById("installer-status");
      if (shortcutBtn.dataset.kind === "mac") {
        var webloc =
          "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" +
          "<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n" +
          "<plist version=\"1.0\"><dict><key>URL</key><string>" +
          APP_URL +
          "</string></dict></plist>\n";
        downloadFile(webloc, "SBraille_Mac_Launcher.webloc", "application/xml");
        if (statusEl) statusEl.textContent = "Downloaded SBraille_Mac_Launcher.webloc.";
        announce("Downloaded Mac launcher shortcut.");
      } else if (shortcutBtn.dataset.kind === "linux") {
        var desktop =
          "[Desktop Entry]\nVersion=1.0\nType=Application\nName=SBraille\n" +
          "GenericName=Braille Transcriber\nComment=Every Dot. Every Device. Everywhere.\n" +
          "Exec=xdg-open " + APP_URL + "\nIcon=applications-accessibility\nTerminal=false\nCategories=Accessibility;Utility;Office;\n";
        downloadFile(desktop, "SBraille.desktop", "application/x-desktop");
        if (statusEl) statusEl.textContent = "Downloaded SBraille.desktop launcher.";
        announce("Downloaded Linux desktop launcher.");
      } else {
        var urlFile = "[InternetShortcut]\r\nURL=" + APP_URL + "\r\nIconIndex=0\r\n";
        downloadFile(urlFile, "SBraille_Windows_Launcher.url", "application/internet-shortcut");
        if (statusEl) statusEl.textContent = "Downloaded SBraille_Windows_Launcher.url.";
        announce("Downloaded Windows launcher shortcut.");
      }
    });
  }

  // Theme Toggle
  var themeBtn = document.getElementById("theme-toggle-btn");
  if (themeBtn) {
    var saved = null;
    try {
      saved = window.localStorage.getItem("sbraille_site_theme");
    } catch (e) {}
    if (saved === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      themeBtn.textContent = "Switch to Dark Theme";
    }
    themeBtn.addEventListener("click", function () {
      var isLight = document.documentElement.getAttribute("data-theme") === "light";
      var next = isLight ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      themeBtn.textContent = next === "light" ? "Switch to Dark Theme" : "Switch to Light Theme";
      try {
        window.localStorage.setItem("sbraille_site_theme", next);
      } catch (e) {}
      announce("Theme switched to " + next + " mode.");
    });
  }

  // Auto-select visitor's platform tab on load
  var detected = detectVisitorPlatform();
  var detectedLine = document.getElementById("detected-device-line");
  if (detectedLine) {
    detectedLine.textContent = "Detected device: " + detected.label + " — showing matching install steps below.";
  }
  var initialTab = document.querySelector("#installer-tabs [data-platform='" + detected.id + "']");
  if (initialTab) {
    var allInstallTabs = Array.prototype.slice.call(document.querySelectorAll("#installer-tabs [role='tab']"));
    allInstallTabs.forEach(function (t) {
      t.setAttribute("aria-selected", t === initialTab ? "true" : "false");
      t.tabIndex = t === initialTab ? 0 : -1;
    });
  }
  renderInstaller(detected.id);
  renderReadinessChecks();

  // Dynamic footer copyright year, last-updated date/time, and Check for Updates button
  var yearEl = document.getElementById("footer-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function formatFooterPKT(dateInput) {
    var d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return "23 Dec 2026, 07:11 PM PKT";
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Karachi",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      }).formatToParts(d);
      var getPart = function (type) {
        var found = parts.find(function (p) { return p.type === type; });
        return found ? found.value : "";
      };
      var period = (getPart("dayPeriod") || "").toUpperCase();
      return getPart("day") + " " + getPart("month") + " " + getPart("year") + ", " + getPart("hour") + ":" + getPart("minute") + " " + period + " PKT";
    } catch (e) {
      return d.toLocaleString();
    }
  }

  var lastUpdatedEl = document.getElementById("footer-last-updated");
  var currentStampIso = lastUpdatedEl ? lastUpdatedEl.getAttribute("data-updated") : "";
  if (lastUpdatedEl) {
    var docMod = document.lastModified ? new Date(document.lastModified) : null;
    var attrMod = currentStampIso ? new Date(currentStampIso) : null;
    var bestDate = docMod && !isNaN(docMod.getTime()) && (!attrMod || docMod > attrMod) ? docMod : attrMod;
    if (bestDate) {
      lastUpdatedEl.textContent = formatFooterPKT(bestDate);
    }
  }

  var checkUpdatesBtn = document.getElementById("footer-check-updates-btn");
  var updateStatusEl = document.getElementById("footer-update-status");
  if (checkUpdatesBtn) {
    checkUpdatesBtn.addEventListener("click", function () {
      if (checkUpdatesBtn.dataset.reloadReady === "true") {
        window.location.reload();
        return;
      }
      if (!navigator.onLine) {
        if (updateStatusEl) updateStatusEl.textContent = "Offline — reconnect to check for updates.";
        announce("You are offline. Reconnect to check for updates.");
        return;
      }
      checkUpdatesBtn.disabled = true;
      checkUpdatesBtn.textContent = "Checking...";
      if (updateStatusEl) updateStatusEl.textContent = "";

      fetch("./index.html?ts=" + Date.now(), { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("fetch failed");
          return res.text();
        })
        .then(function (htmlText) {
          var match = htmlText.match(/data-updated="([^"]+)"/);
          var remoteStamp = match ? match[1] : "";
          if (remoteStamp && currentStampIso && new Date(remoteStamp).getTime() > new Date(currentStampIso).getTime()) {
            checkUpdatesBtn.disabled = false;
            checkUpdatesBtn.dataset.reloadReady = "true";
            checkUpdatesBtn.textContent = "Reload for Update";
            if (updateStatusEl) updateStatusEl.textContent = "A newer version is ready.";
            announce("A newer version of SBraille is ready. Select Reload for Update.");
          } else {
            checkUpdatesBtn.disabled = false;
            checkUpdatesBtn.textContent = "Check for Updates";
            if (updateStatusEl) updateStatusEl.textContent = "You are on the latest version.";
            announce("SBraille website is up to date.");
          }
        })
        .catch(function () {
          checkUpdatesBtn.disabled = false;
          checkUpdatesBtn.textContent = "Check for Updates";
          if (updateStatusEl) updateStatusEl.textContent = "Could not check right now. Please try again.";
          announce("Could not check for updates right now.");
        });
    });
  }
})();
