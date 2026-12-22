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

function renderLinksTab() {
  const grid = document.getElementById("linksGrid");
  if (!grid) return;

  const items = Array.isArray(window.USEFUL_LINKS)
    ? window.USEFUL_LINKS
    : (typeof USEFUL_LINKS !== "undefined" && Array.isArray(USEFUL_LINKS) ? USEFUL_LINKS : []);

  if (!items.length) {
    grid.innerHTML = `<p class="detail-empty">Brak dodanych linków w konfiguracji.</p>`;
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

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("view-links")?.classList.contains("active")) {
    renderLinksTab();
  }
});
