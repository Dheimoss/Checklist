// ---------- Data: checklist building blocks ----------

const CATEGORY_LABELS = {
  documents: "📄 Documents & Argent",
  vetements: "👕 Vêtements",
  toilette: "🧴 Toilette & Santé",
  electronique: "🔌 Électronique",
  specifique: "🎒 Spécifique au séjour",
  autres: "✏️ Autres",
};

const CATEGORY_ORDER = ["documents", "vetements", "toilette", "electronique", "specifique", "autres"];

const BASE_ITEMS = {
  documents: [
    "Pièce d'identité / passeport",
    "Billets de transport et réservations",
    "Carte(s) bancaire(s) et un peu d'espèces",
    "Assurance voyage",
  ],
  vetements: [
    "Sous-vêtements et chaussettes",
    "Pyjama",
    "Chaussures confortables",
  ],
  toilette: [
    "Trousse de toilette",
    "Brosse à dents et dentifrice",
    "Médicaments habituels",
    "Petite pharmacie (pansements, antidouleur)",
  ],
  electronique: [
    "Chargeur de téléphone",
    "Batterie externe",
  ],
};

const TYPE_ITEMS = {
  plage: {
    label: "Plage",
    specifique: ["Maillot de bain", "Serviette de plage", "Crème solaire", "Lunettes de soleil", "Sandales / tongs", "Chapeau ou casquette"],
  },
  montagne: {
    label: "Montagne",
    specifique: ["Chaussures de randonnée", "Vêtements chauds et coupe-vent", "Sac à dos de randonnée", "Bâtons de marche", "Gourde"],
  },
  ville: {
    label: "Citytrip",
    specifique: ["Chaussures confortables pour marcher beaucoup", "Petit sac à dos ou sacoche", "Plan / guide de la ville", "Vêtements superposables"],
  },
  camping: {
    label: "Camping",
    specifique: ["Tente", "Sac de couchage", "Matelas ou tapis de sol", "Réchaud et popote", "Lampe frontale", "Répulsif anti-moustique", "Couteau multifonction"],
  },
  randonnee: {
    label: "Randonnée",
    specifique: ["Chaussures de randonnée montantes", "Bâtons de marche", "Carte ou GPS de randonnée", "Trousse de premiers secours", "Poche à eau ou gourde", "Barres énergétiques"],
  },
  ski: {
    label: "Sports d'hiver",
    specifique: ["Veste et pantalon de ski", "Gants", "Bonnet", "Masque ou lunettes de ski", "Crème solaire haute protection", "Après-ski"],
  },
  business: {
    label: "Voyage d'affaires",
    specifique: ["Tenue professionnelle", "Ordinateur portable et chargeur", "Cartes de visite", "Documents de travail", "Adaptateur secteur international"],
  },
};

const SEASON_ITEMS = {
  ete: { vetements: ["Vêtements légers"], specifique: ["Crème solaire", "Lunettes de soleil"] },
  hiver: { vetements: ["Manteau chaud", "Gants, bonnet et écharpe", "Sous-vêtements thermiques"] },
  "mi-saison": { vetements: ["Veste imperméable", "Vêtements superposables"], specifique: ["Parapluie"] },
};

const DURATION_NOTES = {
  courte: { vetements: ["Petit bagage cabine adapté à un court séjour"] },
  moyenne: [],
  longue: { autres: ["Vérifier la possibilité de faire une lessive sur place"] },
  "tres-longue": { autres: ["Vérifier la possibilité de faire une lessive sur place", "Prévoir des sacs à linge sale"] },
};

const ACTIVITY_ITEMS = {
  baignade: { specifique: ["Maillot de bain", "Serviette de bain", "Lunettes de piscine"] },
  rando: { specifique: ["Chaussures de marche", "Bâtons de marche", "Petit sac à dos"] },
  sport: { specifique: ["Tenue de sport", "Baskets", "Bouteille d'eau réutilisable"] },
  photo: { electronique: ["Appareil photo", "Batteries et cartes mémoire supplémentaires", "Trépied"] },
  enfants: { specifique: ["Doudou et jouets", "Jeux pour le trajet", "Carnet de santé"] },
  animal: { specifique: ["Laisse et panier de transport", "Nourriture pour l'animal", "Carnet de vaccination de l'animal"] },
  soiree: { specifique: ["Tenue de soirée", "Chaussures habillées"] },
};

