import { $, state, isCharacterModel, selectGalleryCharacter, toast, sync } from "./app.js";
import { CHARACTER_CATALOG } from "./character-catalog.js";

/* Browser-persistent custom characters plus an extensible built-in catalog. */
let customCharacterEntries = [],
  characterDb = null;
function openCharacterDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(Error("storage unavailable"));
    const request = indexedDB.open("pixel-shroom-characters", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("characters", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function characterTransaction(mode, action) {
  return new Promise((resolve, reject) => {
    const tx = characterDb.transaction("characters", mode),
      req = action(tx.objectStore("characters"));
    let result;
    req.onsuccess = () => (result = req.result);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
export function updateCharacterSelection() {
  const entry = CHARACTER_CATALOG.find((c) => c.id === state.model),
    name = state.characterName || entry?.name || "Custom character";
  if (!isCharacterModel(state.model)) {
    $("chooseCharacter").hidden = false;
    return;
  }
  $("chosenCharacterName").textContent = entry ? entry.name : name;
  $("chosenCharacterImage").src = state.characterImage || entry?.src || "";
  $("characterName").value = entry ? entry.name : name;
}
function chooseGalleryCharacter(entry) {
  selectGalleryCharacter(entry);
  $("characterDialog").close();
}
function renderCharacterGallery() {
  const query = $("characterSearch").value.trim().toLowerCase(),
    category = $("characterCategory").value,
    entries = [...CHARACTER_CATALOG, ...customCharacterEntries].filter(
      (c) =>
        (category === "all" || c.category === category) &&
        (c.name + " " + c.category).toLowerCase().includes(query),
    ),
    grid = $("characterGrid");
  grid.replaceChildren();
  $("characterCount").textContent =
    entries.length + " characters · " + customCharacterEntries.length + " saved by you";
  for (const entry of entries) {
    const card = document.createElement("div");
    card.className = "character-card";
    const select = document.createElement("button");
    select.style.cssText = "border:0;padding:0;background:none;width:100%;text-align:left";
    const img = document.createElement("img");
    img.src = entry.src;
    img.alt = entry.name;
    const title = document.createElement("b");
    title.textContent = entry.name;
    const label = document.createElement("small");
    label.textContent = entry.category;
    select.append(img, title, label);
    select.onclick = () => chooseGalleryCharacter(entry);
    card.append(select);
    if (entry.custom) {
      const remove = document.createElement("button");
      remove.className = "remove-character";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + entry.name);
      remove.onclick = async () => {
        try {
          await characterTransaction("readwrite", (s) => s.delete(entry.id));
          customCharacterEntries = customCharacterEntries.filter((c) => c.id !== entry.id);
          renderCharacterGallery();
          toast("Character removed from this browser collection.");
        } catch {
          toast("Could not remove the saved character.");
        }
      };
      card.append(remove);
    }
    grid.append(card);
  }
  if (!entries.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No characters match your search.";
    grid.append(p);
  }
}
export function initCharacterGallery() {
  $("chooseCharacter").onclick = () => {
    renderCharacterGallery();
    $("characterDialog").showModal();
  };
  $("closeCharacters").onclick = () => $("characterDialog").close();
  $("characterSearch").oninput = renderCharacterGallery;
  $("characterCategory").onchange = renderCharacterGallery;
  $("characterName").oninput = () => {
    state.characterName = $("characterName").value;
    updateCharacterSelection();
  };
  $("saveCharacter").onclick = async () => {
    if (!state.characterImage) return toast("Upload a custom character first.");
    const name = $("characterName").value.trim();
    if (!name) return toast("Enter a character name first.");
    if (!characterDb)
      return toast("Browser storage is unavailable. Save a project file to keep this character.");
    const existing = customCharacterEntries.find((c) => c.src === state.characterImage),
      entry = {
        id: existing?.id || "custom-" + crypto.randomUUID(),
        name,
        category: "Custom",
        src: state.characterImage,
        custom: true,
      };
    try {
      await characterTransaction("readwrite", (s) => s.put(entry));
      customCharacterEntries = customCharacterEntries.filter((c) => c.id !== entry.id);
      customCharacterEntries.push(entry);
      state.characterName = name;
      toast("Character saved to your collection.");
      sync();
    } catch {
      toast("Storage is full or unavailable. Save a project file to keep this character.");
    }
  };
  openCharacterDb()
    .then(async (db) => {
      characterDb = db;
      customCharacterEntries = await characterTransaction("readonly", (s) => s.getAll());
    })
    .catch(() => {});
  updateCharacterSelection();
}
