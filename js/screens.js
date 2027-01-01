/* Every screen is a function that returns HTML. app.js puts it on the page. */

// Makes typed text safe to show on the page
const esc = text => String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- Small reusable parts ---------- */
const FACES = { mango: "🥭", pineapple: "🍍", coconut: "🥥", banana: "🍌", carrot: "🥕", corn: "🌽", strawberry: "🍓", avocado: "🥑" };
const face = person => `<span class="face face-${person.icon}" aria-hidden="true">${FACES[person.icon]}</span>`;
const levelTag = level => `<span class="level level-${level}">${icon(level)}${LEVELS[level].label}</span>`;
const scoreBadge = p => p.rated ? `<span class="badge band-${band(p.score)}"><b>${p.score}</b> ${band(p.score)}</span>` : "";
const heading = (title, back) => `<div class="heading">${back ? `<a class="round" href="${back}" aria-label="Go back">${icon("back")}</a>` : ""}<h1 tabindex="-1">${title}</h1></div>`;
const empty = (title, text, button) => `<div class="empty"><h2>${title}</h2><p>${text}</p>${button}</div>`;

function card(p) {
  const status = p.medicine ? `<span class="level level-unknown">${icon("unknown")}Not a food product</span>` : levelTag(check(p, activePerson()).level);
  return `<a class="card" href="#/product/${p.code}">
    ${packArt(p)}
    <span class="card-text"><strong>${p.name}</strong><span class="muted">${p.brand}</span>${status}</span>
    ${scoreBadge(p)}
  </a>`;
}
const cards = list => `<div class="cards">${list.map(card).join("")}</div>`;

// The ingredients as printed on a pack. Words that matter to this person are marked.
function label(p, person) {
  const flags = check(p, person).flags;
  const words = p.ingredients.map((id, i) => {
    const item = INGREDIENTS[id];
    const end = i < p.ingredients.length - 1 ? "," : ".";
    return `<span class="nowrap"><button class="word ${flags[id] ? "word-" + flags[id] : ""}" data-action="ingredient" data-id="${id}">${item.name}${item.code ? ` (${item.code})` : ""}</button>${end}</span>`;
  });
  const traces = p.traces.length ? ` <b>May contain ${p.traces.map(t => ALLERGENS[t].toLowerCase()).join(" and ")}.</b>` : "";
  return `<p class="label-text"><b>Ingredients:</b> ${words.join(" ")}${traces}</p>`;
}

const personTabs = (action = "person") => state.people.length < 2 ? "" :
  `<div class="tabs" role="group" aria-label="Choose a person">${state.people.map(x =>
    `<button data-action="${action}" data-id="${x.id}" aria-pressed="${x.id === activePerson().id}">${face(x)}${esc(x.name)}</button>`).join("")}</div>`;

/* ---------- Home ---------- */
function homeScreen() {
  const me = activePerson(), sample = getProduct(PRODUCTS[10].code), result = check(sample, me);
  const recent = state.history.map(h => getProduct(h.code)).filter(Boolean).slice(0, 3);
  const picks = search({ suits: me }).filter(p => p.score >= 75).slice(0, 3);
  return `
  <section class="hero">
    <div class="hero-main">
      <h1 tabindex="-1">Know what's in it before it's in your basket</h1>
      <form class="searchbar" data-form="search" role="search">
        ${icon("search")}
        <input type="search" name="q" aria-label="Search by name, brand or barcode" placeholder="Food or barcode">
        <button class="btn">Search</button>
      </form>
      <a class="btn btn-big" href="#/scan">${icon("scan")}Scan a product</a>
      <div class="chips" role="group" aria-label="Quick filters">
        <a class="chip" href="#/search?hide=peanuts">Without peanuts</a>
        <a class="chip" href="#/search?hide=milk">Without milk</a>
        <a class="chip" href="#/search?hide=gluten">Without gluten</a>
        <a class="chip" href="#/search?hide=egg">Without egg</a>
        <a class="chip" href="#/search?diet=vegan">Vegan</a>
        <a class="chip" href="#/search?diet=lowsugar">Low sugar</a>
      </div>
    </div>
    <div class="printed hero-label">
      <h2>${sample.name}</h2>
      ${label(sample, me)}
      <div class="hero-result fill-${result.level}" aria-live="polite">${icon(result.level)}<span><b>${LEVELS[result.level].label} for ${esc(me.name)}</b>${result.reasons.length ? result.reasons[0].text : "Nothing here matches this profile"}</span></div>
      ${personTabs()}
      <a href="#/product/${sample.code}">See the full result</a>
    </div>
  </section>
  <section>
    <div class="row"><h2>Recently checked</h2>${recent.length ? '<a href="#/history">See all</a>' : ""}</div>
    ${recent.length ? cards(recent) : '<p class="muted">Products you scan or open will appear here.</p>'}
  </section>
  ${picks.length ? `<section>
    <div class="row"><h2>Good picks for ${esc(me.name)}</h2><a href="#/search?suits=1">See all</a></div>
    ${cards(picks)}
  </section>` : ""}`;
}

