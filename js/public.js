import { database } from "./firebase.js";
import { onValue, ref } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const toonGrid = document.querySelector("#toon-grid");
const status = document.querySelector("#catalog-status");
const searchInput = document.querySelector("#toon-search");
const rarityFilter = document.querySelector("#rarity-filter");
const sortSelect = document.querySelector("#toon-sort");

let rarities = {};
let toons = {};
const expandedAbout = new Set();

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function safeWebUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value.trim(), window.location.href);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function validColor(value) {
  return /^#[\da-f]{6}$/i.test(value || "") ? value : "#eee6eb";
}

function layoutToonGrid() {
  const gridStyle = getComputedStyle(toonGrid);
  const rowSize = parseFloat(gridStyle.gridAutoRows);
  const rowGap = parseFloat(gridStyle.rowGap);

  // Measured row spans let later cards fill the open space below shorter cards.
  toonGrid.querySelectorAll(".toon-card, .empty-state").forEach((item) => {
    const height = item.getBoundingClientRect().height;
    const marginBottom = parseFloat(getComputedStyle(item).marginBottom) || 0;
    const span = Math.ceil((height + marginBottom + rowGap) / (rowSize + rowGap));
    item.style.gridRowEnd = `span ${span}`;
  });
}

function renderRarityFilter() {
  const selected = rarityFilter.value;
  const options = Object.entries(rarities)
    .sort(([, first], [, second]) => String(first.name || "").localeCompare(String(second.name || "")))
    .map(([id, rarity]) => `<option value="${escapeHTML(id)}">${escapeHTML(rarity.name || "Unnamed rarity")}</option>`)
    .join("");
  rarityFilter.innerHTML = `<option value="">All rarities</option>${options}`;
  if (Object.prototype.hasOwnProperty.call(rarities, selected)) rarityFilter.value = selected;
}

