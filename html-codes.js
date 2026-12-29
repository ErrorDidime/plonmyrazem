let htmlCodesData = [];
let selectedHtmlCodeId = null;

function htmlCodesEscapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseHtmlCodesDocText(rawText) {
  const normalized = String(rawText || "")
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n");

  if (!normalized.trim()) return [];

  // Rozdzielanie po liniach typu: === Nazwa kodu ===  lub  # Nazwa kodu
  const lines = normalized.split("\n");
  const sections = [];
  let current = null;

  for (const line of lines) {
    const eqMatch = line.match(/^\s*={3,}\s*(.+?)\s*={3,}\s*$/);
    const hashMatch = !eqMatch ? line.match(/^\s*#\s+(.+?)\s*$/) : null;
    const heading = eqMatch ? eqMatch[1].trim() : hashMatch ? hashMatch[1].trim() : null;

    if (heading) {
      if (current) sections.push(current);
      current = {
        id: `html_${sections.length}`,
        title: heading,
        bodyLines: []
      };
    } else {
      if (!current) {
        current = {
          id: "html_0",
          title: "Kod HTML",
          bodyLines: []
        };
      }
      current.bodyLines.push(line);
    }
  }

  if (current) sections.push(current);

  return sections
    .map((sec, idx) => ({
      id: `html_${idx}`,
      title: sec.title || `Kod ${idx + 1}`,
      content: sec.bodyLines.join("\n").trim()
    }))
    .filter((sec) => sec.content !== "" || sec.title !== "");
}

async function loadHtmlCodesData() {
  const statusEl = document.getElementById("htmlCodesStatus");
  const url =
    typeof DOC_HTML_CODES_TXT_URL === "string" ? DOC_HTML_CODES_TXT_URL.trim() : "";

  if (!url || url.includes("TWOJE_ID_DOKUMENTU")) {
    htmlCodesData = [];
    if (statusEl) {
      statusEl.textContent = "Uzupełnij DOC_HTML_CODES_TXT_URL w config.js, aby załadować kody z Google Docs.";
    }
    return;
  }

  try {
    if (statusEl) statusEl.textContent = "Pobieranie kodów HTML z Google Docs...";
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    htmlCodesData = parseHtmlCodesDocText(text);

    if (htmlCodesData.length && !htmlCodesData.some((item) => item.id === selectedHtmlCodeId)) {
      selectedHtmlCodeId = htmlCodesData[0].id;
    }

    if (statusEl) {
      statusEl.textContent = htmlCodesData.length
        ? `Załadowano ${htmlCodesData.length} kodów HTML.`
        : "Dokument z kodami HTML jest pusty.";
    }
  } catch (err) {
    htmlCodesData = [];
    if (statusEl) {
      statusEl.textContent = `Nie udało się pobrać kodów (${err.message}).`;
    }
  }
}

async function copyHtmlCodeToClipboard(text, btn) {
  const originalLabel = btn ? btn.textContent : "Skopiuj";
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    if (btn) {
      btn.textContent = "Skopiowano!";
      setTimeout(() => {
        btn.textContent = originalLabel;
      }, 1800);
    }
  } catch (err) {
    if (btn) {
      btn.textContent = "Błąd kopiowania";
      setTimeout(() => {
        btn.textContent = originalLabel;
      }, 1800);
    }
  }
}

function renderHtmlCodesTab() {
  const tilesEl = document.getElementById("htmlCodesTiles");
  const previewEl = document.getElementById("htmlCodePreview");
  if (!tilesEl || !previewEl) return;

  if (!htmlCodesData.length) {
    tilesEl.innerHTML = `<p class="detail-empty">Brak kodów do wyświetlenia.</p>`;
    previewEl.innerHTML = `<p class="detail-empty" style="margin:0;">Dodaj treść w Google Docs i kliknij „Odśwież kody”.</p>`;
    return;
  }

  if (!selectedHtmlCodeId || !htmlCodesData.some((i) => i.id === selectedHtmlCodeId)) {
    selectedHtmlCodeId = htmlCodesData[0].id;
  }

  tilesEl.innerHTML = htmlCodesData
    .map((item) => {
      const isActive = item.id === selectedHtmlCodeId;
      const snippet = item.content.replace(/\s+/g, " ").slice(0, 80);
      return `
        <button
          type="button"
          class="custom-note-tile ${isActive ? "active" : ""}"
          data-html-code-id="${htmlCodesEscapeHtml(item.id)}"
        >
          <div class="custom-note-tile-title">${htmlCodesEscapeHtml(item.title)}</div>
          <div class="sub">${htmlCodesEscapeHtml(snippet)}${item.content.length > 80 ? "..." : ""}</div>
        </button>
      `;
    })
    .join("");

  const activeItem = htmlCodesData.find((i) => i.id === selectedHtmlCodeId);
  if (activeItem) {
    previewEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
        <h3 style="margin:0;">${htmlCodesEscapeHtml(activeItem.title)}</h3>
        <button type="button" class="small-action-btn" id="copyHtmlCodeBtn">Skopiuj</button>
      </div>
      <pre style="margin:0;padding:12px;border-radius:8px;background:#0d051d;border:1px solid #351a6e;color:#e9d5ff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word;overflow-x:auto;"><code>${htmlCodesEscapeHtml(activeItem.content)}</code></pre>
    `;

    const copyBtn = document.getElementById("copyHtmlCodeBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyHtmlCodeToClipboard(activeItem.content, copyBtn);
      });
    }
  }

  tilesEl.querySelectorAll("[data-html-code-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedHtmlCodeId = btn.dataset.htmlCodeId;
      renderHtmlCodesTab();
    });
  });
}
