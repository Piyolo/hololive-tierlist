const STORAGE_KEY = "hololive_tierlist_v1";

const TIER_PALETTE = [
  "#e57373", "#f0a068", "#e6c565", "#9ccc65",
  "#64b5f6", "#9575cd", "#90a4ae", "#4db6ac", "#f06292"
];

let state = loadState();
let draggedMemberId = null;
let selectedMemberId = null;
let lastPointerType = "mouse";

document.addEventListener(
  "pointerdown",
  (e) => {
    lastPointerType = e.pointerType || "mouse";
  },
  true
);

function buildDefaultState() {
  return {
    tiers: DEFAULT_TIERS.map((t) => ({ ...t, members: [] }))
  };
}

// Also migrates legacy `placements` ({ memberId: tierId | "pool" }) into tier.members arrays
function sanitizeTiers(tiers, placements) {
  const validIds = new Set(Object.keys(getAllMembersMap()));
  const seen = new Set();
  const result = [];

  tiers.forEach((raw, i) => {
    if (!raw || typeof raw !== "object" || typeof raw.id !== "string") return;
    const source = Array.isArray(raw.members)
      ? raw.members
      : placements
        ? Object.keys(placements).filter((id) => placements[id] === raw.id)
        : [];
    const tier = {
      id: raw.id,
      label: typeof raw.label === "string" && raw.label.trim() ? raw.label : `TIER ${i + 1}`,
      color: typeof raw.color === "string" ? raw.color : TIER_PALETTE[i % TIER_PALETTE.length],
      members: []
    };
    source.forEach((id) => {
      if (validIds.has(id) && !seen.has(id)) {
        seen.add(id);
        tier.members.push(id);
      }
    });
    result.push(tier);
  });

  return result;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tiers) || parsed.tiers.length === 0) {
      return buildDefaultState();
    }
    const placements =
      parsed.placements && typeof parsed.placements === "object" ? parsed.placements : null;
    const tiers = sanitizeTiers(parsed.tiers, placements);
    if (tiers.length === 0) return buildDefaultState();
    return { tiers };
  } catch {
    return buildDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getAllMembersMap() {
  const map = {};
  HOLOLIVE_GROUPS.forEach((group) => {
    group.members.forEach((m) => {
      map[m.id] = { ...m, groupId: group.id, groupName: group.name, alumni: group.alumni };
    });
  });
  return map;
}

function getRankedMemberIds() {
  const ranked = new Set();
  state.tiers.forEach((tier) => tier.members.forEach((id) => ranked.add(id)));
  return ranked;
}

function removeMemberFromTiers(memberId) {
  let removed = false;
  state.tiers.forEach((tier) => {
    const idx = tier.members.indexOf(memberId);
    if (idx !== -1) {
      tier.members.splice(idx, 1);
      removed = true;
    }
  });
  return removed;
}

function placeMember(memberId, tierId, targetId, position) {
  const tier = state.tiers.find((t) => t.id === tierId);
  if (!tier) return;
  removeMemberFromTiers(memberId);
  let insertAt = tier.members.length;
  if (targetId) {
    const targetIdx = tier.members.indexOf(targetId);
    if (targetIdx !== -1) {
      insertAt = position === "after" ? targetIdx + 1 : targetIdx;
    }
  }
  tier.members.splice(insertAt, 0, memberId);
}

function clearDropIndicators() {
  document.querySelectorAll(".drop-before, .drop-after").forEach((el) => {
    el.classList.remove("drop-before", "drop-after");
  });
}

function getDropPosition(card, clientX) {
  const rect = card.getBoundingClientRect();
  return clientX < rect.left + rect.width / 2 ? "before" : "after";
}

function isTouchInteraction() {
  return lastPointerType !== "mouse";
}

// Touch flow: tap a card to pick it up, then tap a destination
function updateSelectionUI() {
  document.querySelectorAll(".member-card.selected").forEach((el) => el.classList.remove("selected"));
  const hint = document.getElementById("placeHint");
  const hintText = document.getElementById("placeHintText");
  if (!hint || !hintText) return;
  if (selectedMemberId) {
    const card = document.querySelector(`.member-card[data-member-id="${selectedMemberId}"]`);
    const member = getAllMembersMap()[selectedMemberId];
    if (!card || !member) {
      selectedMemberId = null;
    } else {
      card.classList.add("selected");
      hintText.textContent = `Placing ${member.name}: tap a tier, or a card's left/right half to insert.`;
    }
  }
  document.body.classList.toggle("placing", Boolean(selectedMemberId));
  hint.hidden = !selectedMemberId;
}

function clearSelection() {
  if (!selectedMemberId) return;
  selectedMemberId = null;
  updateSelectionUI();
}

function selectMember(memberId) {
  selectedMemberId = selectedMemberId === memberId ? null : memberId;
  updateSelectionUI();
}

function finishTapPlacement() {
  selectedMemberId = null;
  saveState();
  render();
}

function handleCardTap(memberId, card, clientX, options) {
  if (!selectedMemberId) {
    selectMember(memberId);
    return;
  }
  if (selectedMemberId === memberId) {
    clearSelection();
    return;
  }
  if (options.ranked) {
    placeMember(selectedMemberId, options.tierId, memberId, getDropPosition(card, clientX));
  } else if (getRankedMemberIds().has(selectedMemberId)) {
    removeMemberFromTiers(selectedMemberId);
  } else {
    selectedMemberId = memberId;
    updateSelectionUI();
    return;
  }
  finishTapPlacement();
}

function createMemberCard(member, options = {}) {
  const ranked = Boolean(options.ranked);
  const card = document.createElement("div");
  card.className = "member-card";
  card.draggable = true;
  card.dataset.memberId = member.id;
  card.dataset.search = `${member.name} ${member.groupName}`.toLowerCase();
  card.title = `${member.name} (${member.groupName})`;

  const avatar = document.createElement("div");
  avatar.className = "member-avatar";
  avatar.style.backgroundColor = member.color;

  if (member.image) {
    const img = document.createElement("img");
    img.src = member.image;
    img.alt = member.name;
    img.onerror = () => {
      avatar.innerHTML = "";
      avatar.textContent = member.initials;
    };
    avatar.appendChild(img);
  } else {
    avatar.textContent = member.initials;
  }

  const nameEl = document.createElement("div");
  nameEl.className = "member-name";
  nameEl.textContent = member.name;

  card.appendChild(avatar);
  card.appendChild(nameEl);

  if (ranked) {
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-btn";
    removeBtn.title = "Return to pool";
    removeBtn.setAttribute("aria-label", `Return ${member.name} to pool`);
    removeBtn.draggable = false;
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (!removeMemberFromTiers(member.id)) return;
      saveState();
      render();
    });
    card.appendChild(removeBtn);
  }

  card.addEventListener("click", (e) => {
    if (e.target.closest(".remove-btn") || !isTouchInteraction()) return;
    e.stopPropagation();
    handleCardTap(member.id, card, e.clientX, options);
  });

  card.addEventListener("dragstart", (e) => {
    draggedMemberId = member.id;
    card.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", member.id);
  });

  card.addEventListener("dragend", () => {
    draggedMemberId = null;
    card.classList.remove("dragging");
    document.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
    clearDropIndicators();
  });

  return card;
}