// ---------- State ----------

let currentChecklist = null; // { id, name, createdAt, updatedAt, items: [{id,text,category,checked}] }

const STORAGE_KEY = "vc_saved_lists";
const CURRENT_KEY = "vc_current";

// ---------- Utilities ----------

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function addItem(bucket, category, text) {
  if (!bucket[category]) bucket[category] = [];
  bucket[category].push(text);
}

function b64EncodeUnicode(str) {
  return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode(parseInt(p1, 16))));
}

function b64DecodeUnicode(str) {
  return decodeURIComponent(
    Array.prototype.map.call(atob(str), (c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)).join("")
  );
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.add("hidden"), 2200);
}

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function writeStorage(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// ---------- Checklist generation ----------

function buildItemsByCategory({ type, duration, season, activities }) {
  const bucket = {};

  for (const cat of Object.keys(BASE_ITEMS)) {
    bucket[cat] = [...BASE_ITEMS[cat]];
  }

  const typeDef = TYPE_ITEMS[type];
  if (typeDef) {
    for (const [cat, items] of Object.entries(typeDef)) {
      if (cat === "label") continue;
      items.forEach((t) => addItem(bucket, cat, t));
    }
  }

  const seasonDef = SEASON_ITEMS[season];
  if (seasonDef) {
    for (const [cat, items] of Object.entries(seasonDef)) {
      items.forEach((t) => addItem(bucket, cat, t));
    }
  }

  const durationDef = DURATION_NOTES[duration];
  if (durationDef && !Array.isArray(durationDef)) {
    for (const [cat, items] of Object.entries(durationDef)) {
      items.forEach((t) => addItem(bucket, cat, t));
    }
  }

  (activities || []).forEach((act) => {
    const def = ACTIVITY_ITEMS[act];
    if (!def) return;
    for (const [cat, items] of Object.entries(def)) {
      items.forEach((t) => addItem(bucket, cat, t));
    }
  });

  // Dedupe within each category (case-insensitive)
  const result = [];
  for (const cat of CATEGORY_ORDER) {
    const items = bucket[cat] || [];
    const seen = new Set();
    for (const text of items) {
      const key = text.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ id: uid(), text, category: cat, checked: false });
    }
  }
  return result;
}

function generateChecklist(name, { type, duration, season, activities }) {
  const items = buildItemsByCategory({ type, duration, season, activities });
  currentChecklist = {
    id: uid(),
    name: name && name.trim() ? name.trim() : `Checklist ${TYPE_ITEMS[type] ? TYPE_ITEMS[type].label : ""}`.trim(),
    meta: { type, duration, season, activities },
    items,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  persistCurrent();
  renderChecklist();
  switchTab("checklist");
}

// ---------- Rendering ----------

function renderChecklist() {
  const emptyEl = document.getElementById("checklist-empty");
  const viewEl = document.getElementById("checklist-view");

  if (!currentChecklist) {
    emptyEl.classList.remove("hidden");
    viewEl.classList.add("hidden");
    return;
  }
  emptyEl.classList.add("hidden");
  viewEl.classList.remove("hidden");

  document.getElementById("checklist-title").value = currentChecklist.name;

  const container = document.getElementById("categories-container");
  container.innerHTML = "";

  for (const cat of CATEGORY_ORDER) {
    const items = currentChecklist.items.filter((i) => i.category === cat);
    if (items.length === 0 && cat === "autres") continue; // hide empty "autres" unless items exist
    const card = document.createElement("div");
    card.className = "category-card";
    card.dataset.category = cat;

    const heading = document.createElement("h3");
    heading.textContent = CATEGORY_LABELS[cat] || cat;
    card.appendChild(heading);

    items.forEach((item) => card.appendChild(renderItemRow(item)));

    const addRow = document.createElement("div");
    addRow.className = "add-item-row";
    addRow.innerHTML = `
      <input type="text" placeholder="Ajouter un élément…" data-add-input="${cat}">
      <button type="button" data-add-btn="${cat}">Ajouter</button>
    `;
    card.appendChild(addRow);

    container.appendChild(card);
  }

  updateProgress();
}

function renderItemRow(item) {
  const row = document.createElement("div");
  row.className = "item-row" + (item.checked ? " checked" : "");
  row.dataset.itemId = item.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = item.checked;
  checkbox.addEventListener("change", () => {
    item.checked = checkbox.checked;
    row.classList.toggle("checked", item.checked);
    touchCurrent();
    updateProgress();
  });

  const text = document.createElement("div");
  text.className = "item-text";
  text.contentEditable = "true";
  text.textContent = item.text;
  text.addEventListener("blur", () => {
    const newText = text.textContent.trim();
    if (newText) {
      item.text = newText;
      touchCurrent();
    } else {
      text.textContent = item.text;
    }
  });
  text.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      text.blur();
    }
  });

  const del = document.createElement("button");
  del.className = "item-delete";
  del.type = "button";
  del.title = "Supprimer";
  del.textContent = "✕";
  del.addEventListener("click", () => {
    currentChecklist.items = currentChecklist.items.filter((i) => i.id !== item.id);
    touchCurrent();
    renderChecklist();
  });

  row.appendChild(checkbox);
  row.appendChild(text);
  row.appendChild(del);
  return row;
}

