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

  // 1. Direct welcome message auto-play (just like AI Studio home)
  var welcomeAudio = document.getElementById("welcome-autoplay-audio");
  var welcomePlayed = false;
  function tryPlayWelcome() {
    if (!welcomeAudio || welcomePlayed) return;
    var p = welcomeAudio.play();
    if (p && typeof p.then === "function") {
      p.then(function () {
        welcomePlayed = true;
      }).catch(function () {
        // Browser blocked unmuted autoplay — trigger on the very first user gesture
        var resumeOnce = function () {
          if (welcomePlayed) return;
          welcomeAudio.play().then(function () {
            welcomePlayed = true;
          }).catch(function () {});
          document.removeEventListener("pointerdown", resumeOnce);
          document.removeEventListener("keydown", resumeOnce);
          document.removeEventListener("touchstart", resumeOnce);
        };
        document.addEventListener("pointerdown", resumeOnce, { once: true });
        document.addEventListener("keydown", resumeOnce, { once: true });
        document.addEventListener("touchstart", resumeOnce, { once: true });
      });
    } else {
      welcomePlayed = true;
    }
  }
  tryPlayWelcome();

  // 2. Integrated Live Sign In / Sign Up Panel (talks directly to SBraille cloud backend)
  var API_BASE = APP_URL.replace(/\/$/, "");
  var AUTH_STORAGE_KEY = "sbraille_github_home_session_v1";
  var challengeToken = "";
  var pendingVerifyIdentifier = "";

  var authFormsView = document.getElementById("auth-forms-view");
  var authSignedInView = document.getElementById("auth-signed-in-view");
  var authWelcomeUser = document.getElementById("auth-welcome-user");
  var authUserMeta = document.getElementById("auth-user-meta");
  var authFeedback = document.getElementById("auth-feedback");
  var signInForm = document.getElementById("panel-signin");
  var signUpForm = document.getElementById("panel-signup");
  var verifyForm = document.getElementById("panel-verify");

  function setAuthMessage(msg, kind) {
    if (!authFeedback) return;
    authFeedback.textContent = msg;
    authFeedback.className = "auth-status" + (kind === "ok" ? " auth-status-ok" : kind === "err" ? " auth-status-err" : "");
    if (msg) announce(msg);
  }

  function showSignedIn(user, token) {
    if (authFormsView) authFormsView.hidden = true;
    if (authSignedInView) authSignedInView.hidden = false;
    if (authWelcomeUser) {
      authWelcomeUser.textContent = "Welcome back, " + (user.fullName || user.username || user.email) + "!";
    }
    if (authUserMeta) {
      authUserMeta.textContent =
        "@" + (user.username || "user") + " · " + (user.email || "") + (user.licensePlan ? " · " + user.licensePlan : " · Personal Account");
    }
    var autoCheck = document.getElementById("signin-auto");
    try {
      if (!autoCheck || autoCheck.checked) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: user, userToken: token }));
      }
    } catch (e) {}
  }

  function showVerifyStep(identifier, codePreview, detailMsg) {
    pendingVerifyIdentifier = identifier;
    if (signInForm) signInForm.hidden = true;
    if (signUpForm) signUpForm.hidden = true;
    if (verifyForm) verifyForm.hidden = false;
    var intro = document.getElementById("verify-intro");
    if (intro && detailMsg) intro.textContent = detailMsg;
    var previewEl = document.getElementById("verify-code-preview");
    var codeInput = document.getElementById("verify-code-input");
    if (previewEl) {
      if (codePreview) {
        previewEl.hidden = false;
        previewEl.textContent = "Confirmation Code: " + codePreview;
        if (codeInput) codeInput.value = String(codePreview);
      } else {
        previewEl.hidden = true;
      }
    }
    if (codeInput) codeInput.focus();
  }

  function loadMathChallenge() {
    var label = document.getElementById("signup-captcha-label");
    if (!label) return;
    label.textContent = "Math Challenge: loading…";
    fetch(API_BASE + "/api/user/math-challenge", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.challengeToken && data.questionText) {
          challengeToken = data.challengeToken;
          label.textContent = "Math Challenge: " + data.questionText;
        } else {
          label.textContent = "Math Challenge (open SBraille app if unavailable)";
        }
      })
      .catch(function () {
        label.textContent = "Math Challenge unavailable offline — open SBraille app to sign up.";
      });
  }

  // Restore saved session if present
  try {
    var savedAuthRaw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (savedAuthRaw) {
      var parsedAuth = JSON.parse(savedAuthRaw);
      if (parsedAuth && parsedAuth.user && parsedAuth.userToken) {
        showSignedIn(parsedAuth.user, parsedAuth.userToken);
      }
    }
  } catch (e) {}

  setupTabs("#auth-tabs", function (tab) {
    var mode = tab.dataset.auth;
    setAuthMessage("", "");
    if (verifyForm) verifyForm.hidden = true;
    if (signInForm) signInForm.hidden = mode !== "signin";
    if (signUpForm) signUpForm.hidden = mode !== "signup";
    if (mode === "signup" && !challengeToken) {
      loadMathChallenge();
    }
    announce("Switched to " + tab.textContent.trim());
  });

  var refreshCaptchaBtn = document.getElementById("refresh-captcha-btn");
  if (refreshCaptchaBtn) refreshCaptchaBtn.addEventListener("click", loadMathChallenge);

  var checkUsernameBtn = document.getElementById("check-username-btn");
  if (checkUsernameBtn) {
    checkUsernameBtn.addEventListener("click", function () {
      var input = document.getElementById("signup-username");
      var msgEl = document.getElementById("username-check-msg");
      if (!input || !msgEl) return;
      var val = input.value.trim();
      if (!val) {
        msgEl.textContent = "Type a username first.";
        return;
      }
      msgEl.textContent = "Checking…";
      fetch(API_BASE + "/api/user/check-username?username=" + encodeURIComponent(val))
        .then(function (r) { return r.json(); })
        .then(function (data) {
          msgEl.textContent = data.message || (data.available ? "Available!" : "Already taken.");
          announce(msgEl.textContent);
        })
        .catch(function () {
          msgEl.textContent = "Could not check right now.";
        });
    });
  }

  if (signInForm) {
    signInForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var idVal = (document.getElementById("signin-identifier").value || "").trim();
      var pwVal = document.getElementById("signin-password").value || "";
      if (!idVal || !pwVal) {
        setAuthMessage("Please enter both your username (or email) and password.", "err");
        return;
      }
      var btn = document.getElementById("signin-submit-btn");
      if (btn) { btn.disabled = true; btn.textContent = "Signing in…"; }
      setAuthMessage("", "");
      fetch(API_BASE + "/api/user/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernameOrEmail: idVal, password: pwVal })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (btn) { btn.disabled = false; btn.textContent = "Sign In"; }
          if (res.data && res.data.requiresEmailConfirmation) {
            showVerifyStep(res.data.email || res.data.username || idVal, res.data.verificationCodePreview, res.data.error);
            setAuthMessage(res.data.error || "Please confirm your email with the 6-digit code.", "err");
            return;
          }
          if (!res.ok || !res.data.ok) {
            setAuthMessage((res.data && res.data.error) || "Sign in failed. Please check your details.", "err");
            return;
          }
          showSignedIn(res.data.user, res.data.userToken);
          setAuthMessage("Signed in successfully.", "ok");
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = "Sign In"; }
          setAuthMessage("Could not reach SBraille server right now. Use Open SBraille Web App to sign in directly.", "err");
        });
    });
  }

  if (signUpForm) {
    signUpForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var payload = {
        fullName: (document.getElementById("signup-name").value || "").trim(),
        username: (document.getElementById("signup-username").value || "").trim(),
        email: (document.getElementById("signup-email").value || "").trim(),
        countryCode: document.getElementById("signup-country-code").value || "+92",
        whatsappNumber: (document.getElementById("signup-whatsapp").value || "").trim(),
        password: document.getElementById("signup-password").value || "",
        confirmPassword: document.getElementById("signup-confirm").value || "",
        messageForShahid: (document.getElementById("signup-message").value || "").trim(),
        challengeToken: challengeToken,
        challengeAnswer: (document.getElementById("signup-captcha-answer").value || "").trim()
      };
      var btn = document.getElementById("signup-submit-btn");
      if (btn) { btn.disabled = true; btn.textContent = "Creating account…"; }
      setAuthMessage("", "");
      fetch(API_BASE + "/api/user/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (btn) { btn.disabled = false; btn.textContent = "Create Free Account"; }
          if (res.data && res.data.newChallenge && res.data.newChallenge.challengeToken) {
            challengeToken = res.data.newChallenge.challengeToken;
            var label = document.getElementById("signup-captcha-label");
            if (label) label.textContent = "Math Challenge: " + res.data.newChallenge.questionText;
          }
          if (!res.ok || !res.data.ok) {
            setAuthMessage((res.data && res.data.error) || "Please check all required fields.", "err");
            return;
          }
          showVerifyStep(
            res.data.email || payload.email,
            res.data.verificationCodePreview,
            "Enter the 6-digit code sent to " + (res.data.email || payload.email) + " to activate your free account."
          );
          setAuthMessage("Account created! Please confirm your 6-digit code.", "ok");
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = "Create Free Account"; }
          setAuthMessage("Could not reach SBraille server right now. Use Open SBraille Web App to sign up directly.", "err");
        });
    });
  }

  if (verifyForm) {
    verifyForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var code = (document.getElementById("verify-code-input").value || "").trim();
      var btn = document.getElementById("verify-submit-btn");
      if (btn) { btn.disabled = true; btn.textContent = "Confirming…"; }
      fetch(API_BASE + "/api/user/confirm-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrUsername: pendingVerifyIdentifier, verificationCode: code })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (btn) { btn.disabled = false; btn.textContent = "Confirm & Activate"; }
          if (!res.ok || !res.data.ok) {
            setAuthMessage((res.data && res.data.error) || "Invalid confirmation code.", "err");
            return;
          }
          showSignedIn(res.data.user, res.data.userToken);
          setAuthMessage("Email confirmed! Your SBraille account is active.", "ok");
        })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = "Confirm & Activate"; }
          setAuthMessage("Could not confirm right now. Please try again.", "err");
        });
    });
  }

  var resendBtn = document.getElementById("verify-resend-btn");
  if (resendBtn) {
    resendBtn.addEventListener("click", function () {
      if (!pendingVerifyIdentifier) return;
      resendBtn.disabled = true;
      fetch(API_BASE + "/api/user/resend-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrUsername: pendingVerifyIdentifier })
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          resendBtn.disabled = false;
          if (data.verificationCodePreview) {
            showVerifyStep(pendingVerifyIdentifier, data.verificationCodePreview, "New confirmation code ready.");
          }
          setAuthMessage(data.message || "Confirmation code resent.", "ok");
        })
        .catch(function () {
          resendBtn.disabled = false;
          setAuthMessage("Could not resend code right now.", "err");
        });
    });
  }

  var signOutBtn = document.getElementById("auth-signout-btn");
  if (signOutBtn) {
    signOutBtn.addEventListener("click", function () {
      try { window.localStorage.removeItem(AUTH_STORAGE_KEY); } catch (e) {}
      if (authSignedInView) authSignedInView.hidden = true;
      if (authFormsView) authFormsView.hidden = false;
      if (signInForm) signInForm.hidden = false;
      if (signUpForm) signUpForm.hidden = true;
      if (verifyForm) verifyForm.hidden = true;
      setAuthMessage("You have been signed out.", "ok");
    });
  }
})();