function bindTierDropzone(el, tierId) {
  el.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    clearDropIndicators();
    const card = e.target.closest(".member-card");
    if (card && el.contains(card) && card.dataset.memberId !== draggedMemberId) {
      el.classList.remove("drag-over");
      card.classList.add(
        getDropPosition(card, e.clientX) === "before" ? "drop-before" : "drop-after"
      );
    } else if (card && card.dataset.memberId === draggedMemberId) {
      el.classList.remove("drag-over");
    } else {
      el.classList.add("drag-over");
    }
  });

  el.addEventListener("dragleave", (e) => {
    if (el.contains(e.relatedTarget)) return;
    el.classList.remove("drag-over");
    clearDropIndicators();
  });

  el.addEventListener("drop", (e) => {
    e.preventDefault();
    el.classList.remove("drag-over");
    clearDropIndicators();
    const memberId = e.dataTransfer.getData("text/plain") || draggedMemberId;
    if (!memberId) return;
    const card = e.target.closest(".member-card");
    if (card && el.contains(card)) {
      const targetId = card.dataset.memberId;
      if (targetId === memberId) return;
      placeMember(memberId, tierId, targetId, getDropPosition(card, e.clientX));
    } else {
      placeMember(memberId, tierId, null, "after");
    }
    draggedMemberId = null;
    saveState();
    render();
  });

  el.addEventListener("click", (e) => {
    if (!isTouchInteraction() || !selectedMemberId) return;
    if (e.target.closest(".member-card")) return;
    placeMember(selectedMemberId, tierId, null, "after");
    finishTapPlacement();
  });
}

function bindPoolDropzone(el) {
  el.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    clearDropIndicators();
    el.classList.add("drag-over");
  });

  el.addEventListener("dragleave", (e) => {
    if (el.contains(e.relatedTarget)) return;
    el.classList.remove("drag-over");
  });

  el.addEventListener("drop", (e) => {
    e.preventDefault();
    el.classList.remove("drag-over");
    const memberId = e.dataTransfer.getData("text/plain") || draggedMemberId;
    if (!memberId) return;
    draggedMemberId = null;
    if (!removeMemberFromTiers(memberId)) return;
    saveState();
    render();
  });

  el.addEventListener("click", (e) => {
    if (!isTouchInteraction() || !selectedMemberId) return;
    if (e.target.closest(".member-card")) return;
    if (!getRankedMemberIds().has(selectedMemberId)) return;
    removeMemberFromTiers(selectedMemberId);
    finishTapPlacement();
  });
}

