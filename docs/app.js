(function () {
  "use strict";

  var APP_URL = "https://ais-pre-e4cqysxmsd7opizot36qx3-370675377750.asia-east1.run.app/";

  var INSTALL_DATA = {
    braille: {
      title: "BrailleNote Touch Plus, Braille Sense 6 & Standalone Displays",
      note: "Built-in browsers like KeyWeb hide automatic install banners — use Google Chrome or Edge for Home screen install.",
      steps: [
        "Copy the SBraille link using the button below.",
        "Open Google Chrome (BrailleNote Touch / Touch Plus, Braille Sense 6, APH Monarch) or Microsoft Edge (ElBraille 40/14, InsideOne+).",
        "Paste the link into the address bar and press Enter.",
        "Open the browser menu (More options / three dots) and choose \"Add to Home screen\" or \"Install app\".",
        "If KeyWeb or your viewer blocks Home screen icons, open SBraille and tap \"Save Offline Now\" inside the Install dialog."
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
        "Open SBraille straight from your Home screen or app drawer — ready offline."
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
        "Or download the ready-made Windows launcher shortcut (.url) below."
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
        "Launch SBraille anytime from your App Launcher, even without an internet connection."
      ],
      image: "assets/windows.jpg",
      alt: "SBraille running cleanly on a desktop workstation",
      shortcut: null
    }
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
        shortcutBtn.textContent = "Download Windows Shortcut (.url)";
        shortcutBtn.dataset.kind = "windows";
      } else if (data.shortcut === "mac") {
        shortcutBtn.hidden = false;
        shortcutBtn.textContent = "Download Mac Shortcut (.webloc)";
        shortcutBtn.dataset.kind = "mac";
      } else {
        shortcutBtn.hidden = true;
      }
    }
    if (statusEl) statusEl.textContent = "";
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

  setupTabs("#installer-tabs", function (tab) {
    var id = tab.dataset.platform || "braille";
    renderInstaller(id);
    announce("Showing install instructions for " + tab.textContent.trim());
  });

  setupTabs("#hardware-tabs", function (tab) {
    var target = tab.dataset.panel;
    ["panel-displays", "panel-embossers", "panel-notetakers"].forEach(function (pid) {
      var el = document.getElementById(pid);
      if (el) el.hidden = pid !== target;
    });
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

  var copyBtn = document.getElementById("copy-app-link-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var statusEl = document.getElementById("installer-status");
      var done = function () {
        if (statusEl) statusEl.textContent = "SBraille link copied. Open Chrome or Edge and paste to install.";
        announce("SBraille link copied to clipboard.");
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(APP_URL).then(done).catch(function () {
          if (statusEl) statusEl.textContent = "Open in Chrome: " + APP_URL;
        });
      } else {
        var ta = document.createElement("textarea");
        ta.value = APP_URL;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          done();
        } catch (err) {
          if (statusEl) statusEl.textContent = "Open in Chrome: " + APP_URL;
        }
        document.body.removeChild(ta);
      }
    });
  }

  var shortcutBtn = document.getElementById("download-shortcut-btn");
  if (shortcutBtn) {
    shortcutBtn.addEventListener("click", function () {
      var statusEl = document.getElementById("installer-status");
      if (shortcutBtn.dataset.kind === "mac") {
        var webloc =
          '<?xml version="1.0" encoding="UTF-8"?>\n' +
          '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
          "<plist version=\"1.0\"><dict><key>URL</key><string>" +
          APP_URL +
          "</string></dict></plist>\n";
        downloadFile(webloc, "SBraille_Mac_Launcher.webloc", "application/xml");
        if (statusEl) statusEl.textContent = "Downloaded SBraille_Mac_Launcher.webloc.";
        announce("Downloaded Mac launcher shortcut.");
      } else {
        var urlFile = "[InternetShortcut]\r\nURL=" + APP_URL + "\r\nIconIndex=0\r\n";
        downloadFile(urlFile, "SBraille_Windows_Launcher.url", "application/internet-shortcut");
        if (statusEl) statusEl.textContent = "Downloaded SBraille_Windows_Launcher.url.";
        announce("Downloaded Windows launcher shortcut.");
      }
    });
  }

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

  // Render default tab content cleanly
  renderInstaller("braille");
})();
