/* =====================================================================
   KIRSTEN PAN — "Roads less traveled"
   Continent Albums Directory + Uncropped Luxury Blog Flow
   ===================================================================== */

const state = {
  data: null,
  poems: null,
  photoById: {},
  heroSlides: [],
  heroIndex: 0,
  activeContinent: null,
  returnTarget: "home", // "home" | "continent"
  lightboxList: [],
  lightboxIndex: 0,
  rotationDeg: 0
};

const qs = (sel) => document.querySelector(sel);
const qsa = (sel) => Array.from(document.querySelectorAll(sel));

async function init() {
  qs("#yearNow").textContent = new Date().getFullYear();
  const [photoRes, poemRes] = await Promise.all([
    fetch("data/photos.json"),
    fetch("data/poems.json")
  ]);
  state.data = await photoRes.json();
  state.poems = await poemRes.json();
  state.data.photos.forEach((p) => { state.photoById[p.id] = p; });

  buildHero();
  hydrateAtlas();
  hydrateNmlBanner();
  hydrateAbout();
  bindEvents();
  observeReveals();

  const stats = `${state.data.totalPhotos} photographs · 20+ national parks · 50+ destinations`;
  qs("#archiveStats").textContent = stats;
  qs("#aboutStats").textContent = stats;
}

/* ================= HERO ================= */
function pickHeroFrames() {
  const preferredIds = state.data.homeHeroIds || [
    "mojave-421a7ff9ed",
    "yellowstone-f23475ffdf",
    "grand-teton-b6845873fe",
    "grand-canyon-c84900062a",
    "grand-canyon-c21397c8d2",
    "new-mexico-647be90580"
  ];
  return preferredIds.map((id) => state.photoById[id]).filter(Boolean);
}

function photoTitle(p) {
  return p.caption || p.destination;
}

function buildHero() {
  const stage = qs("#heroStage");
  state.heroSlides = pickHeroFrames();
  stage.innerHTML = "";
  state.heroSlides.forEach((p, idx) => {
    const img = document.createElement("img");
    img.src = p.src;
    img.alt = photoTitle(p);
    img.loading = "eager";
    img.decoding = "async";
    img.fetchPriority = idx === 0 ? "high" : "auto";
    img.className = "hero-slide" + (idx === 0 ? " active" : "");
    stage.appendChild(img);
  });
  updateHeroMeta(0);
  setInterval(() => stepHero(1), 10000);
}

function stepHero(direction) {
  const slides = qsa(".hero-slide");
  if (slides.length < 2) return;
  slides[state.heroIndex].classList.remove("active");
  state.heroIndex = (state.heroIndex + direction + slides.length) % slides.length;
  const next = slides[state.heroIndex];
  next.style.transform = "";
  next.classList.remove("active");
  void next.offsetWidth;
  next.classList.add("active");
  updateHeroMeta(state.heroIndex);
}

function updateHeroMeta(i) {
  const p = state.heroSlides[i];
  if (!p) return;
  qs("#heroCaption").textContent = p.caption || `${p.destination} · ${p.continent}`;
  qs("#heroCounter").textContent = `${String(i + 1).padStart(2, "0")} / ${String(state.heroSlides.length).padStart(2, "0")}`;
}

/* ================= ATLAS & CARDS ================= */
function hydrateAtlas() {
  const strip = qs("#continentStrip");
  strip.innerHTML = "";
  for (const cont of state.data.continents) {
    const lbl = qs(`[data-count-for="${cont.name}"]`);
    if (lbl) lbl.textContent = `${cont.destinations.length} ${cont.destinations.length === 1 ? "album" : "albums"}`;

    const hero = state.photoById[cont.hero];
    const card = document.createElement("button");
    card.className = "cont-card";
    card.innerHTML = `
      <img src="${hero ? hero.thumb : ""}" alt="${cont.name}" loading="lazy" />
      <div class="cont-card-info">
        <p class="cont-card-eyebrow">${cont.count} plates · ${cont.destinations.length} ${cont.destinations.length === 1 ? "album" : "albums"}</p>
        <h3 class="cont-card-name">${cont.name}</h3>
      </div>
    `;
    card.addEventListener("click", () => arriveWithCurtain(cont.name, "continent"));
    strip.appendChild(card);
  }
}

