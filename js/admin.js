import { auth, database } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  onValue,
  push,
  ref,
  remove,
  set,
  update
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const dashboard = document.querySelector("#dashboard");
const authLoading = document.querySelector("#auth-loading");
const signOutButton = document.querySelector("#sign-out-button");
const publisherEmail = document.querySelector("#publisher-email");
const status = document.querySelector("#admin-status");
const rarityForm = document.querySelector("#rarity-form");
const toonForm = document.querySelector("#toon-form");
const rarityList = document.querySelector("#rarity-list");
const toonList = document.querySelector("#toon-list");
const raritySelect = document.querySelector("#toon-rarity");
const abilityModeSelect = document.querySelector("#toon-ability-mode");
const activeAbilityField = document.querySelector("#active-ability-field");
const activeAbilityInput = document.querySelector("#toon-active-ability");
const passiveAbilityField = document.querySelector("#passive-ability-field");
const passiveAbilityInput = document.querySelector("#toon-passive-ability");
const roleSelect = document.querySelector("#toon-role");
const descriptionInput = document.querySelector("#toon-description");
const lethalDescription = "Lethal toons are not playable and do not have abilities.";

let rarities = {};
let toons = {};
let descriptionWasAutoFilled = false;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function validColor(value) {
  return /^#[\da-f]{6}$/i.test(value || "") ? value : "#eee6eb";
}

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("notice-error", isError);
  status.hidden = false;
}

function getErrorMessage(error) {
  return error?.message || "The operation could not be completed.";
}

function updateAbilityFields() {
  const rarity = rarities[raritySelect.value];
  const isMainCharacter = String(rarity?.name || "").trim().toLowerCase() === "main character";
  const isNpc = roleSelect.value === "NPC";
  const bothOption = abilityModeSelect.querySelector('option[value="both"]');
  const noAbilitiesOption = abilityModeSelect.querySelector('option[value="none"]');
  bothOption.hidden = !isMainCharacter || isNpc;
  bothOption.disabled = !isMainCharacter || isNpc;
  noAbilitiesOption.hidden = !isNpc;
  noAbilitiesOption.disabled = !isNpc;

  if (isNpc) {
    abilityModeSelect.value = "none";
  } else if (abilityModeSelect.value === "none" || (!isMainCharacter && abilityModeSelect.value === "both")) {
    abilityModeSelect.value = "active";
  }

  const showActive = abilityModeSelect.value === "active" || abilityModeSelect.value === "both";
  const showPassive = abilityModeSelect.value === "passive" || abilityModeSelect.value === "both";
  activeAbilityField.hidden = !showActive;
  activeAbilityInput.required = showActive;
  passiveAbilityField.hidden = !showPassive;
  passiveAbilityInput.required = showPassive;
}

function handleRoleChange() {
  const isNpc = roleSelect.value === "NPC";
  if (isNpc && !descriptionInput.value.trim()) {
    descriptionInput.value = lethalDescription;
    descriptionWasAutoFilled = true;
  } else if (!isNpc && descriptionWasAutoFilled && descriptionInput.value === lethalDescription) {
    descriptionInput.value = "";
    descriptionWasAutoFilled = false;
  }
  updateAbilityFields();
}

function renderRarities() {
  const entries = Object.entries(rarities)
    .sort(([, first], [, second]) => String(first.name || "").localeCompare(String(second.name || "")));

  rarityList.innerHTML = entries.length
    ? entries.map(([id, rarity]) => `<tr>
        <td><span class="table-rarity" style="--rarity-color:${validColor(rarity.color)}"><span class="rarity-dot"></span>${escapeHTML(rarity.name || "Unnamed rarity")}</span></td>
        <td>${escapeHTML(rarity.description || "—")}</td>
        <td><div class="table-actions">
          <button class="button button-quiet button-small" type="button" data-action="edit-rarity" data-id="${escapeHTML(id)}">Edit</button>
          <button class="button button-danger button-small" type="button" data-action="delete-rarity" data-id="${escapeHTML(id)}">Delete</button>
        </div></td>
      </tr>`).join("")
    : `<tr><td colspan="3" class="table-empty">No rarities yet. Add one to start organizing toons.</td></tr>`;

  const selected = raritySelect.value;
  raritySelect.innerHTML = `<option value="">Select a rarity</option>${entries.map(([id, rarity]) =>
    `<option value="${escapeHTML(id)}">${escapeHTML(rarity.name || "Unnamed rarity")}</option>`
  ).join("")}`;
  if (Object.prototype.hasOwnProperty.call(rarities, selected)) raritySelect.value = selected;
  updateAbilityFields();
  renderToons();
}

