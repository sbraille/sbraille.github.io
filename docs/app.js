(function () {
  "use strict";

  var APP_URL = "https://sbraille-1.ai.studio/";
  var SITE_URL = "https://sbraille.github.io/";
  var WHATSAPP_NUMBER = "923005155202";
  var SUPPORT_EMAIL = "rjssz@live.com";
  var ONE_DAY_MS = 24 * 60 * 60 * 1000;

  var INSTALL_DATA = {
    braille: {
      title: "BrailleNote Touch Plus, Braille Sense 6 & Standalone Displays",
      note: "Built-in browsers like KeyWeb hide automatic install banners — use the Android APK or Google Chrome for full offline use.",
      steps: [
        "Download the latest Android APK (.apk) from the Direct Downloads section above, or copy the web link below.",
        "To install the APK on BrailleNote Touch Plus or Braille Sense 6, open the downloaded file and allow \"Install unknown apps\" once.",
        "For browser install, open Google Chrome (BrailleNote / Braille Sense / APH Monarch) or Microsoft Edge (ElBraille / InsideOne+), paste the link, and select \"Install app\" or \"Add to Home screen\".",
        "If KeyWeb blocks Home screen icons, download the Universal Launcher (.html) below."
      ],
      image: "assets/android.jpg",
      alt: "SBraille running on a mobile Braille device with high-contrast tactile controls",
      shortcut: null
    },
    android: {
      title: "Android Phones & Tablets (TalkBack 8–17)",
      note: "Recommended: install the standalone Android APK for full offline tables, welcome audio, and home-screen shortcut.",
      steps: [
        "Double-tap \"Download Android (.apk)\" in the Direct Downloads section above.",
        "Open your finished download from Notifications or the Files app.",
        "If Android prompts about unknown apps, choose Settings, switch \"Allow from this source\" On, go back, and double-tap Install.",
        "Open SBraille from your app drawer. Every editor, menu, and dialog works natively with TalkBack and Braille Screen Input."
      ],
      image: "assets/android.jpg",
      alt: "SBraille displayed on an Android phone with TalkBack accessibility",
      shortcut: null
    },
    ios: {
      title: "iPhone & iPad (Safari + VoiceOver)",
      note: "Full VoiceOver and Braille Screen Input (BSI) support — free official offline install through Safari.",
      steps: [
        "Open sbraille.github.io or the SBraille Web App in Apple Safari.",
        "Double-tap the Share button in the Safari toolbar.",
        "Swipe down and double-tap \"Add to Home Screen\".",
        "Double-tap \"Add\" in the top-right corner to launch SBraille full-screen offline."
      ],
      image: "assets/apple.jpg",
      alt: "SBraille open on iPhone and iPad with VoiceOver support",
      shortcut: null
    },
    windows: {
      title: "Windows 10 & 11 (NVDA, JAWS, Narrator & ElBraille)",
      note: "Recommended: install the Windows Setup (.exe) for an accessible setup wizard plus Desktop and Start Menu shortcuts.",
      steps: [
        "Download the latest Windows Setup (.exe) or Portable (.exe) build above.",
        "Run the installer — every wizard screen is keyboard and screen-reader accessible with NVDA, JAWS, and Narrator.",
        "If Windows SmartScreen shows an unsigned-app warning once, select \"More info\", then \"Run anyway\".",
        "Launch SBraille from your Desktop or Start Menu shortcut. Chromium accessibility is forced on automatically."
      ],
      image: "assets/windows.jpg",
      alt: "SBraille running on Windows desktop with Perkins keyboard support",
      shortcut: "windows"
    },
    macos: {
      title: "macOS (Safari 17+, Chrome & Edge)",
      note: "Adds SBraille directly to your Mac Dock with VoiceOver support.",
      steps: [
        "In Safari (macOS Sonoma or newer): click File, then \"Add to Dock…\" in the top menu bar.",
        "In Chrome or Edge: choose menu, then Apps, then \"Install SBraille\".",
        "Or download the macOS launcher shortcut (.webloc) below for your Desktop."
      ],
      image: "assets/apple.jpg",
      alt: "SBraille running on macOS with high-contrast layout",
      shortcut: "mac"
    },
    chromeos: {
      title: "Linux & Chromebook (Orca & ChromeVox)",
      note: "Standalone Linux .AppImage and .deb packages are ready in Direct Downloads above, plus browser install for ChromeOS.",
      steps: [
        "On Ubuntu/Debian Linux, download and install the latest Linux .deb package for an automatic Applications menu shortcut.",
        "On any Linux distribution, download the latest Linux .AppImage, make it executable, and run it.",
        "On Chromebook, open SBraille in Chrome and choose \"Install SBraille\" from the address bar or menu."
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

  // Mobile Navigation Drawer (Accessible Keyboard + Screen Reader)
  var menuBtn = document.getElementById("mobile-menu-btn");
  var mobileNav = document.getElementById("mobile-nav");
  if (menuBtn && mobileNav) {
    var setMobileOpen = function (open) {
      mobileNav.hidden = !open;
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.textContent = open ? "Close Menu" : "Menu";
      if (open) {
        var firstLink = mobileNav.querySelector("a");
        if (firstLink) firstLink.focus();
      }
    };
    menuBtn.addEventListener("click", function () {
      setMobileOpen(mobileNav.hidden);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mobileNav.hidden) {
        setMobileOpen(false);
        menuBtn.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!mobileNav.hidden && !mobileNav.contains(e.target) && !menuBtn.contains(e.target)) {
        setMobileOpen(false);
      }
    });
  }

  // Generic Accessible Tabs Helper (Arrow keys, Home/End, ARIA selected)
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

  // Keep only one audio or video element playing at once for screen-reader clarity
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

  // Downloads Page: Platform Detection & Setup Hub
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
    return { id: "windows", label: "Windows" };
  }

  function renderInstaller(platformId) {
    var data = INSTALL_DATA[platformId] || INSTALL_DATA.windows;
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

  if (document.getElementById("installer-tabs")) {
    setupTabs("#installer-tabs", function (tab) {
      var id = tab.dataset.platform || "windows";
      renderInstaller(id);
      announce("Showing install instructions for " + tab.textContent.trim());
    });
    var detected = detectVisitorPlatform();
    var detectedLine = document.getElementById("detected-device-line");
    if (detectedLine) {
      detectedLine.textContent = "Detected device: " + detected.label + " — matching steps selected below.";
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
  }

  // Installer utility buttons
  var copyBtn = document.getElementById("copy-app-link-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      copyText(APP_URL, "SBraille link copied. Open Chrome or Edge and paste to install.", "Open in Chrome: " + APP_URL);
    });
  }

  var copyBookmarkBtn = document.getElementById("copy-bookmark-btn");
  if (copyBookmarkBtn) {
    copyBookmarkBtn.addEventListener("click", function () {
      var bm = "SBraille — Every dot, on every device, every where. | " + APP_URL;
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
        "<main><h1>Opening SBraille…</h1><p>Every dot, on every device, every where. If SBraille does not open automatically, select a button below.</p>" +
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
          "<plist version=\"1.0\"><dict><key>URL</key><string>" + APP_URL + "</string></dict></plist>\n";
        downloadFile(webloc, "SBraille_Mac_Launcher.webloc", "application/xml");
        if (statusEl) statusEl.textContent = "Downloaded SBraille_Mac_Launcher.webloc.";
        announce("Downloaded Mac launcher shortcut.");
      } else if (shortcutBtn.dataset.kind === "linux") {
        var desktop =
          "[Desktop Entry]\nVersion=1.0\nType=Application\nName=SBraille\n" +
          "GenericName=Braille Transcriber\nComment=Every dot, on every device, every where.\n" +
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

  // Plans Page Tabs & Calculator
  setupTabs("#pricing-tabs", function (tab) {
    var target = tab.dataset.pricing;
    ["panel-annual", "panel-payg"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el) el.hidden = pid !== target;
    });
    announce("Showing " + tab.textContent.trim());
  });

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

  // Hardware Directory Tabs & Live Search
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

  setupTabs("#hardware-tabs", function (tab) {
    var target = tab.dataset.panel;
    ["panel-displays", "panel-embossers", "panel-notetakers"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el) el.hidden = pid !== target;
    });
    filterHardwareTables();
    announce("Showing " + tab.textContent.trim());
  });

  var searchInput = document.getElementById("hardware-search");
  if (searchInput) {
    searchInput.addEventListener("input", filterHardwareTables);
  }

  // Features Page Release Notes Filter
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

  // Contact Page Validated Form (builds real Email or WhatsApp message)
  var contactForm = document.getElementById("contact-form");
  if (contactForm) {
    var contactStatus = document.getElementById("contact-form-status");
    var setContactStatus = function (msg, isError) {
      if (!contactStatus) return;
      contactStatus.textContent = msg;
      contactStatus.className = "auth-status " + (isError ? "auth-status-err" : "auth-status-ok");
      announce(msg);
    };

    var buildContactMessage = function () {
      var name = (document.getElementById("contact-name").value || "").trim();
      var email = (document.getElementById("contact-email").value || "").trim();
      var topic = (document.getElementById("contact-topic").value || "General Support").trim();
      var msg = (document.getElementById("contact-message").value || "").trim();

      if (!name || !email || !msg) {
        setContactStatus("Please fill in your name, email address, and message.", true);
        return null;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setContactStatus("Please enter a valid email address.", true);
        return null;
      }
      return { name: name, email: email, topic: topic, msg: msg };
    };

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = buildContactMessage();
      if (!data) return;
      var subject = "SBraille " + data.topic + " — " + data.name;
      var body = "Name: " + data.name + "\nEmail: " + data.email + "\nTopic: " + data.topic + "\n\n" + data.msg;
      window.location.href =
        "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      setContactStatus("Opening your email app with your message addressed to " + SUPPORT_EMAIL + ".", false);
    });

    var contactWaBtn = document.getElementById("contact-whatsapp-btn");
    if (contactWaBtn) {
      contactWaBtn.addEventListener("click", function () {
        var data = buildContactMessage();
        if (!data) return;
        var text =
          "Assalam-o-Alaikum, I am " + data.name + " (" + data.email + ").\nTopic: " + data.topic + "\n\n" + data.msg;
        var waUrl = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
        var a = document.createElement("a");
        a.href = waUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setContactStatus("Opening WhatsApp with your message ready to send to +92 300 5155202.", false);
      });
    }
  }

  // Theme Toggle (Shared across every page)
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

  // Two-line copyright year, last-updated time/date, and Check for Updates (Every page)
  var yearEl = document.getElementById("footer-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  function formatFooterPKT(dateInput) {
    var d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (isNaN(d.getTime())) return "23 Dec 2026, 09:05 PM PKT";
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

  // Home Page: Rotating 5-Voice Natural Studio Welcome Audio (matches AI Studio welcome rules)
  var WELCOME_VOICES = [
    { id: "kore", label: "Kore (Warm Female)", src: "assets/audio/welcome-kore.wav" },
    { id: "puck", label: "Puck (Friendly Male)", src: "assets/audio/welcome-puck.wav" },
    { id: "zephyr", label: "Zephyr (Bright Female)", src: "assets/audio/welcome-zephyr.wav" },
    { id: "charon", label: "Charon (Deep Male)", src: "assets/audio/welcome-charon.wav" },
    { id: "fenrir", label: "Fenrir (Expressive Male)", src: "assets/audio/welcome-fenrir.wav" }
  ];
  var WELCOME_VOICE_IDX_KEY = "sbraille_welcome_voice_idx";
  var WELCOME_AUTO_KEY = "sbraille_welcome_speech_enabled";

  var welcomePlayBtn = document.getElementById("welcome-voice-play-btn");
  var welcomeAutoBtn = document.getElementById("welcome-voice-auto-btn");
  var welcomeStatusEl = document.getElementById("welcome-voice-status");
  var welcomeFallbackAudio = document.getElementById("welcome-autoplay-audio");

  if (welcomePlayBtn || welcomeFallbackAudio) {
    var activeWelcomeAudio = null;
    var isWelcomePlaying = false;
    var gestureListenersAttached = false;
    var hasAutoAttempted = false;

    var getVoiceIdx = function () {
      try {
        var raw = parseInt(window.localStorage.getItem(WELCOME_VOICE_IDX_KEY) || "0", 10);
        if (isFinite(raw) && raw >= 0) return raw % WELCOME_VOICES.length;
      } catch (e) {}
      return 0;
    };

    var setVoiceIdx = function (next) {
      try {
        window.localStorage.setItem(WELCOME_VOICE_IDX_KEY, String(next % WELCOME_VOICES.length));
      } catch (e) {}
    };

    var isAutoWelcomeEnabled = function () {
      try {
        return window.localStorage.getItem(WELCOME_AUTO_KEY) !== "false";
      } catch (e) {
        return true;
      }
    };

    var setAutoWelcomeEnabled = function (enabled) {
      try {
        window.localStorage.setItem(WELCOME_AUTO_KEY, enabled ? "true" : "false");
      } catch (e) {}
    };

    var updateWelcomeUi = function (statusMsg) {
      if (welcomePlayBtn) {
        welcomePlayBtn.setAttribute("aria-pressed", isWelcomePlaying ? "true" : "false");
        welcomePlayBtn.textContent = isWelcomePlaying ? "Stop Welcome Voice" : "Play Welcome Voice";
      }
      if (welcomeAutoBtn) {
        var enabled = isAutoWelcomeEnabled();
        welcomeAutoBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
        welcomeAutoBtn.textContent = enabled ? "Auto-Voice: ON" : "Auto-Voice: OFF";
        welcomeAutoBtn.setAttribute("aria-label", "Automatic launch welcome voice: " + (enabled ? "ON" : "OFF"));
      }
      if (welcomeStatusEl && typeof statusMsg === "string") {
        welcomeStatusEl.textContent = statusMsg;
      }
    };

    var stopWelcomeVoice = function (statusMsg) {
      if (activeWelcomeAudio) {
        try {
          activeWelcomeAudio.pause();
          activeWelcomeAudio.currentTime = 0;
        } catch (e) {}
        activeWelcomeAudio = null;
      }
      if (welcomeFallbackAudio && !welcomeFallbackAudio.paused) {
        try {
          welcomeFallbackAudio.pause();
          welcomeFallbackAudio.currentTime = 0;
        } catch (e) {}
      }
      isWelcomePlaying = false;
      updateWelcomeUi(statusMsg);
    };

    var removeGestureListeners = function () {
      if (!gestureListenersAttached) return;
      gestureListenersAttached = false;
      document.removeEventListener("pointerdown", onFirstGesture);
      document.removeEventListener("keydown", onFirstGesture);
      document.removeEventListener("touchstart", onFirstGesture);
    };

    var playNextWelcomeVoice = function (isUserTriggered) {
      // Pause any other audio/video so voices never overlap
      mediaEls.forEach(function (other) {
        if (!other.paused) {
          try { other.pause(); } catch (e) {}
        }
      });

      stopWelcomeVoice();

      var idx = getVoiceIdx();
      var voice = WELCOME_VOICES[idx];
      var audio = welcomeFallbackAudio || new Audio();
      if (audio.getAttribute("src") !== voice.src) {
        audio.src = voice.src;
      }
      audio.volume = 1.0;
      activeWelcomeAudio = audio;

      audio.onended = function () {
        isWelcomePlaying = false;
        activeWelcomeAudio = null;
        var nextVoice = WELCOME_VOICES[getVoiceIdx()];
        updateWelcomeUi("Finished " + voice.label + ". Next visit plays " + nextVoice.label + ".");
      };
      audio.onerror = function () {
        isWelcomePlaying = false;
        activeWelcomeAudio = null;
        updateWelcomeUi("Welcome audio could not load. Please check your connection or try again.");
      };

      var playPromise;
      try {
        playPromise = audio.play();
      } catch (e) {
        playPromise = null;
      }

      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(function () {
            isWelcomePlaying = true;
            removeGestureListeners();
            // Advance rotating slot ONLY once playback truly starts (exact AI Studio rule)
            setVoiceIdx((idx + 1) % WELCOME_VOICES.length);
            updateWelcomeUi("Playing welcome voice: " + voice.label + " (" + (idx + 1) + " of 5).");
            if (isUserTriggered) announce("Playing SBraille welcome voice " + voice.label + ".");
          })
          .catch(function () {
            isWelcomePlaying = false;
            activeWelcomeAudio = null;
            // Keep same voice slot queued for first interaction
            setVoiceIdx(idx);
            if (!isUserTriggered && isAutoWelcomeEnabled()) {
              updateWelcomeUi("Press Play Welcome Voice (or tap anywhere) to hear " + voice.label + ".");
              if (!gestureListenersAttached) {
                gestureListenersAttached = true;
                document.addEventListener("pointerdown", onFirstGesture);
                document.addEventListener("keydown", onFirstGesture);
                document.addEventListener("touchstart", onFirstGesture);
              }
            } else {
              updateWelcomeUi("Tap Play Welcome Voice to hear " + voice.label + ".");
            }
          });
      }
    };

    var onFirstGesture = function (e) {
      if (!isAutoWelcomeEnabled()) {
        removeGestureListeners();
        return;
      }
      var target = e && e.target;
      if (target && target.closest) {
        // Don't hijack clicks on Play/Auto-Voice buttons or media players
        if (
          target.closest("#welcome-voice-play-btn") ||
          target.closest("#welcome-voice-auto-btn") ||
          target.closest("video") ||
          target.closest("audio")
        ) {
          removeGestureListeners();
          return;
        }
      }
      removeGestureListeners();
      playNextWelcomeVoice(false);
    };

    // Pause welcome voice whenever any <video> or other <audio> begins playing
    mediaEls.forEach(function (el) {
      if (el !== welcomeFallbackAudio) {
        el.addEventListener("play", function () {
          if (isWelcomePlaying) stopWelcomeVoice("Paused welcome voice while media is playing.");
        });
      }
    });

    if (welcomePlayBtn) {
      welcomePlayBtn.addEventListener("click", function () {
        removeGestureListeners();
        if (isWelcomePlaying) {
          stopWelcomeVoice("Welcome voice stopped.");
          announce("Welcome voice stopped.");
        } else {
          playNextWelcomeVoice(true);
        }
      });
    }

    if (welcomeAutoBtn) {
      welcomeAutoBtn.addEventListener("click", function () {
        var next = !isAutoWelcomeEnabled();
        setAutoWelcomeEnabled(next);
        if (!next) {
          removeGestureListeners();
          updateWelcomeUi("Automatic welcome voice turned OFF. You can still tap Play Welcome Voice anytime.");
          announce("Automatic welcome voice turned off.");
        } else {
          updateWelcomeUi("Automatic welcome voice turned ON. Next voice: " + WELCOME_VOICES[getVoiceIdx()].label + ".");
          announce("Automatic welcome voice turned on.");
        }
      });
    }

    // Preload the active rotating WAV so gesture unlock plays instantly
    var initialVoice = WELCOME_VOICES[getVoiceIdx()];
    if (welcomeFallbackAudio) {
      welcomeFallbackAudio.preload = "auto";
      welcomeFallbackAudio.src = initialVoice.src;
    }

    updateWelcomeUi("Ready: " + initialVoice.label + " (" + (getVoiceIdx() + 1) + " of 5 rotating voices).");

    if (!hasAutoAttempted && isAutoWelcomeEnabled()) {
      hasAutoAttempted = true;
      playNextWelcomeVoice(false);
    }
  }

  // Home Page Sign In / Create Account / Email Link is now handled by docs/firebase-auth.js
  // (shared permanent Firebase Auth & Firestore account synced with sbraille.ai.studio and native apps).

  // Automatic Latest Build Date, Time & File Size Updater for Downloads Page
  function initLatestBuildInfo() {
    var stampEl = document.getElementById("latest-build-stamp");
    var footerStampEl = document.getElementById("footer-last-updated");
    if (!stampEl && !footerStampEl) return;

    function formatPktTimestamp(iso) {
      try {
        var d = new Date(iso);
        if (isNaN(d.getTime())) return null;
        return d.toLocaleString("en-GB", {
          timeZone: "Asia/Karachi",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true
        }) + " PKT";
      } catch (e) {
        return null;
      }
    }

    function formatBytesMb(bytes) {
      var n = Number(bytes);
      if (!isFinite(n) || n <= 0) return "";
      return (n / (1024 * 1024)).toFixed(1) + " MB";
    }

    function applyBuildTimestamp(iso, displayText, tag) {
      var label = displayText || formatPktTimestamp(iso);
      if (!label) return;
      if (stampEl) {
        var prevIso = stampEl.getAttribute("data-built-at") || "";
        if (!prevIso || !iso || new Date(iso).getTime() >= new Date(prevIso).getTime()) {
          if (iso) stampEl.setAttribute("data-built-at", iso);
          stampEl.textContent = "Latest installer build" + (tag ? " (" + tag + ")" : "") + ": " + label;
        }
      }
      if (footerStampEl) {
        var fPrev = footerStampEl.getAttribute("data-updated") || "";
        if (!fPrev || !iso || new Date(iso).getTime() >= new Date(fPrev).getTime()) {
          if (iso) footerStampEl.setAttribute("data-updated", iso);
          footerStampEl.textContent = label;
        }
      }
    }

    function findAssetByPattern(assetsMap, pattern) {
      if (!assetsMap) return null;
      var keys = Object.keys(assetsMap);
      for (var i = 0; i < keys.length; i++) {
        if (pattern.test(keys[i])) return assetsMap[keys[i]];
      }
      return null;
    }

    function applyAssetMeta(assetsMap) {
      if (!assetsMap) return;
      var winNsis = findAssetByPattern(assetsMap, /^SBraille-nsis-[\d.]+-Windows\.exe$/i);
      var winPort = findAssetByPattern(assetsMap, /^SBraille-portable-[\d.]+-Windows\.exe$/i);
      var android = findAssetByPattern(assetsMap, /^SBraille-[\d.]+-Android\.apk$/i);
      var linDeb = findAssetByPattern(assetsMap, /^SBraille-[\d.]+-Linux\.deb$/i);
      var linApp = findAssetByPattern(assetsMap, /^SBraille-[\d.]+-Linux\.AppImage$/i);
      var macDmg = findAssetByPattern(assetsMap, /^SBraille-[\d.]+-macOS\.dmg$/i);

      var winEl = document.getElementById("asset-meta-windows");
      if (winEl && (winNsis || winPort)) {
        var winParts = [];
        if (winNsis && winNsis.size) winParts.push("Setup: " + winNsis.size);
        if (winPort && winPort.size) winParts.push("Portable: " + winPort.size);
        var winTime = (winNsis && winNsis.updatedAt) || (winPort && winPort.updatedAt);
        if (winTime) winParts.push("Updated " + formatPktTimestamp(winTime));
        winEl.textContent = winParts.join(" · ");
      }

      var andEl = document.getElementById("asset-meta-android");
      if (andEl && android) {
        var andParts = [];
        if (android.size) andParts.push("Size: " + android.size);
        if (android.updatedAt) andParts.push("Updated " + formatPktTimestamp(android.updatedAt));
        andEl.textContent = andParts.join(" · ");
      }

      var linEl = document.getElementById("asset-meta-linux");
      if (linEl && (linDeb || linApp)) {
        var linParts = [];
        if (linDeb && linDeb.size) linParts.push(".deb: " + linDeb.size);
        if (linApp && linApp.size) linParts.push(".AppImage: " + linApp.size);
        var linTime = (linDeb && linDeb.updatedAt) || (linApp && linApp.updatedAt);
        if (linTime) linParts.push("Updated " + formatPktTimestamp(linTime));
        linEl.textContent = linParts.join(" · ");
      }

      var macEl = document.getElementById("asset-meta-macos");
      if (macEl && macDmg) {
        var macParts = [];
        if (macDmg.size) macParts.push(".dmg: " + macDmg.size);
        if (macDmg.updatedAt) macParts.push("Updated " + formatPktTimestamp(macDmg.updatedAt));
        macEl.textContent = macParts.join(" · ");
      }
    }

    // 1. Fast static build metadata updated automatically by GitHub Actions after each build
    fetch("build-info.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (info) {
        if (!info) return;
        applyBuildTimestamp(info.builtAtIso, info.builtAtDisplayPkt, info.tag);
        if (info.assets) applyAssetMeta(info.assets);
      })
      .catch(function () {});

    // 2. Live GitHub Releases API check across recent releases so each platform always picks its newest uploaded asset
    if (stampEl) {
      fetch("https://api.github.com/repos/sbraille/sbraille.github.io/releases?per_page=10", {
        cache: "no-store",
        headers: { Accept: "application/vnd.github+json" }
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (releases) {
          if (!Array.isArray(releases) || releases.length === 0) return;
          var patterns = [
            /^SBraille-nsis-[\d.]+-Windows\.exe$/i,
            /^SBraille-portable-[\d.]+-Windows\.exe$/i,
            /^SBraille-[\d.]+-Android\.apk$/i,
            /^SBraille-[\d.]+-Linux\.deb$/i,
            /^SBraille-[\d.]+-Linux\.AppImage$/i,
            /^SBraille-[\d.]+-macOS\.dmg$/i
          ];
          var latestIso = "";
          var latestTag = "";
          var map = {};
          var filled = {};
          releases.forEach(function (rel) {
            if (!rel || rel.draft || !Array.isArray(rel.assets) || rel.assets.length === 0) return;
            if (!latestTag) {
              latestTag = rel.tag_name || "";
              latestIso = rel.published_at || "";
            }
            rel.assets.forEach(function (a) {
              if (!a || !a.name) return;
              var u = a.updated_at || a.created_at || "";
              if (u && (!latestIso || new Date(u).getTime() > new Date(latestIso).getTime())) {
                latestIso = u;
              }
              for (var p = 0; p < patterns.length; p++) {
                if (patterns[p].test(a.name) && !filled[p]) {
                  filled[p] = true;
                  map[a.name] = {
                    size: formatBytesMb(a.size),
                    updatedAt: u
                  };
                }
              }
            });
          });
          if (latestTag || latestIso) applyBuildTimestamp(latestIso, null, latestTag);
          applyAssetMeta(map);
        })
        .catch(function () {});
    }
  }

  initLatestBuildInfo();
})();