function hydrateNmlBanner() {
  const nml = state.data.photos.filter((p) => p.noMansLand && p.ratio >= 1.2);
  const pick = state.photoById["grand-canyon-c84900062a"] || nml[0];
  if (pick) qs("#nmlBannerImg").style.backgroundImage = `url("${pick.src}")`;
  const nationalParksCover = state.photoById["grand-canyon-6eadadd9be"] || state.data.photos.find((p) => p.nationalParks);
  if (nationalParksCover) qs("#nationalParksBannerImg").style.backgroundImage = `url("${nationalParksCover.src}")`;
  qs("#nationalParksSummary").textContent = `${(state.data.nationalParkNames || []).length} national parks · ${state.data.nationalParksCount || 0} photographs`;
}

function hydrateAbout() {
  const about = state.poems.about || {};
  qs("#aboutSub").textContent = about.subtitle || "";
  const body = qs("#aboutBody");
  body.innerHTML = "";
  (about.paragraphs || []).forEach((t) => {
    const p = document.createElement("p");
    p.textContent = t;
    body.appendChild(p);
  });
  const scenic = state.data.photos.find((p) => p.destination === "Grand Teton" && p.ratio <= 0.9) ||
                 state.data.photos.find((p) => p.destination === "Yosemite") ||
                 state.data.photos[0];
  if (scenic) qs("#aboutPhoto").style.backgroundImage = `url("${scenic.src}")`;
}

/* ================= VIEW SWITCHER ================= */
function showView(id) {
  ["#viewHome", "#viewContinent", "#viewAlbum", "#viewAbout"].forEach((s) => {
    const el = qs(s);
    el.classList.toggle("view-active", s === id);
    el.setAttribute("aria-hidden", s === id ? "false" : "true");
  });
  qs("#slimBar").classList.remove("visible");
  qs("#siteHeader").classList.remove("hidden-for-slim");
  window.scrollTo({ top: 0, behavior: "instant" });
}

/* ================= AMAN-STYLE ARRIVAL TRANSITION ================= */
function arriveWithCurtain(name, mode) {
  const veil = qs("#arrivalVeil");
  const bg = qs("#arrivalBg");
  const meta = (state.poems.continents && state.poems.continents[name]) || {};

  let hero = null;
  if (mode === "nml") {
    hero = state.photoById["grand-canyon-c84900062a"] || state.data.photos.find((p) => p.noMansLand);
  } else if (mode === "national-parks") {
    hero = state.photoById["grand-canyon-6eadadd9be"] || state.data.photos.find((p) => p.nationalParks);
  } else {
    const cont = state.data.continents.find((c) => c.name === name);
    hero = cont ? state.photoById[cont.hero] : null;
  }

  bg.style.backgroundImage = hero ? `url("${hero.src}")` : "none";
  qs("#arrivalDest").textContent = name;
  qs("#arrivalCoords").textContent = meta.coords || "";
  veil.classList.add("active");

  setTimeout(() => {
    if (mode === "nml") {
      openAlbum("No Man's Land", state.data.photos.filter((p) => p.noMansLand), true, "home");
    } else if (mode === "national-parks") {
      openAlbum("National Parks", state.data.photos.filter((p) => p.nationalParks), true, "home");
    } else if (name === "Arctic") {
      const arcticPhotos = state.data.photos.filter((p) => p.continent === "Arctic");
      openAlbum("Arctic · North Pole", arcticPhotos, false, "home");
    } else {
      openContinentIndex(name);
    }
    setTimeout(() => veil.classList.remove("active"), 380);
  }, 860);
}

/* ================= VIEW 2: CONTINENT ALBUMS DIRECTORY ================= */
function openContinentIndex(name) {
  const cont = state.data.continents.find((c) => c.name === name);
  if (!cont) return;
  state.activeContinent = cont;

  const meta = (state.poems.continents && state.poems.continents[name]) || {};
  const hero = state.photoById[cont.hero];

  qs("#contTitle").textContent = cont.name;
  qs("#contCoords").textContent = meta.coords || `${cont.destinations.length} albums`;
  qs("#contPoem").textContent = meta.poem || "";
  qs("#contHeroBg").style.backgroundImage = hero ? `url("${hero.src}")` : "none";
  qs("#contAlbumsHeading").textContent = `${cont.destinations.length} Albums in ${cont.name}`;

  const grid = qs("#albumsGrid");
  grid.innerHTML = "";
  for (const d of cont.destinations) {
    const dHero = state.photoById[d.hero];
    const card = document.createElement("button");
    card.className = "album-card reveal";
    card.innerHTML = `
      <div class="album-card-media${d.name === "Arctic Lapland" ? " full-frame" : ""}">
        <img src="${dHero ? dHero.thumb : ""}" alt="${d.name}" loading="lazy" />
      </div>
      <div class="album-card-body">
        <span class="album-card-name">${d.name}</span>
        <span class="album-card-count">${d.count} ${d.count === 1 ? "plate" : "plates"}</span>
      </div>
    `;
    card.addEventListener("click", () => {
      if (d.name === "No Man's Land") {
        openAlbum(d.name, state.data.photos.filter((p) => p.noMansLand), true, "continent");
        return;
      }
      const photos = state.data.photos.filter((p) => p.continent === cont.name && p.destination === d.name);
      openAlbum(d.name, photos, false, "continent");
    });
    grid.appendChild(card);
  }

  showView("#viewContinent");
  observeReveals();
}

