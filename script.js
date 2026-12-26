const form = document.querySelector("#search-form");
const queryInput = document.querySelector("#query");
const searchButton = document.querySelector("#search-button");
const resultsEl = document.querySelector("#results");
const statusEl = document.querySelector("#status");
const countEl = document.querySelector("#result-count");
const toast = document.querySelector("#toast");

function showStatus(title, message) {
  statusEl.hidden = false;
  statusEl.innerHTML = `<div class="status-icon">♫</div><div><b>${escapeHtml(title)}</b><p>${escapeHtml(message)}</p></div>`;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}
async function copyISRC(code, button) {
  const formatted = `ISRC:${code}`;
  try {
    await navigator.clipboard.writeText(formatted);
  } catch {
    const area = document.createElement("textarea");
    area.value = formatted;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) { notify("Copy failed. Please copy the code manually."); return; }
  }
  const old = button.textContent;
  button.textContent = "✓ COPIED";
  notify("Copied: " + formatted);
  setTimeout(() => { button.textContent = old; }, 1800);
}
function renderTracks(tracks) {
  resultsEl.innerHTML = "";
  tracks.forEach((track, index) => {
    const card = document.createElement("article");
    card.className = "track-card";
    card.style.animationDelay = `${Math.min(index * 65, 390)}ms`;
    const image = track.image || "/assets/cover-placeholder.svg";
    const artist = (track.artists || []).join(", ");
    const hasIsrc = Boolean(track.isrc);
    card.innerHTML = `
      <img class="cover" src="${escapeHtml(image)}" alt="Cover art for ${escapeHtml(track.name)}" loading="lazy" onerror="this.src='/assets/cover-placeholder.svg'">
      <div class="track-info">
        <h3 title="${escapeHtml(track.name)}">${escapeHtml(track.name)}</h3>
        <p title="${escapeHtml(artist)}">${escapeHtml(artist || "Unknown artist")}${track.album ? " · " + escapeHtml(track.album) : ""}</p>
        <div class="isrc-line">
          ${hasIsrc ? `<span class="isrc-code">ISRC:${escapeHtml(track.isrc)}</span><button class="copy-btn" type="button" data-isrc="${escapeHtml(track.isrc)}">COPY ISRC</button>` : `<span class="isrc-code">ISRC unavailable</span>`}
        </div>
        ${track.url ? `<a class="open-track" href="${escapeHtml(track.url)}" target="_blank" rel="noopener noreferrer">OPEN TRACK ↗</a>` : ""}
      </div>`;
    const copyButton = card.querySelector(".copy-btn");
    if (copyButton) copyButton.addEventListener("click", () => copyISRC(track.isrc, copyButton));
    resultsEl.appendChild(card);
  });
}
form.addEventListener("submit", async event => {
  event.preventDefault();
  const query = queryInput.value.trim();
  if (!query) return;
  searchButton.disabled = true;
  searchButton.querySelector("span").textContent = "Searching…";
  resultsEl.innerHTML = "";
  countEl.textContent = "";
  showStatus("Searching the music catalogue…", "Please wait while we look for matching tracks.");
  try {
    const response = await fetch(`/.netlify/functions/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    const tracks = data.tracks || [];
    if (!tracks.length) {
      showStatus("No matching tracks found.", "Try another spelling, the artist name, or a shorter search.");
    } else {
      statusEl.hidden = true;
      countEl.textContent = `${tracks.length} tracks`;
      renderTracks(tracks);
    }
  } catch (error) {
    showStatus("We couldn't complete the search.", error.message || "Check the connection and try again.");
  } finally {
    searchButton.disabled = false;
    searchButton.querySelector("span").textContent = "Search songs";
  }
});
