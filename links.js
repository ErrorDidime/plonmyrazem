let linksDataCache = null;
let linksLoadingPromise = null;

function linksEscapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function linksEscapeAttr(value) {
  return linksEscapeHtml(value).replace(/`/g, "&#96;");
}

function linksSanitizeUrl(url) {
  const raw = String(url ?? "").trim();
  if (!raw) return "#";
  if (/^(https?:\/\/|\/|\.\/|\.\.\/|#)/i.test(raw)) {
    return raw;
  }
  return "#";
}

function parseLinksCsvText(text) {
  if (typeof parseRawCsvMatrix !== "function") return [];
  const matrix = parseRawCsvMatrix(text);
  if (!matrix || matrix.length < 2) return [];

  const headers = matrix[0].map((h) =>
    String(h || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
  );

  const findCol = (names, fallbackIdx) => {
    const idx = headers.findIndex((h) => names.includes(h));
    return idx >= 0 ? idx : fallbackIdx;
  };

  const idxTitle = findCol(["tytul", "title", "nazwa"], 0);
  const idxUrl = findCol(["url", "link", "adres"], 1);
  const idxImage = findCol(["zdjecie", "obraz", "image", "img", "grafika"], 2);
  const idxTag = findCol(["tag", "kategoria", "typ"], 3);
  const idxDesc = findCol(["opis", "description", "desc"], 4);

  return matrix
    .slice(1)
    .filter((row) => row.some((cell) => String(cell || "").trim() !== ""))
    .map((cells) => ({
      title: String(cells[idxTitle] ?? "").trim(),
      url: String(cells[idxUrl] ?? "").trim(),
      image: String(cells[idxImage] ?? "").trim(),
      tag: String(cells[idxTag] ?? "").trim(),
      description: String(cells[idxDesc] ?? "").trim()
    }))
    .filter((item) => item.title || item.url);
}

function renderLinksCards(items) {
  const grid = document.getElementById("linksGrid");
  if (!grid) return;

  if (!items.length) {
    grid.innerHTML = `<p class="detail-empty">Brak linków w arkuszu.</p>`;
    return;
  }

  grid.innerHTML = items
    .map((item) => {
      const title = linksEscapeHtml(item.title || "Bez tytułu");
      const desc = linksEscapeHtml(item.description || "");
      const tag = item.tag
        ? `<span class="link-card-tag">${linksEscapeHtml(item.tag)}</span>`
        : "";
      const safeUrl = linksEscapeAttr(linksSanitizeUrl(item.url));
      const safeImage = item.image ? linksEscapeAttr(linksSanitizeUrl(item.image)) : "";
      const imgHtml = safeImage
        ? `<img src="${safeImage}" alt="${title}" loading="lazy" />`
        : `<div class="link-card-placeholder">BRAK ZDJĘCIA</div>`;

      return `
        <a class="link-card" href="${safeUrl}" target="_blank" rel="noopener noreferrer">
          <div class="link-card-media">${imgHtml}</div>
          <div class="link-card-body">
            <div class="link-card-top">
              <h3 class="link-card-title">${title}</h3>
              ${tag}
            </div>
            <p class="link-card-desc">${desc}</p>
            <span class="link-card-cta">Otwórz stronę ↗</span>
          </div>
        </a>
      `;
    })
    .join("");
}

async function loadLinksData(force = false) {
  const statusEl = document.getElementById("linksStatus");
  const csvUrl = typeof LINKS_CSV_URL === "string" ? LINKS_CSV_URL.trim() : "";

  if (!force && Array.isArray(linksDataCache)) {
    return linksDataCache;
  }

  if (!csvUrl) {
    const fallback =
      typeof USEFUL_LINKS !== "undefined" && Array.isArray(USEFUL_LINKS) ? USEFUL_LINKS : [];
    linksDataCache = fallback;
    if (statusEl) statusEl.textContent = "Podgląd lokalny (brak LINKS_CSV_URL).";
    return fallback;
  }

  if (linksLoadingPromise && !force) {
    return linksLoadingPromise;
  }

  linksLoadingPromise = (async () => {
    try {
      if (statusEl) statusEl.textContent = "Pobieranie linków z arkusza...";
      const res = await fetch(csvUrl, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const csvText = await res.text();
      const parsed = parseLinksCsvText(csvText);
      linksDataCache = parsed;
      if (statusEl) {
        statusEl.textContent = parsed.length
          ? `Załadowano ${parsed.length} linków z arkusza.`
          : "Arkusz linków jest pusty.";
      }
      return parsed;
    } catch (err) {
      const fallback =
        typeof USEFUL_LINKS !== "undefined" && Array.isArray(USEFUL_LINKS) ? USEFUL_LINKS : [];
      if (statusEl) {
        statusEl.textContent = `Nie udało się pobrać CSV (${err.message}).`;
      }
      return fallback;
    } finally {
      linksLoadingPromise = null;
    }
  })();

  return linksLoadingPromise;
}

async function renderLinksTab(forceReload = false) {
  const grid = document.getElementById("linksGrid");
  if (!grid) return;

  if (!Array.isArray(linksDataCache) || forceReload) {
    grid.innerHTML = `<p class="detail-empty">Ładowanie linków...</p>`;
  }

  const items = await loadLinksData(forceReload);
  renderLinksCards(items);
}

document.addEventListener("DOMContentLoaded", () => {
  const refreshBtn = document.getElementById("refreshLinksBtn");
  if (refreshBtn && !refreshBtn.dataset.linksBound) {
    refreshBtn.dataset.linksBound = "1";
    refreshBtn.addEventListener("click", () => renderLinksTab(true));
  }

  if (document.getElementById("view-links")?.classList.contains("active")) {
    renderLinksTab();
  }
});
