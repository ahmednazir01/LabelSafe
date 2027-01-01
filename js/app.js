/* Runs the app: saved data, moving between screens, and what each button does. */

/* ---------- Saved data ---------- */
const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem("labelsafe-" + key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem("labelsafe-" + key, JSON.stringify(value)); } catch { /* storage is off: keep going without saving */ } };

const state = {
  people: load("people", []),
  activeId: load("active", null),
  history: load("history", []),
  draft: null,      // the profile being made during setup
  filters: null
};
const activePerson = () => state.people.find(x => x.id === state.activeId) || state.people[0];
const newPerson = () => ({ id: "p" + Date.now(), name: "", icon: Object.keys(FACES)[state.people.length % 8], allergens: [], avoid: [], conditions: [], diets: [] });

function savePeople() { save("people", state.people); save("active", state.activeId); }
function remember(code) {
  state.history = [{ code, time: Date.now() }, ...state.history.filter(h => h.code !== code)].slice(0, 30);
  save("history", state.history);
}

/* ---------- Moving between screens ---------- */
const main = document.getElementById("main"), panel = document.getElementById("panel");
const go = path => { location.hash = "#/" + path; };
let moves = 0;      // how many screens have been opened, so Back knows where to go

function screenFor(page, id, query) {
  if (page === "about") return aboutScreen();
  if (!state.people.length || page === "setup") {
    const step = page === "setup" ? Number(id) || 0 : 0;
    if ((step === 1 || step === 2) && !state.draft) state.draft = newPerson();
    // After a refresh the choices are gone, so never carry on past them
    if (step === 2 && !state.draft.checked) return setupScreen(1);
    return setupScreen(step > 2 && !state.people.length ? 0 : step);
  }
  const product = id && getProduct(id);
  switch (page) {
    case "":             return homeScreen();
    case "scan":         return scanScreen();
    case "search":       return searchScreen(query);
    case "history":      return historyScreen();
    case "profiles":     return profilesScreen();
    case "profile": {
      const person = state.people.find(x => x.id === id);
      return id === "new" ? profileScreen(newPerson(), true) : person ? profileScreen(person) : profilesScreen();
    }
    case "product":      return product ? productScreen(product) : notFoundScreen(id);
    case "alternatives": return product ? alternativesScreen(product) : notFoundScreen(id);
    case "report":       return reportScreen(product);
    case "thanks":       return thanksScreen();
    default:             return notFoundScreen("");
  }
}

function render(keepPlace) {
  const [path, query] = location.hash.slice(2).split("?");
  const [page, id] = path.split("/").map(decodeURIComponent);
  stopCamera();
  if (panel.open) panel.close();
  if (page === "product" && !keepPlace && state.people.length && getProduct(id)) remember(getProduct(id).code);

  main.innerHTML = screenFor(page, id, new URLSearchParams(query));
  document.body.classList.toggle("no-nav", !state.people.length || page === "setup");
  document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const me = activePerson();
  document.getElementById("me").innerHTML = me ? `${face(me)}<span>${esc(me.name)}</span>` : "";
  filterIngredients();

  const title = main.querySelector("h1");
  document.title = page && title ? `${title.textContent} | LabelSafe` : "LabelSafe";
  if (!keepPlace) { window.scrollTo(0, 0); if (moves++) title?.focus({ preventScroll: true }); }
}

/* ---------- Small helpers ---------- */
function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
}

function found(code) {
  navigator.vibrate?.(60);
  go("product/" + encodeURIComponent(getProduct(code)?.code || code));
}

// In the profile form, show common ingredients, chosen ones, and anything that matches the typed word
function filterIngredients() {
  const box = document.getElementById("find-ingredient");
  if (!box) return;
  const word = box.value.trim().toLowerCase();
  let shown = 0;
  for (const chip of document.querySelectorAll("#avoid-list .chip")) {
    const input = chip.firstElementChild;
    chip.hidden = !(input.checked || (word ? chip.textContent.toLowerCase().includes(word) : COMMON.includes(input.value)));
    if (!chip.hidden) shown++;
  }
  document.getElementById("avoid-note").textContent = !word ? "Showing common ones. Type to find more." : shown ? `${shown} shown.` : "Nothing matches that word.";
}

const readAvoid = data => ({ allergens: data.getAll("allergens"), avoid: data.getAll("avoid") });
const readAbout = data => ({ name: data.get("name").trim(), icon: data.get("icon"), conditions: data.getAll("conditions"), diets: data.getAll("diets") });

function showError(form, field, text) {
  form.querySelector(`#${field}-error`).textContent = text;
  form.elements[field].setAttribute("aria-invalid", "true");
  form.elements[field].focus();
}