function updateProgress() {
  if (!currentChecklist) return;
  const total = currentChecklist.items.length;
  const done = currentChecklist.items.filter((i) => i.checked).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  document.getElementById("progress-fill").style.width = pct + "%";
  document.getElementById("progress-label").textContent = `${done}/${total}`;
}

function touchCurrent() {
  if (!currentChecklist) return;
  currentChecklist.updatedAt = Date.now();
  persistCurrent();
}

function persistCurrent() {
  if (currentChecklist) {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(currentChecklist));
  } else {
    localStorage.removeItem(CURRENT_KEY);
  }
}

// ---------- Saved lists ----------

function saveCurrentChecklist() {
  if (!currentChecklist) return;
  const list = readStorage();
  const idx = list.findIndex((c) => c.id === currentChecklist.id);
  currentChecklist.updatedAt = Date.now();
  if (idx >= 0) {
    list[idx] = currentChecklist;
  } else {
    list.push(currentChecklist);
  }
  writeStorage(list);
  persistCurrent();
  renderSavedList();
  showToast("Checklist enregistrée ✓");
}

function deleteCurrentChecklist() {
  if (!currentChecklist) return;
  if (!confirm("Supprimer cette checklist ?")) return;
  const list = readStorage().filter((c) => c.id !== currentChecklist.id);
  writeStorage(list);
  currentChecklist = null;
  persistCurrent();
  renderChecklist();
  renderSavedList();
  switchTab("saved");
}

function loadChecklist(id) {
  const list = readStorage();
  const found = list.find((c) => c.id === id);
  if (!found) return;
  currentChecklist = found;
  persistCurrent();
  renderChecklist();
  switchTab("checklist");
}

function duplicateChecklist(id) {
  const list = readStorage();
  const found = list.find((c) => c.id === id);
  if (!found) return;
  const copy = JSON.parse(JSON.stringify(found));
  copy.id = uid();
  copy.name = found.name + " (copie)";
  copy.createdAt = Date.now();
  copy.updatedAt = Date.now();
  list.push(copy);
  writeStorage(list);
  renderSavedList();
  showToast("Liste dupliquée ✓");
}

function deleteChecklistFromList(id) {
  if (!confirm("Supprimer cette checklist ?")) return;
  const list = readStorage().filter((c) => c.id !== id);
  writeStorage(list);
  if (currentChecklist && currentChecklist.id === id) {
    currentChecklist = null;
    persistCurrent();
    renderChecklist();
  }
  renderSavedList();
}