function renderToons() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedRarity = rarityFilter.value;
  const sortMode = sortSelect.value;
  const matchingToons = Object.entries(toons)
    .map(([id, toon]) => ({ id, ...toon }))
    .filter((toon) => !selectedRarity || toon.rarity_id === selectedRarity)
    .filter((toon) => [
      toon.name,
      toon.role,
      rarities[toon.rarity_id]?.name
    ].some((value) => String(value || "").toLowerCase().includes(query)))
    .sort((first, second) => {
      const nameOrder = String(first.name || "").localeCompare(String(second.name || ""));
      if (sortMode === "name-desc") return -nameOrder;
      if (sortMode === "rarity-asc" || sortMode === "rarity-desc") {
        const firstRarity = String(rarities[first.rarity_id]?.name || "Unassigned");
        const secondRarity = String(rarities[second.rarity_id]?.name || "Unassigned");
        const rarityOrder = firstRarity.localeCompare(secondRarity);
        if (rarityOrder !== 0) return sortMode === "rarity-desc" ? -rarityOrder : rarityOrder;
      }
      return nameOrder;
    });

  if (matchingToons.length === 0) {
    toonGrid.innerHTML = `<div class="empty-state">${Object.keys(toons).length ? "No toons match your search." : "No toons have been added yet."}</div>`;
    layoutToonGrid();
    return;
  }

  toonGrid.innerHTML = matchingToons.map((toon) => {
    const rarity = rarities[toon.rarity_id] || {};
    const color = validColor(rarity.color);
    const isMainCharacter = String(rarity.name || "").trim().toLowerCase() === "main character";
    const isNpc = String(toon.role || "").trim().toLowerCase() === "npc";
    const activeAbility = isNpc ? "" : toon.active_ability || toon.ability || "";
    const passiveAbility = isNpc ? "" : toon.passive_ability || "";
    const imageUrl = safeWebUrl(toon.image);
    const wikiUrl = safeWebUrl(toon.wiki_url);
    const aboutId = `toon-about-${encodeURIComponent(toon.id)}`;
    const isAboutExpanded = expandedAbout.has(toon.id);
    const rarityHelp = rarity.description
      ? `<button class="rarity-info" type="button" title="${escapeHTML(rarity.description)}" aria-label="${escapeHTML(`${rarity.name || "Rarity"} description: ${rarity.description}`)}">?</button>`
      : "";
    const image = imageUrl
      ? `<img class="toon-card__image" src="${escapeHTML(imageUrl)}" alt="${escapeHTML(toon.name || "Toon")}">`
      : `<div class="toon-card__image-fallback">Image unavailable</div>`;

    return `<article class="toon-card${isMainCharacter ? " toon-card--rainbow" : ""}" style="--rarity-color:${color}">
      <div class="toon-card__image-wrap">${image}</div>
      <div class="toon-card__body${toon.description && !isAboutExpanded ? " toon-card__body--collapsed" : ""}">
        <span class="toon-card__rarity"><span class="rarity-dot"></span>${escapeHTML(rarity.name || "Unassigned")}${rarityHelp}</span>
        <h3>${escapeHTML(toon.name || "Unnamed toon")}</h3>
        ${toon.role ? `<p class="toon-card__role">${escapeHTML(toon.role)}</p>` : ""}
        ${toon.description ? `<p class="toon-card__label">About</p><p id="${escapeHTML(aboutId)}" class="toon-card__text toon-card__about${isAboutExpanded ? "" : " toon-card__about--collapsed"}">${escapeHTML(toon.description)}</p>` : ""}
        <div class="toon-card__more-info">
          ${activeAbility ? `<p class="toon-card__label">Active ability</p><p class="toon-card__text">${escapeHTML(activeAbility)}</p>` : ""}
          ${passiveAbility ? `<p class="toon-card__label">Passive ability</p><p class="toon-card__text">${escapeHTML(passiveAbility)}</p>` : ""}
          ${wikiUrl ? `<a class="toon-card__wiki" href="${escapeHTML(wikiUrl)}" target="_blank" rel="noopener noreferrer">Read the wiki ↗</a>` : ""}
        </div>
        ${toon.description ? `<button class="toon-card__about-toggle" type="button" data-toon-id="${escapeHTML(toon.id)}" aria-expanded="${isAboutExpanded}" aria-controls="${escapeHTML(aboutId)}">${isAboutExpanded ? "Read less" : "Read more"}</button>` : ""}
      </div>
    </article>`;
  }).join("");
  layoutToonGrid();
}

toonGrid.addEventListener("click", (event) => {
  const toggle = event.target.closest(".toon-card__about-toggle");
  if (!toggle || !toonGrid.contains(toggle)) return;

  const toonId = toggle.dataset.toonId;
  const about = document.getElementById(toggle.getAttribute("aria-controls"));
  const body = toggle.closest(".toon-card__body");
  const isExpanded = expandedAbout.has(toonId);

  if (isExpanded) {
    expandedAbout.delete(toonId);
  } else {
    expandedAbout.add(toonId);
  }

  body.classList.toggle("toon-card__body--collapsed", isExpanded);
  about.classList.toggle("toon-card__about--collapsed", isExpanded);
  toggle.setAttribute("aria-expanded", String(!isExpanded));
  toggle.textContent = isExpanded ? "Read more" : "Read less";
  layoutToonGrid();
});

searchInput.addEventListener("input", renderToons);
rarityFilter.addEventListener("change", renderToons);
sortSelect.addEventListener("change", renderToons);
window.addEventListener("resize", layoutToonGrid);
document.fonts.ready.then(layoutToonGrid);

onValue(ref(database, "rarities"), (snapshot) => {
  rarities = snapshot.val() || {};
  renderRarityFilter();
  renderToons();
  status.hidden = true;
}, (error) => {
  status.textContent = `Unable to load rarities: ${error.message}`;
  status.classList.add("notice-error");
});

onValue(ref(database, "toons"), (snapshot) => {
  toons = snapshot.val() || {};
  renderToons();
  status.hidden = true;
}, (error) => {
  status.textContent = `Unable to load toons: ${error.message}`;
  status.classList.add("notice-error");
});
