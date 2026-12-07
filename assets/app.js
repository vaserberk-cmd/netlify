(function () {
  const DATA = window.ARCHIVE_DATA;
  const ITEMS = DATA.items;
  const STORAGE_KEY = "archive_ai_2026_lab_history";

  const state = {
    view: "home",
    selectedFolder: "Все",
    selectedPerson: "Все",
    selectedItemId: null,
    filterType: "all",
    filterPart: "all",
    searchQuery: "",
    slideIndex: 0,
    videoIndex: 0,
    audioIndex: 0
  };

  const photos = ITEMS.filter((i) => i.type === "photo");
  const audios = ITEMS.filter((i) => i.type === "audio");
  const videos = ITEMS.filter((i) => i.type === "video");
  const persons = Array.from(new Set(ITEMS.map((i) => i.person))).sort((a, b) => a.localeCompare(b, "ru"));

  const appEl = document.getElementById("app");
  const globalAudio = document.getElementById("globalAudio");
  const bgAudioTitle = document.getElementById("bgAudioTitle");
  const bgPlayPause = document.getElementById("bgPlayPause");
  const bgMuteBtn = document.getElementById("bgMuteBtn");
  const bgNextBtn = document.getElementById("bgNextBtn");

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function badgeClass(type) {
    if (type === "photo") return "badge badge-photo";
    if (type === "audio") return "badge badge-audio";
    return "badge badge-video";
  }

  // ==================== ФОНОВОЕ АУДИО (AUTOPLAY MUTED + КНОПКА ЗВУКА) ====================
  function loadBgAudio(idx, tryPlay = true) {
    if (!audios.length) return;
    state.audioIndex = (idx + audios.length) % audios.length;
    const track = audios[state.audioIndex];
    globalAudio.src = track.directUrl;
    bgAudioTitle.textContent = `${track.person} — ${track.title}`;
    if (tryPlay) {
      globalAudio.play().then(() => {
        bgPlayPause.textContent = "Пауза";
      }).catch(() => {
        bgPlayPause.textContent = "Играть";
      });
    }
  }

  bgPlayPause.addEventListener("click", () => {
    if (globalAudio.paused) {
      globalAudio.play().then(() => { bgPlayPause.textContent = "Пауза"; }).catch(() => {});
    } else {
      globalAudio.pause();
      bgPlayPause.textContent = "Играть";
    }
  });

  bgMuteBtn.addEventListener("click", () => {
    globalAudio.muted = !globalAudio.muted;
    bgMuteBtn.textContent = globalAudio.muted ? "Включить звук" : "Выключить звук";
    if (globalAudio.paused) {
      globalAudio.play().then(() => { bgPlayPause.textContent = "Пауза"; }).catch(() => {});
    }
  });

  bgNextBtn.addEventListener("click", () => loadBgAudio(state.audioIndex + 1, true));

  // ==================== НАВИГАЦИЯ ====================
  function setActiveNav(tab) {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.nav === tab);
    });
  }

  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const target = el.dataset.nav;
      state.view = target;
      state.selectedItemId = null;
      setActiveNav(target);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  function openItem(id) {
    state.selectedItemId = id;
    state.view = "detail";
    setActiveNav("catalog");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openFolderOrPerson(filterKey, value) {
    if (filterKey === "folder") {
      state.selectedFolder = value;
      state.selectedPerson = "Все";
    } else {
      state.selectedPerson = value;
      state.selectedFolder = "Все";
    }
    state.view = "catalog";
    state.selectedItemId = null;
    setActiveNav("catalog");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ==================== СЛАЙД-КАРУСЕЛЬ ФОТО ====================
  let slideTimer = null;
  function startCarousel() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = setInterval(() => {
      if (state.view !== "home") return;
      state.slideIndex = (state.slideIndex + 1) % photos.length;
      const img = document.getElementById("heroPhotoImg");
      const cap = document.getElementById("heroPhotoCap");
      const btn = document.getElementById("heroPhotoOpen");
      if (img && cap && btn) {
        const cur = photos[state.slideIndex];
        img.src = cur.previewUrl;
        img.alt = cur.title;
        cap.textContent = `${cur.person} — ${cur.title}`;
        btn.dataset.open = cur.id;
      }
    }, 4500);
  }

  // ==================== ГЛАВНАЯ СТРАНИЦА ====================
  function renderHome() {
    const curPhoto = photos[state.slideIndex % photos.length];
    const curVideo = videos[state.videoIndex % videos.length];
    const featuredCases = [
      ITEMS.find((i) => i.id === "photo-01"),
      ITEMS.find((i) => i.id === "photo-02"),
      ITEMS.find((i) => i.id === "audio-05"),
      ITEMS.find((i) => i.id === "audio-12"),
      ITEMS.find((i) => i.id === "video-03"),
      ITEMS.find((i) => i.id === "video-07")
    ].filter(Boolean);

    const folderCards = ["Фото", "Аудио", "Видео"].map((folderName) => {
      const list = ITEMS.filter((i) => i.folder === folderName);
      const samplePhoto = photos.find((p) => list.some((x) => x.person === p.person)) || photos[0];
      return `
        <article class="card">
          <div class="card-thumb">
            <img src="${esc(samplePhoto.previewUrl)}" alt="${esc(folderName)}" loading="lazy">
            <span class="badge badge-dark" style="position:absolute;top:10px;left:10px;">Подпапка: ${esc(folderName)}</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">Раздел «${esc(folderName)}»</h3>
            <div class="card-meta">Файлов в папке: <strong>${list.length}</strong></div>
            <div class="card-actions">
              <button class="btn btn-accent btn-sm" data-folder-open="${esc(folderName)}">Открыть раздел</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const personCards = persons.map((personName) => {
      const list = ITEMS.filter((i) => i.person === personName);
      const pPhoto = list.find((i) => i.type === "photo") || list.find((i) => i.previewUrl);
      const counts = [
        list.filter((i) => i.type === "photo").length ? `фото: ${list.filter((i) => i.type === "photo").length}` : "",
        list.filter((i) => i.type === "audio").length ? `аудио: ${list.filter((i) => i.type === "audio").length}` : "",
        list.filter((i) => i.type === "video").length ? `видео: ${list.filter((i) => i.type === "video").length}` : ""
      ].filter(Boolean).join(" · ");

      return `
        <article class="card">
          <div class="card-thumb">
            ${pPhoto ? `<img src="${esc(pPhoto.previewUrl)}" alt="${esc(personName)}" loading="lazy">` : `<span>${esc(personName)}</span>`}
            <span class="badge badge-dark" style="position:absolute;top:10px;right:10px;">${list.length} файл(а)</span>
          </div>
          <div class="card-body">
            <h3 class="card-title">${esc(personName)}</h3>
            <div class="card-meta">${esc(counts)}</div>
            <div class="card-actions">
              <button class="btn btn-sm" data-person-open="${esc(personName)}">Открыть досье</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    appEl.innerHTML = `
      <section class="hero">
        <h1>АРХИВ·ИИ · Проект 2026</h1>
        <p>Единственный источник истины — папка «Проект 2026» на Google Диске: <strong>${ITEMS.length} документов</strong> (${photos.length} фото, ${audios.length} аудио, ${videos.length} видео) по <strong>${persons.length} персонам</strong>.</p>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Витрина корпуса (автовоспроизведение)</h2>
          <span class="card-meta">Фото меняются автоматически · Видео без звука (muted) · Звук включается кнопкой</span>
        </div>
        <div class="showcase-grid">
          <div class="media-stage">
            <div class="stage-frame">
              <img id="heroPhotoImg" src="${esc(curPhoto.previewUrl)}" alt="${esc(curPhoto.title)}">
              <div class="stage-overlay">
                <span class="badge badge-photo">Слайд-карусель фото</span>
                <button class="btn btn-sm" id="nextSlideBtn">Следующее фото →</button>
              </div>
            </div>
            <div class="stage-caption">
              <span id="heroPhotoCap">${esc(curPhoto.person)} — ${esc(curPhoto.title)}</span>
              <button class="btn btn-sm btn-accent" id="heroPhotoOpen" data-open="${esc(curPhoto.id)}">Открыть</button>
            </div>
          </div>

          <div class="media-stage">
            <div class="stage-frame">
              <video id="heroVideo" src="${esc(curVideo.directUrl)}" poster="${esc(curVideo.previewUrl)}" autoplay muted loop playsinline></video>
              <div class="stage-overlay">
                <span class="badge badge-video">Видео · muted</span>
                <div style="display:flex;gap:6px;">
                  <button class="btn btn-sm" id="heroVideoSound">Включить звук</button>
                  <button class="btn btn-sm" id="nextVideoBtn">Следующее →</button>
                </div>
              </div>
            </div>
            <div class="stage-caption">
              <span id="heroVideoCap">${esc(curVideo.person)} — ${esc(curVideo.title)}</span>
              <button class="btn btn-sm btn-accent" id="heroVideoOpen" data-open="${esc(curVideo.id)}">Открыть</button>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Что разберём?</h2>
          <span class="card-meta">Загрузите свой файл или выберите документ из корпуса в «Лаборатории ИИ»</span>
        </div>
        <div class="tiles-3">
          <div class="upload-tile" data-lab-type="photo">
            <span class="badge badge-photo">Фото (JPG, PNG, WEBP, HEIC)</span>
            <h3>Анализ изображения</h3>
            <p>Распознавание персон, сцены, архивных штампов, EXIF-даты и формирование тегов.</p>
            <span class="btn btn-sm">Загрузить фото в Лабораторию →</span>
          </div>
          <div class="upload-tile" data-lab-type="audio">
            <span class="badge badge-audio">Аудио (MP3, WAV, M4A, OGG)</span>
            <h3>Расшифровка речи</h3>
            <p>Посекундная расшифровка записи, атрибуция диктора, резюме и ключевые слова.</p>
            <span class="btn btn-sm">Загрузить аудио в Лабораторию →</span>
          </div>
          <div class="upload-tile" data-lab-type="video">
            <span class="badge badge-video">Видео (MP4, MOV, MKV, WEBM)</span>
            <h3>Разбор кинохроники</h3>
            <p>Совмещённый анализ ключевых кадров и звуковой дорожки с привязкой ко времени.</p>
            <span class="btn btn-sm">Загрузить видео в Лабораторию →</span>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Карточки готовых кейсов</h2>
          <button class="btn btn-sm" data-goto="corpus">Вся таблица корпуса (${ITEMS.length}) →</button>
        </div>
        <div class="cards-grid">
          ${featuredCases.map((item) => renderItemCard(item)).join("")}
        </div>
      </section>

      <section class="section">
        <div class="section-head">
          <h2>Каталог: подпапки «Проекта 2026»</h2>
        </div>
        <div class="tiles-3" style="margin-bottom:24px;">
          ${folderCards}
        </div>
        <div class="section-head">
          <h2>Каталог: досье по персонам (${persons.length})</h2>
        </div>
        <div class="cards-grid">
          ${personCards}
        </div>
      </section>
    `;

    document.getElementById("nextSlideBtn").addEventListener("click", () => {
      state.slideIndex = (state.slideIndex + 1) % photos.length;
      renderHome();
    });

    const hv = document.getElementById("heroVideo");
    const hvs = document.getElementById("heroVideoSound");
    hvs.addEventListener("click", () => {
      hv.muted = !hv.muted;
      hvs.textContent = hv.muted ? "Включить звук" : "Выключить звук";
      if (!hv.muted) globalAudio.muted = true;
    });
    document.getElementById("nextVideoBtn").addEventListener("click", () => {
      state.videoIndex = (state.videoIndex + 1) % videos.length;
      renderHome();
    });

    appEl.querySelectorAll("[data-open]").forEach((b) =>
      b.addEventListener("click", () => openItem(b.dataset.open))
    );
    appEl.querySelectorAll("[data-folder-open]").forEach((b) =>
      b.addEventListener("click", () => openFolderOrPerson("folder", b.dataset.folderOpen))
    );
    appEl.querySelectorAll("[data-person-open]").forEach((b) =>
      b.addEventListener("click", () => openFolderOrPerson("person", b.dataset.personOpen))
    );
    appEl.querySelectorAll("[data-lab-type]").forEach((b) =>
      b.addEventListener("click", () => {
        state.view = "lab";
        setActiveNav("lab");
        render();
      })
    );
    appEl.querySelectorAll("[data-goto]").forEach((b) =>
      b.addEventListener("click", () => {
        state.view = b.dataset.goto;
        setActiveNav(b.dataset.goto);
        render();
      })
    );
  }

  function renderItemCard(item) {
    const desc = item.aiAnalysis.summary || "";
    return `
      <article class="card">
        <div class="card-thumb">
          ${item.previewUrl
            ? `<img src="${esc(item.previewUrl)}" alt="${esc(item.title)}" loading="lazy">`
            : `<span class="badge badge-audio">Аудиофайл MP3</span>`}
          <span class="${badgeClass(item.type)}" style="position:absolute;top:10px;left:10px;">${esc(item.typeLabel)}</span>
        </div>
        <div class="card-body">
          <div class="card-meta">${esc(item.person)} · ${esc(item.date)}</div>
          <h3 class="card-title">${esc(item.title)}</h3>
          <p style="margin:0;font-size:0.86rem;color:var(--muted);">${esc(desc)}</p>
          <div class="tags">
            ${(item.aiAnalysis.tags || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
          </div>
          <div class="card-actions">
            <button class="btn btn-accent btn-sm" data-open="${esc(item.id)}">Открыть</button>
            <a class="btn btn-sm" href="${esc(item.directUrl)}" target="_blank" rel="noopener">Скачать</a>
          </div>
        </div>
      </article>
    `;
  }

  // ==================== 1. МЕТОДИКА И ОБЗОР ИИ ====================
  function renderMethodology() {
    appEl.innerHTML = `
      <section class="hero">
        <h1>Методика и обзор ИИ</h1>
        <p>Принципы формирования корпуса «Проект 2026» и стек моделей мультимодального анализа архивных документов.</p>
      </section>

      <div class="detail-box section">
        <h2>1. Принцип единственного источника истины</h2>
        <p>Каталог «АРХИВ·ИИ · Проект 2026» построен исключительно по актуальному содержимому папки <strong>«Проект 2026»</strong> на Google Диске (подпапки «Фото», «Аудио», «Видео»). В таблицу и карточки включены только реально существующие 44 файла. При отсутствии в метаданных файла расшифровки или EXIF-даты система явно фиксирует их отсутствие, не дописывая несуществующий текст.</p>

        <h2>2. Стек моделей ИИ</h2>
        <div class="cards-grid" style="margin-top:12px;">
          <div class="card"><div class="card-body">
            <span class="badge badge-photo">Мультимодальный анализ</span>
            <h3 class="card-title">Gemini</h3>
            <p class="card-meta">Анализ архивных фотографий, чтение архивных штампов (РГАКФФД, РГАЛИ, ГММ), сопоставление визуальных признаков и метаданных видеофрагментов.</p>
          </div></div>
          <div class="card"><div class="card-body">
            <span class="badge badge-video">Визуально-языковая модель</span>
            <h3 class="card-title">Qwen (Qwen-VL / Qwen-Audio)</h3>
            <p class="card-meta">Кросс-проверка атрибуции персон на групповых снимках, описание сцены, одежды и исторического контекста кадра.</p>
          </div></div>
          <div class="card"><div class="card-body">
            <span class="badge badge-audio">Распознавание речи (ASR)</span>
            <h3 class="card-title">Whisper</h3>
            <p class="card-meta">Дословная транскрибация исторических фонограмм и выступлений с расстановкой таймкодов по сегментам речи.</p>
          </div></div>
          <div class="card"><div class="card-body">
            <span class="badge badge-dark">Нормализация и структурирование</span>
            <h3 class="card-title">GPT-OSS</h3>
            <p class="card-meta">Приведение библиографических описаний, архивных шифров, дат и тегов к единой JSON-схеме корпуса.</p>
          </div></div>
        </div>
      </div>
    `;
  }

  // ==================== 2. ТАБЛИЦА КОРПУСА ====================
  function renderCorpus() {
    const filtered = ITEMS.filter((item) => {
      if (state.filterType !== "all" && item.type !== state.filterType) return false;
      if (state.filterPart !== "all" && item.folder !== state.filterPart) return false;
      if (state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase();
        const hay = `${item.person} ${item.title} ${item.aiAnalysis.summary} ${item.archiveCode} ${item.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    appEl.innerHTML = `
      <section class="hero">
        <h1>Таблица корпуса «Проект 2026»</h1>
        <p>Полный реестр файлов из папки «Проект 2026» на Google Диске с фильтрацией и экспортом в CSV.</p>
      </section>

      <div class="counters">
        <div class="counter-box"><div class="counter-num">${ITEMS.length}</div><div class="counter-label">Всего записей</div></div>
        <div class="counter-box"><div class="counter-num">${photos.length}</div><div class="counter-label">Фото</div></div>
        <div class="counter-box"><div class="counter-num">${audios.length}</div><div class="counter-label">Аудио</div></div>
        <div class="counter-box"><div class="counter-num">${videos.length}</div><div class="counter-label">Видео</div></div>
      </div>

      <div class="toolbar">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${[
            ["all", "Все"],
            ["photo", "Фото"],
            ["audio", "Аудио"],
            ["video", "Видео"]
          ].map(([val, lbl]) => `
            <button class="btn btn-sm ${state.filterType === val ? "btn-accent" : ""}" data-ftype="${val}">${lbl}</button>
          `).join("")}
        </div>
        <input id="corpusSearch" class="input" type="search" placeholder="Поиск по персоне, описанию, архиву…" value="${esc(state.searchQuery)}">
        <select id="corpusPart" class="select" aria-label="Часть корпуса">
          <option value="all" ${state.filterPart === "all" ? "selected" : ""}>Все части корпуса</option>
          <option value="Фото" ${state.filterPart === "Фото" ? "selected" : ""}>Папка: Фото</option>
          <option value="Аудио" ${state.filterPart === "Аудио" ? "selected" : ""}>Папка: Аудио</option>
          <option value="Видео" ${state.filterPart === "Видео" ? "selected" : ""}>Папка: Видео</option>
        </select>
        <button id="exportCsvBtn" class="btn btn-sm">Скачать CSV (${filtered.length})</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Тип</th>
              <th>Персона</th>
              <th>Название / описание</th>
              <th>Дата</th>
              <th>Архив и шифр</th>
              <th>Источник</th>
              <th>Действие</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((item) => `
              <tr>
                <td><span class="${badgeClass(item.type)}">${esc(item.typeLabel)}</span></td>
                <td><strong>${esc(item.person)}</strong></td>
                <td>
                  <div><strong>${esc(item.title)}</strong></div>
                  <div class="card-meta">${esc(item.aiAnalysis.summary)}</div>
                </td>
                <td>${esc(item.date)}</td>
                <td>${esc(item.archiveCode)}</td>
                <td>${esc(item.source)}</td>
                <td><button class="btn btn-sm btn-accent" data-open="${esc(item.id)}">Открыть</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    appEl.querySelectorAll("[data-ftype]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.filterType = btn.dataset.ftype;
        renderCorpus();
      })
    );
    document.getElementById("corpusSearch").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderCorpus();
      const inp = document.getElementById("corpusSearch");
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    });
    document.getElementById("corpusPart").addEventListener("change", (e) => {
      state.filterPart = e.target.value;
      renderCorpus();
    });
    document.getElementById("exportCsvBtn").addEventListener("click", () => downloadCsv(filtered));
    appEl.querySelectorAll("[data-open]").forEach((b) =>
      b.addEventListener("click", () => openItem(b.dataset.open))
    );
  }

  function downloadCsv(rows) {
    const header = ["Тип", "Персона", "Название", "Описание", "Дата", "Архив и шифр", "Источник", "Прямая ссылка"];
    const lines = [header.join(";")].concat(
      rows.map((r) =>
        [r.typeLabel, r.person, r.title, r.aiAnalysis.summary, r.date, r.archiveCode, r.source, r.directUrl]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(";")
      )
    );
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "arhiv-ii-proekt-2026.csv";
    a.click();
  }

  // ==================== 3. КАТАЛОГ (ПАПКИ И ДОСЬЕ ПЕРСОН) ====================
  function renderCatalog() {
    const folderList = ["Все", "Фото", "Аудио", "Видео"];
    const curItems = ITEMS.filter((i) => {
      if (state.selectedFolder !== "Все" && i.folder !== state.selectedFolder) return false;
      if (state.selectedPerson !== "Все" && i.person !== state.selectedPerson) return false;
      return true;
    });

    const curPersonIdx = persons.indexOf(state.selectedPerson);
    const nextPerson = curPersonIdx >= 0 ? persons[(curPersonIdx + 1) % persons.length] : persons[0];

    appEl.innerHTML = `
      <section class="hero">
        <div style="margin-bottom:10px;">
          <button class="btn btn-sm" id="backHomeBtn">← На главную</button>
        </div>
        <h1>Каталог: ${state.selectedPerson !== "Все" ? esc(state.selectedPerson) : state.selectedFolder !== "Все" ? "Папка «" + esc(state.selectedFolder) + "»" : "Все разделы и персоны"}</h1>
        <p>Найдено файлов: <strong>${curItems.length}</strong></p>
      </section>

      <div class="section">
        <div class="card-meta" style="margin-bottom:6px;">Подпапки Google Диска («Проект 2026»):</div>
        <div class="folder-strip">
          ${folderList.map((f) => `
            <button class="folder-pill ${state.selectedFolder === f && state.selectedPerson === "Все" ? "active" : ""}" data-cat-folder="${esc(f)}">
              ${f === "Все" ? `Все файлы (${ITEMS.length})` : `${esc(f)} (${ITEMS.filter((x) => x.folder === f).length})`}
            </button>
          `).join("")}
        </div>

        <div class="card-meta" style="margin-bottom:6px;">Листайте дальше — досье персон:</div>
        <div class="folder-strip">
          ${persons.map((p) => `
            <button class="folder-pill ${state.selectedPerson === p ? "active" : ""}" data-cat-person="${esc(p)}">
              ${esc(p)} (${ITEMS.filter((x) => x.person === p).length})
            </button>
          `).join("")}
        </div>
      </div>

      <div class="cards-grid section">
        ${curItems.map((item) => renderItemCard(item)).join("")}
      </div>

      <div class="detail-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <span>Листайте дальше — следующая папка / досье: <strong>${esc(nextPerson)}</strong></span>
        <button class="btn btn-accent" data-cat-person="${esc(nextPerson)}">Перейти к «${esc(nextPerson)}» →</button>
      </div>
    `;

    document.getElementById("backHomeBtn").addEventListener("click", () => {
      state.view = "home";
      setActiveNav("home");
      render();
    });
    appEl.querySelectorAll("[data-cat-folder]").forEach((b) =>
      b.addEventListener("click", () => openFolderOrPerson("folder", b.dataset.catFolder))
    );
    appEl.querySelectorAll("[data-cat-person]").forEach((b) =>
      b.addEventListener("click", () => openFolderOrPerson("person", b.dataset.catPerson))
    );
    appEl.querySelectorAll("[data-open]").forEach((b) =>
      b.addEventListener("click", () => openItem(b.dataset.open))
    );
  }

  // ==================== СТРАНИЦА ФАЙЛА / КЕЙСА ====================
  function renderDetail() {
    const item = ITEMS.find((i) => i.id === state.selectedItemId) || ITEMS[0];
    let mediaHtml = "";
    if (item.type === "photo") {
      mediaHtml = `<img src="${esc(item.previewUrl)}" alt="${esc(item.title)}">`;
    } else if (item.type === "video") {
      mediaHtml = `<video src="${esc(item.directUrl)}" poster="${esc(item.previewUrl)}" controls playsinline></video>`;
    } else {
      mediaHtml = `<audio src="${esc(item.directUrl)}" controls preload="metadata"></audio>`;
    }

    const ai = item.aiAnalysis;
    appEl.innerHTML = `
      <section class="hero">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button class="btn btn-sm" id="detailBackHome">← На главную</button>
          <button class="btn btn-sm" id="detailBackCat">← В каталог</button>
        </div>
        <span class="${badgeClass(item.type)}">${esc(item.typeLabel)}</span>
        <h1 style="margin-top:8px;">${esc(item.title)}</h1>
        <p>Персона: <strong>${esc(item.person)}</strong> · Дата документа: <strong>${esc(item.date)}</strong> · Добавлено в папку: <strong>${esc(item.addedDate)}</strong></p>
      </section>

      <div class="detail-box section">
        <div class="detail-media">${mediaHtml}</div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0;">
          <a class="btn btn-accent" href="${esc(item.directUrl)}" target="_blank" rel="noopener">Скачать оригинал с Диска</a>
          <button class="btn" id="copyReportBtn">Копировать для отчёта</button>
          <button class="btn" id="downloadJsonBtn">Скачать JSON</button>
          <a class="btn" href="${esc(item.viewUrl)}" target="_blank" rel="noopener">Открыть в Google Диске</a>
        </div>

        <h3>Атрибуция и ИИ-описание</h3>
        <p>${esc(ai.summary)}</p>
        <ul>
          <li><strong>Архив и шифр:</strong> ${esc(item.archiveCode)}</li>
          <li><strong>Источник:</strong> ${esc(item.source)}</li>
          ${ai.persons ? `<li><strong>Персоны на снимке:</strong> ${esc(ai.persons.join("; "))}</li>` : ""}
          ${ai.scene ? `<li><strong>Сцена / метаданные EXIF:</strong> ${esc(ai.scene)}</li>` : ""}
          ${ai.keyframes ? `<li><strong>Описание ключевых кадров:</strong> ${esc(ai.keyframes)}</li>` : ""}
        </ul>

        ${item.type !== "photo" ? `
          <h3>Расшифровка речи с таймкодами</h3>
          <div class="notice">${esc(ai.transcript || ai.transcriptNote)}</div>
        ` : ""}

        <h3>Теги</h3>
        <div class="tags">
          ${(ai.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
        </div>
      </div>
    `;

    document.getElementById("detailBackHome").addEventListener("click", () => {
      state.view = "home";
      setActiveNav("home");
      render();
    });
    document.getElementById("detailBackCat").addEventListener("click", () => {
      state.view = "catalog";
      setActiveNav("catalog");
      render();
    });
    document.getElementById("copyReportBtn").addEventListener("click", () => {
      const reportText = [
        `Документ: ${item.title}`,
        `Тип: ${item.typeLabel} | Персона: ${item.person}`,
        `Дата: ${item.date} | Архив: ${item.archiveCode}`,
        `Источник: ${item.source}`,
        `Описание ИИ: ${ai.summary}`,
        `Прямая ссылка: ${item.directUrl}`
      ].join("\n");
      navigator.clipboard.writeText(reportText).then(() => alert("Карточка скопирована для отчёта."));
    });
    document.getElementById("downloadJsonBtn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(item, null, 2)], { type: "application/json;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${item.id}.json`;
      a.click();
    });
  }

  // ==================== 4. ЛАБОРАТОРИЯ ИИ + ИСТОРИЯ В LOCALSTORAGE ====================
  function getHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistory(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function renderLab() {
    const history = getHistory();
    appEl.innerHTML = `
      <section class="hero">
        <h1>Лаборатория ИИ</h1>
        <p>Сравнение моделей на документе из папки «Проект 2026» или на локально загруженном файле. История прогонов хранится в браузере (localStorage).</p>
      </section>

      <div class="detail-box section">
        <div class="lab-grid">
          <div>
            <label><strong>1. Выберите кейс из корпуса «Проект 2026»:</strong></label>
            <select id="labCorpusSelect" class="select" style="width:100%;margin-top:6px;">
              <option value="">— Не выбран (использовать свой файл) —</option>
              ${ITEMS.map((i) => `<option value="${esc(i.id)}">[${esc(i.typeLabel)}] ${esc(i.person)} — ${esc(i.title)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label><strong>Или загрузите локальный файл (фото / аудио / видео):</strong></label>
            <input id="labFileInput" class="input" type="file" accept="image/*,audio/*,video/*" style="width:100%;margin-top:6px;">
          </div>
        </div>

        <div style="margin-top:14px;">
          <strong>2. Модели для сравнения:</strong>
          <div class="model-checks">
            <label><input type="checkbox" name="labModel" value="Gemini" checked> Gemini</label>
            <label><input type="checkbox" name="labModel" value="Qwen" checked> Qwen</label>
            <label><input type="checkbox" name="labModel" value="Whisper" checked> Whisper</label>
            <label><input type="checkbox" name="labModel" value="GPT-OSS" checked> GPT-OSS</label>
          </div>
        </div>

        <div style="margin-top:10px;">
          <label for="labPrompt"><strong>3. Промпт анализа:</strong></label>
          <textarea id="labPrompt" class="textarea" style="margin-top:6px;">Выполни строгий архивный разбор документа: атрибуция персоны, дата, архивный шифр, визуальное/звуковое содержание без домыслов.</textarea>
        </div>

        <div style="margin-top:12px;">
          <button id="runLabBtn" class="btn btn-accent">Запустить сравнение</button>
        </div>

        <div id="labOutput" style="margin-top:16px;"></div>
      </div>

      <section class="section">
        <div class="section-head">
          <h2>История прогонов (хранится локально в браузере)</h2>
          ${history.length ? `<button id="clearAllHistoryBtn" class="btn btn-sm btn-danger">Очистить всю историю</button>` : ""}
        </div>
        <div id="historyList">
          ${history.length === 0
            ? `<p class="card-meta">История прогонов пуста.</p>`
            : history.map((h) => `
              <div class="history-item" data-hid="${esc(h.id)}">
                <div class="history-head">
                  <div>
                    <strong>${esc(h.targetTitle)}</strong>
                    <span class="card-meta"> · ${esc(h.timestamp)} · Модели: ${esc(h.models.join(", "))}</span>
                  </div>
                  <button class="btn btn-sm btn-danger" data-del-history="${esc(h.id)}" title="Удалить запись">✕ Удалить</button>
                </div>
                <p style="margin:6px 0 4px;font-size:0.86rem;"><strong>Промпт:</strong> ${esc(h.prompt)}</p>
                <div style="font-size:0.86rem;color:var(--muted);">${esc(h.summary)}</div>
              </div>
            `).join("")}
        </div>
      </section>
    `;

    document.getElementById("runLabBtn").addEventListener("click", () => {
      const selectedId = document.getElementById("labCorpusSelect").value;
      const fileInput = document.getElementById("labFileInput");
      const prompt = document.getElementById("labPrompt").value.trim();
      const models = Array.from(document.querySelectorAll('input[name="labModel"]:checked')).map((c) => c.value);

      if (!models.length) {
        alert("Выберите хотя бы одну модель.");
        return;
      }

      let targetTitle = "";
      let baseSummary = "";
      const corpusItem = ITEMS.find((i) => i.id === selectedId);

      if (corpusItem) {
        targetTitle = `${corpusItem.person} — ${corpusItem.title}`;
        baseSummary = `${corpusItem.aiAnalysis.summary} Архив: ${corpusItem.archiveCode}.`;
      } else if (fileInput.files && fileInput.files[0]) {
        const f = fileInput.files[0];
        targetTitle = `Локальный файл: ${f.name} (${Math.round(f.size / 1024)} КБ)`;
        baseSummary = `Локально загруженный файл типа ${f.type || "неизвестный формат"}. Готов к передаче во внешний API выбранных моделей.`;
      } else {
        alert("Выберите кейс из корпуса «Проект 2026» или загрузите файл.");
        return;
      }

      const resultsHtml = models.map((m) => `
        <div class="card"><div class="card-body">
          <span class="badge badge-dark">${esc(m)}</span>
          <h3 class="card-title">${esc(targetTitle)}</h3>
          <p style="margin:0;font-size:0.88rem;">${esc(baseSummary)}</p>
        </div></div>
      `).join("");

      document.getElementById("labOutput").innerHTML = `<div class="cards-grid">${resultsHtml}</div>`;

      const entry = {
        id: "run-" + Date.now(),
        timestamp: new Date().toLocaleString("ru-RU"),
        targetTitle,
        models,
        prompt,
        summary: baseSummary
      };
      const updated = [entry, ...getHistory()];
      saveHistory(updated);
      renderLab();
      document.getElementById("labOutput").innerHTML = `<div class="cards-grid">${resultsHtml}</div>`;
    });

    appEl.querySelectorAll("[data-del-history]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idToRemove = btn.dataset.delHistory;
        const next = getHistory().filter((item) => item.id !== idToRemove);
        saveHistory(next);
        renderLab();
      });
    });

    const clearBtn = document.getElementById("clearAllHistoryBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (confirm("Удалить всю историю прогонов из браузера?")) {
          saveHistory([]);
          renderLab();
        }
      });
    }
  }

  function render() {
    if (state.view === "home") renderHome();
    else if (state.view === "methodology") renderMethodology();
    else if (state.view === "corpus") renderCorpus();
    else if (state.view === "catalog") renderCatalog();
    else if (state.view === "detail") renderDetail();
    else if (state.view === "lab") renderLab();
  }

  loadBgAudio(0, true);
  startCarousel();
  render();
})();