/* ================= VIEW 3: UNCROPPED LUXURY BLOG ARTICLE ================= */
function snippetAt(idx) {
  const list = state.poems.snippets || [""];
  return list[idx % list.length];
}

function capMeta(p, isNml) {
  const bits = [];
  if (isNml && p.coords) bits.push(p.coords);
  if (p.camera) bits.push(p.camera);
  if (p.date) bits.push(p.date);
  return `<span class="blog-cap-meta${isNml ? " coords" : ""}">${bits.join(" · ") || "Wilderness"}</span>`;
}

function buildNationalParksIndex() {
  const names = state.data.nationalParkNames || [];
  const collectionCount = state.data.photos.filter((p) => p.nationalParks).length;
  const section = document.createElement("section");
  section.className = "national-park-index reveal in";
  section.setAttribute("aria-label", "National parks visited");
  section.innerHTML = `
    <div class="national-park-index-head">
      <p class="eyebrow">A Personal Atlas</p>
      <h2 class="national-park-index-title">The parks I’ve visited</h2>
      <p class="national-park-index-count">${names.length} parks <span>·</span> ${collectionCount} photographs in this collection</p>
    </div>
    <ul class="national-park-list"></ul>
  `;
  const list = section.querySelector(".national-park-list");
  names.forEach((name, index) => {
    const count = state.data.photos.filter((p) => p.nationalPark === name).length;
    const item = document.createElement("li");
    item.className = `national-park-item${count ? " has-photos" : " no-photos"}`;
    item.innerHTML = `<span class="national-park-number">${String(index + 1).padStart(2, "0")}</span><span class="national-park-name"></span><span class="national-park-meta"></span>`;
    item.querySelector(".national-park-name").textContent = name;
    item.querySelector(".national-park-meta").textContent = count ? `${count} ${count === 1 ? "photo" : "photos"}` : "No photos in this archive yet";
    list.appendChild(item);
  });
  return section;
}