function renderSavedList() {
  const container = document.getElementById("saved-list");
  const list = readStorage().sort((a, b) => b.updatedAt - a.updatedAt);
  const emptyMsg = document.getElementById("saved-empty");

  container.querySelectorAll(".saved-item").forEach((el) => el.remove());

  if (list.length === 0) {
    emptyMsg.classList.remove("hidden");
    return;
  }
  emptyMsg.classList.add("hidden");

  list.forEach((c) => {
    const done = c.items.filter((i) => i.checked).length;
    const el = document.createElement("div");
    el.className = "saved-item";
    const date = new Date(c.updatedAt).toLocaleDateString("fr-FR");
    el.innerHTML = `
      <div class="saved-item-info">
        <div class="saved-item-name">${escapeHtml(c.name)}</div>
        <div class="saved-item-meta">${done}/${c.items.length} coché(s) · modifié le ${date}</div>
      </div>
      <div class="saved-item-actions">
        <button class="secondary-btn" data-action="load">Ouvrir</button>
        <button class="secondary-btn" data-action="duplicate">Dupliquer</button>
        <button class="danger-btn" data-action="delete">Supprimer</button>
      </div>
    `;
    el.querySelector('[data-action="load"]').addEventListener("click", () => loadChecklist(c.id));
    el.querySelector('[data-action="duplicate"]').addEventListener("click", () => duplicateChecklist(c.id));
    el.querySelector('[data-action="delete"]').addEventListener("click", () => deleteChecklistFromList(c.id));
    container.appendChild(el);
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Sharing ----------

async function shareCurrentChecklist() {
  if (!currentChecklist) return;
  const payload = {
    name: currentChecklist.name,
    items: currentChecklist.items.map((i) => ({ text: i.text, category: i.category, checked: i.checked })),
  };
  const encoded = b64EncodeUnicode(JSON.stringify(payload));
  const url = `${location.origin}${location.pathname}#share=${encoded}`;

  try {
    await navigator.clipboard.writeText(url);
    showToast("Lien de partage copié ✓");
  } catch (e) {
    prompt("Copie ce lien pour le partager :", url);
  }
}

function loadFromShareHash() {
  const hash = location.hash;
  if (!hash.startsWith("#share=")) return false;
  try {
    const encoded = hash.slice("#share=".length);
    const payload = JSON.parse(b64DecodeUnicode(decodeURIComponent(encoded)));
    currentChecklist = {
      id: uid(),
      name: payload.name || "Checklist partagée",
      meta: {},
      items: payload.items.map((i) => ({ id: uid(), text: i.text, category: i.category || "autres", checked: !!i.checked })),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    persistCurrent();
    history.replaceState(null, "", location.pathname);
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- Tabs ----------

function switchTab(name) {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === name);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${name}`);
  });
}

// ---------- Wiring ----------

function init() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll(".quick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const type = btn.dataset.type;
      generateChecklist(`Checklist ${TYPE_ITEMS[type].label}`, {
        type,
        duration: "moyenne",
        season: "mi-saison",
        activities: [],
      });
    });
  });

  document.getElementById("generate-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("trip-name").value;
    const type = document.getElementById("trip-type").value;
    const duration = document.getElementById("trip-duration").value;
    const season = document.getElementById("trip-season").value;
    const activities = Array.from(
      document.querySelectorAll("#generate-form .checkbox-grid input:checked")
    ).map((el) => el.value);
    generateChecklist(name, { type, duration, season, activities });
  });

  document.getElementById("checklist-title").addEventListener("input", (e) => {
    if (!currentChecklist) return;
    currentChecklist.name = e.target.value;
    touchCurrent();
  });

  document.getElementById("save-btn").addEventListener("click", saveCurrentChecklist);
  document.getElementById("share-btn").addEventListener("click", shareCurrentChecklist);
  document.getElementById("delete-btn").addEventListener("click", deleteCurrentChecklist);
  document.getElementById("uncheck-all-btn").addEventListener("click", () => {
    if (!currentChecklist) return;
    currentChecklist.items.forEach((i) => (i.checked = false));
    touchCurrent();
    renderChecklist();
  });

  document.getElementById("categories-container").addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-btn]");
    if (!addBtn) return;
    const cat = addBtn.dataset.addBtn;
    const input = document.querySelector(`[data-add-input="${cat}"]`);
    const text = input.value.trim();
    if (!text) return;
    currentChecklist.items.push({ id: uid(), text, category: cat, checked: false });
    input.value = "";
    touchCurrent();
    renderChecklist();
  });

  document.getElementById("categories-container").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-add-input]")) {
      e.preventDefault();
      const cat = e.target.dataset.addInput;
      document.querySelector(`[data-add-btn="${cat}"]`).click();
    }
  });

  // Load state: shared link takes priority, then current in-progress checklist
  const hadShare = loadFromShareHash();
  if (!hadShare) {
    const saved = localStorage.getItem(CURRENT_KEY);
    if (saved) {
      try {
        currentChecklist = JSON.parse(saved);
      } catch (e) {
        currentChecklist = null;
      }
    }
  }

  renderChecklist();
  renderSavedList();

  if (hadShare) {
    switchTab("checklist");
    showToast("Checklist partagée chargée — enregistre-la pour la garder");
  }
}

document.addEventListener("DOMContentLoaded", init);
