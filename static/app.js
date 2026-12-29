(() => {
  const UI_COPY = {
    ur: {
      heroTitle: "YouTube video ya song ka script free mein nikalein",
      heroSubtitle:
        "Link paste karein aur foran saaf script, timestamps, aur TXT ya SRT file hasil karein — bina kisi API key ya payment ke.",
      placeholder: "https://www.youtube.com/watch?v=... ya youtu.be/...",
      paste: "Paste",
      extractBtn: "Script Nikalein",
      extracting: "Nikal raha hai...",
      langLabel: "Caption Language:",
      whisperLabel: "Local Whisper fallback",
      supportedNote: "YouTube · Shorts · YouTube Music · Embed",
      tabScript: "Clean Script",
      tabTimestamps: "Timestamps",
      tabSrt: "SRT",
      copy: "Copy",
      copied: "Copy ho gaya",
      searchPlaceholder: "Script ke andar koi lafz talaash karein...",
      trackLabel: "Track:",
      historyHeading: "Haaliya Scripts (Recent)",
      clear: "Saaf karein",
      guideSummary: "Yeh app 100% free kaise chalta hai?",
      guide1Title: "1. Instant YouTube Captions",
      guide1Body:
        "youtube-transcript-api seedha YouTube ke official ya auto-generated subtitles free mein nikalta hai. Koi API key nahi lagti.",
      guide2Title: "2. Songs aur No-Caption Videos",
      guide2Body:
        "Agar kisi gane ya video mein captions na hon, to free local faster-whisper install kar ke audio se script banaya ja sakta hai.",
      guide3Title: "3. Free Hosting",
      guide3Body:
        "Ise apne computer par free chalayein ya Render / Hugging Face Spaces ke free tier par deploy karein.",
      footerText:
        "ScriptFlow — Open-source, bina API cost wala video aur song script generator.",
      emptyUrl: "Meharbani karke pehle YouTube ya video ka link paste karein.",
      noMatch: "Is talaash ke mutabiq koi lafz nahi mila.",
      words: "alfaaz",
      minRead: "min parhai",
      autoCaption: "Auto-generated",
      manualCaption: "Manual caption",
      whisperSource: "Whisper AI",
    },
    en: {
      heroTitle: "Extract a free script from any YouTube video or song",
      heroSubtitle:
        "Paste a link to instantly get a clean script, clickable timestamps, and TXT or SRT downloads — zero API keys, zero cost.",
      placeholder: "https://www.youtube.com/watch?v=... or youtu.be/...",
      paste: "Paste",
      extractBtn: "Get Script",
      extracting: "Extracting...",
      langLabel: "Caption Language:",
      whisperLabel: "Local Whisper fallback",
      supportedNote: "YouTube · Shorts · YouTube Music · Embed",
      tabScript: "Clean Script",
      tabTimestamps: "Timestamps",
      tabSrt: "SRT",
      copy: "Copy",
      copied: "Copied",
      searchPlaceholder: "Search inside the script...",
      trackLabel: "Track:",
      historyHeading: "Recent Scripts",
      clear: "Clear",
      guideSummary: "How does this app stay 100% free?",
      guide1Title: "1. Instant YouTube Captions",
      guide1Body:
        "youtube-transcript-api pulls official or auto-generated subtitles straight from YouTube with no API key required.",
      guide2Title: "2. Songs & No-Caption Videos",
      guide2Body:
        "When a song or video has no captions, install free local faster-whisper to transcribe directly from audio.",
      guide3Title: "3. Free Hosting",
      guide3Body:
        "Run it free on your own computer or deploy on the free tier of Render or Hugging Face Spaces.",
      footerText:
        "ScriptFlow — Open-source, zero-API-cost video & song script generator.",
      emptyUrl: "Please paste a YouTube or video link first.",
      noMatch: "No matching text found in this transcript.",
      words: "words",
      minRead: "min read",
      autoCaption: "Auto-generated",
      manualCaption: "Manual caption",
      whisperSource: "Whisper AI",
    },
  };

  const HISTORY_KEY = "scriptflow_recent_v1";
  let currentUiLang = "ur";
  let activeTab = "script";
  let currentResult = null;

  const $ = (id) => document.getElementById(id);

  const form = $("transcript-form");
  const urlInput = $("video-url-input");
  const pasteBtn = $("paste-btn");
  const extractBtn = $("extract-btn");
  const extractBtnText = $("extract-btn-text");
  const langSelect = $("lang-select");
  const whisperCheckbox = $("whisper-checkbox");
  const errorBox = $("error-box");
  const errorText = $("error-text");
  const resultSection = $("result-section");
  const metaThumb = $("meta-thumb");
  const metaTitle = $("meta-title");
  const metaSub = $("meta-sub");
  const transcriptBody = $("transcript-body");
  const searchInput = $("search-input");
  const copyBtn = $("copy-btn");
  const downloadTxtBtn = $("download-txt-btn");
  const downloadSrtBtn = $("download-srt-btn");
  const downloadMdBtn = $("download-md-btn");
  const trackSwitcherWrap = $("track-switcher-wrap");
  const trackSelect = $("track-select");
  const historySection = $("history-section");
  const historyList = $("history-list");
  const clearHistoryBtn = $("clear-history-btn");

  function t(key) {
    return (UI_COPY[currentUiLang] && UI_COPY[currentUiLang][key]) || UI_COPY.en[key] || key;
  }

  function applyUiLanguage(lang) {
    currentUiLang = lang;
    $("ui-lang-ur").classList.toggle("active", lang === "ur");
    $("ui-lang-en").classList.toggle("active", lang === "en");

    $("hero-title").textContent = t("heroTitle");
    $("hero-subtitle").textContent = t("heroSubtitle");
    urlInput.placeholder = t("placeholder");
    pasteBtn.textContent = t("paste");
    if (!extractBtn.disabled) {
      extractBtnText.textContent = t("extractBtn");
    }
    $("lang-label").textContent = t("langLabel");
    $("whisper-label").textContent = t("whisperLabel");
    $("supported-note").textContent = t("supportedNote");
    $("tab-script").textContent = t("tabScript");
    $("tab-timestamps").textContent = t("tabTimestamps");
    $("tab-srt").textContent = t("tabSrt");
    if (!copyBtn.classList.contains("copied")) {
      copyBtn.textContent = t("copy");
    }
    searchInput.placeholder = t("searchPlaceholder");
    $("track-label").textContent = t("trackLabel");
    $("history-heading").textContent = t("historyHeading");
    clearHistoryBtn.textContent = t("clear");
    $("guide-summary").textContent = t("guideSummary");
    $("guide-1-title").textContent = t("guide1Title");
    $("guide-1-body").textContent = t("guide1Body");
    $("guide-2-title").textContent = t("guide2Title");
    $("guide-2-body").textContent = t("guide2Body");
    $("guide-3-title").textContent = t("guide3Title");
    $("guide-3-body").textContent = t("guide3Body");
    $("footer-text").textContent = t("footerText");

    if (currentResult) {
      renderMeta(currentResult);
      renderTranscript();
    }
  }

  function showError(msg) {
    errorText.textContent = msg;
    errorBox.classList.remove("alert-hidden");
  }

  function hideError() {
    errorBox.classList.add("alert-hidden");
    errorText.textContent = "";
  }

  function setLoading(loading) {
    extractBtn.disabled = loading;
    if (loading) {
      extractBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(t("extracting"))}</span>`;
    } else {
      extractBtn.innerHTML = `<span id="extract-btn-text">${escapeHtml(t("extractBtn"))}</span>`;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    if (!query) return safe;
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escapedQuery})`, "gi");
    return safe.replace(regex, "<mark>$1</mark>");
  }

  function renderMeta(data) {
    const meta = data.metadata || {};
    const stats = data.stats || {};
    const track = data.track || {};

    if (meta.thumbnail) {
      metaThumb.src = meta.thumbnail;
      metaThumb.style.display = "block";
    } else {
      metaThumb.style.display = "none";
    }
    metaTitle.textContent = meta.title || "Video Script";

    const tags = [];
    if (meta.channel) tags.push(`<span>${escapeHtml(meta.channel)}</span>`);
    if (meta.duration_formatted) tags.push(`<span class="meta-tag">${escapeHtml(meta.duration_formatted)}</span>`);
    if (track.language_code) {
      const typeLabel =
        track.source === "faster_whisper_local"
          ? t("whisperSource")
          : track.is_generated
          ? t("autoCaption")
          : t("manualCaption");
      tags.push(
        `<span class="meta-tag">${escapeHtml(track.language_code.toUpperCase())} · ${escapeHtml(typeLabel)}</span>`
      );
    }
    if (stats.words) {
      tags.push(`<span class="meta-tag">${stats.words} ${escapeHtml(t("words"))}</span>`);
    }
    if (stats.reading_minutes) {
      tags.push(`<span class="meta-tag">~${stats.reading_minutes} ${escapeHtml(t("minRead"))}</span>`);
    }

    metaSub.innerHTML = tags.join("");

    // Populate available tracks dropdown
    const tracks = data.available_tracks || [];
    if (tracks.length > 1) {
      trackSelect.innerHTML = tracks
        .map((tr) => {
          const code = tr.language_code;
          const label = `${tr.language || code}${tr.is_generated ? " (auto)" : ""}`;
          const selected = track.language_code === code ? " selected" : "";
          return `<option value="${escapeHtml(code)}"${selected}>${escapeHtml(label)}</option>`;
        })
        .join("");
      trackSwitcherWrap.style.display = "flex";
    } else {
      trackSwitcherWrap.style.display = "none";
    }
  }

  function renderTranscript() {
    if (!currentResult) return;
    const query = searchInput.value.trim();

    if (activeTab === "script") {
      const paragraphs = (currentResult.script || "").split(/\n\n+/).filter(Boolean);
      const filtered = query
        ? paragraphs.filter((p) => p.toLowerCase().includes(query.toLowerCase()))
        : paragraphs;

      if (!filtered.length) {
        transcriptBody.innerHTML = `<p style="color: var(--ink-muted); margin:0;">${escapeHtml(t("noMatch"))}</p>`;
        return;
      }
      transcriptBody.innerHTML = `<div class="script-prose">${filtered
        .map((p) => `<p>${highlightText(p, query)}</p>`)
        .join("")}</div>`;
    } else if (activeTab === "timestamps") {
      const segments = currentResult.segments || [];
      const filtered = query
        ? segments.filter((s) => s.text.toLowerCase().includes(query.toLowerCase()))
        : segments;

      if (!filtered.length) {
        transcriptBody.innerHTML = `<p style="color: var(--ink-muted); margin:0;">${escapeHtml(t("noMatch"))}</p>`;
        return;
      }
      const vid = currentResult.video_id;
      transcriptBody.innerHTML = `<div class="timestamp-list">${filtered
        .map((seg) => {
          const sec = Math.floor(seg.start || 0);
          const href = vid ? `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}&t=${sec}s` : "#";
          return `
            <div class="ts-row">
              <a class="ts-link" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(seg.timestamp)}</a>
              <span>${highlightText(seg.text, query)}</span>
            </div>`;
        })
        .join("")}</div>`;
    } else if (activeTab === "srt") {
      const srt = currentResult.srt || "";
      transcriptBody.innerHTML = `<pre class="srt-pre">${highlightText(srt, query)}</pre>`;
    }
  }

  function getActiveTextForExport() {
    if (!currentResult) return "";
    if (activeTab === "srt") return currentResult.srt || "";
    if (activeTab === "timestamps") {
      return (currentResult.segments || [])
        .map((s) => `[${s.timestamp}] ${s.text}`)
        .join("\n");
    }
    return currentResult.script || "";
  }

  function safeFilename(title, ext) {
    const base = (title || "transcript")
      .replace(/[<>:"/\\|?*]+/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60);
    return `${base || "transcript"}.${ext}`;
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function saveToHistory(data, sourceUrl) {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      const entry = {
        url: sourceUrl,
        video_id: data.video_id,
        title: (data.metadata && data.metadata.title) || sourceUrl,
        language: (data.track && data.track.language_code) || "auto",
        words: (data.stats && data.stats.words) || 0,
        savedAt: Date.now(),
      };
      const deduped = [entry, ...list.filter((item) => item.url !== sourceUrl)].slice(0, 6);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(deduped));
      renderHistory();
    } catch (_) {
      // Ignore storage errors
    }
  }

  function renderHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (!list.length) {
        historySection.classList.add("alert-hidden");
        return;
      }
      historySection.classList.remove("alert-hidden");
      historyList.innerHTML = list
        .map(
          (item) => `
          <button type="button" class="history-item" data-url="${escapeHtml(item.url)}">
            <div class="history-title">${escapeHtml(item.title)}</div>
            <div class="history-meta">${escapeHtml(item.language.toUpperCase())} · ${item.words} ${escapeHtml(t("words"))}</div>
          </button>`
        )
        .join("");
      historyList.querySelectorAll(".history-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          urlInput.value = btn.dataset.url || "";
          fetchTranscript(urlInput.value, langSelect.value);
        });
      });
    } catch (_) {
      historySection.classList.add("alert-hidden");
    }
  }

  async function fetchTranscript(url, language) {
    const cleanUrl = (url || "").trim();
    if (!cleanUrl) {
      showError(t("emptyUrl"));
      urlInput.focus();
      return;
    }

    hideError();
    setLoading(true);

    try {
      const resp = await fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: cleanUrl,
          language: language || "auto",
          use_whisper_fallback: Boolean(whisperCheckbox.checked),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "Script extract karne mein masla aaya.");
      }

      currentResult = data;
      searchInput.value = "";
      renderMeta(data);
      renderTranscript();
      resultSection.classList.remove("alert-hidden");
      saveToHistory(data, cleanUrl);
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      showError(err.message || "Network error. Dobara koshish karein.");
    } finally {
      setLoading(false);
    }
  }

  const modeUrlBtn = $("mode-url-btn");
  const modeFileBtn = $("mode-file-btn");
  const uploadForm = $("upload-form");
  const mediaFileInput = $("media-file-input");
  const dropzone = $("dropzone");
  const dropzoneTitle = $("dropzone-title");
  const fileLangSelect = $("file-lang-select");
  const transcribeFileBtn = $("transcribe-file-btn");

  function setMode(mode) {
    hideError();
    const isUrl = mode === "url";
    modeUrlBtn.classList.toggle("active", isUrl);
    modeUrlBtn.setAttribute("aria-selected", String(isUrl));
    modeFileBtn.classList.toggle("active", !isUrl);
    modeFileBtn.setAttribute("aria-selected", String(!isUrl));
    form.classList.toggle("alert-hidden", !isUrl);
    uploadForm.classList.toggle("alert-hidden", isUrl);
  }

  function updateSelectedFileLabel() {
    const file = mediaFileInput.files && mediaFileInput.files[0];
    if (file) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      dropzoneTitle.textContent = `${file.name} (${sizeMb} MB)`;
    } else {
      dropzoneTitle.textContent = "Audio ya video file yahan select karein";
    }
  }

  async function transcribeUploadedFile() {
    const file = mediaFileInput.files && mediaFileInput.files[0];
    if (!file) {
      showError("Meharbani karke pehle audio ya video file select karein.");
      return;
    }

    hideError();
    transcribeFileBtn.disabled = true;
    transcribeFileBtn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>Transcribe ho raha hai...</span>`;

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("language", fileLangSelect.value || "auto");

      const resp = await fetch("/api/transcribe-file", {
        method: "POST",
        body: fd,
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.detail || "File transcription mein masla aaya.");
      }

      currentResult = data;
      searchInput.value = "";
      renderMeta(data);
      renderTranscript();
      resultSection.classList.remove("alert-hidden");
      resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      showError(err.message || "Network error. Dobara koshish karein.");
    } finally {
      transcribeFileBtn.disabled = false;
      transcribeFileBtn.innerHTML = `<span id="transcribe-file-btn-text">File se Script Nikalein</span>`;
    }
  }

  // Events
  $("ui-lang-ur").addEventListener("click", () => applyUiLanguage("ur"));
  $("ui-lang-en").addEventListener("click", () => applyUiLanguage("en"));
  modeUrlBtn.addEventListener("click", () => setMode("url"));
  modeFileBtn.addEventListener("click", () => setMode("file"));

  mediaFileInput.addEventListener("change", updateSelectedFileLabel);
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      mediaFileInput.files = e.dataTransfer.files;
      updateSelectedFileLabel();
    }
  });

  uploadForm.addEventListener("submit", (e) => {
    e.preventDefault();
    transcribeUploadedFile();
  });

  pasteBtn.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        urlInput.value = text.trim();
        urlInput.focus();
      }
    } catch (_) {
      urlInput.focus();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    fetchTranscript(urlInput.value, langSelect.value);
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      renderTranscript();
    });
  });

  searchInput.addEventListener("input", () => renderTranscript());

  trackSelect.addEventListener("change", () => {
    langSelect.value = trackSelect.value;
    fetchTranscript(urlInput.value, trackSelect.value);
  });

  copyBtn.addEventListener("click", async () => {
    const text = getActiveTextForExport();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.classList.add("copied");
      copyBtn.textContent = t("copied");
      setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.textContent = t("copy");
      }, 1800);
    } catch (_) {
      // Fallback ignored
    }
  });

  downloadTxtBtn.addEventListener("click", () => {
    if (!currentResult) return;
    const title = currentResult.metadata && currentResult.metadata.title;
    downloadFile(currentResult.script || "", safeFilename(title, "txt"), "text/plain;charset=utf-8");
  });

  downloadSrtBtn.addEventListener("click", () => {
    if (!currentResult) return;
    const title = currentResult.metadata && currentResult.metadata.title;
    downloadFile(currentResult.srt || "", safeFilename(title, "srt"), "text/plain;charset=utf-8");
  });

  downloadMdBtn.addEventListener("click", () => {
    if (!currentResult) return;
    const meta = currentResult.metadata || {};
    const header = `# ${meta.title || "Video Script"}\n\n${meta.channel ? `**Channel:** ${meta.channel}\n\n` : ""}---\n\n`;
    downloadFile(header + (currentResult.script || ""), safeFilename(meta.title, "md"), "text/markdown;charset=utf-8");
  });

  clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });

  // Check backend health & whisper status
  fetch("/api/health")
    .then((r) => r.json())
    .then((d) => {
      if (d.whisper_available) {
        $("whisper-label").textContent = "Local Whisper fallback (Ready)";
      }
    })
    .catch(() => {});

  renderHistory();
  applyUiLanguage("ur");
})();
