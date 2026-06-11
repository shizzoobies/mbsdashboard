// MBS Provider Hub dashboard.
// Fetches the active link set, groups it by category, renders the card grid,
// and filters live from the search box. Vanilla JS, no dependencies.
(function () {
  "use strict";

  var grid = document.getElementById("grid");
  var searchInput = document.getElementById("search-input");
  var cards = []; // { el, haystack }

  // Tile colors for cards with no image. Chosen from the title so a card keeps
  // the same color across reloads. All pulled from the MBS palette.
  var TILE_COLORS = ["#7D8C7B", "#C27A63", "#B8956A", "#5C5753", "#6A7868", "#A5654E"];

  function tileColor(title) {
    var h = 0;
    for (var i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
    return TILE_COLORS[h % TILE_COLORS.length];
  }

  function isPlaceholder(url) {
    return !url || url === "#";
  }

  function initialTile(title) {
    var tile = document.createElement("div");
    tile.className = "card__initial";
    tile.style.backgroundColor = tileColor(title);
    tile.setAttribute("aria-hidden", "true");
    tile.textContent = (title.trim().charAt(0) || "?").toUpperCase();
    return tile;
  }

  function makeCard(link) {
    var card = document.createElement("a");
    card.className = "card";
    var placeholder = isPlaceholder(link.url);

    if (placeholder) {
      card.classList.add("card--pending");
      card.href = "#";
      card.setAttribute("aria-disabled", "true");
      card.addEventListener("click", function (e) { e.preventDefault(); });
    } else {
      card.href = link.url;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    }

    var media = document.createElement("div");
    media.className = "card__media";
    if (link.image_url) {
      var img = document.createElement("img");
      img.src = link.image_url;
      img.alt = link.title;
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        media.replaceChildren(initialTile(link.title));
      });
      media.appendChild(img);
    } else {
      media.appendChild(initialTile(link.title));
    }

    var body = document.createElement("div");
    body.className = "card__body";

    var title = document.createElement("h3");
    title.className = "card__title";
    title.textContent = link.title;
    body.appendChild(title);

    if (link.description) {
      var desc = document.createElement("p");
      desc.className = "card__desc";
      desc.textContent = link.description;
      body.appendChild(desc);
    }

    if (placeholder) {
      var tag = document.createElement("span");
      tag.className = "card__flag";
      tag.textContent = "Link not set";
      body.appendChild(tag);
    }

    card.appendChild(media);
    card.appendChild(body);

    cards.push({
      el: card,
      haystack: (link.title + " " + (link.description || "") + " " + (link.category || "")).toLowerCase(),
    });
    return card;
  }

  function section(name, items) {
    var sec = document.createElement("section");
    sec.className = "cat";
    if (name) {
      var header = document.createElement("div");
      header.className = "cat__header";
      var label = document.createElement("h2");
      label.className = "cat__title";
      label.textContent = name;
      header.appendChild(label);
      var count = document.createElement("span");
      count.className = "cat__count";
      count.textContent = String(items.length);
      header.appendChild(count);
      sec.appendChild(header);
    }
    var holder = document.createElement("div");
    holder.className = "cards";
    items.forEach(function (link) { holder.appendChild(makeCard(link)); });
    sec.appendChild(holder);
    return sec;
  }

  function render(links) {
    cards = [];
    grid.replaceChildren();

    if (!links.length) {
      showState("No links yet. Add some from Manage links.");
      return;
    }

    var groups = [];
    var byName = {};
    var ungrouped = [];
    links.forEach(function (link) {
      var cat = (link.category || "").trim();
      if (!cat) { ungrouped.push(link); return; }
      if (!Object.prototype.hasOwnProperty.call(byName, cat)) {
        byName[cat] = { name: cat, items: [] };
        groups.push(byName[cat]);
      }
      byName[cat].items.push(link);
    });

    groups.forEach(function (g) { grid.appendChild(section(g.name, g.items)); });
    if (ungrouped.length) { grid.appendChild(section("", ungrouped)); }
  }

  function showState(message) {
    grid.replaceChildren();
    var p = document.createElement("p");
    p.className = "state";
    p.setAttribute("role", "status");
    p.textContent = message;
    grid.appendChild(p);
  }

  function applyFilter() {
    var q = searchInput.value.trim().toLowerCase();
    cards.forEach(function (c) {
      c.el.style.display = !q || c.haystack.indexOf(q) !== -1 ? "" : "none";
    });
    document.querySelectorAll(".cat").forEach(function (sec) {
      var visible = false;
      sec.querySelectorAll(".card").forEach(function (card) {
        if (card.style.display !== "none") visible = true;
      });
      sec.style.display = visible ? "" : "none";
    });
  }

  searchInput.addEventListener("input", applyFilter);

  fetch("/api/links", { headers: { Accept: "application/json" } })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (links) { render(Array.isArray(links) ? links : []); })
    .catch(function () { showState("Could not load links. Refresh to try again."); });
})();
