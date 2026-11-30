(function () {
  "use strict";

  var data = window.SITE || { title: "My Videos", categories: [] };
  var sidebar = document.getElementById("sidebar");
  var content = document.getElementById("content");
  var toggle = document.getElementById("menu-toggle");

  document.getElementById("site-title").textContent = data.title;

  // ---- helpers ------------------------------------------------------
  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (kid) { node.appendChild(kid); });
    return node;
  }

  function slugify(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function isPlaceholder(v) {
    return /^REPLACE/i.test(v.id);
  }

  // Flat list (in menu order) so Previous / Next can walk every video.
  var flat = [];
  data.categories.forEach(function (cat) {
    cat.slug = slugify(cat.name);
    cat.videos.forEach(function (v) {
      v.category = cat;
      flat.push(v);
    });
  });

  function findVideo(id) {
    for (var i = 0; i < flat.length; i++) if (flat[i].id === id) return i;
    return -1;
  }

  // ---- sidebar ------------------------------------------------------
  function buildSidebar() {
    sidebar.textContent = "";
    sidebar.appendChild(el("a", { href: "#", "data-route": "" , class: "nav-home", text: "Home" }));

    data.categories.forEach(function (cat) {
      var summary = el("summary", { text: cat.name });
      var list = el("ul");
      cat.videos.forEach(function (v) {
        var li = el("li");
        li.appendChild(el("a", { href: "#" + v.id, "data-route": v.id, text: v.title }));
        list.appendChild(li);
      });
      var details = el("details", { "data-cat": cat.slug }, [summary, list]);
      details.open = true;
      sidebar.appendChild(details);
    });
  }

  function markActive(route, cat) {
    var links = sidebar.querySelectorAll("a[data-route]");
    Array.prototype.forEach.call(links, function (a) {
      if (a.getAttribute("data-route") === route) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (cat) {
      var d = sidebar.querySelector('details[data-cat="' + cat.slug + '"]');
      if (d) d.open = true;
    }
  }

  // ---- views --------------------------------------------------------
  function card(v) {
    var thumb = isPlaceholder(v)
      ? el("div", { class: "thumb placeholder", text: "Add video ID" })
      : el("img", {
          class: "thumb",
          src: "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/mqdefault.jpg",
          alt: "",
          loading: "lazy"
        });
    var a = el("a", { href: "#" + v.id, class: "card" }, [
      thumb,
      el("span", { class: "card-title", text: v.title })
    ]);
    return a;
  }

  function grid(videos) {
    var g = el("div", { class: "grid" });
    videos.forEach(function (v) { g.appendChild(card(v)); });
    return g;
  }

  function showHome() {
    content.textContent = "";
    content.appendChild(el("h1", { text: data.title }));
    if (data.intro) content.appendChild(el("p", { class: "lede", text: data.intro }));
    data.categories.forEach(function (cat) {
      content.appendChild(el("h2", { text: cat.name }));
      content.appendChild(grid(cat.videos));
    });
    document.title = data.title;
    markActive("", null);
  }

  function showCategory(slug) {
    var cat = data.categories.filter(function (c) { return c.slug === slug; })[0];
    if (!cat) return showHome();
    content.textContent = "";
    content.appendChild(el("h1", { text: cat.name }));
    content.appendChild(grid(cat.videos));
    document.title = cat.name + " – " + data.title;
    markActive("/" + slug, cat);
  }

  function showVideo(index) {
    var v = flat[index];
    content.textContent = "";

    var frame = el("div", { class: "player" });
    if (isPlaceholder(v)) {
      frame.classList.add("placeholder");
      frame.appendChild(el("p", {
        text: "This is a placeholder. Put a real YouTube video ID in videos.js to show the player."
      }));
    } else {
      frame.appendChild(el("iframe", {
        src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.id) + "?rel=0",
        title: v.title,
        allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
        referrerpolicy: "strict-origin-when-cross-origin",
        allowfullscreen: "",
        loading: "lazy"
      }));
    }
    content.appendChild(frame);

    content.appendChild(el("h1", { text: v.title }));
    content.appendChild(el("p", { class: "crumb" }, [
      el("a", { href: "#/" + v.category.slug, text: v.category.name })
    ]));
    if (v.description) content.appendChild(el("p", { text: v.description }));

    if (!isPlaceholder(v)) {
      content.appendChild(el("p", {}, [
        el("a", {
          href: "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id),
          target: "_blank",
          rel: "noopener",
          text: "Watch on YouTube"
        })
      ]));
    }

    var pager = el("div", { class: "pager" });
    if (index > 0) {
      pager.appendChild(el("a", { href: "#" + flat[index - 1].id, class: "prev", text: "← " + flat[index - 1].title }));
    }
    if (index < flat.length - 1) {
      pager.appendChild(el("a", { href: "#" + flat[index + 1].id, class: "next", text: flat[index + 1].title + " →" }));
    }
    content.appendChild(pager);

    document.title = v.title + " – " + data.title;
    markActive(v.id, v.category);
  }

  // ---- routing ------------------------------------------------------
  function route() {
    var hash = decodeURIComponent(location.hash.slice(1));
    if (hash.charAt(0) === "/") showCategory(hash.slice(1));
    else if (hash && findVideo(hash) !== -1) showVideo(findVideo(hash));
    else showHome();

    closeMenu();
    window.scrollTo(0, 0);
  }

  // ---- mobile menu --------------------------------------------------
  function closeMenu() {
    document.body.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.addEventListener("click", function () {
    var open = document.body.classList.toggle("menu-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  buildSidebar();
  window.addEventListener("hashchange", route);
  route();
})();