/* ---------- Scanner ---------- */
function scanScreen() {
  const demo = [23, 10, 13, 18, 20, 30].map(i => PRODUCTS[i]);
  return `${heading("Scan a product")}
  <div class="split">
    <div>
      <div class="viewfinder" id="viewfinder">
        <video id="video" muted playsinline aria-label="Camera view"></video>
        <div class="frame" aria-hidden="true"></div>
        <button class="btn" data-action="camera">${icon("camera")}Turn on camera</button>
      </div>
      <p id="scan-status" class="status" role="status">Hold the barcode flat inside the frame.</p>
      <label class="btn btn-line file">Use a photo of a barcode<input type="file" accept="image/*" id="photo"></label>
    </div>
    <div>
      <form class="stack" data-form="barcode" novalidate>
        <label for="code"><b>Type the barcode number</b></label>
        <div class="inline"><input id="code" name="code" inputmode="numeric" autocomplete="off" maxlength="16" placeholder="13 digits under the bars" aria-describedby="code-error"><button class="btn">Check</button></div>
        <p id="code-error" class="error" role="alert"></p>
      </form>
      <h2>No pack to hand? Try one of these</h2>
      <div class="demo">${demo.map(p => `<a href="#/product/${p.code}">${packArt(p)}<span>${p.name}</span></a>`).join("")}</div>
      <p><a href="barcodes.html" target="_blank">Print the demo barcodes</a></p>
    </div>
  </div>`;
}