function openAlbum(title, photos, isNml, returnTo) {
  state.returnTarget = returnTo;
  const contMeta = (state.poems.continents && state.poems.continents[title]) ||
                   (state.activeContinent && state.poems.continents && state.poems.continents[state.activeContinent.name]) || {};

  // Pick widest iconic landscape for the album hero
  const landscapes = photos.filter((p) => p.ratio >= 1.2);
  const configuredHero = state.data.continents
    .flatMap((continent) => continent.destinations)
    .find((destination) => destination.name === title);
  const specialHero = title === "No Man's Land" ? state.photoById["grand-canyon-c84900062a"]
    : title === "National Parks" ? state.photoById["grand-canyon-6eadadd9be"]
    : title === "Arctic Lapland" || title === "Arctic · North Pole" ? state.photoById["arctic-lapland-f63534233a"]
    : null;
  const hero = specialHero || (configuredHero ? state.photoById[configuredHero.hero] : (landscapes[0] || photos[0]));
  const albumHeroBg = qs("#albumHeroBg");
  albumHeroBg.classList.toggle("full-frame", title === "Arctic Lapland" || title === "Arctic · North Pole");

  qs("#albumTitle").textContent = title;
  qs("#albumEyebrow").textContent = title === "No Man's Land" ? "Remote Coordinates · Wild Earth"
    : title === "National Parks" ? "National Parks · Special Collection"
    : `${photos.length} Photographs`;
  qs("#albumPoem").textContent = contMeta.poem || snippetAt(0);
  qs("#albumHeroBg").style.backgroundImage = hero ? `url("${hero.src}")` : "none";
  qs("#slimTitle").textContent = title;
  const backLabel = returnTo === "continent" && state.activeContinent ? state.activeContinent.name : "Atlas";
  qs("#albumBackLabel").textContent = `Back to ${backLabel}`;
  qs("#slimBack").textContent = `← ${backLabel}`;
  qs("#albumBackBottom").textContent = `← Back to ${backLabel}`;

  const article = qs("#blogArticle");
  article.innerHTML = "";
  if (title === "National Parks") article.appendChild(buildNationalParksIndex());
  const ordered = [];
  const pool = photos.slice();

  // 1. Multiple iconic wide landscapes near the top (up to 2 full-width uncropped plates)
  const iconic = [hero].filter(Boolean);
  iconic.forEach((p, idx) => {
    ordered.push(p);
    const fig = document.createElement("figure");
    fig.className = `blog-iconic reveal${p.id === hero.id && p.ratio < 1.2 ? " featured-portrait" : ""}`;
    fig.innerHTML = `
      <img src="${p.src}" alt="${photoTitle(p)}" loading="${idx === 0 ? "eager" : "lazy"}" />
      <figcaption class="blog-cap">
        <span class="blog-cap-loc">${photoTitle(p)}</span>
        ${capMeta(p, isNml)}
      </figcaption>
    `;
    fig.querySelector("img").addEventListener("click", () => openLightbox(ordered, ordered.indexOf(p)));
    article.appendChild(fig);
    const i = pool.findIndex((x) => x.id === p.id);
    if (i >= 0) pool.splice(i, 1);

    if (idx === 0 && pool.length > 0) {
      const prose = document.createElement("p");
      prose.className = "blog-intro-prose reveal";
      prose.textContent = `“${contMeta.poem || snippetAt(1)}”`;
      article.appendChild(prose);
    }
  });


  // 2. Alternate uncropped editorial photo + side prose rows and uncropped 2-up gallery pairs
  let i = 0, si = 0, flip = false;
  while (i < pool.length) {
    // Every 3rd beat: uncropped 2-up pair
    if (si % 3 === 1 && i + 1 < pool.length) {
      const a = pool[i++], b = pool[i++];
      ordered.push(a, b);
      const pair = document.createElement("div");
      pair.className = "blog-pair reveal";
      [a, b].forEach((p) => {
        const fig = document.createElement("figure");
        fig.innerHTML = `
          <img src="${p.src}" alt="${photoTitle(p)}" loading="lazy" />
          <figcaption class="blog-cap">
            <span class="blog-cap-loc">${photoTitle(p)}</span>
            ${capMeta(p, isNml)}
          </figcaption>
        `;
        fig.querySelector("img").addEventListener("click", () => openLightbox(ordered, ordered.indexOf(p)));
        pair.appendChild(fig);
      });
      article.appendChild(pair);
    } else {
      const p = pool[i++];
      ordered.push(p);
      const row = document.createElement("section");
      row.className = `blog-split${flip ? " reverse" : ""} reveal`;
      row.innerHTML = `
        <div class="split-photo">
          <img src="${p.src}" alt="${photoTitle(p)}" loading="lazy" />
          <figcaption class="blog-cap">
            <span class="blog-cap-loc">${photoTitle(p)}</span>
            ${capMeta(p, isNml)}
          </figcaption>
        </div>
        <div class="split-prose">
          <p class="eyebrow">${isNml ? "Field Coordinate" : p.continent}</p>
          <h3>${photoTitle(p)}</h3>
          <div class="split-rule"></div>
          <p class="verse">“${p.poem || snippetAt(si)}”</p>
        </div>
      `;
      row.querySelector("img").addEventListener("click", () => openLightbox(ordered, ordered.indexOf(p)));
      article.appendChild(row);
      flip = !flip;
    }
    si++;
  }

  showView("#viewAlbum");
  observeReveals();
}

function goBackFromAlbum() {
  if (state.returnTarget === "continent" && state.activeContinent) {
    showView("#viewContinent");
  } else {
    showView("#viewHome");
    setTimeout(() => qs("#atlasSection").scrollIntoView({ behavior: "smooth" }), 120);
  }
}

/* ================= WIP MODAL ================= */
function openWip(name) {
  qs("#wipTitle").textContent = name;
  qs("#wipText").textContent = (state.poems.wip && state.poems.wip[name]) || "Waiting to be explored.";
  qs("#wipModal").classList.add("open");
  qs("#wipModal").setAttribute("aria-hidden", "false");
}
function closeWip() {
  qs("#wipModal").classList.remove("open");
  qs("#wipModal").setAttribute("aria-hidden", "true");
}