function render() {
  const tierBoard = document.getElementById("tierBoard");
  const memberPool = document.getElementById("memberPool");
  const membersMap = getAllMembersMap();
  const rankedIds = getRankedMemberIds();

  tierBoard.innerHTML = "";
  memberPool.innerHTML = "";

  // Render Tier Rows
  state.tiers.forEach((tier, idx) => {
    const row = document.createElement("div");
    row.className = "tier-row";

    const labelBox = document.createElement("div");
    labelBox.className = "tier-label-box";
    labelBox.style.backgroundColor = tier.color;

    const labelText = document.createElement("div");
    labelText.className = "tier-label-text";
    labelText.contentEditable = "true";
    labelText.spellcheck = false;
    labelText.textContent = tier.label;
    labelText.addEventListener("blur", () => {
      const next = labelText.textContent.trim();
      tier.label = next || tier.label;
      labelText.textContent = tier.label;
      saveState();
    });
    labelText.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        labelText.blur();
      }
    });
    labelBox.appendChild(labelText);

    const dropzone = document.createElement("div");
    dropzone.className = "tier-dropzone";
    bindTierDropzone(dropzone, tier.id);

    tier.members.forEach((memberId) => {
      if (membersMap[memberId]) {
        dropzone.appendChild(
          createMemberCard(membersMap[memberId], { ranked: true, tierId: tier.id })
        );
      }
    });

    const controls = document.createElement("div");
    controls.className = "tier-controls";

    const upBtn = document.createElement("button");
    upBtn.className = "ctrl-btn";
    upBtn.type = "button";
    upBtn.title = "Move tier up";
    upBtn.textContent = "▲";
    upBtn.disabled = idx === 0;
    upBtn.addEventListener("click", () => {
      if (idx === 0) return;
      [state.tiers[idx - 1], state.tiers[idx]] = [state.tiers[idx], state.tiers[idx - 1]];
      saveState();
      render();
    });

    const downBtn = document.createElement("button");
    downBtn.className = "ctrl-btn";
    downBtn.type = "button";
    downBtn.title = "Move tier down";
    downBtn.textContent = "▼";
    downBtn.disabled = idx === state.tiers.length - 1;
    downBtn.addEventListener("click", () => {
      if (idx === state.tiers.length - 1) return;
      [state.tiers[idx], state.tiers[idx + 1]] = [state.tiers[idx + 1], state.tiers[idx]];
      saveState();
      render();
    });

    const delBtn = document.createElement("button");
    delBtn.className = "ctrl-btn danger";
    delBtn.type = "button";
    delBtn.title = "Delete tier (moves members back to pool)";
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", () => {
      if (state.tiers.length <= 1) return;
      state.tiers.splice(idx, 1);
      saveState();
      render();
    });

    controls.appendChild(upBtn);
    controls.appendChild(downBtn);
    controls.appendChild(delBtn);

    row.appendChild(labelBox);
    row.appendChild(dropzone);
    row.appendChild(controls);
    tierBoard.appendChild(row);
  });

  // Render Grouped Member Pool (unranked members keep their original group order)
  HOLOLIVE_GROUPS.forEach((group) => {
    const block = document.createElement("div");
    block.className = "group-block";
    block.dataset.alumni = String(group.alumni);

    const title = document.createElement("div");
    title.className = "group-title";
    title.textContent = group.name;

    const dropzone = document.createElement("div");
    dropzone.className = "group-dropzone";
    bindPoolDropzone(dropzone);

    group.members.forEach((m) => {
      if (!rankedIds.has(m.id)) {
        dropzone.appendChild(createMemberCard(membersMap[m.id]));
      }
    });

    block.appendChild(title);
    block.appendChild(dropzone);
    memberPool.appendChild(block);
  });

  applyFilters();
  updateSelectionUI();
}

function applyFilters() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const showAlumni = document.getElementById("showAlumniToggle").checked;

  document.querySelectorAll(".group-block").forEach((block) => {
    const isAlumni = block.dataset.alumni === "true";
    if (!showAlumni && isAlumni) {
      block.classList.add("hidden");
      return;
    }
    let anyVisible = false;
    block.querySelectorAll(".member-card").forEach((card) => {
      const match = !query || card.dataset.search.includes(query);
      card.classList.toggle("hidden", !match);
      if (match) anyVisible = true;
    });
    block.classList.toggle("hidden", query ? !anyVisible : false);
  });
}

document.getElementById("addTierBtn").addEventListener("click", () => {
  const id = `tier-${Date.now()}`;
  const color = TIER_PALETTE[state.tiers.length % TIER_PALETTE.length];
  state.tiers.push({ id, label: "NEW", color, members: [] });
  saveState();
  render();
});

document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("Reset all tiers and return every member to the pool?")) return;
  state = buildDefaultState();
  saveState();
  render();
});

document.getElementById("searchInput").addEventListener("input", applyFilters);
document.getElementById("showAlumniToggle").addEventListener("change", applyFilters);

const placeHintCancel = document.getElementById("placeHintCancel");
if (placeHintCancel) placeHintCancel.addEventListener("click", clearSelection);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") clearSelection();
});

render();