/* ---------- Search ---------- */
function searchScreen(query) {
  const f = state.filters = {
    text: query.get("q") || "",
    hide: query.get("hide") ? query.get("hide").split(",") : [],
    diets: query.get("diet") ? query.get("diet").split(",") : [],
    category: query.get("category") || "",
    suits: query.get("suits") === "1",
    sort: "score"
  };
  const tick = (name, value, text, on) => `<label class="chip"><input type="checkbox" name="${name}" value="${value}" ${on ? "checked" : ""}>${text}</label>`;
  return `${heading("Find a product")}
  <form id="filters" class="filters" data-form="none">
    <div class="searchbar">${icon("search")}<input type="search" name="text" value="${esc(f.text)}" aria-label="Search by name, brand or barcode" placeholder="Name, brand or barcode"></div>
    <details ${matchMedia("(min-width: 48rem)").matches ? "open" : ""}><summary>Filters</summary><div class="filters">
    <fieldset><legend>Hide products with</legend><div class="chips">${Object.entries(ALLERGENS).map(([k, v]) => tick("hide", k, v, f.hide.includes(k))).join("")}</div></fieldset>
    <fieldset><legend>Show only</legend><div class="chips">
      ${tick("suits", "1", `No risks for ${esc(activePerson().name)}`, f.suits)}
      ${Object.entries(DIETS).map(([k, v]) => tick("diets", k, v, f.diets.includes(k))).join("")}
    </div></fieldset>
    <div class="selects">
      <label>Category <select name="category"><option value="">All</option>${CATEGORIES.map(c => `<option ${c === f.category ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label>Sort by <select name="sort"><option value="score">Best score</option><option value="name">Name</option></select></label>
    </div></div></details>
  </form>
  <div id="results">${searchResults()}</div>`;
}

function searchResults() {
  const f = state.filters, list = search({ ...f, suits: f.suits ? activePerson() : null });
  const active = f.hide.length + f.diets.length + (f.suits ? 1 : 0) + (f.category ? 1 : 0);
  return `<div class="row"><p role="status"><b>${list.length} ${list.length === 1 ? "product" : "products"}</b>${active ? `, ${active} ${active === 1 ? "filter" : "filters"} on` : ""}</p>${active || f.text ? '<button class="link" data-action="clear-filters">Clear all</button>' : ""}</div>
  ${list.length ? cards(list) : empty("No products match", "Remove a filter or try a shorter word.", '<a class="btn btn-line" href="#/report/new">Report a missing product</a>')}`;
}

/* ---------- Product ---------- */
function productScreen(p) {
  if (p.medicine) return medicineScreen(p);
  const me = activePerson(), result = check(p, me);
  const others = state.people.filter(x => x.id !== me.id).map(x => ({ x, r: check(p, x) })).sort((a, b) => LEVELS[b.r.level].rank - LEVELS[a.r.level].rank);
  const better = alternatives(p, me).slice(0, 3);

  return `<div class="product">
    <div class="product-side">
      <div class="product-top">
        <a class="round" href="#/" data-action="back" aria-label="Go back">${icon("back")}</a>
        ${packArt(p)}
        <div><h1 tabindex="-1">${p.name}</h1><p class="muted">${p.brand}, ${p.size}</p></div>
      </div>
      <section class="verdict fill-${result.level}" aria-live="polite">
        ${icon(result.level)}
        <div><h2>${LEVELS[result.level].label} for ${esc(me.name)}</h2>
        ${result.reasons.length ? `<ul>${result.reasons.map(r => `<li>${esc(r.text)}</li>`).join("")}</ul>` : `<p>Nothing on the label matches ${esc(me.name)}'s profile.</p>`}</div>
      </section>
      ${others.length ? `<ul class="others" aria-label="Everyone else">${others.map(({ x, r }) =>
        `<li><button data-action="person" data-id="${x.id}">${face(x)}<span><b>${esc(x.name)}</b><small>${r.reasons.length ? esc(r.reasons[0].text) : "Nothing matches"}</small></span>${levelTag(r.level)}</button></li>`).join("")}</ul>` : ""}
      <p class="small">Always read the pack. Recipes change, and this is not medical advice.</p>
    </div>
    <div class="product-main">
      ${p.rated ? scoreSection(p) + labelSection(p, me) : `<section>${empty("We don't have this label yet", "Without the ingredients there is nothing safe to say about this product. Read the pack, or send us what it says.", `<a class="btn" href="#/report/${p.code}">Send the label details</a>`)}</section>`}
      <section>
        <div class="row"><h2>${p.rated ? "Better options" : p.category + " that suit"} ${p.rated ? "for " : ""}${esc(me.name)}</h2>${better.length ? `<a href="#/alternatives/${p.code}">See all</a>` : ""}</div>
        ${better.length ? cards(better) : `<p class="muted">${p.score >= 75 ? "This is already one of the best scores in its category." : `Nothing in ${p.category.toLowerCase()} scores higher and suits this profile.`}</p>`}
      </section>
      <p class="source">Sample data for demonstration. Last updated ${LAST_UPDATED}. <a href="#/report/${p.code}">Report incorrect info</a></p>
    </div>
  </div>`;
}

function scoreSection(p) {
  const part = (name, got, max, why) => `<li><span><b>${name}</b><small>${why}</small></span><span class="meter" aria-hidden="true"><i style="width:${got / max * 100}%"></i></span><span class="num">${got}/${max}</span></li>`;
  const { good, watch } = notes(p);
  return `<section class="score">
    <h2>Quality score</h2>
    <div class="score-top"><p><strong>${p.score}</strong><span class="badge band-${band(p.score)}">${band(p.score)}</span></p>
      <div class="scale" aria-hidden="true"><i style="left:${p.score}%"></i></div></div>
    <ul class="parts">
      ${part("Nutrition", p.points.nutrition, 60, `Estimated Nutri-Score ${p.grade}`)}
      ${part("Additives", p.points.additives, 30, p.additiveRisk === "none" ? "No additives of concern" : `Riskiest additive: ${p.additiveRisk}`)}
      ${part("Organic", p.points.organic, 10, p.organic ? "Organic" : "Not organic")}
    </ul>
    ${p.capped ? '<p class="small">Held at 49 or below because it contains a high-risk additive.</p>' : ""}
    <div class="notes">
      ${good.length ? `<div><h3>Good points</h3><ul class="good">${good.map(x => `<li>${x}</li>`).join("")}</ul></div>` : ""}
      ${watch.length ? `<div><h3>Watch out for</h3><ul class="watch">${watch.map(x => `<li>${x}</li>`).join("")}</ul></div>` : ""}
    </div>
  </section>`;
}

function labelSection(p, me) {
  const n = p.nutrition, unit = p.drink ? "ml" : "g", per = v => (v * p.serving / 100);
  const round = v => v > 0 && v < 0.01 ? "under 0.01" : +v.toFixed(v < 0.1 ? 2 : 1);
  const line = (name, v, u, sub) => `<tr class="${sub ? "sub" : ""}"><th scope="row">${name}</th><td>${v} ${u}</td><td>${u === "kcal" ? Math.round(per(v)) : round(per(v))} ${u}</td></tr>`;
  return `<section class="printed">
    <h2>On the label</h2>
    ${label(p, me)}
    <p class="small">Tap an ingredient to see what it is. Coloured words matter to ${esc(me.name)}.</p>
    <table><thead><tr><th scope="col">Nutrition</th><th scope="col">Per 100 ${unit}</th><th scope="col">Per ${p.serving} ${unit} serving</th></tr></thead><tbody>
      ${line("Energy", n.kcal, "kcal")}${line("Fat", n.fat, "g")}${line("of which saturated", n.satfat, "g", 1)}${line("Sugars", n.sugars, "g")}${line("Fibre", n.fibre, "g")}${line("Protein", n.protein, "g")}${line("Salt", n.salt, "g")}
    </tbody></table>
  </section>`;
}

const medicineScreen = p => `<div class="narrow">
  <div class="product-top"><a class="round" href="#/" data-action="back" aria-label="Go back">${icon("back")}</a>${packArt(p)}<div><h1 tabindex="-1">${p.name}</h1><p class="muted">${p.brand}, ${p.size}</p></div></div>
  <section class="verdict fill-unknown">${icon("unknown")}<div><h2>This isn't a food product</h2><p>LabelSafe only checks food and drink, so it can't tell you whether this medicine is right for anyone. Ask a pharmacist or doctor.</p></div></section>
  <a class="btn" href="#/scan">${icon("scan")}Scan a food product</a></div>`;

/* Opens in the panel when an ingredient is tapped */
function ingredientPanel(id) {
  const item = INGREDIENTS[id];
  const tags = [item.allergen && `Counts as ${ALLERGENS[item.allergen].toLowerCase()}`, item.animal === true && "Not vegan", item.animal === "maybe" && "May not be vegan", item.risk && `Additive ${item.code}, ${item.risk === "none" ? "no known concern" : item.risk + " risk"}`].filter(Boolean);
  const me = activePerson(), watching = me.avoid.includes(id);
  return `<div class="row"><h2 id="panel-title">${item.name}</h2><button class="round" data-action="close-panel" aria-label="Close">${icon("close")}</button></div>
    ${tags.length ? `<ul class="tags">${tags.map(t => `<li>${t}</li>`).join("")}</ul>` : ""}
    <h3>What it is</h3><p>${item.what}</p><h3>Why it's used</h3><p>${item.why}</p>
    <button class="btn btn-line" data-action="watch" data-id="${id}">${watching ? "Stop looking out for this" : "Look out for this"}</button>`;
}

function alternativesScreen(p) {
  const list = alternatives(p, activePerson());
  return `${heading(`Better than ${p.name}`, `#/product/${p.code}`)}
  <p class="muted lead">Higher-scoring ${p.category.toLowerCase()} with no risks found for ${esc(activePerson().name)}.</p>
  ${list.length ? cards(list) : empty("Nothing better yet", "No product in this category scores higher and suits this profile.", '<a class="btn btn-line" href="#/search">Browse all products</a>')}`;
}

/* ---------- History ---------- */
function historyScreen() {
  const days = {};
  for (const h of state.history) {
    const p = getProduct(h.code);
    const day = new Date(h.time).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    if (p) (days[day] = days[day] || []).push(p);
  }
  return `<div class="row">${heading("History")}${state.history.length ? '<button class="btn btn-line" data-action="clear-history">Clear history</button>' : ""}</div>
  ${state.history.length ? Object.entries(days).map(([day, list]) => `<section><h2>${day}</h2>${cards(list)}</section>`).join("") : empty("Nothing here yet", "Every product you scan or open is saved here, on this device only.", `<a class="btn" href="#/scan">${icon("scan")}Scan a product</a>`)}`;
}

/* ---------- Profile form parts, shared by first-time setup and the editor ---------- */
const tickbox = (name, value, text, list) => `<label class="chip"><input type="checkbox" name="${name}" value="${value}" ${list.includes(value) ? "checked" : ""}>${text}</label>`;

const avoidFields = d => `
  <fieldset><legend>Allergies</legend><div class="chips">${Object.entries(ALLERGENS).map(([k, v]) => tickbox("allergens", k, v, d.allergens)).join("")}</div>
    <p class="small">LabelSafe checks these five only. For any other allergy, read the pack.</p></fieldset>
  <fieldset><legend>Ingredients to look out for</legend>
    <input type="search" id="find-ingredient" aria-label="Find an ingredient" placeholder="Find an ingredient">
    <div class="chips" id="avoid-list">${Object.entries(INGREDIENTS).filter(([, v]) => !["Water", "Carbonated water"].includes(v.name))
      .sort((a, b) => COMMON.includes(b[0]) - COMMON.includes(a[0])).map(([k, v]) => tickbox("avoid", k, v.name, d.avoid)).join("")}</div>
    <p class="small" id="avoid-note">Showing common ones. Type to find more.</p></fieldset>`;
const COMMON = ["sugar", "palmoil", "salt", "aspartame", "msg", "tartrazine", "caffeine", "titanium"];

const aboutFields = d => `
  <label class="field"><b>Name</b><input name="name" value="${esc(d.name)}" maxlength="20" autocomplete="off" required aria-describedby="name-error"></label><p id="name-error" class="error" role="alert"></p>
  <fieldset><legend>Profile icon</legend><div class="faces">${Object.keys(FACES).map(k => `<label><input type="radio" name="icon" value="${k}" ${d.icon === k ? "checked" : ""} aria-label="${k}">${face({ icon: k })}</label>`).join("")}</div></fieldset>
  <fieldset><legend>Health conditions (optional)</legend><div class="chips">${Object.entries(CONDITIONS).map(([k, v]) => tickbox("conditions", k, v, d.conditions)).join("")}</div></fieldset>
  <fieldset><legend>Diet (optional)</legend><div class="chips">${Object.entries(DIETS).map(([k, v]) => tickbox("diets", k, v, d.diets)).join("")}</div></fieldset>`;

const summary = x => [...x.allergens.map(a => ALLERGENS[a]), ...x.conditions.map(c => CONDITIONS[c]), ...x.diets.map(d => DIETS[d]), ...x.avoid.map(i => INGREDIENTS[i].name)].join(", ") || "Nothing to check for yet";
const peopleList = () => `<ul class="people">${state.people.map(x => `<li><a href="#/profile/${x.id}">${face(x)}<span><b>${esc(x.name)}</b><small>${summary(x)}</small></span><span class="edit">Edit</span></a></li>`).join("")}</ul>`;

/* ---------- First-time setup ---------- */
function setupScreen(step) {
  const bar = `<p class="steps">Step ${step} of 4</p><progress max="4" value="${step}" aria-hidden="true"></progress>`;
  if (step === 1) return `<form class="narrow setup" data-form="setup-avoid">${bar}${heading("What should we check for?", state.people.length ? "#/setup/3" : "#/setup")}${avoidFields(state.draft)}<button class="btn btn-big">Continue</button></form>`;
  if (step === 2) return `<form class="narrow setup" data-form="setup-about" novalidate>${bar}${heading(state.people.length ? "Tell us about them" : "Tell us about you", "#/setup/1")}${aboutFields(state.draft)}<button class="btn btn-big">Continue</button></form>`;
  if (step === 3) return `<div class="narrow setup">${bar}${heading("Who are you scanning for?")}<p class="lead">Add everyone you shop for. One scan checks them all.</p>${peopleList()}
    <button class="btn btn-line" data-action="add-person">${icon("plus")}Add another person</button><a class="btn btn-big" href="#/setup/4">Continue</a></div>`;
  if (step === 4) return `<div class="narrow setup">${bar}${heading("How it works", "#/setup/3")}${demoAnimation()}<a class="btn btn-big" href="#/scan">${icon("scan")}Scan your first product</a><a class="skip" href="#/">Go to home</a></div>`;
  return `<div class="welcome"><div>
      <h1 tabindex="-1">One scan tells you who it suits</h1>
      <p class="lead">Tell LabelSafe what you and your family avoid. Then scan a product to see any risks, and why.</p>
      <div class="inline"><button class="btn btn-big" data-action="start-setup">Set up my profile</button>
      <button class="btn btn-line btn-big" data-action="demo">Try a demo profile</button></div>
      <p class="small">No account needed. Profiles stay in this browser.</p></div>
    <div class="printed" aria-hidden="true"><p class="label-text"><b>Ingredients:</b> Wheat flour, <mark class="word-high">peanuts</mark>, sugar, butter, egg, <mark class="word-low">palm oil</mark>, baking soda, salt. <b>May contain soy.</b></p></div></div>`;
}

const demoAnimation = () => `<div class="howto" id="howto">
    <div class="howto-stage" aria-hidden="true">
      <div class="howto-pack">${packArt(PRODUCTS[23])}<i class="beam"></i></div>
      <div class="howto-results">
        <p class="fill-high">${icon("high")}<span><b>High risk for Ama</b>Contains peanuts</span></p>
        <p class="fill-none">${icon("none")}<span><b>No risks found for Kofi</b>Nothing matches</span></p>
      </div>
    </div>
    <ol><li>Point the camera at the barcode.</li><li>LabelSafe checks everyone's profile.</li><li>See who it suits, and why.</li></ol>
    <button class="link" data-action="replay">Play again</button></div>`;

/* ---------- Profiles ---------- */
const profilesScreen = () => `<div class="narrow">${heading("Profiles")}<p class="lead">One scan checks everyone here.</p>${peopleList()}<a class="btn" href="#/profile/new">${icon("plus")}Add a person</a></div>`;

const profileScreen = (person, isNew) => `<form class="narrow setup" data-form="profile" data-id="${person.id}" novalidate>${heading(isNew ? "Add a person" : `Edit ${esc(person.name)}`, "#/profiles")}
  ${aboutFields(person)}${avoidFields(person)}<button class="btn btn-big">Save profile</button>
  ${isNew ? "" : `<button type="button" class="btn btn-line danger" data-action="delete-person" data-id="${person.id}">Delete profile</button>`}</form>`;

/* ---------- Report, thank you, not found, about ---------- */
const reportScreen = p => `<form class="narrow setup" data-form="report" novalidate>${heading(p ? "Report incorrect info" : "Report a missing product", p ? `#/product/${p.code}` : "#/")}
  ${p ? `<p class="lead">About <b>${p.name}</b> by ${p.brand}.</p><input type="hidden" name="product" value="${p.name}">` : '<label class="field"><b>Product name</b><input name="product" maxlength="80"></label>'}
  <label class="field"><b>What's wrong?</b><select name="type">${(p ? ["Ingredients", "Allergens", "Nutrition", "Name or brand", "Something else"] : ["Product is missing"]).map(x => `<option>${x}</option>`).join("")}</select></label>
  <label class="field"><b>What does the pack say?</b><textarea name="details" rows="4" maxlength="500" aria-describedby="details-error"></textarea></label><p id="details-error" class="error" role="alert"></p>
  <button class="btn btn-big">Send report</button></form>`;

const thanksScreen = () => `<div class="narrow"><div class="tick">${icon("none")}</div><h1 tabindex="-1">Thank you</h1><p class="lead">Your report is saved. In this demo it stays in your browser and isn't sent anywhere.</p><a class="btn" href="#/">Back to home</a></div>`;

const notFoundScreen = code => `<div class="narrow">${heading("We don't know this product", "#/scan")}
  <p class="lead">${code ? `Nothing matches <b>${esc(code)}</b>. ` : ""}That doesn't mean it is safe or unsafe, so read the pack before you buy.</p>
  <div class="inline"><a class="btn" href="#/scan">Scan again</a><a class="btn btn-line" href="#/search">Search by name</a><a class="btn btn-line" href="#/report/new">Report it</a></div></div>`;

const aboutScreen = () => `<div class="narrow prose">${heading("About LabelSafe")}
  <p class="lead">LabelSafe checks a food label against the people you shop for.</p>
  <h2>What the results mean</h2>
  <dl class="levels">
    <div><dt>${levelTag("high")}</dt><dd>Contains their allergen, or gluten if they have coeliac disease.</dd></div>
    <div><dt>${levelTag("medium")}</dt><dd>May contain their allergen, or clashes with a condition or diet.</dd></div>
    <div><dt>${levelTag("low")}</dt><dd>Contains an ingredient on their lookout list.</dd></div>
    <div><dt>${levelTag("none")}</dt><dd>Nothing on the label matches. We don't say "safe", because labels can be incomplete.</dd></div>
    <div><dt>${levelTag("unknown")}</dt><dd>The label or the profile is missing details.</dd></div>
  </dl>
  <h2>How the score works</h2>
  <p>Every food gets up to 100 points. The score is the same for everyone and never changes a personal warning.</p>
  <table><tbody>
    <tr><th scope="row">Nutrition</th><td>60</td><td>Nutri-Score A 60, B 45, C 30, D 15, E 0</td></tr>
    <tr><th scope="row">Additives</th><td>30</td><td>Riskiest additive: none 30, limited 20, moderate 10, high 0</td></tr>
    <tr><th scope="row">Organic</th><td>10</td><td>Organic 10, otherwise 0</td></tr>
  </tbody></table>
  <p>Excellent is 75 or more, Good is 50 to 74, Mediocre is 25 to 49 and Poor is below 25. A high-risk additive holds the score at 49 or below.</p>
  <h2>Where the data comes from</h2>
  <p>This is a student project. The brands are invented, and the ingredients, nutrition and Nutri-Score grades are realistic samples. The additive risk levels are the project's own simplified ratings. Do not use them to make real food choices.</p>
  <h2>Your privacy</h2>
  <p>Profiles and history are kept in this browser. Nothing is sent anywhere.</p>
  <button class="btn btn-line danger" data-action="reset">Delete all my data</button>
  <p class="notice">LabelSafe is for information only and is not medical advice. Always read the label on the pack.</p></div>`;