/* ================= LIGHTBOX ================= */
function openLightbox(list, index) {
  state.lightboxList = list;
  state.lightboxIndex = Math.max(0, index);
  state.rotationDeg = 0;
  showLightboxFrame();
  qs("#lightbox").classList.add("open");
  qs("#lightbox").setAttribute("aria-hidden", "false");
}
function showLightboxFrame() {
  const p = state.lightboxList[state.lightboxIndex];
  if (!p) return;
  const img = qs("#lbImg");
  img.src = p.src;
  img.style.transform = `rotate(${state.rotationDeg}deg)`;
  qs("#lbDest").textContent = p.caption ? `${p.caption} · ${p.destination}` : `${p.destination} · ${p.continent}`;
  qs("#lbCoords").textContent = p.coords || "";
  qs("#lbSpecs").textContent = p.camera || "";
  qs("#lbDate").textContent = p.date || "";
}
function closeLightbox() { qs("#lightbox").classList.remove("open"); qs("#lightbox").setAttribute("aria-hidden", "true"); }
function stepLightbox(dir) {
  if (!state.lightboxList.length) return;
  state.lightboxIndex = (state.lightboxIndex + dir + state.lightboxList.length) % state.lightboxList.length;
  state.rotationDeg = 0;
  showLightboxFrame();
}

/* ================= EVENTS ================= */
function observeReveals() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.08 });
  qsa(".reveal:not(.in)").forEach((el) => io.observe(el));
}

function bindEvents() {
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    const inAlbum = qs("#viewAlbum").classList.contains("view-active");
    qs("#siteHeader").classList.toggle("scrolled", y > 56);
    qs("#siteHeader").classList.toggle("hidden-for-slim", inAlbum && y > 340);
    qs("#slimBar").classList.toggle("visible", inAlbum && y > 340);
  });

  qs("#navHome").addEventListener("click", () => showView("#viewHome"));
  qs("#contBack").addEventListener("click", () => showView("#viewHome"));
  qs("#contBackBottom").addEventListener("click", () => { showView("#viewHome"); setTimeout(() => qs("#atlasSection").scrollIntoView({ behavior: "smooth" }), 120); });
  qs("#aboutBack").addEventListener("click", () => showView("#viewHome"));

  qs("#albumBack").addEventListener("click", goBackFromAlbum);
  qs("#slimBack").addEventListener("click", goBackFromAlbum);
  qs("#albumBackBottom").addEventListener("click", goBackFromAlbum);
  qs("#slimTop").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  qs("#albumTopBottom").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const goAtlas = () => { showView("#viewHome"); setTimeout(() => qs("#atlasSection").scrollIntoView({ behavior: "smooth" }), 120); };
  qs("#navAtlas").addEventListener("click", goAtlas);
  qs("#enterAtlasBtn").addEventListener("click", goAtlas);
  qs("#heroPrev").addEventListener("click", () => stepHero(-1));
  qs("#heroNext").addEventListener("click", () => stepHero(1));
  qs("#scrollCue").addEventListener("click", goAtlas);
  qs("#openNmlBtn").addEventListener("click", () => arriveWithCurtain("No Man's Land", "nml"));
  qs("#openNationalParksBtn").addEventListener("click", () => arriveWithCurtain("National Parks", "national-parks"));
  qs("#navAbout").addEventListener("click", () => showView("#viewAbout"));

  qsa(".continent").forEach((node) => {
    const name = node.getAttribute("data-continent");
    const isWip = node.classList.contains("wip");
    const fn = () => (isWip ? openWip(name) : arriveWithCurtain(name, "continent"));
    node.addEventListener("click", fn);
    node.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
  });

  qs("#wipClose").addEventListener("click", closeWip);
  qs("#wipModal").addEventListener("click", (e) => { if (e.target.id === "wipModal") closeWip(); });
  qs("#lbClose").addEventListener("click", closeLightbox);
  qs("#lbRotate").addEventListener("click", () => {
    state.rotationDeg = (state.rotationDeg + 90) % 360;
    qs("#lbImg").style.transform = `rotate(${state.rotationDeg}deg)`;
  });
  qs("#lbPrev").addEventListener("click", () => stepLightbox(-1));
  qs("#lbNext").addEventListener("click", () => stepLightbox(1));
  qs("#lightbox").addEventListener("click", (e) => { if (e.target.id === "lightbox") closeLightbox(); });

  window.addEventListener("keydown", (e) => {
    if (qs("#lightbox").classList.contains("open")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    } else if (qs("#wipModal").classList.contains("open") && e.key === "Escape") {
      closeWip();
    }
  });
}

init().catch((err) => console.error("Init error:", err));