function renderToons() {
  const entries = Object.entries(toons)
    .sort(([, first], [, second]) => String(first.name || "").localeCompare(String(second.name || "")));

  toonList.innerHTML = entries.length
    ? entries.map(([id, toon]) => {
      const rarity = rarities[toon.rarity_id] || {};
      return `<tr>
        <td>${escapeHTML(toon.name || "Unnamed toon")}</td>
        <td>${escapeHTML(toon.role || "—")}</td>
        <td><span class="table-rarity" style="--rarity-color:${validColor(rarity.color)}"><span class="rarity-dot"></span>${escapeHTML(rarity.name || "Unassigned")}</span></td>
        <td><div class="table-actions">
          <button class="button button-quiet button-small" type="button" data-action="edit-toon" data-id="${escapeHTML(id)}">Edit</button>
          <button class="button button-danger button-small" type="button" data-action="delete-toon" data-id="${escapeHTML(id)}">Delete</button>
        </div></td>
      </tr>`;
    }).join("")
    : `<tr><td colspan="4" class="table-empty">No toons added yet.</td></tr>`;
}

function resetRarityForm() {
  rarityForm.reset();
  document.querySelector("#rarity-id").value = "";
  document.querySelector("#rarity-color").value = "#f3a6c8";
  document.querySelector("#rarity-form-heading").textContent = "Add a rarity";
  document.querySelector("#rarity-submit").textContent = "Add rarity";
  document.querySelector("#rarity-cancel").hidden = true;
}

function resetToonForm() {
  descriptionWasAutoFilled = false;
  toonForm.reset();
  document.querySelector("#toon-id").value = "";
  updateAbilityFields();
  document.querySelector("#toon-form-heading").textContent = "Add a toon";
  document.querySelector("#toon-submit").textContent = "Add toon";
  document.querySelector("#toon-cancel").hidden = true;
}

function handleListClick(event, type) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  if (!id) return;

  if (type === "rarity" && button.dataset.action === "edit-rarity") {
    const rarity = rarities[id];
    if (!rarity) return;
    document.querySelector("#rarity-id").value = id;
    document.querySelector("#rarity-name").value = rarity.name || "";
    document.querySelector("#rarity-color").value = validColor(rarity.color);
    document.querySelector("#rarity-description").value = rarity.description || "";
    document.querySelector("#rarity-form-heading").textContent = "Edit rarity";
    document.querySelector("#rarity-submit").textContent = "Save rarity";
    document.querySelector("#rarity-cancel").hidden = false;
    document.querySelector("#rarity-name").focus();
    return;
  }

  if (type === "toon" && button.dataset.action === "edit-toon") {
    const toon = toons[id];
    if (!toon) return;
    document.querySelector("#toon-id").value = id;
    document.querySelector("#toon-name").value = toon.name || "";
    document.querySelector("#toon-image").value = toon.image || "";
    roleSelect.value = toon.role || "";
    document.querySelector("#toon-active-ability").value = toon.active_ability || toon.ability || "";
    document.querySelector("#toon-passive-ability").value = toon.passive_ability || "";
    descriptionInput.value = toon.description || "";
    descriptionWasAutoFilled = false;
    document.querySelector("#toon-wiki-url").value = toon.wiki_url || "";
    raritySelect.value = toon.rarity_id || "";
    updateAbilityFields();
    abilityModeSelect.value = toon.active_ability && toon.passive_ability
      ? "both"
      : toon.passive_ability
        ? "passive"
        : "active";
    handleRoleChange();
    document.querySelector("#toon-form-heading").textContent = "Edit toon";
    document.querySelector("#toon-submit").textContent = "Save toon";
    document.querySelector("#toon-cancel").hidden = false;
    document.querySelector("#toon-name").focus();
    return;
  }

  if (type === "rarity" && button.dataset.action === "delete-rarity") {
    if (Object.values(toons).some((toon) => toon.rarity_id === id)) {
      showStatus("This rarity is in use. Reassign or delete its toons before deleting it.", true);
      return;
    }
    if (window.confirm(`Delete “${rarities[id]?.name || "this rarity"}”?`)) {
      remove(ref(database, `rarities/${id}`))
        .then(() => showStatus("Rarity deleted."))
        .catch((error) => showStatus(`Unable to delete rarity: ${getErrorMessage(error)}`, true));
    }
    return;
  }

  if (type === "toon" && button.dataset.action === "delete-toon") {
    if (window.confirm(`Delete “${toons[id]?.name || "this toon"}”?`)) {
      remove(ref(database, `toons/${id}`))
        .then(() => showStatus("Toon deleted."))
        .catch((error) => showStatus(`Unable to delete toon: ${getErrorMessage(error)}`, true));
    }
  }
}

rarityForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.querySelector("#rarity-id").value;
  const values = {
    name: document.querySelector("#rarity-name").value.trim(),
    color: document.querySelector("#rarity-color").value,
    description: document.querySelector("#rarity-description").value.trim()
  };

  try {
    if (id) {
      await update(ref(database, `rarities/${id}`), values);
      showStatus("Rarity updated.");
    } else {
      const newRarity = push(ref(database, "rarities"));
      await set(newRarity, { id: newRarity.key, ...values });
      showStatus("Rarity added.");
    }
    resetRarityForm();
  } catch (error) {
    showStatus(`Unable to save rarity: ${getErrorMessage(error)}`, true);
  }
});

toonForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = document.querySelector("#toon-id").value;
  const abilityMode = abilityModeSelect.value;
  const selectedRarity = rarities[raritySelect.value];
  const isNpc = roleSelect.value === "NPC";
  if (abilityMode === "both" && (isNpc || String(selectedRarity?.name || "").trim().toLowerCase() !== "main character")) {
    showStatus("Only Main Character toons can have both active and passive abilities.", true);
    return;
  }
  if ((abilityMode === "none") !== isNpc) {
    showStatus("Only NPC toons can have no abilities.", true);
    return;
  }
  const values = {
    name: document.querySelector("#toon-name").value.trim(),
    image: document.querySelector("#toon-image").value.trim(),
    role: document.querySelector("#toon-role").value.trim(),
    active_ability: abilityMode === "passive" || abilityMode === "none" ? null : activeAbilityInput.value.trim(),
    passive_ability: abilityMode === "active" || abilityMode === "none" ? null : passiveAbilityInput.value.trim(),
    ability: null,
    description: document.querySelector("#toon-description").value.trim(),
    wiki_url: document.querySelector("#toon-wiki-url").value.trim(),
    rarity_id: raritySelect.value
  };

  try {
    if (id) {
      await update(ref(database, `toons/${id}`), values);
      showStatus("Toon updated.");
    } else {
      const newToon = push(ref(database, "toons"));
      await set(newToon, { id: newToon.key, ...values });
      showStatus("Toon added.");
    }
    resetToonForm();
  } catch (error) {
    showStatus(`Unable to save toon: ${getErrorMessage(error)}`, true);
  }
});

document.querySelector("#rarity-cancel").addEventListener("click", resetRarityForm);
document.querySelector("#toon-cancel").addEventListener("click", resetToonForm);
roleSelect.addEventListener("change", handleRoleChange);
descriptionInput.addEventListener("input", () => {
  descriptionWasAutoFilled = false;
});
raritySelect.addEventListener("change", updateAbilityFields);
abilityModeSelect.addEventListener("change", updateAbilityFields);
rarityList.addEventListener("click", (event) => handleListClick(event, "rarity"));
toonList.addEventListener("click", (event) => handleListClick(event, "toon"));

signOutButton.addEventListener("click", async () => {
  try {
    await signOut(auth);
    window.location.replace("login.html");
  } catch (error) {
    showStatus(`Unable to sign out: ${getErrorMessage(error)}`, true);
  }
});

updateAbilityFields();

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.replace("login.html");
    return;
  }

  publisherEmail.textContent = user.email || "Publisher";
  authLoading.hidden = true;
  dashboard.hidden = false;
  signOutButton.hidden = false;

  onValue(ref(database, "rarities"), (snapshot) => {
    rarities = snapshot.val() || {};
    renderRarities();
  }, (error) => showStatus(`Unable to load rarities: ${getErrorMessage(error)}`, true));

  onValue(ref(database, "toons"), (snapshot) => {
    toons = snapshot.val() || {};
    renderToons();
  }, (error) => showStatus(`Unable to load toons: ${getErrorMessage(error)}`, true));
});