/* ---------- Buttons: data-action="name" runs actions.name ---------- */
const actions = {
  person: el => { state.activeId = el.dataset.id; savePeople(); render(true); main.querySelector(`[data-action="person"][aria-pressed="true"], .others button`)?.focus({ preventScroll: true }); },
  back: (el, event) => { if (moves > 1) { event.preventDefault(); history.back(); } },
  camera: () => startCamera(found),
  ingredient: el => { panel.innerHTML = ingredientPanel(el.dataset.id); panel.showModal(); },
  "close-panel": () => panel.close(),
  watch: el => {
    const me = activePerson(), id = el.dataset.id, on = me.avoid.includes(id);
    me.avoid = on ? me.avoid.filter(x => x !== id) : [...me.avoid, id];
    savePeople();
    render(true);
    toast(on ? `Removed from ${me.name}'s lookout list` : `Added to ${me.name}'s lookout list`);
  },
  "clear-filters": () => { location.hash === "#/search" ? render() : go("search"); },
  "clear-history": () => { if (confirm("Clear all products from your history?")) { state.history = []; save("history", []); render(); toast("History cleared"); } },
  "start-setup": () => { state.draft = newPerson(); go("setup/1"); },
  "add-person": () => { state.draft = newPerson(); go("setup/1"); },
  demo: () => {
    state.people = [
      { id: "ama", name: "Ama", icon: "mango", allergens: ["peanuts"], avoid: ["palmoil"], conditions: [], diets: [] },
      { id: "kofi", name: "Kofi", icon: "coconut", allergens: [], avoid: [], conditions: ["pressure"], diets: [] },
      { id: "esi", name: "Esi", icon: "strawberry", allergens: ["milk"], avoid: [], conditions: ["coeliac"], diets: [] }
    ];
    state.activeId = "ama";
    savePeople();
    go("setup/4");
  },
  replay: () => { const el = document.getElementById("howto"); el.outerHTML = demoAnimation(); main.querySelector('[data-action="replay"]').focus(); },
  "delete-person": el => {
    const person = state.people.find(x => x.id === el.dataset.id);
    if (!confirm(`Delete ${person.name}'s profile?`)) return;
    state.people = state.people.filter(x => x !== person);
    savePeople();
    go(state.people.length ? "profiles" : "");
    toast("Profile deleted");
  },
  reset: () => {
    if (!confirm("Delete every profile, your history and your reports from this browser?")) return;
    ["people", "active", "history", "reports"].forEach(key => { try { localStorage.removeItem("labelsafe-" + key); } catch { /* nothing saved */ } });
    Object.assign(state, { people: [], activeId: null, history: [], draft: null });
    go("");
  }
};

/* ---------- Forms: data-form="name" runs forms.name ---------- */
const forms = {
  search: (form, data) => go("search?q=" + encodeURIComponent(data.get("q").trim())),
  barcode: (form, data) => {
    const code = data.get("code").replace(/[\s-]/g, "");
    /^\d{8,14}$/.test(code) ? found(code) : showError(form, "code", "Enter the 8 to 14 digits printed under the bars.");
  },
  "setup-avoid": (form, data) => { Object.assign(state.draft, readAvoid(data), { checked: true }); go("setup/2"); },
  "setup-about": (form, data) => {
    const about = readAbout(data);
    if (!about.name) return showError(form, "name", "Enter a name so results can say who they are for.");
    const { checked, ...person } = Object.assign(state.draft, about);
    state.people.push(person);
    state.activeId = state.activeId || person.id;
    state.draft = null;
    savePeople();
    go("setup/3");
  },
  profile: (form, data) => {
    const person = { id: form.dataset.id, ...readAbout(data), ...readAvoid(data) };
    if (!person.name) return showError(form, "name", "Enter a name so results can say who they are for.");
    const i = state.people.findIndex(x => x.id === person.id);
    i < 0 ? state.people.push(person) : state.people[i] = person;
    savePeople();
    go("profiles");
    toast("Profile saved");
  },
  report: (form, data) => {
    if (!data.get("details").trim()) return showError(form, "details", "Write what the pack says so we can compare it.");
    save("reports", [...load("reports", []), { ...Object.fromEntries(data), time: Date.now() }]);
    go("thanks");
  },
  none: () => {}
};

/* ---------- Listen for clicks, typing and screen changes ---------- */
document.addEventListener("click", event => {
  const el = event.target.closest("[data-action]");
  if (el) actions[el.dataset.action](el, event);
  else if (event.target === panel) panel.close();        // a tap outside the panel closes it
});
document.addEventListener("submit", event => {
  event.preventDefault();
  forms[event.target.dataset.form](event.target, new FormData(event.target));
});
document.addEventListener("input", event => {
  if (event.target.id === "find-ingredient") filterIngredients();
  const form = event.target.closest("#filters");
  if (form) {
    const data = new FormData(form);
    state.filters = { text: data.get("text"), hide: data.getAll("hide"), diets: data.getAll("diets"), suits: data.has("suits"), category: data.get("category"), sort: data.get("sort") };
    document.getElementById("results").innerHTML = searchResults();
    // Keep the choices in the address so Back returns to the same results
    const q = new URLSearchParams();
    if (data.get("text")) q.set("q", data.get("text"));
    if (state.filters.hide.length) q.set("hide", state.filters.hide);
    if (state.filters.diets.length) q.set("diet", state.filters.diets);
    if (state.filters.category) q.set("category", state.filters.category);
    if (state.filters.suits) q.set("suits", "1");
    history.replaceState(null, "", "#/search" + (q.size ? "?" + q : ""));
  }
});
document.addEventListener("change", event => { if (event.target.id === "photo" && event.target.files[0]) readPhoto(event.target.files[0], found); });
window.addEventListener("hashchange", () => render());
window.addEventListener("pagehide", stopCamera);
render();
