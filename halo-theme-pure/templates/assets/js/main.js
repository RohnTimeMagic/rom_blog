(function () {
  "use strict";

  var root = document.documentElement;
  var doc = document;

  function $(selector, scope) {
    return (scope || doc).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
  }

  /* 当前年份 ------------------------------------------------------------- */
  $$("[data-current-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* 吸顶导航 ------------------------------------------------------------- */
  var header = $("[data-header]");
  if (header) {
    var lastScrollY = window.scrollY;
    var onScrollHeader = function () {
      var y = window.scrollY;
      header.classList.toggle("is-stuck", y > 20);
      if (y > 350 && y > lastScrollY) {
        header.classList.add("is-hidden");
      } else {
        header.classList.remove("is-hidden");
      }
      lastScrollY = y;
    };
    onScrollHeader();
    window.addEventListener("scroll", onScrollHeader, { passive: true });
  }

  /* 移动端菜单 ----------------------------------------------------------- */
  var menuToggle = $("[data-menu-toggle]");

  function closeMenu() {
    if (!header || !menuToggle) return;
    header.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  if (header && menuToggle) {
    menuToggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    doc.addEventListener("click", function (event) {
      if (!header.contains(event.target)) closeMenu();
    });
  }

  /* 主题切换：跟随系统 / 浅色 / 深色 ------------------------------------ */
  var schemeToggle = $("[data-scheme-toggle]");
  var media = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  var reduceMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  var themeSwitching = false;

  function currentMode() {
    var mode = root.getAttribute("data-theme-mode");
    return mode === "light" || mode === "dark" || mode === "system"
      ? mode
      : "system";
  }

  function resolveScheme(mode) {
    if (mode === "light" || mode === "dark") return mode;
    return media && media.matches ? "dark" : "light";
  }

  function applyMode(mode, persist) {
    var resolved = resolveScheme(mode);
    root.setAttribute("data-theme-mode", mode);
    root.setAttribute("data-scheme", resolved);
    // 评论组件等第三方组件通过 data-color-scheme 读取明暗状态
    root.setAttribute("data-color-scheme", resolved);
    if (persist) {
      try {
        localStorage.setItem("pure-scheme", mode);
      } catch (e) {
        /* ignore */
      }
    }
  }

  applyMode(currentMode(), false);

  if (schemeToggle) {
    schemeToggle.addEventListener("click", function () {
      // 过渡进行中忽略重复点击，避免旧过渡被中断时清掉新过渡的动画类
      if (themeSwitching) return;

      var order = ["system", "light", "dark"];
      var index = order.indexOf(currentMode());
      var nextMode = order[(index + 1) % order.length];
      var nextScheme = resolveScheme(nextMode);
      var previousScheme = root.getAttribute("data-scheme");
      var still =
        (reduceMotion && reduceMotion.matches) ||
        root.getAttribute("data-motion") === "off";

      // 解析后的明暗没有实际变化（例如 system 与 light 结果相同），或环境不支持时直接切换
      if (
        nextScheme === previousScheme ||
        still ||
        typeof doc.startViewTransition !== "function"
      ) {
        applyMode(nextMode, true);
        return;
      }

      // 新主题从切换按钮位置以圆形扩散揭示
      var rect = schemeToggle.getBoundingClientRect();
      var x = rect.left + rect.width / 2;
      var y = rect.top + rect.height / 2;
      var radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      root.style.setProperty("--theme-x", x + "px");
      root.style.setProperty("--theme-y", y + "px");
      root.style.setProperty("--theme-r", radius + "px");
      root.classList.add("theme-transition");
      themeSwitching = true;

      var transition;
      try {
        transition = doc.startViewTransition(function () {
          applyMode(nextMode, true);
        });
      } catch (e) {
        themeSwitching = false;
        root.classList.remove("theme-transition");
        applyMode(nextMode, true);
        return;
      }

      var cleanup = function () {
        themeSwitching = false;
        root.classList.remove("theme-transition");
      };
      transition.finished.then(cleanup, cleanup);
    });
  }

  if (media && media.addEventListener) {
    media.addEventListener("change", function () {
      if (currentMode() === "system") {
        applyMode("system", false);
      }
    });
  }

  /* 语言切换 ------------------------------------------------------------ */
  var languageToggle = $("[data-language-toggle]");
  if (languageToggle) {
    languageToggle.addEventListener("click", function () {
      var current = (root.getAttribute("lang") || "").toLowerCase();
      var next = current.indexOf("zh") === 0 ? "en" : "zh-CN";
      var url;

      try {
        url = new URL(window.location.href);
        url.searchParams.set("language", next);
      } catch (e) {
        url = null;
      }

      document.cookie =
        "language=" +
        encodeURIComponent(next) +
        "; Path=/; Max-Age=31536000; SameSite=Lax" +
        (window.location.protocol === "https:" ? "; Secure" : "");

      if (url) {
        window.location.replace(url.toString());
      } else {
        window.location.reload();
      }
    });
  }

  /* 搜索 ---------------------------------------------------------------- */
  var searchModal = $("[data-search-modal]");
  var searchInput = $("[data-search-input]");
  var searchResults = $("[data-search-results]");
  var searchEmpty = $("[data-search-empty]");
  var searchOpen = $("[data-search-open]");
  var searchIndex = null;
  var searchLoading = null;
  var searchFailed = false;
  var activeIndex = -1;

  function stripHtml(html) {
    if (!html) return "";
    var tmp = doc.createElement("div");
    tmp.innerHTML = html;
    return (tmp.textContent || "").replace(/\s+/g, " ").trim();
  }

  function resetSearchIndex() {
    searchIndex = null;
    searchLoading = null;
    searchFailed = false;
  }

  function loadSearchIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    if (searchLoading) return searchLoading;
    if (searchFailed) return Promise.resolve([]);

    var size = 100;
    var configured = window.__PURE__ && Number(window.__PURE__.searchSize);
    if (configured && configured > 0) size = configured;

    var url =
      "/apis/api.content.halo.run/v1alpha1/posts?page=0&size=" +
      size +
      "&sort=spec.publishTime,desc";

    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 8000)
      : null;

    searchLoading = fetch(url, {
      headers: { Accept: "application/json" },
      credentials: "same-origin",
      signal: controller ? controller.signal : undefined,
    })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (data) {
        var items = (data && data.items) || [];
        searchIndex = items.map(function (item) {
          var spec = item.spec || {};
          var status = item.status || {};
          return {
            title: spec.title || "",
            url: status.permalink || "#",
            excerpt: stripHtml(status.excerpt || ""),
            date: (spec.publishTime || "").slice(0, 10),
          };
        });
        return searchIndex;
      })
      .catch(function () {
        searchFailed = true;
        searchIndex = [];
        return searchIndex;
      })
      .then(function (result) {
        if (timer) window.clearTimeout(timer);
        searchLoading = null;
        return result;
      });

    return searchLoading;
  }

  function renderSearch(query) {
    if (!searchResults) return;
    var keyword = (query || "").trim().toLowerCase();
    searchResults.innerHTML = "";
    activeIndex = -1;

    if (!keyword) {
      if (searchEmpty) searchEmpty.hidden = true;
      return;
    }

    var items = (searchIndex || []).filter(function (item) {
      return (
        item.title.toLowerCase().indexOf(keyword) > -1 ||
        item.excerpt.toLowerCase().indexOf(keyword) > -1
      );
    });

    items = items.slice(0, 20);

    if (!items.length) {
      if (searchEmpty) searchEmpty.hidden = false;
      return;
    }

    if (searchEmpty) searchEmpty.hidden = true;

    items.forEach(function (item) {
      var li = doc.createElement("li");
      var a = doc.createElement("a");
      a.href = item.url;
      var strong = doc.createElement("strong");
      strong.textContent = item.title;
      var span = doc.createElement("span");
      span.textContent = [item.date, item.excerpt].filter(Boolean).join(" · ");
      a.appendChild(strong);
      if (span.textContent) a.appendChild(span);
      li.appendChild(a);
      searchResults.appendChild(li);
    });
  }

  function openSearch() {
    if (!searchModal) return;
    closeMenu();
    if (searchFailed) resetSearchIndex();
    searchModal.hidden = false;
    doc.body.style.overflow = "hidden";
    if (searchInput) {
      searchInput.value = "";
      window.setTimeout(function () {
        searchInput.focus();
      }, 30);
    }
    renderSearch("");
    loadSearchIndex().then(function () {
      if (!searchModal.hidden && searchInput && searchInput.value) {
        renderSearch(searchInput.value);
      }
    });
  }

  function closeSearch() {
    if (!searchModal) return;
    searchModal.hidden = true;
    doc.body.style.overflow = "";
    if (searchOpen) searchOpen.focus();
  }

  function moveActive(step) {
    if (!searchResults) return;
    var links = $$("a", searchResults);
    if (!links.length) return;
    activeIndex = (activeIndex + step + links.length) % links.length;
    links.forEach(function (link, index) {
      link.classList.toggle("is-active", index === activeIndex);
    });

    var listRect = searchResults.getBoundingClientRect();
    var itemRect = links[activeIndex].getBoundingClientRect();
    if (itemRect.top < listRect.top) {
      searchResults.scrollTop -= listRect.top - itemRect.top;
    } else if (itemRect.bottom > listRect.bottom) {
      searchResults.scrollTop += itemRect.bottom - listRect.bottom;
    }
  }

  if (searchOpen) searchOpen.addEventListener("click", openSearch);
  $$("[data-search-close]").forEach(function (el) {
    el.addEventListener("click", closeSearch);
  });

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var value = searchInput.value;
      if (!searchIndex) {
        if (searchResults) searchResults.innerHTML = "";
        if (searchEmpty) searchEmpty.hidden = true;
        loadSearchIndex().then(function () {
          if (searchInput.value === value) renderSearch(value);
        });
        return;
      }
      renderSearch(value);
    });

    searchInput.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveActive(1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        moveActive(-1);
      } else if (event.key === "Enter") {
        var links = $$("a", searchResults);
        var target = links[activeIndex] || links[0];
        if (target) window.location.href = target.href;
      }
    });
  }

  doc.addEventListener("keydown", function (event) {
    var modalOpen = searchModal && !searchModal.hidden;

    if (event.key === "Escape" && modalOpen) {
      closeSearch();
      return;
    }

    if (event.key === "Tab" && modalOpen) {
      var focusables = $$("input, a[href], button:not([disabled])", searchModal);
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    var key = (event.key || "").toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === "k") {
      event.preventDefault();
      if (modalOpen) closeSearch();
      else openSearch();
    }
  });

  /* 文章：进度 / 目录 / 字数 -------------------------------------------- */
  var content = $("[data-post-content]");

  if (content) {
    var showProgress = content.getAttribute("data-show-progress") !== "false";

    if (showProgress) {
      var progress = doc.querySelector(".reading-progress");
      if (!progress) {
        progress = doc.createElement("div");
        progress.className = "reading-progress";
        doc.body.appendChild(progress);
      }

      var updateProgress = function () {
        if (!progress) return;
        var rect = content.getBoundingClientRect();
        var total = content.offsetHeight - window.innerHeight * 0.5;
        var scrolled = -rect.top + window.innerHeight * 0.2;
        var ratio = total > 0 ? Math.min(1, Math.max(0, scrolled / total)) : 0;
        progress.style.transform = "scaleX(" + ratio + ")";
      };

      updateProgress();
      window.addEventListener("scroll", updateProgress, { passive: true });
      window.addEventListener("resize", updateProgress);
    }

    /* 目录 */
    var toc = $("[data-toc]");
    var tocList = $("[data-toc-list]");
    var headings = $$("h2, h3", content).filter(function (heading) {
      return (heading.textContent || "").trim().length > 0;
    });

    if (toc && tocList && headings.length >= 2) {
      var tocItems = [];

      headings.forEach(function (heading, index) {
        if (!heading.id) heading.id = "heading-" + index;

        var item = doc.createElement("div");
        item.className = "toc-item";

        var bar = doc.createElement("span");
        bar.className = "toc-progress";
        bar.setAttribute("aria-hidden", "true");

        var link = doc.createElement("a");
        link.href = "#" + heading.id;
        link.textContent = heading.textContent;
        link.setAttribute("data-level", heading.tagName === "H3" ? "3" : "2");
        link.setAttribute("aria-label", heading.textContent);
        link.addEventListener("click", function (event) {
          event.preventDefault();
          var reduceMotion =
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          heading.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "start"
          });
          history.pushState(null, "", "#" + heading.id);
        });

        item.appendChild(bar);
        item.appendChild(link);
        tocList.appendChild(item);
        tocItems.push({ heading: heading, link: link, bar: bar });
      });

      toc.hidden = false;

      var tocTicking = false;
      var updateToc = function () {
        var viewportHeight = window.innerHeight;
        var contentBottom = content.getBoundingClientRect().bottom;

        tocItems.forEach(function (item, index) {
          var headingTop = item.heading.getBoundingClientRect().top;
          var nextItem = tocItems[index + 1];
          var nextTop = nextItem
            ? nextItem.heading.getBoundingClientRect().top
            : contentBottom;
          var rangeBottom = nextTop - item.heading.offsetHeight;
          var inView = headingTop < viewportHeight && rangeBottom > 0;
          var span = rangeBottom - headingTop;
          var progress = span > 0 ? (viewportHeight - headingTop) / span : 1;
          progress = Math.max(0, Math.min(1, progress));

          item.link.classList.toggle("is-active", inView);
          item.bar.classList.toggle("is-active", inView);
          item.bar.classList.toggle("is-read", !inView && progress >= 1);
          item.bar.style.height = progress * 90 + "%";
        });

        tocItems.forEach(function (item, index) {
          var prev = tocItems[index - 1];
          var next = tocItems[index + 1];
          var active = item.link.classList.contains("is-active");
          item.link.classList.toggle(
            "is-first-active",
            active && (!prev || !prev.link.classList.contains("is-active"))
          );
          item.link.classList.toggle(
            "is-last-active",
            active && (!next || !next.link.classList.contains("is-active"))
          );
        });

        var activeLink = tocList.querySelector("a.is-active");
        if (activeLink) {
          var tocRect = toc.getBoundingClientRect();
          var linkRect = activeLink.getBoundingClientRect();
          if (linkRect.top < tocRect.top) {
            toc.scrollTop -= tocRect.top - linkRect.top;
          } else if (linkRect.bottom > tocRect.bottom) {
            toc.scrollTop += linkRect.bottom - tocRect.bottom;
          }
        }
      };

      var onTocScroll = function () {
        if (tocTicking) return;
        tocTicking = true;
        window.requestAnimationFrame(function () {
          updateToc();
          tocTicking = false;
        });
      };

      updateToc();
      window.addEventListener("scroll", onTocScroll, { passive: true });
      window.addEventListener("resize", onTocScroll);
    }

    /* 字数与阅读时长 */
    var wordCount = $("[data-word-count]");
    var readingTime = $("[data-reading-time]");
    if (wordCount || readingTime) {
      var text = (content.textContent || "").replace(/\s+/g, "");
      var chars = text.length;

      if (chars <= 0) {
        [wordCount, readingTime].forEach(function (el) {
          if (!el) return;
          var item = el.closest(".meta-item");
          if (item) item.hidden = true;
        });
      } else {
        if (wordCount) {
          var wordsLabel = wordCount.getAttribute("data-words-label") || "words";
          wordCount.textContent = chars.toLocaleString() + " " + wordsLabel;
        }
        if (readingTime) {
          var minutes = Math.max(1, Math.ceil(chars / 400));
          var minutesLabel =
            readingTime.getAttribute("data-minutes-label") || "min read";
          readingTime.textContent = minutes + " " + minutesLabel;
        }
      }
    }
  }

  /* 文章：上一篇 / 下一篇光效 -------------------------------------------- */
  var navSlots = $$(".post-nav-slot[data-cover]");

  function hydrateNavCover(slot) {
    var cover = slot.getAttribute("data-cover");
    if (!cover) return;

    // 只转义会破坏 url("...") 的字符
    var safe = cover.replace(/["\\\n\r]/g, function (ch) {
      return encodeURIComponent(ch);
    });
    var value = 'url("' + safe + '")';
    var aura = $(".post-nav-aura", slot);
    var bg = $(".post-nav-bg", slot);
    if (aura) aura.style.backgroundImage = value;
    if (bg) bg.style.backgroundImage = value;
  }

  if (navSlots.length) {
    var hydrateAllNavCovers = function () {
      navSlots.forEach(hydrateNavCover);
    };

    // 临近视口再加载相邻文章封面，避免每个文章页都提前请求两张图
    if (typeof IntersectionObserver === "function") {
      var navObserver = new IntersectionObserver(
        function (entries) {
          if (
            entries.some(function (entry) {
              return entry.isIntersecting;
            })
          ) {
            navObserver.disconnect();
            hydrateAllNavCovers();
          }
        },
        { rootMargin: "420px 0px" }
      );
      navObserver.observe(navSlots[0].closest(".post-nav") || navSlots[0]);
    } else {
      hydrateAllNavCovers();
    }
  }

  if (
    $("[data-glass-track]") &&
    root.getAttribute("data-motion") !== "off" &&
    !(reduceMotion && reduceMotion.matches)
  ) {
    var glassRaf = 0;
    var glassEl = null;
    var glassX = 0;
    var glassY = 0;

    doc.addEventListener(
      "pointermove",
      function (event) {
        var el = event.target.closest
          ? event.target.closest("[data-glass-track]")
          : null;
        if (!el) return;
        glassEl = el;
        glassX = event.clientX;
        glassY = event.clientY;
        if (glassRaf) return;
        glassRaf = window.requestAnimationFrame(function () {
          glassRaf = 0;
          if (!glassEl) return;
          var rect = glassEl.getBoundingClientRect();
          glassEl.style.setProperty("--mx", glassX - rect.left + "px");
          glassEl.style.setProperty("--my", glassY - rect.top + "px");
        });
      },
      { passive: true }
    );
  }

  /* Mermaid 图表 ------------------------------------------------------ */
  var mermaidPre = $$(".prose pre", doc).filter(function (pre) {
    var code = pre.querySelector("code");
    var cls = ((code && code.className) || "") + " " + (pre.className || "");
    return /(^|\s)language-(mermaid|mmd)(\s|$)/i.test(cls);
  });

  var textDiagramPlugin = !!doc.querySelector(
    'script[src*="/plugins/text-diagram/"]'
  );

  if (mermaidPre.length && !textDiagramPlugin) {
    // 仅在实际出现 mermaid 代码块时才加载，避免所有文章页都付大体积脚本的代价
    // 装了官方「文本绘图」插件时交给插件，避免重复加载和重复渲染
    var mermaidCdn =
      "https://registry.npmmirror.com/mermaid/11.12.2/files/dist/mermaid.min.js";
    var mermaidItems = [];
    var mermaidRenderToken = 0;
    var mermaidRenderSeq = 0;
    var mermaidLoading = false;
    var mermaidTimer = null;

    var initMermaid = function () {
      var dark = root.getAttribute("data-scheme") === "dark";
      var font = window.getComputedStyle(doc.body).fontFamily;
      window.mermaid.initialize({
        startOnLoad: false,
        theme: dark ? "dark" : "default",
        securityLevel: "strict",
        themeVariables: { fontFamily: font }
      });
    };

    // 等正文字体就绪再渲染，避免 Mermaid 用回退字体测量宽度导致换行错位
    var withFonts = function (done) {
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(done, done);
      } else {
        done();
      }
    };

    var renderMermaidAll = function () {
      if (!window.mermaid || !mermaidItems.length) return;
      var token = ++mermaidRenderToken;
      initMermaid();

      var renderNext = function (index) {
        while (index < mermaidItems.length && mermaidItems[index].failed) {
          index++;
        }
        if (token !== mermaidRenderToken) return;
        if (index >= mermaidItems.length) {
          // 图表替换代码块后内容高度变化，通知目录 / 阅读进度重新测量
          window.dispatchEvent(new Event("resize"));
          return;
        }

        var item = mermaidItems[index];
        window.mermaid
          .render("mermaid-diagram-" + ++mermaidRenderSeq, item.source)
          .then(function (result) {
            if (token !== mermaidRenderToken) return;
            item.container.innerHTML = result.svg;
            if (typeof result.bindFunctions === "function") {
              result.bindFunctions(item.container);
            }
            if (item.pre && item.pre.parentNode) {
              item.pre.parentNode.removeChild(item.pre);
              item.pre = null;
            }
            renderNext(index + 1);
          })
          .catch(function () {
            if (token !== mermaidRenderToken) return;
            if (!item.container.firstChild) {
              item.failed = true;
              if (item.container.parentNode) {
                item.container.parentNode.removeChild(item.container);
              }
            }
            renderNext(index + 1);
          });
      };

      renderNext(0);
    };

    var loadMermaid = function () {
      if (window.mermaid) {
        withFonts(renderMermaidAll);
        return;
      }
      if (mermaidLoading) return;
      mermaidLoading = true;
      var script = doc.createElement("script");
      script.src = mermaidCdn;
      script.async = true;
      script.onload = function () {
        mermaidLoading = false;
        withFonts(renderMermaidAll);
      };
      script.onerror = function () {
        mermaidLoading = false;
        mermaidItems.forEach(function (item) {
          if (item.container.parentNode) {
            item.container.parentNode.removeChild(item.container);
          }
        });
        mermaidItems = [];
      };
      doc.head.appendChild(script);
    };

    mermaidPre.forEach(function (pre) {
      var code = pre.querySelector("code");
      var source = ((code ? code.textContent : pre.textContent) || "").trim();
      if (!source) return;
      var container = doc.createElement("div");
      container.className = "mermaid-diagram";
      pre.parentNode.insertBefore(container, pre);
      mermaidItems.push({
        source: source,
        container: container,
        pre: pre,
        failed: false
      });
    });

    if (mermaidItems.length) {
      loadMermaid();

      if (window.MutationObserver) {
        new MutationObserver(function (mutations) {
          var changed = mutations.some(function (m) {
            return m.attributeName === "data-scheme";
          });
          if (!changed) return;
          if (mermaidTimer) window.clearTimeout(mermaidTimer);
          mermaidTimer = window.setTimeout(function () {
            mermaidTimer = null;
            withFonts(renderMermaidAll);
          }, 120);
        }).observe(root, { attributes: true, attributeFilter: ["data-scheme"] });
      }
    }
  }

  /* 图片灯箱 ------------------------------------------------------------- */
  function bindZoomableImages(scope) {
    var zoomable = [];
    $$("img[data-zoomable]", scope || doc).forEach(function (img) {
      zoomable.push(img);
    });
    $$(".prose img", scope || doc).forEach(function (img) {
      if (zoomable.indexOf(img) === -1) zoomable.push(img);
    });

    zoomable.forEach(function (img) {
      if (img.hasAttribute("data-lightbox-bound")) return;
      img.setAttribute("data-lightbox-bound", "true");
      img.style.cursor = "zoom-in";
      img.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();

        var overlay = doc.createElement("div");
        overlay.className = "lightbox";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");

        var big = doc.createElement("img");
        big.src = img.currentSrc || img.src;
        big.alt = img.alt || "";
        overlay.appendChild(big);

        var onKey = null;
        var close = function () {
          overlay.remove();
          doc.body.style.overflow = "";
          if (onKey) doc.removeEventListener("keydown", onKey);
        };
        onKey = function (e) {
          if (e.key === "Escape") close();
        };

        overlay.addEventListener("click", close);
        doc.addEventListener("keydown", onKey);
        doc.body.appendChild(overlay);
        doc.body.style.overflow = "hidden";
      });
    });
  }

  bindZoomableImages(doc);

  /* 代码复制 ------------------------------------------------------------- */
  var copyLabel =
    (window.__PURE__ && window.__PURE__.copyLabel) || "Copy";
  var copiedLabel =
    (window.__PURE__ && window.__PURE__.copiedLabel) || "Copied";

  // MingCute clipboard-line / file-check-line, matching Astro Theme Pure.
  var copyIcon =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="currentColor" d="M15 2c.683 0 1.287.343 1.647.866l.085.134H18a2 2 0 0 1 1.995 1.85L20 5v12a5 5 0 0 1-4.783 4.995L15 22H6a2 2 0 0 1-1.995-1.85L4 20V5a2 2 0 0 1 1.85-1.995L6 3h1.268a2 2 0 0 1 1.563-.993L9 2zM7 5H6v15h9a3 3 0 0 0 3-3V5h-1a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2m5 9a1 1 0 0 1 .117 1.993L12 16H9a1 1 0 0 1-.117-1.993L9 14zm3-4a1 1 0 1 1 0 2H9a1 1 0 1 1 0-2zm0-6H9v1h6z"/></svg>';
  var copiedIcon =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="currentColor" d="M13.586 2A2 2 0 0 1 15 2.586L19.414 7A2 2 0 0 1 20 8.414V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 4H6v16h12V10h-4.5A1.5 1.5 0 0 1 12 8.5zm1.59 8.657a1 1 0 0 1 1.415 1.414l-3.111 3.112a1.1 1.1 0 0 1-1.556 0l-1.343-1.344a1 1 0 0 1 1.414-1.414l.707.707ZM14 4.414V8h3.586z"/></svg>';

  var legacyCopy = function (value, done) {
    var area = doc.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-9999px";
    doc.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = doc.execCommand("copy");
    } catch (e) {
      /* ignore */
    }
    area.remove();
    if (ok) done();
  };

  $$(".prose pre").forEach(function (pre) {
    if (pre.querySelector(".code-copy")) return;

    var button = doc.createElement("button");
    button.type = "button";
    button.className = "code-copy";
    button.setAttribute("aria-label", copyLabel);
    button.setAttribute("data-copied-label", copiedLabel);
    button.innerHTML =
      '<span class="code-copy-ready">' +
      copyIcon +
      '</span><span class="code-copy-success">' +
      copiedIcon +
      "</span>";

    var timer = null;
    var done = function () {
      button.classList.add("is-copied");
      button.setAttribute("aria-label", copiedLabel);
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        button.classList.remove("is-copied");
        button.setAttribute("aria-label", copyLabel);
      }, 2000);
    };

    button.addEventListener("click", function () {
      var code = pre.querySelector("code");
      var value = (code || pre).textContent || "";

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () {
          legacyCopy(value, done);
        });
      } else {
        legacyCopy(value, done);
      }
    });
    pre.appendChild(button);
  });

  /* 背景特效 ------------------------------------------------------------- */
  var bgEffect =
    (window.__PURE__ && window.__PURE__.bgEffect) || "petals";

  if (
    !root.hasAttribute("data-peek") &&
    (bgEffect === "petals" || bgEffect === "snow")
  ) {
    var bgDensity =
      (window.__PURE__ && window.__PURE__.bgDensity) || "medium";
    var bgCounts = { low: 14, medium: 26, high: 42 };
    var bgPalettes = {
      petals: {
        light: ["#c9a29b", "#d8b3a8", "#a8b497", "#b9c3a3", "#c9ae79", "#d5c0a4"],
        dark: ["#a77f78", "#b28f85", "#7d8a70", "#8e9978", "#a2875b", "#8d7c68"]
      },
      snow: {
        light: ["#7fc4e8", "#a3d9f2"],
        dark: ["#bfe9ff", "#9ed9f5"]
      }
    };

    var bgLayer = doc.createElement("div");
    bgLayer.className = "bg-fx";
    bgLayer.setAttribute("aria-hidden", "true");

    var bgCanvas = doc.createElement("canvas");
    bgLayer.appendChild(bgCanvas);
    doc.body.insertBefore(bgLayer, doc.body.firstChild);

    var bgCtx = bgCanvas.getContext("2d");
    if (bgCtx) {
      var bgW = 0;
      var bgH = 0;
      var bgDpr = 1;
      var bgParticles = [];
      var bgRaf = 0;
      var bgLast = 0;
      var bgRunning = true;
      var bgColors = bgPalettes[bgEffect].light;
      var bgReduced = !!(
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
      var bgStill = bgReduced || root.getAttribute("data-motion") === "off";

      var bgRand = function (min, max) {
        return min + Math.random() * (max - min);
      };

      var bgResize = function () {
        bgDpr = Math.min(2, window.devicePixelRatio || 1);
        bgW = window.innerWidth;
        bgH = Math.max(
          window.innerHeight,
          doc.documentElement ? doc.documentElement.clientHeight : 0
        );

        bgCanvas.width = Math.round(bgW * bgDpr);
        bgCanvas.height = Math.round(bgH * bgDpr);
        bgCanvas.style.width = bgW + "px";
        bgCanvas.style.height = bgH + "px";
        bgCtx.setTransform(bgDpr, 0, 0, bgDpr, 0, 0);
        if ("imageSmoothingQuality" in bgCtx) {
          bgCtx.imageSmoothingQuality = "high";
        }

        var count = bgCounts[bgDensity] || bgCounts.medium;
        var area = (bgW * bgH) / (1440 * 900);
        count = Math.round(count * Math.max(0.7, Math.min(1.5, area)));
        var isSnow = bgEffect === "snow";

        bgParticles = [];
        for (var i = 0; i < count; i++) {
          // 雪花用 z 表示远近：偏向远处，近处只留少量大雪花
          var z = isSnow ? Math.pow(Math.random(), 1.6) : bgRand(0.45, 1);
          var size;
          var alpha;
          var vy;
          var sway;
          var spin;

          if (isSnow) {
            size = 2.2 + z * 9.5;
            alpha = 0.16 + z * 0.5;
            vy = bgRand(6, 17) * (0.35 + z * 0.9);
            sway = bgRand(4, 13) * (0.35 + z * 0.8);
            spin = bgRand(-0.18, 0.18) * (1.1 - z * 0.5);
          } else {
            size = bgRand(3.2, 8.5);
            alpha = bgRand(0.32, 0.72);
            vy = bgRand(6, 17) * z;
            sway = bgRand(4, 13);
            spin = bgRand(-0.18, 0.18);
          }

          bgParticles.push({
            x: Math.random() * bgW,
            y: Math.random() * bgH,
            z: z,
            size: size,
            colorIndex: Math.floor(Math.random() * 6),
            rot: Math.random() * Math.PI * 2,
            spin: spin,
            vy: vy,
            sway: sway,
            phase: Math.random() * Math.PI * 2,
            swaySpeed: bgRand(0.25, 0.8),
            alpha: alpha,
            shape: isSnow
              ? "snow"
              : Math.random() < 0.25
                ? "flower"
                : Math.random() < 0.55
                  ? "leaf"
                  : "petal"
          });
        }

        // 近处雪花后画，压在远处雪花上面
        if (isSnow) {
          bgParticles.sort(function (a, b) {
            return a.z - b.z;
          });
        }

        if (bgStill) {
          bgRender();
        }
      };

      /* 六角枝晶雪花：六条主臂 + 三对侧枝 + 六边形中心。
         预渲染成精灵按颜色缓存，运行时只做 drawImage。 */
      var bgSnowSprites = {};

      var bgSnowPolygon = function (ctx, radius, sides, rotation) {
        ctx.beginPath();
        for (var i = 0; i < sides; i++) {
          var angle = rotation + (i * Math.PI * 2) / sides;
          var x = Math.cos(angle) * radius;
          var y = Math.sin(angle) * radius;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      };

      var bgSnowArm = function (ctx, length) {
        // 主臂
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -length);
        ctx.stroke();

        // 三对侧枝
        var nodes = [
          { at: 0.4, len: 0.34, width: 9 },
          { at: 0.62, len: 0.24, width: 8 },
          { at: 0.82, len: 0.14, width: 7 }
        ];
        for (var i = 0; i < nodes.length; i++) {
          var node = nodes[i];
          var y = -length * node.at;
          var branchLength = length * node.len;

          for (var side = -1; side <= 1; side += 2) {
            var angle = side * (Math.PI / 3);
            var bx = Math.sin(angle) * branchLength;
            var by = y - Math.cos(angle) * branchLength;

            ctx.lineWidth = node.width;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
      };

      var bgSnowSprite = function (color) {
        if (bgSnowSprites[color]) return bgSnowSprites[color];

        var spriteSize = 256;
        var canvas = doc.createElement("canvas");
        canvas.width = spriteSize;
        canvas.height = spriteSize;
        var ctx = canvas.getContext("2d");
        if (!ctx) return null;

        ctx.translate(spriteSize / 2, spriteSize / 2);
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        var armLength = spriteSize * 0.44;
        for (var arm = 0; arm < 6; arm++) {
          ctx.save();
          ctx.rotate((arm * Math.PI) / 3);
          bgSnowArm(ctx, armLength);
          ctx.restore();
        }

        // 中心六边形环 + 小点
        bgSnowPolygon(ctx, 26, 6, -Math.PI / 2);
        ctx.fill();
        ctx.globalCompositeOperation = "destination-out";
        bgSnowPolygon(ctx, 13, 6, -Math.PI / 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        bgSnowPolygon(ctx, 4.5, 6, -Math.PI / 2);
        ctx.fill();

        bgSnowSprites[color] = canvas;
        return canvas;
      };

      var bgDrawParticle = function (p) {
        var color = bgColors[p.colorIndex % bgColors.length];
        bgCtx.save();
        bgCtx.translate(p.x, p.y);
        bgCtx.rotate(p.rot);
        bgCtx.globalAlpha = p.alpha;
        bgCtx.fillStyle = color;

        if (p.shape === "snow") {
          var sprite = bgSnowSprite(color);
          if (sprite) {
            bgCtx.drawImage(sprite, -p.size, -p.size, p.size * 2, p.size * 2);
          } else {
            bgCtx.beginPath();
            bgCtx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            bgCtx.fill();
          }
        } else if (p.shape === "leaf") {
          bgCtx.beginPath();
          bgCtx.moveTo(0, -p.size);
          bgCtx.quadraticCurveTo(p.size * 0.78, 0, 0, p.size);
          bgCtx.quadraticCurveTo(-p.size * 0.78, 0, 0, -p.size);
          bgCtx.fill();
          bgCtx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          bgCtx.lineWidth = 0.6;
          bgCtx.beginPath();
          bgCtx.moveTo(0, -p.size * 0.78);
          bgCtx.lineTo(0, p.size * 0.78);
          bgCtx.stroke();
        } else if (p.shape === "flower") {
          for (var i = 0; i < 5; i++) {
            bgCtx.save();
            bgCtx.rotate((i * Math.PI * 2) / 5);
            bgCtx.beginPath();
            bgCtx.ellipse(
              0,
              -p.size * 0.52,
              p.size * 0.34,
              p.size * 0.48,
              0,
              0,
              Math.PI * 2
            );
            bgCtx.fill();
            bgCtx.restore();
          }
          bgCtx.fillStyle = "rgba(255, 250, 240, 0.72)";
          bgCtx.beginPath();
          bgCtx.arc(0, 0, p.size * 0.15, 0, Math.PI * 2);
          bgCtx.fill();
        } else {
          bgCtx.beginPath();
          bgCtx.ellipse(0, 0, p.size * 0.42, p.size, 0, 0, Math.PI * 2);
          bgCtx.fill();
        }

        bgCtx.restore();
      };

      var bgRender = function () {
        bgColors =
          bgPalettes[bgEffect][
            root.getAttribute("data-scheme") === "dark" ? "dark" : "light"
          ];
        bgCtx.clearRect(0, 0, bgW, bgH);
        for (var i = 0; i < bgParticles.length; i++) {
          bgDrawParticle(bgParticles[i]);
        }
      };

      var bgTick = function (now) {
        if (!bgRunning) {
          bgRaf = 0;
          return;
        }
        var dt = bgLast ? Math.min(0.05, (now - bgLast) / 1000) : 0.016;
        bgLast = now;
        var t = now / 1000;

        for (var i = 0; i < bgParticles.length; i++) {
          var p = bgParticles[i];
          p.y += p.vy * dt;
          p.x += Math.sin(p.phase + t * p.swaySpeed) * p.sway * dt;
          p.rot += p.spin * dt;

          if (p.y > bgH + p.size * 2) {
            p.y = -p.size * 2;
            p.x = Math.random() * bgW;
          }
          if (p.x < -40) p.x = bgW + 40;
          if (p.x > bgW + 40) p.x = -40;
        }

        bgRender();
        bgRaf = window.requestAnimationFrame(bgTick);
      };

      var bgStart = function () {
        if (!bgRunning || bgStill || bgRaf) return;
        bgLast = 0;
        bgRaf = window.requestAnimationFrame(bgTick);
      };

      var bgStop = function () {
        if (!bgRaf) return;
        window.cancelAnimationFrame(bgRaf);
        bgRaf = 0;
      };

      bgResize();
      bgStart();

      if (window.matchMedia) {
        var bgMotionQuery = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        );
        var bgOnMotionChange = function () {
          bgStill =
            bgMotionQuery.matches ||
            root.getAttribute("data-motion") === "off";
          if (bgStill) {
            bgStop();
            bgRender();
          } else {
            bgStart();
          }
        };
        if (bgMotionQuery.addEventListener) {
          bgMotionQuery.addEventListener("change", bgOnMotionChange);
        } else if (bgMotionQuery.addListener) {
          bgMotionQuery.addListener(bgOnMotionChange);
        }
      }

      var bgResizeTimer = 0;
      window.addEventListener(
        "resize",
        function () {
          window.clearTimeout(bgResizeTimer);
          bgResizeTimer = window.setTimeout(function () {
            bgStop();
            bgResize();
            bgStart();
          }, 150);
        },
        { passive: true }
      );

      doc.addEventListener("visibilitychange", function () {
        bgRunning = !doc.hidden;
        if (doc.hidden) {
          bgStop();
        } else {
          bgStart();
        }
      });

      if (window.MutationObserver) {
        new MutationObserver(function () {
          if (bgStill) bgRender();
        }).observe(root, {
          attributes: true,
          attributeFilter: ["data-scheme"]
        });
      }
    } else {
      bgLayer.remove();
    }
  }

  /* 首页一言 ------------------------------------------------------------- */
  var hitokoto = $("[data-hitokoto]");
  if (hitokoto) {
    var renderHitokoto =
      window.__PURE_HITOKOTO_RENDER__ ||
      function (el, data) {
        if (!el || !data || !data.text) return false;
        var text = $(".hero-hitokoto-text", el);
        var source = $(".hero-hitokoto-source", el);
        if (text) text.textContent = "“" + data.text + "”";
        if (source) source.textContent = data.from ? "—— " + data.from : "";
        el.hidden = false;
        el.classList.add("is-ready");
        return true;
      };

    var cachedHitokoto = window.__PURE_HITOKOTO_CACHE__;
    var hasCachedHitokoto = !!(cachedHitokoto && cachedHitokoto.text);
    if (hasCachedHitokoto) {
      renderHitokoto(hitokoto, cachedHitokoto);
    }

    var hitokotoRequest = window.__PURE_HITOKOTO__;
    if (!hitokotoRequest) {
      if (window.__PURE_HITOKOTO_FETCH__) {
        hitokotoRequest = window.__PURE_HITOKOTO_FETCH__();
      } else {
        hitokotoRequest = fetch(
          "https://v1.hitokoto.cn/?encode=json&charset=utf-8",
          { credentials: "omit" }
        )
          .then(function (response) {
            if (!response.ok) throw new Error("Bad response");
            return response.json();
          })
          .then(function (data) {
            if (!data || !data.hitokoto) throw new Error("Empty hitokoto");
            return { text: data.hitokoto, from: data.from || "" };
          })
          .catch(function () {
            return null;
          });
      }
    }

    hitokotoRequest.then(function (data) {
      if (!data) {
        if (!hasCachedHitokoto) hitokoto.hidden = true;
        return;
      }
      // 有缓存时先用缓存渲染，后台请求只刷新下一次访问的内容，避免文字闪换。
      if (!hasCachedHitokoto) {
        renderHitokoto(hitokoto, data);
      }
    });
  }

  /* 文章外链悬停卡片 ----------------------------------------------------- */
  var linkPreviewEnabled =
    !window.__PURE__ || window.__PURE__.linkPreview !== false;
  var linkPreviewEndpoint =
    (window.__PURE__ && window.__PURE__.linkPreviewEndpoint) ||
    "/apis/api.hyperlink.halo.run/v1alpha1/link-detail?url={url}";
  var linkPreviewHover =
    window.matchMedia && window.matchMedia("(hover: hover)").matches;

  if (linkPreviewEnabled && linkPreviewHover && $(".prose")) {
    (function () {
      var preview = doc.createElement("div");
      preview.className = "link-preview";
      preview.id = "pure-link-preview";
      preview.setAttribute("role", "tooltip");
      preview.setAttribute("aria-hidden", "true");
      preview.innerHTML =
        '<div class="link-preview-media"><img alt="" loading="eager" decoding="async" /></div>' +
        '<div class="link-preview-body">' +
        '<p class="link-preview-title"></p>' +
        '<p class="link-preview-desc"></p>' +
        '<div class="link-preview-meta">' +
        '<img class="link-preview-icon" alt="" loading="eager" decoding="async" />' +
        '<span class="link-preview-domain"></span>' +
        '<span class="link-preview-kind">website</span>' +
        "</div></div>";
      doc.body.appendChild(preview);

      var media = $(".link-preview-media", preview);
      var image = $(".link-preview-media img", preview);
      var title = $(".link-preview-title", preview);
      var desc = $(".link-preview-desc", preview);
      var icon = $(".link-preview-icon", preview);
      var domain = $(".link-preview-domain", preview);

      var cache = {};
      var timer = 0;
      var activeLink = null;
      var token = 0;

      var hide = function () {
        token++;
        activeLink = null;
        window.clearTimeout(timer);
        preview.classList.remove("is-visible");
        preview.setAttribute("aria-hidden", "true");
        if (preview._link) {
          preview._link.removeAttribute("aria-describedby");
          preview._link = null;
        }
      };

      var isExternal = function (link) {
        var href = link.getAttribute("href") || "";
        if (!/^https?:\/\//i.test(href)) return false;
        if (link.closest("pre, code, .link-preview")) return false;
        if (link.querySelector("img, picture, video")) return false;
        if (link.hasAttribute("data-no-link-preview")) return false;
        try {
          var url = new URL(link.href, window.location.href);
          return url.origin !== window.location.origin;
        } catch (e) {
          return false;
        }
      };

      var absolute = function (value, base) {
        if (!value) return "";
        try {
          return new URL(value, base).href;
        } catch (e) {
          return value;
        }
      };

      var metaFor = function (link) {
        var url = link.href;
        if (Object.prototype.hasOwnProperty.call(cache, url)) {
          return Promise.resolve(cache[url]);
        }

        var storageKey = "pure-link-preview:" + url;
        var stored = null;
        try {
          stored = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        } catch (e) {
          stored = null;
        }
        if (
          stored &&
          (stored.title ||
            stored.description ||
            stored.image ||
            stored.icon)
        ) {
          cache[url] = stored;
          return Promise.resolve(stored);
        }

        var endpoint =
          linkPreviewEndpoint.indexOf("{url}") >= 0
            ? linkPreviewEndpoint.replace("{url}", encodeURIComponent(url))
            : linkPreviewEndpoint +
              (linkPreviewEndpoint.indexOf("?") >= 0 ? "&" : "?") +
              "url=" +
              encodeURIComponent(url);

        return fetch(endpoint, {
          credentials: "same-origin",
          headers: { Accept: "application/json" }
        })
          .then(function (response) {
            if (!response.ok) throw new Error("Bad response");
            return response.json();
          })
          .then(function (data) {
            if (
              !data ||
              (!data.title &&
                !data.description &&
                !data.image &&
                !data.icon)
            ) {
              throw new Error("Empty metadata");
            }
            var meta = {
              title: data.title || "",
              description: data.description || "",
              image: data.image || "",
              icon: data.icon || "",
              url: data.url || url
            };
            cache[url] = meta;
            try {
              sessionStorage.setItem(storageKey, JSON.stringify(meta));
            } catch (e) {
              /* ignore */
            }
            return meta;
          })
          .catch(function () {
            cache[url] = null;
            return null;
          });
      };

      var place = function (link) {
        var rect = link.getBoundingClientRect();
        var width = preview.offsetWidth;
        var height = preview.offsetHeight;
        var margin = 12;
        var gap = 10;
        var left = rect.left + rect.width / 2 - width / 2;
        var top = rect.top - height - gap;

        left = Math.max(
          margin,
          Math.min(left, window.innerWidth - width - margin)
        );
        if (top < margin) top = rect.bottom + gap;
        top = Math.max(
          margin,
          Math.min(top, window.innerHeight - height - margin)
        );

        preview.style.left = Math.round(left) + "px";
        preview.style.top = Math.round(top) + "px";
      };

      var show = function (link, meta) {
        var base = meta.url || link.href;
        var imageSrc = absolute(meta.image, base);
        // 标题和描述都为空时，封面多半是站点占位图（如微信公众号），不展示。
        if (!meta.title && !meta.description) imageSrc = "";
        var iconSrc = absolute(meta.icon, base);

        domain.textContent = (function () {
          try {
            return new URL(base).hostname.replace(/^www\./, "");
          } catch (e) {
            return "";
          }
        })();
        title.textContent =
          meta.title || link.textContent.trim() || domain.textContent;
        desc.textContent = meta.description || "";

        media.hidden = !imageSrc;
        image.hidden = !imageSrc;
        if (imageSrc) image.src = imageSrc;
        else image.removeAttribute("src");

        icon.hidden = !iconSrc;
        if (iconSrc) icon.src = iconSrc;
        else icon.removeAttribute("src");

        preview.classList.remove("is-visible");
        preview._link = link;
        link.setAttribute("aria-describedby", "pure-link-preview");
        place(link);
        preview.setAttribute("aria-hidden", "false");
        preview.classList.add("is-visible");
      };

      var open = function (link) {
        var current = ++token;
        metaFor(link).then(function (meta) {
          if (!meta || token !== current || activeLink !== link) return;
          show(link, meta);
        });
      };

      var schedule = function (link) {
        if (link === activeLink) return;
        hide();
        activeLink = link;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          if (activeLink === link) open(link);
        }, 120);
      };

      doc.addEventListener("mouseover", function (event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || !link.closest(".prose") || !isExternal(link)) return;
        schedule(link);
      });

      doc.addEventListener("mouseout", function (event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || link !== activeLink) return;
        if (event.relatedTarget && link.contains(event.relatedTarget)) return;
        hide();
      });

      doc.addEventListener("focusin", function (event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || !link.closest(".prose") || !isExternal(link)) return;
        schedule(link);
      });

      doc.addEventListener("focusout", function (event) {
        var link = event.target.closest && event.target.closest("a[href]");
        if (!link || link !== activeLink) return;
        if (event.relatedTarget && link.contains(event.relatedTarget)) return;
        hide();
      });

      doc.addEventListener("keydown", function (event) {
        if (event.key === "Escape") hide();
      });

      window.addEventListener("scroll", hide, { passive: true });
      window.addEventListener("resize", hide);

      image.addEventListener("error", function () {
        media.hidden = true;
      });
      icon.addEventListener("error", function () {
        icon.hidden = true;
      });
    })();
  }

  /* About 区 Markdown ---------------------------------------------------- */
  var aboutBody = $("[data-home-about]");
  if (aboutBody && window.marked && window.DOMPurify) {
    var rawMarkdown = (aboutBody.textContent || "").trim();
    if (rawMarkdown) {
      try {
        var parsedMarkdown = window.marked.parse(rawMarkdown, {
          gfm: true,
          breaks: true,
          renderer: {
            html: function () {
              return "";
            }
          }
        });
        var cleanMarkdown = window.DOMPurify.sanitize(parsedMarkdown, {
          ALLOWED_TAGS: [
            "p","br","h2","h3","h4","h5","h6","strong","em","del","a","img",
            "ul","ol","li","blockquote","code","pre","table","thead","tbody",
            "tr","th","td","hr","input"
          ],
          ALLOWED_ATTR: [
            "href","src","alt","title","type","checked","disabled","target","rel"
          ]
        });
        aboutBody.innerHTML = cleanMarkdown;
        aboutBody.classList.add("is-rendered");
        $$("a", aboutBody).forEach(function (link) {
          var href = link.getAttribute("href") || "";
          if (
            href.indexOf("http://") === 0 ||
            href.indexOf("https://") === 0
          ) {
            link.setAttribute("target", "_blank");
            link.setAttribute("rel", "noopener noreferrer");
          }
        });
      } catch (e) {
        /* 解析失败时保留原始文本 */
      }
    }
  }

  /* 返回顶部 ------------------------------------------------------------- */
  var backToTop = $("[data-back-to-top]");
  if (backToTop) {
    var backToTopPercent = $("[data-back-to-top-percent]", backToTop);
    var backToTopTicking = false;

    var updateBackToTop = function () {
      var scrollTop =
        window.scrollY || document.documentElement.scrollTop || 0;
      var maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      var ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      var percent = Math.round(ratio * 100);

      if (backToTopPercent) {
        backToTopPercent.textContent = String(percent);
      }
      backToTop.classList.toggle(
        "is-visible",
        maxScroll > 0 && scrollTop > 400
      );
      backToTop.classList.toggle("is-ended", percent >= 100);
    };

    var onBackToTopScroll = function () {
      if (backToTopTicking) return;
      backToTopTicking = true;
      window.requestAnimationFrame(function () {
        updateBackToTop();
        backToTopTicking = false;
      });
    };

    updateBackToTop();
    window.addEventListener("scroll", onBackToTopScroll, { passive: true });
    window.addEventListener("resize", onBackToTopScroll);

    backToTop.addEventListener("click", function () {
      var reduceMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    });
  }

  /* 瞬间内容标签：按标签名稳定分配颜色（与 modules/tag.html 的 Java hash 一致） */
  function colorMomentTags(scope) {
    $$(".moment-content .tag", scope || doc).forEach(function (tag) {
      if (tag.classList.contains("tag-pill")) return;
      if (tag.className.indexOf("tag-color-") !== -1) return;
      var label = (tag.textContent || "").trim();
      if (!label) return;
      var hash = 0;
      for (var i = 0; i < label.length; i++) {
        hash = (Math.imul(hash, 31) + label.charCodeAt(i)) | 0;
      }
      var index = ((hash % 12) + 12) % 12;
      tag.classList.add("tag-color-" + index);
    });
  }

  colorMomentTags(doc);

  /* 瞬间：卡片墙（最短列分配，第一行保持最新三条） --------------------- */
  var momentWall = $("[data-moment-wall]");
  if (momentWall) {
    var wallColumnCount = 0;

    function momentWallColumns() {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 640) return 2;
      return 1;
    }

    function shortestMomentColumn() {
      var columns = $$(".moment-column", momentWall);
      if (!columns.length) return null;
      var target = columns[0];
      for (var i = 1; i < columns.length; i++) {
        if (columns[i].offsetHeight < target.offsetHeight) {
          target = columns[i];
        }
      }
      return target;
    }

    function syncMomentExpand() {
      $$("[data-moment-expand]", momentWall).forEach(function (btn) {
        var card = btn.closest(".moment-card");
        var content = card ? $(".moment-content", card) : null;
        if (!content) return;
        if (content.classList.contains("is-expanded")) {
          btn.hidden = false;
          return;
        }
        btn.hidden = content.scrollHeight <= content.clientHeight + 1;
      });
    }

    function layoutMomentWall() {
      var count = momentWallColumns();
      if (count === wallColumnCount) return;
      wallColumnCount = count;

      var cards = $$(".moment-card", momentWall);
      $$(".moment-column", momentWall).forEach(function (col) {
        col.remove();
      });

      var columns = [];
      for (var i = 0; i < count; i++) {
        var col = doc.createElement("div");
        col.className = "moment-column";
        momentWall.appendChild(col);
        columns.push(col);
      }

      cards.forEach(function (card) {
        var target = columns[0];
        for (var j = 1; j < columns.length; j++) {
          if (columns[j].offsetHeight < target.offsetHeight) {
            target = columns[j];
          }
        }
        target.appendChild(card);
      });

      momentWall.classList.add("is-laid-out");
      syncMomentExpand();
    }

    layoutMomentWall();

    var momentWallTimer = null;
    window.addEventListener("resize", function () {
      if (momentWallTimer) window.clearTimeout(momentWallTimer);
      momentWallTimer = window.setTimeout(layoutMomentWall, 150);
    });

    momentWall.addEventListener("click", function (event) {
      var target = event.target;
      var btn = target && target.closest ? target.closest("[data-moment-expand]") : null;
      if (!btn) return;
      var card = btn.closest(".moment-card");
      var content = card ? $(".moment-content", card) : null;
      if (!content) return;
      var expanded = content.classList.toggle("is-expanded");
      btn.setAttribute("aria-expanded", expanded ? "true" : "false");
      btn.textContent = expanded
        ? btn.getAttribute("data-collapse-label")
        : btn.getAttribute("data-expand-label");
    });

    /* 加载更多：抓取下一页 HTML，复用服务端卡片节点 ------------------- */
    var pagination = $(".pagination");
    var loadMoreBtn = $("[data-moment-load-more]");
    var loadMoreStatus = $("[data-moment-load-more-status]");
    var loadMoreLabelEl = loadMoreBtn
      ? $("[data-moment-load-more-label]", loadMoreBtn)
      : null;
    var loadMoreWrap = loadMoreBtn
      ? loadMoreBtn.closest(".moment-load-more")
      : null;
    var loadMoreLabel = loadMoreLabelEl ? loadMoreLabelEl.textContent : "";
    var sentinel = $("[data-moment-sentinel]");
    var canLoadMore = !!(window.fetch && window.DOMParser);
    var nextMomentUrl = null;
    var loadingMore = false;
    var autoLoadPaused = false;
    var autoLoadObserver = null;

    if (loadMoreWrap && window.__PURE__ && window.__PURE__.motion === false) {
      loadMoreWrap.classList.add("is-static");
    }

    if (pagination) {
      var nextLink = $('a[rel="next"]', pagination);
      nextMomentUrl = nextLink ? nextLink.getAttribute("href") : null;
    }

    /* 只有在能用「加载更多」接管下一页时才隐藏分页：
       直接访问末页、或不支持 fetch 时，分页照常保留。 */
    var useLoadMore = !!(canLoadMore && nextMomentUrl);

    if (pagination && useLoadMore) {
      pagination.hidden = true;
    }

    function setLoadMoreLoading(loading) {
      if (!loadMoreBtn) return;
      loadMoreBtn.classList.toggle("is-loading", loading);
      if (loading) {
        loadMoreBtn.setAttribute("aria-busy", "true");
        if (loadMoreLabelEl) {
          loadMoreLabelEl.textContent =
            loadMoreBtn.getAttribute("data-loading-label") || "Loading…";
        }
      } else {
        loadMoreBtn.removeAttribute("aria-busy");
        if (loadMoreLabelEl) loadMoreLabelEl.textContent = loadMoreLabel;
      }
    }

    function finishMomentLoad() {
      if (!loadMoreBtn) return;
      var hadFocus = doc.activeElement === loadMoreBtn;
      setLoadMoreLoading(false);
      loadMoreBtn.hidden = true;
      if (loadMoreStatus) {
        loadMoreStatus.textContent =
          loadMoreBtn.getAttribute("data-no-more-label") || "";
        loadMoreStatus.hidden = false;
        if (hadFocus && loadMoreStatus.focus) {
          loadMoreStatus.focus();
        }
      }
      if (autoLoadObserver) {
        autoLoadObserver.disconnect();
        autoLoadObserver = null;
      }
    }

    function momentFetchUrl(url) {
      var lang = root.getAttribute("lang");
      if (!lang) return url;
      try {
        var parsedUrl = new URL(url, window.location.href);
        parsedUrl.searchParams.set("language", lang);
        return parsedUrl.pathname + parsedUrl.search;
      } catch (e) {
        return url;
      }
    }

    function sentinelNearViewport() {
      if (!sentinel) return false;
      var rect = sentinel.getBoundingClientRect();
      var viewport = window.innerHeight || doc.documentElement.clientHeight;
      return rect.top <= viewport + 200;
    }

    function maybeAutoLoad() {
      if (autoLoadPaused || loadingMore || !nextMomentUrl) return;
      if (!sentinelNearViewport()) return;
      loadMoreMoments();
    }

    function loadMoreMoments() {
      if (loadingMore || !nextMomentUrl) return;
      loadingMore = true;
      loadMoreBtn.disabled = true;
      setLoadMoreLoading(true);

      fetch(momentFetchUrl(nextMomentUrl), { credentials: "same-origin" })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.text();
        })
        .then(function (html) {
          var parsed = new DOMParser().parseFromString(html, "text/html");
          var cards = $$(".moment-card", parsed);
          var parsedNext = $('.pagination a[rel="next"]', parsed);
          nextMomentUrl = parsedNext
            ? parsedNext.getAttribute("href")
            : null;

          /* 按瞬间名称去重：翻页期间若新发布了内容，
             偏移分页会重复返回上一页末尾的卡片。 */
          var seen = {};
          $$(".moment-card", momentWall).forEach(function (card) {
            var key = card.getAttribute("data-moment-name");
            if (key) seen[key] = true;
          });

          var appended = 0;
          cards.forEach(function (card) {
            var key = card.getAttribute("data-moment-name");
            if (key && seen[key]) return;
            seen[key] = true;

            var imported = doc.importNode(card, true);
            var column = shortestMomentColumn();
            if (column) {
              column.appendChild(imported);
            } else {
              momentWall.appendChild(imported);
            }
            appended++;
          });

            if (appended) {
              colorMomentTags(momentWall);
              formatRelativeTimes(momentWall);
              bindZoomableImages(momentWall);
              syncMomentExpand();
              syncMomentLikes(momentWall);
            }

          if (!nextMomentUrl) {
            finishMomentLoad();
          } else {
            setLoadMoreLoading(false);
            loadMoreBtn.disabled = false;
            window.setTimeout(maybeAutoLoad, 80);
          }
        })
        .catch(function () {
          setLoadMoreLoading(false);
          loadMoreBtn.disabled = false;
          loadMoreBtn.hidden = false;
          if (loadMoreLabelEl) {
            loadMoreLabelEl.textContent =
              loadMoreBtn.getAttribute("data-error-label") || "Retry";
          }
          autoLoadPaused = true;
        })
        .then(function () {
          loadingMore = false;
        });
    }

    if (loadMoreBtn) {
      if (useLoadMore) {
        if (loadMoreWrap) loadMoreWrap.hidden = false;
        loadMoreBtn.hidden = false;

        loadMoreBtn.addEventListener("click", function () {
          autoLoadPaused = false;
          loadMoreMoments();
        });

        if (sentinel && typeof window.IntersectionObserver === "function") {
          autoLoadObserver = new IntersectionObserver(
            function (entries) {
              for (var i = 0; i < entries.length; i++) {
                if (entries[i].isIntersecting) {
                  maybeAutoLoad();
                  break;
                }
              }
            },
            { rootMargin: "0px 0px 200px 0px" }
          );
          autoLoadObserver.observe(sentinel);
        }
      } else if (loadMoreWrap) {
        loadMoreWrap.hidden = true;
      }
    }
  }

  /* 瞬间：点赞（一次性，localStorage 记忆） ----------------------------- */
  function momentLikeLabel(btn, liked) {
    return liked
      ? btn.getAttribute("data-liked-label") || "Liked"
      : btn.getAttribute("data-like-label") || "Like";
  }

  function syncMomentLikes(scope) {
    $$("[data-moment-like]", scope || doc).forEach(function (btn) {
      var name = btn.getAttribute("data-moment-name");
      if (!name) return;
      var liked = false;
      try {
        liked =
          window.localStorage.getItem("pure:moment-liked:" + name) === "1";
      } catch (e) {
        /* ignore */
      }
      btn.classList.toggle("is-liked", liked);
      btn.setAttribute("aria-pressed", liked ? "true" : "false");
      btn.disabled = liked;
      var label = momentLikeLabel(btn, liked);
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    });
  }

  syncMomentLikes(doc);

  doc.addEventListener("click", function (event) {
    var target = event.target;
    var btn =
      target && target.closest ? target.closest("[data-moment-like]") : null;
    if (!btn || btn.disabled) return;

    var name = btn.getAttribute("data-moment-name");
    if (!name) return;

    var countEl = $("[data-moment-like-count]", btn);
    var count = countEl ? parseInt(countEl.textContent, 10) || 0 : 0;

    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");

    fetch("/apis/api.halo.run/v1alpha1/trackers/upvote", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        group: "moment.halo.run",
        plural: "moments",
        name: name,
      }),
    })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
      })
      .then(function () {
        if (countEl) countEl.textContent = String(count + 1);
        btn.classList.add("is-liked");
        btn.setAttribute("aria-pressed", "true");
        var label = momentLikeLabel(btn, true);
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
        try {
          window.localStorage.setItem("pure:moment-liked:" + name, "1");
        } catch (e) {
          /* ignore */
        }
      })
      .catch(function () {
        /* 失败恢复可点击，保持未赞状态 */
        btn.disabled = false;
      })
      .then(function () {
        btn.removeAttribute("aria-busy");
      });
  });

  /* 瞬间：peek 弹窗（?peek=<name>，iframe 加载详情页） ------------------ */
  var peekDialog = $("[data-moment-peek-dialog]");
  if (peekDialog) {
    var peekFrame = $("[data-moment-peek-frame]", peekDialog);
    var peekExpand = $("[data-moment-peek-expand]", peekDialog);
    var peekClose = $("[data-moment-peek-close]", peekDialog);
    var peekPushed = false;
    var peekFromHistory = false;
    var peekActive = false;
    var peekCurrent = null;
    var peekBodyOverflow = "";

    function peekParam() {
      try {
        return new URL(window.location.href).searchParams.get("peek");
      } catch (e) {
        return null;
      }
    }

    function peekLanguage() {
      return root.getAttribute("lang") || "";
    }

    function peekUrl(name, comments) {
      var url = "/moments/" + encodeURIComponent(name) + "?peek=1";
      var lang = peekLanguage();
      if (lang) {
        url += "&language=" + encodeURIComponent(lang);
      }
      if (comments) {
        url += "#comments";
      }
      return url;
    }

    function peekDetailUrl(name) {
      var url = "/moments/" + encodeURIComponent(name);
      var lang = peekLanguage();
      if (lang) {
        url += "?language=" + encodeURIComponent(lang);
      }
      return url;
    }

    function setPeekParam(name, mode) {
      try {
        var url = new URL(window.location.href);
        if (name) {
          url.searchParams.set("peek", name);
        } else {
          url.searchParams.delete("peek");
        }
        if (mode === "push") {
          window.history.pushState({ peek: name || null }, "", url.toString());
        } else {
          window.history.replaceState(window.history.state, "", url.toString());
        }
      } catch (e) {
        /* ignore */
      }
    }

    function openPeek(name, comments, push) {
      if (!name || !peekFrame || peekActive) return;
      peekActive = true;
      peekCurrent = name;
      peekFrame.src = peekUrl(name, comments);
      if (peekExpand) {
        peekExpand.href = peekDetailUrl(name);
      }
      if (!peekDialog.open) {
        peekBodyOverflow = doc.body.style.overflow;
        try {
          if (typeof peekDialog.showModal === "function") {
            peekDialog.showModal();
          } else {
            peekDialog.setAttribute("open", "");
          }
        } catch (e) {
          peekDialog.setAttribute("open", "");
        }
        doc.body.style.overflow = "hidden";
      }
      if (push) {
        peekPushed = true;
        setPeekParam(name, "push");
      }
    }

    function cleanupPeek() {
      if (peekFrame) {
        /* 用 about:blank 明确卸载 iframe，跨浏览器停止媒体播放 */
        peekFrame.src = "about:blank";
      }
      peekCurrent = null;
      doc.body.style.overflow = peekBodyOverflow;
    }

    function finishPeekClose() {
      cleanupPeek();
      if (peekFromHistory) {
        peekFromHistory = false;
        peekPushed = false;
        return;
      }
      if (peekPushed) {
        peekPushed = false;
        try {
          window.history.back();
        } catch (e) {
          /* ignore */
        }
        window.setTimeout(function () {
          if (peekParam()) {
            setPeekParam(null, "replace");
          }
        }, 250);
      } else {
        setPeekParam(null, "replace");
      }
    }

    function closePeek() {
      if (!peekActive) return;
      peekActive = false;
      if (peekDialog.open) {
        peekDialog.close();
      }
      finishPeekClose();
    }

    /* 某些环境不会派发 dialog 的 close 事件，这里只做兜底；
       正常关闭路径（按钮 / 遮罩 / Esc / 放大）都会显式调用 closePeek。 */
    peekDialog.addEventListener("close", function () {
      if (peekActive) {
        closePeek();
      }
    });

    peekDialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closePeek();
    });

    doc.addEventListener("keydown", function (event) {
      if (peekActive && event.key === "Escape") {
        event.preventDefault();
        closePeek();
      }
    });

    /* 焦点在 iframe 内时 Esc 不会冒泡到父页面，这里补一份 */
    if (peekFrame) {
      peekFrame.addEventListener("load", function () {
        try {
          var innerDoc = peekFrame.contentDocument;
          if (!innerDoc || innerDoc.__purePeekEsc) return;
          innerDoc.__purePeekEsc = true;
          innerDoc.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
              event.preventDefault();
              closePeek();
            }
          });
        } catch (e) {
          /* ignore */
        }
      });
    }

    peekDialog.addEventListener("click", function (event) {
      if (event.target === peekDialog) {
        closePeek();
      }
    });

    if (peekClose) {
      peekClose.addEventListener("click", closePeek);
    }

    if (peekExpand) {
      peekExpand.addEventListener("click", function () {
        window.setTimeout(closePeek, 0);
      });
    }

    doc.addEventListener("click", function (event) {
      var target = event.target;
      var link =
        target && target.closest ? target.closest("[data-moment-peek]") : null;
      if (!link) return;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0 ||
        peekActive
      ) {
        return;
      }
      var name = link.getAttribute("data-moment-name");
      if (!name) return;
      event.preventDefault();
      openPeek(name, link.hasAttribute("data-moment-peek-comments"), true);
    });

    window.addEventListener("popstate", function () {
      var name = peekParam();
      if (name) {
        if (!peekActive) {
          openPeek(name, false, false);
        } else if (name !== peekCurrent && peekFrame) {
          /* 历史记录切到另一个 peek：只换内容，不重新 push */
          peekCurrent = name;
          peekFrame.src = peekUrl(name, false);
          if (peekExpand) {
            peekExpand.href = peekDetailUrl(name);
          }
        }
      } else if (peekActive) {
        peekFromHistory = true;
        closePeek();
      }
    });

    var initialPeek = peekParam();
    if (initialPeek) {
      openPeek(initialPeek, false, false);
    } else if (initialPeek !== null) {
      /* ?peek= 空值：清掉无效参数 */
      setPeekParam(null, "replace");
    }
  }

  /* 瞬间：相对时间（跟随页面语言，30 天内显示相对时间） ----------------- */
  function formatRelativeTimes(scope) {
    var timeNodes = $$("time[data-relative-time]", scope || doc);
    if (!timeNodes.length || !window.Intl || !window.Intl.RelativeTimeFormat) {
      return;
    }
    var formatter;
    try {
      formatter = new Intl.RelativeTimeFormat(
        root.getAttribute("lang") || "zh-CN",
        { numeric: "auto" }
      );
    } catch (e) {
      return;
    }
    var units = [
      ["day", 86400000],
      ["hour", 3600000],
      ["minute", 60000],
      ["second", 1000]
    ];
    timeNodes.forEach(function (el) {
      var stamp = Number(el.getAttribute("data-timestamp"));
      if (!stamp) {
        stamp = Date.parse(el.getAttribute("datetime") || "");
      }
      if (!stamp) return;
      var diff = stamp - Date.now();
      var abs = Math.abs(diff);
      if (abs >= 30 * 86400000) return;
      for (var i = 0; i < units.length; i++) {
        var unit = units[i][0];
        var size = units[i][1];
        if (abs >= size || unit === "second") {
          el.textContent = formatter.format(Math.round(diff / size), unit);
          break;
        }
      }
    });
  }

  formatRelativeTimes(doc);
})();
