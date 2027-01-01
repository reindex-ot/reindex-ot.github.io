(function () {
  "use strict";
  var root = document.documentElement;
  var colorNames = {
    purple: "Purple", teal: "Teal", blue: "Blue", bordeaux: "Bordeaux",
    olive: "Olive", indigo: "Indigo", green: "Green", amber: "Amber",
    plum: "Plum", slate: "Slate", random: "Random"
  };
  var accentColors = ["purple", "teal", "blue", "bordeaux", "olive", "indigo", "green", "amber", "plum", "slate"];

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }
  function unstore(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function placeSuffix(button) {
    return button.closest(".controls-footer") ? "（フッター）" : "（ヘッダー）";
  }

  /* Theme, accent color, text size */
  var themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
  function themeMode() {
    var mode = root.getAttribute("data-theme-mode");
    return (mode === "light" || mode === "dark") ? mode : "auto";
  }
  function applyThemeMode(mode) {
    root.setAttribute("data-theme-mode", mode);
    root.setAttribute("data-theme", mode === "auto" ? (themeMedia.matches ? "dark" : "light") : mode);
  }
  function syncTheme() {
    var mode = themeMode();
    var labels = {
      auto: "表示: オート（端末の設定に従う）。ライト表示に切り替える",
      light: "表示: ライト。ダーク表示に切り替える",
      dark: "表示: ダーク。オート表示に切り替える"
    };
    all("[data-theme-button]").forEach(function (button) {
      button.removeAttribute("aria-pressed");
      button.setAttribute("aria-label", labels[mode] + placeSuffix(button));
    });
  }
  function onSystemThemeChange() {
    if (themeMode() === "auto") { applyThemeMode("auto"); syncTheme(); }
  }
  if (themeMedia.addEventListener) themeMedia.addEventListener("change", onSystemThemeChange);
  else if (themeMedia.addListener) themeMedia.addListener(onSystemThemeChange);
  function syncAccent() {
    var accent = root.getAttribute("data-accent") || "teal";
    var mode = root.getAttribute("data-accent-mode") || accent;
    var label = mode === "random" ? "Random（現在: " + colorNames[accent] + "）" : colorNames[accent];
    all("[data-color-button]").forEach(function (button) {
      button.setAttribute("aria-label", "アクセントカラー: " + label + "。色を選ぶ" + placeSuffix(button));
    });
    /* Random選択中は、ヘッダーのドットもリスト内のRandomと同じ複数色にする */
    all(".color-dot").forEach(function (dot) {
      dot.classList.toggle("swatch-random", mode === "random");
    });
    all("[data-accent-option]").forEach(function (button) {
      var option = button.getAttribute("data-accent-option");
      button.setAttribute("aria-pressed", String(option === mode));
      if (option === "random") {
        button.setAttribute("aria-label", mode === "random"
          ? "Random（現在: " + colorNames[accent] + "）。ページを移動するたびに別の色になる"
          : "Random。既存の10色からランダムに選び、ページを移動するたびに別の色になる");
      }
    });
  }
  function syncSize() {
    var large = root.getAttribute("data-size") === "large";
    all("[data-size-button]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(large));
      button.setAttribute("aria-label", (large
        ? "文字サイズ: 大きい。標準の文字に切り替える"
        : "文字サイズ: 標準。大きい文字に切り替える") + placeSuffix(button));
    });
  }
  all("[data-theme-button]").forEach(function (button) {
    button.addEventListener("click", function () {
      var order = ["auto", "light", "dark"];
      var next = order[(order.indexOf(themeMode()) + 1) % order.length];
      applyThemeMode(next);
      store("reindex-theme", next);
      syncTheme();
    });
  });
  all("[data-size-button]").forEach(function (button) {
    button.addEventListener("click", function () {
      var next = root.getAttribute("data-size") === "large" ? "standard" : "large";
      root.setAttribute("data-size", next);
      store("reindex-size", next);
      syncSize();
    });
  });
  function shuffleAccent() {
    var current = root.getAttribute("data-accent");
    var previous = null;
    try { previous = localStorage.getItem("reindex-accent-random"); } catch (e) {}
    var choices = accentColors.filter(function (color) {
      return color !== current && color !== previous;
    });
    if (!choices.length) choices = accentColors.filter(function (color) { return color !== current; });
    var accent = choices[Math.floor(Math.random() * choices.length)];
    root.setAttribute("data-accent", accent);
    root.setAttribute("data-accent-mode", "random");
    store("reindex-accent-random", accent);
    syncAccent();
  }
  /* 古いHTMLがキャッシュから表示されても、保存済みのRandom設定を読み直して
     ページを開くたびに色を変える。head側で変更済みの場合は二重に変えない。 */
  var storedAccentMode = null;
  try { storedAccentMode = localStorage.getItem("reindex-accent"); } catch (e) {}
  if (storedAccentMode === "random" && !root.hasAttribute("data-accent-shuffled")) {
    shuffleAccent();
  }
  syncTheme(); syncAccent(); syncSize();
  window.addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    var mode = null;
    try { mode = localStorage.getItem("reindex-accent"); } catch (e) {}
    if (mode === "random") shuffleAccent();
  });
  document.addEventListener("prerenderingchange", function () {
    var mode = null;
    try { mode = localStorage.getItem("reindex-accent"); } catch (e) {}
    if (mode === "random") shuffleAccent();
  });
  document.addEventListener("visibilitychange", function () {
    root.setAttribute("data-page-hidden", String(document.hidden));
  });

  /* Color menu */
  var closeDevicesMenu = function () {};
  var colorMenus = all(".color-menu");
  var colorReturnFocus = null;
  function colorMenuFor(button) {
    var id = button.getAttribute("aria-controls");
    return (id && document.getElementById(id)) || colorMenus[0] || null;
  }
  function openColorMenu() {
    return colorMenus.filter(function (menu) { return !menu.hidden; })[0] || null;
  }
  function closeColorMenu(restoreFocus) {
    if (!openColorMenu()) return;
    colorMenus.forEach(function (menu) { menu.hidden = true; });
    all("[data-color-button]").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    if (restoreFocus && colorReturnFocus) colorReturnFocus.focus();
  }
  all("[data-color-button]").forEach(function (button) {
    button.addEventListener("click", function () {
      var colorMenu = colorMenuFor(button);
      if (!colorMenu) return;
      if (!colorMenu.hidden) { closeColorMenu(true); return; }
      closeMenu(false);
      closeDevicesMenu();
      colorReturnFocus = button;
      colorMenus.forEach(function (menu) { menu.hidden = menu !== colorMenu; });
      all("[data-color-button]").forEach(function (b) {
        b.setAttribute("aria-expanded", String(b === button));
      });
      var current = colorMenu.querySelector('[aria-pressed="true"]');
      if (current) current.focus();
    });
  });
  all("[data-accent-option]").forEach(function (button) {
    button.addEventListener("click", function () {
      var option = button.getAttribute("data-accent-option");
      var accent = option;
      if (option === "random") {
        var current = root.getAttribute("data-accent");
        var choices = accentColors.filter(function (color) { return color !== current; });
        accent = choices[Math.floor(Math.random() * choices.length)];
        store("reindex-accent-random", accent);
      } else {
        unstore("reindex-accent-random");
      }
      root.setAttribute("data-accent", accent);
      root.setAttribute("data-accent-mode", option);
      store("reindex-accent", option);
      syncAccent();
      closeColorMenu(true);
    });
  });
  document.addEventListener("click", function (event) {
    var openMenu = openColorMenu();
    if (openMenu &&
        !openMenu.contains(event.target) &&
        !event.target.closest("[data-color-button]")) {
      closeColorMenu(false);
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeColorMenu(true);
      closeMenu(true);
    }
  });
  colorMenus.forEach(function (menu) {
    menu.addEventListener("focusout", function (event) {
      if (!menu.contains(event.relatedTarget) &&
          !(event.relatedTarget && event.relatedTarget.closest &&
            event.relatedTarget.closest("[data-color-button]"))) {
        closeColorMenu(false);
      }
    });
  });

  /* Mobile menu */
  var menuButton = document.querySelector("[data-menu-button]");
  var nav = document.getElementById("site-nav");
  function closeMenu(restoreFocus) {
    if (!nav || !nav.classList.contains("is-open")) return;
    nav.classList.remove("is-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "メニューを開く");
    if (restoreFocus) menuButton.focus();
  }
  if (menuButton && nav) {
    menuButton.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      if (open) { closeColorMenu(false); closeDevicesMenu(); }
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu(false);
    });
    document.addEventListener("click", function (event) {
      if (nav.classList.contains("is-open") &&
          !nav.contains(event.target) &&
          !menuButton.contains(event.target)) closeMenu(false);
    });
  }

  /* Devices menu (desktop) */
  var devicesButton = document.querySelector("[data-devices-button]");
  var devicesMenu = document.getElementById("devices-menu");
  if (devicesButton && devicesMenu) {
    var devicesItem = devicesButton.parentElement;
    function setDevices(open) {
      devicesMenu.hidden = !open;
      devicesButton.setAttribute("aria-expanded", String(open));
      if (open) closeColorMenu(false);
    }
    closeDevicesMenu = function () { setDevices(false); };
    devicesButton.addEventListener("click", function () {
      var open = devicesMenu.hidden;
      if (open) devicesMenu.removeAttribute("data-closed");
      else devicesMenu.setAttribute("data-closed", "true");
      setDevices(open);
    });
    function hoverDevices() {
      if (window.matchMedia("(min-width: 861px)").matches &&
          window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        devicesMenu.removeAttribute("data-closed");
        setDevices(true);
      }
    }
    function leaveDevices() {
      devicesMenu.removeAttribute("data-closed");
      setDevices(false);
    }
    devicesItem.addEventListener("mouseenter", hoverDevices);
    devicesItem.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") hoverDevices();
    });
    devicesItem.addEventListener("mouseleave", leaveDevices);
    devicesItem.addEventListener("pointerleave", function (event) {
      if (event.pointerType === "mouse") leaveDevices();
    });
    devicesItem.addEventListener("focusout", function (event) {
      if (!devicesItem.contains(event.relatedTarget)) setDevices(false);
    });
    document.addEventListener("click", function (event) {
      if (!devicesItem.contains(event.target)) setDevices(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !devicesMenu.hidden) {
        devicesMenu.setAttribute("data-closed", "true");
        setDevices(false);
        devicesButton.focus();
      }
    });
  }

  var desktopNav = window.matchMedia("(min-width: 861px)");
  var onNavBreakpoint = function () { closeMenu(false); closeDevicesMenu(); };
  if (desktopNav.addEventListener) desktopNav.addEventListener("change", onNavBreakpoint);
  else if (desktopNav.addListener) desktopNav.addListener(onNavBreakpoint);

  /* Heading levels: keep the order, remove the jumps. */
  var prose = document.querySelector(".prose");
  if (prose) {
    var headings = all(".prose h2, .prose h3, .prose h4, .prose h5, .prose h6")
      .filter(function (h) { return !h.closest(".device-index"); });
    var levels = [];
    headings.forEach(function (h) {
      var level = Number(h.tagName.slice(1));
      if (levels.indexOf(level) === -1) levels.push(level);
    });
    levels.sort();
    headings.forEach(function (h) {
      var original = Number(h.tagName.slice(1));
      var next = Math.min(2 + levels.indexOf(original), 6);
      var text = h.textContent.trim();
      if (text.indexOf("■") === 0) {
        h.classList.add("heading-device");
        h.firstChild && (h.textContent = text.replace(/^■\s*/, ""));
      }
      if (original >= 6) h.classList.add("heading-note");
      if (next !== original) {
        var replacement = document.createElement("h" + next);
        Array.prototype.forEach.call(h.attributes, function (attr) {
          replacement.setAttribute(attr.name, attr.value);
        });
        replacement.innerHTML = h.innerHTML;
        h.replaceWith(replacement);
      }
    });

    /* Warnings: give ⚠ notes a tinted box so they do not sink into the text.
       The note right after a warning (its translation or continuation)
       joins the same box; anything else stays outside. */
    all(".prose p, .prose h2, .prose h3, .prose h4, .prose h5, .prose h6").forEach(function (el) {
      if (el.textContent.trim().indexOf("⚠") === 0) {
        el.classList.remove("heading-note");
        el.classList.add("note-warning");
        var next = el.nextElementSibling;
        if (next && next.textContent.trim().indexOf("⚠") !== 0 &&
            (next.classList.contains("heading-note") ||
             (el.tagName === "P" && next.tagName === "P"))) {
          next.classList.remove("heading-note");
          next.classList.add("note-warning");
        }
      }
    });

    /* Table of contents from the top-level headings. */
    var tocHeadings = all(".prose > h2").filter(function (h) {
      return h.id && !h.classList.contains("video-title");
    });
    var isDistributionPage = /^\/(nothing|xiaomi|sony|lenovo|hiby|other)\//.test(location.pathname);
    if (tocHeadings.length >= (isDistributionPage ? 1 : 3)) {
      var toc = document.createElement("nav");
      toc.className = "toc";
      toc.setAttribute("aria-label", "ページ内目次");
      var isDistribution = isDistributionPage;
      var label = document.createElement("p");
      label.className = "eyebrow";
      label.textContent = isDistribution ? "DOWNLOADS / INDEX" : "INDEX";
      var list = document.createElement("ul");
      tocHeadings.forEach(function (h) {
        var item = document.createElement("li");
        var link = document.createElement("a");
        link.href = "#" + h.id;
        link.textContent = h.textContent.trim();
        link.addEventListener("click", function () {
          window.setTimeout(function () {
            h.setAttribute("tabindex", "-1");
            h.focus({ preventScroll: true });
          }, 350);
        });
        item.appendChild(link);
        list.appendChild(item);
      });
      toc.appendChild(label);
      toc.appendChild(list);
      prose.insertBefore(toc, tocHeadings[0]);
    }

    /* Header image and QR images */
    var firstImage = prose.querySelector("img");
    if (firstImage && /vivlos|stillinlove|copanorickey/.test(firstImage.getAttribute("src") || "")) {
      firstImage.classList.add("header-image");
      firstImage.setAttribute("fetchpriority", "high");
    }
    all(".prose img").forEach(function (img, index) {
      if (/frp\.png|kyash_qr\.png/.test(img.getAttribute("src") || "")) {
        img.classList.add("qr-image");
        img.removeAttribute("width");
        img.alt = /frp\.png/.test(img.getAttribute("src") || "")
          ? "FRP BypassのQRコード" : "KyashのQRコード";
      }
      img.setAttribute("decoding", "async");
      if (index > 0) img.setAttribute("loading", "lazy");
    });

    /* About: keep the two profile links visibly separate. */
    if (location.pathname === "/about/") {
      all(".prose p").forEach(function (paragraph) {
        var links = paragraph.querySelectorAll("a");
        if (links.length === 2 &&
            links[0].textContent.trim() === "GitHub Profile" &&
            links[1].textContent.trim() === "Neocitiesで作った物") {
          paragraph.classList.add("about-links");
        }
      });
    }

    /* External links: note for screen readers, safe new tabs. */
    all(".prose a[href]").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      if (link.target === "_blank") link.rel = "noopener";
      if (/^https?:\/\//.test(href) && link.hostname !== location.hostname &&
          !link.querySelector("img") && link.textContent.trim()) {
        var note = document.createElement("span");
        note.className = "sr-only";
        note.textContent = " (外部サイト)";
        link.appendChild(note);
      }
    });

    /* SoundCloud embed keeps its own code; only the width follows the text. */
    all('.prose iframe[src*="soundcloud.com"]').forEach(function (frame) {
      frame.setAttribute("title", "SoundCloudプレーヤー");
      frame.removeAttribute("width");
    });

    /* Coupon copy */
    var toast = document.querySelector("[data-toast]");
    var toastTimer = null;
    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.hidden = false;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { toast.hidden = true; }, 2400);
    }
    all(".prose strong").forEach(function (strong) {
      if (strong.textContent.trim() !== "reindex") return;
      var button = document.createElement("button");
      button.type = "button";
      button.className = "copy-button";
      button.textContent = "コピー";
      button.setAttribute("aria-label", "クーポンコード reindex をコピー");
      button.addEventListener("click", function () {
        function done() {
          showToast("クーポンコードをコピーしました");
          button.textContent = "コピー済み";
          window.setTimeout(function () { button.textContent = "コピー"; }, 2400);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText("reindex").then(done, function () {
            showToast("コピーできませんでした");
          });
        } else {
          showToast("コピーできませんでした");
        }
      });
      var group = document.createElement("span");
      group.className = "coupon-copy";
      strong.replaceWith(group);
      group.appendChild(strong);
      group.appendChild(button);
    });
  }

  /* YouTube: thumbnail first, youtube-nocookie after a click. */
  var videoTitles = {
    "Tx69uwuJHsQ": "トゲナシトゲアリ「爆ぜて咲く」- アニメ「ガールズバンドクライ」(4K/60FPS)",
    "C_3g5v042oE": "ドーナドーナ いっしょにわるいことをしよう OP (4K/60FPS)",
    "B-xXdkdKBMQ": "novamicus『ONE.』オープニングムービー(4K/60FPS)"
  };
  all('iframe[src*="youtube.com/embed/"]').forEach(function (frame, index) {
    var match = (frame.getAttribute("src") || "").match(/youtube\.com\/embed\/([\w-]+)/);
    if (!match) return;
    var id = match[1];
    var preceding = frame.closest(".prose") &&
      Array.prototype.slice.call(frame.closest(".prose").querySelectorAll("h2, h3"))
        .filter(function (h) { return h.compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING; })
        .pop();
    var title = videoTitles[id] ||
      (preceding ? preceding.textContent.trim().replace(/^■\s*/, "") : "YouTube動画 " + (index + 1));
    var container = frame.closest(".video-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "video-container";
      frame.before(container);
      container.appendChild(frame);
    }
    if (container && videoTitles[id]) {
      var matchingTitles = all(".video-title").filter(function (heading) {
        return heading.textContent.trim() === title;
      });
      var heading = matchingTitles[0] || document.createElement("h2");
      heading.className = "video-title";
      heading.textContent = title;
      container.before(heading);
      matchingTitles.slice(1).forEach(function (duplicate) { duplicate.remove(); });
    }
    var button = document.createElement("button");
    button.type = "button";
    button.className = "video-facade";
    button.setAttribute("aria-label", "動画を再生: " + title + " (押すとYouTubeから読み込みます)");
    var img = document.createElement("img");
    img.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    var play = document.createElement("span");
    play.className = "video-play";
    play.setAttribute("aria-hidden", "true");
    play.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M8 5v14l11-7z"/></svg>';
    button.appendChild(img);
    button.appendChild(play);
    button.addEventListener("click", function () {
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      iframe.title = title + " (YouTube)";
      iframe.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      button.replaceWith(iframe);
      iframe.focus();
    });
    frame.replaceWith(button);
    var after = container.nextElementSibling;
    if (after && after.tagName === "BR") after.remove();
    else if (after && after.tagName === "P" && !after.textContent.trim() &&
             after.querySelector("br")) after.remove();
  });

  /* Banner: hide the container once it is closed, so no blank space remains. */
  var banner = document.getElementById("my-banner");
  if (banner) {
    var syncBanner = function () {
      var visible = Array.prototype.some.call(banner.children, function (child) {
        return window.getComputedStyle(child).display !== "none" &&
          window.getComputedStyle(child).visibility !== "hidden";
      });
      var display = visible ? "" : "none";
      if (banner.style.display !== display) banner.style.display = display;
    };
    new MutationObserver(syncBanner).observe(banner, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["style", "class", "hidden"]
    });
    syncBanner();
  }

  /* Back to top */
  var toTop = document.querySelector("[data-to-top]");
  if (toTop) {
    var ticking = false;
    function syncToTopSize() {
      var scale = window.innerWidth <= 760
        ? Math.min(1.12, Math.max(1, window.innerWidth / 390))
        : Math.min(1.25, Math.max(1, window.innerWidth / 1280));
      root.style.setProperty("--to-top-scale", String(scale));
    }
    function updateToTop() {
      var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      var threshold = Math.min(240, Math.max(48, maxScroll * 0.35));
      toTop.hidden = maxScroll <= 48 || window.scrollY < threshold;
      var footer = document.querySelector(".site-footer");
      if (!toTop.hidden) {
        var overlap = footer ? window.innerHeight - footer.getBoundingClientRect().top : 0;
        var bannerEl = document.getElementById("my-banner");
        if (bannerEl && bannerEl.style.display !== "none" && bannerEl.children.length) {
          var bannerRect = bannerEl.getBoundingClientRect();
          var toTopHeight = toTop.getBoundingClientRect().height;
          if (bannerRect.bottom > window.innerHeight - toTopHeight - 32 &&
              bannerRect.top < window.innerHeight) {
            overlap = Math.max(overlap, window.innerHeight - bannerRect.top);
          }
        }
        toTop.style.bottom = overlap > 0
          ? Math.round(overlap + 16) + "px" : "";
      } else {
        toTop.style.bottom = "";
      }
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateToTop); }
    }, { passive: true });
    window.addEventListener("resize", function () { syncToTopSize(); updateToTop(); });
    syncToTopSize();
    updateToTop();
    toTop.addEventListener("click", function () {
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      var logo = document.querySelector(".site-logo");
      if (logo) logo.focus({ preventScroll: true });
    });
  }
})();
