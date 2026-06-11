// MBS Provider Hub admin. Token-gated CRUD for the link grid. Vanilla JS.
// The token lives in sessionStorage for the tab session and rides along as a
// bearer header on every request. It is never written into the page markup.
(function () {
  "use strict";

  var TOKEN_KEY = "mbs_hub_token";
  var token = sessionStorage.getItem(TOKEN_KEY) || "";
  var editingId = null;
  var links = [];

  var el = function (id) { return document.getElementById(id); };

  var loginView = el("login");
  var appView = el("app");
  var loginForm = el("login-form");
  var tokenInput = el("token");
  var loginError = el("login-error");

  var form = el("link-form");
  var f = {
    title: el("f-title"),
    description: el("f-description"),
    url: el("f-url"),
    category: el("f-category"),
    image_url: el("f-image"),
    file: el("f-file"),
    active: el("f-active"),
  };
  var editorTitle = el("editor-title");
  var saveBtn = el("save-btn");
  var cancelBtn = el("cancel-btn");
  var formError = el("form-error");
  var uploadStatus = el("upload-status");
  var preview = el("preview");
  var listEl = el("list");
  var listCount = el("list-count");
  var catOptions = el("category-options");

  // ---- API helpers ----
  function api(method, path, body) {
    var opts = { method: method, headers: { Authorization: "Bearer " + token } };
    if (body !== undefined) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    return fetch(path, opts).then(handle);
  }
  function handle(r) {
    if (r.status === 401) { signOut(); throw new Error("Session expired. Sign in again."); }
    return r.text().then(function (t) {
      var data = t ? JSON.parse(t) : null;
      if (!r.ok) throw new Error((data && data.error) || ("Request failed (" + r.status + ")."));
      return data;
    });
  }
  function showFormError(err) {
    formError.textContent = err && err.message ? err.message : "Something went wrong.";
    formError.hidden = false;
  }

  // ---- Auth ----
  function showApp() { loginView.hidden = true; appView.hidden = false; loadLinks(); }
  function signOut() {
    token = "";
    sessionStorage.removeItem(TOKEN_KEY);
    appView.hidden = true;
    loginView.hidden = false;
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    loginError.hidden = true;
    var candidate = tokenInput.value.trim();
    if (!candidate) return;
    token = candidate;
    fetch("/api/auth", { headers: { Authorization: "Bearer " + token } })
      .then(function (r) {
        if (!r.ok) throw new Error("That token was not accepted.");
        sessionStorage.setItem(TOKEN_KEY, token);
        tokenInput.value = "";
        showApp();
      })
      .catch(function (err) {
        token = "";
        loginError.textContent = err.message;
        loginError.hidden = false;
      });
  });

  el("logout").addEventListener("click", signOut);

  // ---- Load and render the list ----
  function loadLinks() {
    api("GET", "/api/links?all=1").then(function (rows) {
      links = Array.isArray(rows) ? rows : [];
      renderList();
      refreshCategories();
    }).catch(function (err) { listEl.textContent = err.message; });
  }

  function refreshCategories() {
    var seen = {};
    catOptions.replaceChildren();
    links.forEach(function (l) {
      var c = (l.category || "").trim();
      if (c && !seen[c]) {
        seen[c] = true;
        var o = document.createElement("option");
        o.value = c;
        catOptions.appendChild(o);
      }
    });
  }

  function groupByCategory(rows) {
    var groups = [];
    var byName = {};
    var ungrouped = [];
    rows.forEach(function (l) {
      var c = (l.category || "").trim();
      if (!c) { ungrouped.push(l); return; }
      if (!Object.prototype.hasOwnProperty.call(byName, c)) {
        byName[c] = { name: c, items: [] };
        groups.push(byName[c]);
      }
      byName[c].items.push(l);
    });
    if (ungrouped.length) groups.push({ name: "Ungrouped", items: ungrouped });
    return groups;
  }

  function renderList() {
    listEl.replaceChildren();
    listCount.textContent = links.length + (links.length === 1 ? " link" : " links");
    if (!links.length) { listEl.textContent = "No links yet. Add one on the left."; return; }
    groupByCategory(links).forEach(function (g) {
      var head = document.createElement("div");
      head.className = "list-group";
      head.textContent = g.name;
      listEl.appendChild(head);
      g.items.forEach(function (l, i) { listEl.appendChild(row(l, g.items, i)); });
    });
  }

  function row(link, siblings, index) {
    var wrap = document.createElement("div");
    wrap.className = "row" + (link.is_active ? "" : " row--off");

    var order = document.createElement("div");
    order.className = "row__order";
    var up = iconBtn("Move up", "M18 15l-6-6-6 6");
    var down = iconBtn("Move down", "M6 9l6 6 6-6");
    up.disabled = index === 0;
    down.disabled = index === siblings.length - 1;
    up.addEventListener("click", function () { reorder(siblings, index, -1); });
    down.addEventListener("click", function () { reorder(siblings, index, 1); });
    order.appendChild(up);
    order.appendChild(down);

    var thumb = document.createElement("div");
    thumb.className = "row__thumb";
    if (link.image_url) {
      var img = document.createElement("img");
      img.src = link.image_url;
      img.alt = "";
      thumb.appendChild(img);
    } else {
      thumb.classList.add("row__thumb--initial");
      thumb.textContent = (link.title.trim().charAt(0) || "?").toUpperCase();
    }

    var meta = document.createElement("div");
    meta.className = "row__meta";
    var t = document.createElement("div");
    t.className = "row__title";
    t.textContent = link.title;
    var u = document.createElement("div");
    u.className = "row__url";
    u.textContent = link.url === "#" ? "No URL set" : link.url;
    meta.appendChild(t);
    meta.appendChild(u);

    var actions = document.createElement("div");
    actions.className = "row__actions";
    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "pill " + (link.is_active ? "pill--on" : "pill--off");
    toggle.textContent = link.is_active ? "Active" : "Hidden";
    toggle.addEventListener("click", function () { toggleActive(link); });
    var edit = textBtn("Edit");
    edit.addEventListener("click", function () { startEdit(link); });
    var del = textBtn("Delete");
    del.classList.add("danger");
    del.addEventListener("click", function () { removeLink(link); });
    actions.appendChild(toggle);
    actions.appendChild(edit);
    actions.appendChild(del);

    wrap.appendChild(order);
    wrap.appendChild(thumb);
    wrap.appendChild(meta);
    wrap.appendChild(actions);
    return wrap;
  }

  function iconBtn(label, path) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "icon-btn";
    b.title = label;
    b.setAttribute("aria-label", label);
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.4");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    var p = document.createElementNS(ns, "path");
    p.setAttribute("d", path);
    svg.appendChild(p);
    b.appendChild(svg);
    return b;
  }

  function textBtn(label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "link-btn";
    b.textContent = label;
    return b;
  }

  // ---- Reorder: normalize sort_order to 1..n after the move ----
  function reorder(siblings, index, dir) {
    var newIndex = index + dir;
    if (newIndex < 0 || newIndex >= siblings.length) return;
    var arr = siblings.slice();
    arr.splice(newIndex, 0, arr.splice(index, 1)[0]);
    var writes = [];
    arr.forEach(function (l, i) {
      if (l.sort_order !== i + 1) writes.push(api("PUT", "/api/links/" + l.id, { sort_order: i + 1 }));
    });
    if (!writes.length) return;
    Promise.all(writes).then(loadLinks).catch(showFormError);
  }

  function toggleActive(link) {
    api("PUT", "/api/links/" + link.id, { is_active: link.is_active ? 0 : 1 })
      .then(loadLinks).catch(showFormError);
  }

  function removeLink(link) {
    if (!window.confirm('Delete "' + link.title + '"? This cannot be undone.')) return;
    api("DELETE", "/api/links/" + link.id).then(function () {
      if (editingId === link.id) resetForm();
      loadLinks();
    }).catch(showFormError);
  }

  // ---- Editor ----
  function startEdit(link) {
    editingId = link.id;
    f.title.value = link.title || "";
    f.description.value = link.description || "";
    f.url.value = link.url === "#" ? "" : (link.url || "");
    f.category.value = link.category || "";
    f.image_url.value = link.image_url || "";
    f.active.checked = !!link.is_active;
    editorTitle.textContent = "Edit link";
    saveBtn.textContent = "Save changes";
    cancelBtn.hidden = false;
    formError.hidden = true;
    uploadStatus.textContent = "";
    updatePreview();
    window.scrollTo({ top: 0, behavior: "smooth" });
    f.title.focus();
  }

  function resetForm() {
    editingId = null;
    form.reset();
    f.active.checked = true;
    editorTitle.textContent = "Add a link";
    saveBtn.textContent = "Add link";
    cancelBtn.hidden = true;
    formError.hidden = true;
    uploadStatus.textContent = "";
    updatePreview();
  }
  cancelBtn.addEventListener("click", resetForm);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    formError.hidden = true;
    var payload = {
      title: f.title.value.trim(),
      description: f.description.value.trim(),
      url: f.url.value.trim() || "#",
      category: f.category.value.trim(),
      image_url: f.image_url.value.trim(),
      is_active: f.active.checked ? 1 : 0,
    };
    if (!payload.title) { showFormError(new Error("Title is required.")); return; }
    var req = editingId
      ? api("PUT", "/api/links/" + editingId, payload)
      : api("POST", "/api/links", payload);
    saveBtn.disabled = true;
    req.then(function () { saveBtn.disabled = false; resetForm(); loadLinks(); })
       .catch(function (err) { saveBtn.disabled = false; showFormError(err); });
  });

  // ---- Image upload: resize in the browser, then store in R2 ----
  f.file.addEventListener("change", function () {
    var file = f.file.files && f.file.files[0];
    if (!file) return;
    uploadStatus.textContent = "Processing image...";
    resizeImage(file).then(function (blob) {
      uploadStatus.textContent = "Uploading...";
      return fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": blob.type },
        body: blob,
      }).then(handle);
    }).then(function (res) {
      f.image_url.value = res.image_url;
      uploadStatus.textContent = "Image uploaded.";
      updatePreview();
    }).catch(function (err) {
      uploadStatus.textContent = err.message || "Upload failed.";
    }).then(function () { f.file.value = ""; });
  });

  function resizeImage(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) { reject(new Error("That file is not an image.")); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var maxW = 800;
        var scale = Math.min(1, maxW / img.width);
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        var quality = 0.85;
        (function attempt() {
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error("Could not process that image.")); return; }
            if (blob.size <= 500 * 1024 || quality <= 0.4) { resolve(blob); return; }
            quality -= 0.1;
            attempt();
          }, "image/jpeg", quality);
        })();
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Could not read that image.")); };
      img.src = url;
    });
  }

  // ---- Live preview, reuses the dashboard card markup ----
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);

  function updatePreview() {
    var title = f.title.value.trim() || "Card title";
    var card = document.createElement("div");
    card.className = "card";

    var media = document.createElement("div");
    media.className = "card__media";
    var imageUrl = f.image_url.value.trim();
    if (imageUrl) {
      var img = document.createElement("img");
      img.src = imageUrl;
      img.alt = title;
      img.addEventListener("error", function () { media.replaceChildren(initialTile(title)); });
      media.appendChild(img);
    } else {
      media.appendChild(initialTile(title));
    }

    var body = document.createElement("div");
    body.className = "card__body";
    var h = document.createElement("h3");
    h.className = "card__title";
    h.textContent = title;
    body.appendChild(h);
    var d = f.description.value.trim();
    if (d) {
      var p = document.createElement("p");
      p.className = "card__desc";
      p.textContent = d;
      body.appendChild(p);
    }

    card.appendChild(media);
    card.appendChild(body);
    preview.replaceChildren(card);
  }

  var TILE_COLORS = ["#7D8C7B", "#C27A63", "#B8956A", "#5C5753", "#6A7868", "#A5654E"];
  function initialTile(title) {
    var tile = document.createElement("div");
    tile.className = "card__initial";
    var h = 0;
    for (var i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
    tile.style.backgroundColor = TILE_COLORS[h % TILE_COLORS.length];
    tile.setAttribute("aria-hidden", "true");
    tile.textContent = (title.trim().charAt(0) || "?").toUpperCase();
    return tile;
  }

  // ---- Init ----
  resetForm();
  if (token) {
    fetch("/api/auth", { headers: { Authorization: "Bearer " + token } })
      .then(function (r) { if (r.ok) showApp(); else signOut(); })
      .catch(function () { signOut(); });
  }
})();
