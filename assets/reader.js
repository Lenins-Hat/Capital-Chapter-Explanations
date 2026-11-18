(function () {
  "use strict";

  var THEME_KEY = "kapital_sbs_theme";

  function getTheme() {
    try {
      return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
    } catch (e) {
      return "light";
    }
  }

  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    var btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.textContent = theme === "dark" ? "Light Mode" : "Dark Mode";
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    }
  }

  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    applyTheme(next);
  }

  function getPairIds(el) {
    if (!el || !el.dataset || !el.dataset.pairs) return [];
    return el.dataset.pairs.trim().split(/\s+/).filter(Boolean);
  }

  function findBlocksByPairIds(container, ids) {
    var idSet = new Set(ids);
    var out = [];
    var all = container.querySelectorAll(".pair-block[data-pairs]");
    for (var i = 0; i < all.length; i++) {
      var bIds = getPairIds(all[i]);
      for (var j = 0; j < bIds.length; j++) {
        if (idSet.has(bIds[j])) {
          out.push(all[i]);
          break;
        }
      }
    }
    return out;
  }

  function clearClass(cls) {
    var els = document.querySelectorAll("." + cls);
    for (var i = 0; i < els.length; i++) {
      els[i].classList.remove(cls);
    }
  }

  function scrollPaneToElement(pane, targetEl, offsetRatio) {
    if (!pane || !targetEl) return;
    var paneRect = pane.getBoundingClientRect();
    var elRect = targetEl.getBoundingClientRect();
    var ratio = typeof offsetRatio === "number" ? offsetRatio : 0.16;
    var targetTop = pane.scrollTop + (elRect.top - paneRect.top) - pane.clientHeight * ratio;
    pane.scrollTo({
      top: Math.max(0, targetTop),
      behavior: "smooth",
    });
  }

  function isMobileLayout() {
    return window.matchMedia && window.matchMedia("(max-width: 799px)").matches;
  }

  function setMobileTab(side) {
    var leftPane = document.getElementById("pane-left");
    var rightPane = document.getElementById("pane-right");
    var tabs = document.querySelectorAll(".mobile-tab[data-pane]");
    if (!leftPane || !rightPane) return;

    leftPane.classList.toggle("is-mobile-active", side === "left");
    rightPane.classList.toggle("is-mobile-active", side === "right");
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].dataset.pane === side;
      tabs[i].classList.toggle("is-active", active);
      tabs[i].setAttribute("aria-selected", active ? "true" : "false");
    }
  }

  function activatePair(ids, sourceSide) {
    var leftPane = document.getElementById("pane-left");
    var rightPane = document.getElementById("pane-right");
    if (!leftPane || !rightPane || !ids.length) return;

    clearClass("pair-active");
    var leftMatches = findBlocksByPairIds(leftPane, ids);
    var rightMatches = findBlocksByPairIds(rightPane, ids);

    leftMatches.forEach(function (el) { el.classList.add("pair-active"); });
    rightMatches.forEach(function (el) { el.classList.add("pair-active"); });

    var targetSide = sourceSide === "left" ? "right" : "left";
    var targetPane = targetSide === "right" ? rightPane : leftPane;
    var targetEl = targetSide === "right" ? rightMatches[0] : leftMatches[0];
    if (!targetEl) return;

    if (isMobileLayout()) {
      setMobileTab(targetSide);
      requestAnimationFrame(function () {
        scrollPaneToElement(targetPane, targetEl, 0.16);
      });
    } else {
      scrollPaneToElement(targetPane, targetEl, 0.16);
    }
  }

  function initReader() {
    applyTheme(getTheme());

    var themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) {
      themeBtn.addEventListener("click", toggleTheme);
    }

    var leftPane = document.getElementById("pane-left");
    var rightPane = document.getElementById("pane-right");

    // Index page only needs theme toggle
    if (!leftPane || !rightPane) {
      initIndexFilters();
      return;
    }

    // Mobile tab toggle
    var tabs = document.querySelectorAll(".mobile-tab[data-pane]");
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener("click", function () {
        setMobileTab(this.dataset.pane);
      });
    }

    // Hover highlight across panes
    var lastHoverPairs = "";
    function handleHover(e) {
      var block = e.target.closest(".pair-block[data-pairs]");
      var nextPairs = block ? block.dataset.pairs : "";
      if (nextPairs === lastHoverPairs) return;
      lastHoverPairs = nextPairs;
      clearClass("pair-hover");
      if (!block) return;
      var ids = getPairIds(block);
      findBlocksByPairIds(document, ids).forEach(function (el) {
        el.classList.add("pair-hover");
      });
    }

    function clearHover() {
      if (!lastHoverPairs) return;
      lastHoverPairs = "";
      clearClass("pair-hover");
    }

    leftPane.addEventListener("mouseover", handleHover);
    rightPane.addEventListener("mouseover", handleHover);
    leftPane.addEventListener("mouseleave", clearHover);
    rightPane.addEventListener("mouseleave", clearHover);

    // Click-to-sync & Footnote toggle
    function handlePaneClick(side, e) {
      var fnBtn = e.target.closest("button.fn-ref[data-fn]");
      if (fnBtn) {
        e.stopPropagation();
        var fnEl = document.getElementById(fnBtn.dataset.fn);
        if (fnEl) {
          var willOpen = fnEl.hidden;
          fnEl.hidden = !willOpen;
          fnBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
          fnBtn.classList.toggle("is-open", willOpen);
          syncFootnotesButtonState();
        }
        return;
      }

      if (e.target.closest("a, button, .fn-item")) return;
      var sel = window.getSelection ? window.getSelection().toString().trim() : "";
      if (sel.length > 0) return;

      var block = e.target.closest(".pair-block[data-pairs]");
      if (!block) return;
      activatePair(getPairIds(block), side);
    }

    leftPane.addEventListener("click", function (e) { handlePaneClick("left", e); });
    rightPane.addEventListener("click", function (e) { handlePaneClick("right", e); });

    // Show/Hide all footnotes button
    var allFnBtn = document.getElementById("toggle-footnotes-btn");
    function syncFootnotesButtonState() {
      if (!allFnBtn) return;
      var items = document.querySelectorAll(".fn-item");
      if (!items.length) return;
      var anyHidden = false;
      for (var i = 0; i < items.length; i++) {
        if (items[i].hidden) {
          anyHidden = true;
          break;
        }
      }
      var allOpen = !anyHidden;
      allFnBtn.textContent = allOpen ? "Hide Footnotes" : "Show Footnotes";
      allFnBtn.classList.toggle("is-active", allOpen);
      allFnBtn.setAttribute("aria-pressed", allOpen ? "true" : "false");
    }

    if (allFnBtn) {
      var itemsCount = document.querySelectorAll(".fn-item").length;
      if (itemsCount === 0) {
        allFnBtn.style.display = "none";
      } else {
        allFnBtn.addEventListener("click", function () {
          var items = document.querySelectorAll(".fn-item");
          var btns = document.querySelectorAll("button.fn-ref[data-fn]");
          var shouldOpen = false;
          for (var i = 0; i < items.length; i++) {
            if (items[i].hidden) {
              shouldOpen = true;
              break;
            }
          }
          for (var j = 0; j < items.length; j++) {
            items[j].hidden = !shouldOpen;
          }
          for (var k = 0; k < btns.length; k++) {
            btns[k].setAttribute("aria-expanded", shouldOpen ? "true" : "false");
            btns[k].classList.toggle("is-open", shouldOpen);
          }
          syncFootnotesButtonState();
        });
      }
    }

    // Section Jump dropdown
    var secSelect = document.getElementById("section-jump");
    if (secSelect) {
      secSelect.addEventListener("change", function () {
        var opt = this.options[this.selectedIndex];
        var secId = this.value;
        if (!secId) return;
        var targetHeading = document.getElementById(secId);
        if (targetHeading) {
          if (isMobileLayout()) {
            setMobileTab("left");
          }
          requestAnimationFrame(function () {
            scrollPaneToElement(leftPane, targetHeading, 0.08);
          });
        }
        var pairAnchor = opt && opt.dataset ? opt.dataset.pair : "";
        if (pairAnchor) {
          clearClass("pair-active");
          var ids = pairAnchor.trim().split(/\s+/);
          findBlocksByPairIds(leftPane, ids).forEach(function (el) { el.classList.add("pair-active"); });
          var rMatches = findBlocksByPairIds(rightPane, ids);
          rMatches.forEach(function (el) { el.classList.add("pair-active"); });
          if (!isMobileLayout() && rMatches[0]) {
            scrollPaneToElement(rightPane, rMatches[0], 0.08);
          }
        }
      });
    }

    // Keyboard Prev / Next navigation
    document.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var tag = e.target && e.target.tagName ? e.target.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        var prev = document.getElementById("nav-prev");
        if (prev && prev.getAttribute("href")) window.location.href = prev.getAttribute("href");
      } else if (e.key === "ArrowRight") {
        var next = document.getElementById("nav-next");
        if (next && next.getAttribute("href")) window.location.href = next.getAttribute("href");
      }
    });

    // KaTeX math rendering on Exegesis pane
    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(rightPane, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
        ],
        throwOnError: false,
      });
    }
  }

  function initIndexFilters() {
    var volBtns = document.querySelectorAll(".vol-tab-btn[data-vol]");
    var searchInput = document.getElementById("chapter-filter");
    var sections = document.querySelectorAll(".vol-section[data-vol]");
    if (!volBtns.length || !sections.length) return;

    var activeVol = "all";

    function applyFilter() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
      for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        var secVol = sec.dataset.vol;
        var volMatches = activeVol === "all" || activeVol === secVol;
        if (!volMatches) {
          sec.hidden = true;
          continue;
        }
        var items = sec.querySelectorAll(".chapter-item");
        var visibleCount = 0;
        for (var j = 0; j < items.length; j++) {
          var hay = (items[j].dataset.search || items[j].textContent).toLowerCase();
          var show = !q || hay.indexOf(q) !== -1;
          items[j].hidden = !show;
          if (show) visibleCount++;
        }
        sec.hidden = visibleCount === 0;
      }
    }

    for (var b = 0; b < volBtns.length; b++) {
      volBtns[b].addEventListener("click", function () {
        activeVol = this.dataset.vol;
        for (var k = 0; k < volBtns.length; k++) {
          volBtns[k].classList.toggle("is-active", volBtns[k] === this);
        }
        applyFilter();
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", applyFilter);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReader);
  } else {
    initReader();
  }
})();
