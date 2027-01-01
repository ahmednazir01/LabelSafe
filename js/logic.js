/* The rules: what each product contains, its score, and whether it suits a person. */

const ALLERGENS  = { peanuts: "Peanuts", milk: "Milk", gluten: "Gluten", egg: "Egg", soy: "Soy" };
const CONDITIONS = { coeliac: "Coeliac disease", diabetes: "Diabetes", pressure: "High blood pressure", lactose: "Lactose intolerance" };
const DIETS      = { vegan: "Vegan", glutenfree: "Gluten-free", lowsugar: "Low sugar" };
const CATEGORIES = ["Cereals", "Biscuits", "Drinks", "Snacks", "Spreads"];

// Risk levels, most serious first
const LEVELS = {
  high:    { rank: 4, label: "High risk" },
  medium:  { rank: 3, label: "Medium risk" },
  low:     { rank: 2, label: "Low risk" },
  unknown: { rank: 1, label: "Not enough information" },
  none:    { rank: 0, label: "No risks found" }
};

const GRADE_POINTS    = { A: 60, B: 45, C: 30, D: 15, E: 0 };
const ADDITIVE_POINTS = { none: 30, limited: 20, moderate: 10, high: 0 };

// "High" and "low" limits per 100 g, and per 100 ml for drinks (UK front-of-pack guidance)
const LIMITS = {
  food:  { high: { sugars: 22.5,  salt: 1.5,  satfat: 5 },   low: { sugars: 5,   salt: 0.3, satfat: 1.5 } },
  drink: { high: { sugars: 11.25, salt: 0.75, satfat: 2.5 }, low: { sugars: 2.5, salt: 0.3, satfat: 0.75 } }
};
const limits = p => p.drink ? LIMITS.drink : LIMITS.food;

/* ---------- Work out the facts for every product once, when the page loads ---------- */
for (const p of PRODUCTS) {
  const items = p.ingredients.map(id => INGREDIENTS[id]);
  p.allergens = [...new Set(items.map(i => i.allergen).filter(Boolean))];
  p.rated = !p.medicine && !p.incomplete;
  if (!p.rated) continue;

  const risks = items.map(i => i.risk || "none");
  p.additiveRisk = ["high", "moderate", "limited"].find(r => risks.includes(r)) || "none";
  p.points = {
    nutrition: GRADE_POINTS[p.grade],
    additives: ADDITIVE_POINTS[p.additiveRisk],
    organic: p.organic ? 10 : 0
  };
  const total = p.points.nutrition + p.points.additives + p.points.organic;
  p.capped = p.additiveRisk === "high" && total > 49;
  p.score = p.capped ? 49 : total;

  p.diets = [];
  if (!items.some(i => i.animal)) p.diets.push("vegan");
  if (!p.allergens.includes("gluten") && !p.traces.includes("gluten")) p.diets.push("glutenfree");
  if (p.nutrition.sugars <= limits(p).low.sugars) p.diets.push("lowsugar");
}

function band(score) {
  if (score >= 75) return "Excellent";
  if (score >= 50) return "Good";
  if (score >= 25) return "Mediocre";
  return "Poor";
}

/* ---------- The one function every screen uses to look up a product ---------- */
function getProduct(code) {
  const digits = String(code).replace(/\D/g, "");
  return PRODUCTS.find(p => p.code === digits || p.code === "0" + digits);
}

/* ---------- Check one product for one person ----------
   Returns the overall level, the reasons, and which ingredients to highlight. */
function check(product, person) {
  const reasons = [], flags = {};

  function add(level, text, ids = []) {
    reasons.push({ level, text });
    for (const id of ids) {
      if (!flags[id] || LEVELS[level].rank > LEVELS[flags[id]].rank) flags[id] = level;
    }
  }
  const withAllergen = a => product.ingredients.filter(id => INGREDIENTS[id].allergen === a);
  const has = id => person.conditions.includes(id);

  if (!product.rated) {
    return { level: "unknown", flags, reasons: [{ level: "unknown", text: "The ingredients for this product are missing, so check the pack." }] };
  }
  if (![person.allergens, person.avoid, person.conditions, person.diets].some(list => list.length)) {
    return { level: "unknown", flags, reasons: [{ level: "unknown", text: `${person.name}'s profile is empty. Add what to check for.` }] };
  }

  // Allergies. Coeliac disease treats gluten like an allergen.
  const avoidAllergens = new Set(person.allergens);
  if (has("coeliac")) avoidAllergens.add("gluten");
  for (const a of avoidAllergens) {
    const name = ALLERGENS[a].toLowerCase();
    if (product.allergens.includes(a)) add("high", `Contains ${name}`, withAllergen(a));
    else if (product.traces.includes(a)) add("medium", `May contain ${name}`);
  }

  // Health conditions
  const n = product.nutrition, high = limits(product).high, unit = product.drink ? "100 ml" : "100 g";
  if (has("diabetes") && n.sugars > high.sugars) add("medium", `High in sugar: ${n.sugars} g per ${unit}`, ["sugar", "honey"].filter(id => product.ingredients.includes(id)));
  if (has("pressure") && n.salt > high.salt) add("medium", `High in salt: ${n.salt} g per ${unit}`, ["salt"]);
  if (has("lactose") && product.allergens.includes("milk") && !avoidAllergens.has("milk")) add("medium", "Contains milk, which has lactose", withAllergen("milk"));

  // Diets
  if (person.diets.includes("vegan") && !product.diets.includes("vegan")) {
    const animal = product.ingredients.filter(id => INGREDIENTS[id].animal);
    add("medium", animal.some(id => INGREDIENTS[id].animal === true) ? "Not vegan" : "May not be vegan", animal);
  }
  if (person.diets.includes("glutenfree") && !product.diets.includes("glutenfree") && !avoidAllergens.has("gluten")) add("medium", "Not gluten-free", withAllergen("gluten"));
  if (person.diets.includes("lowsugar") && !product.diets.includes("lowsugar")) add("medium", `Not low in sugar: ${n.sugars} g per ${unit}`, product.ingredients.includes("sugar") ? ["sugar"] : []);

  // Ingredients to look out for
  for (const id of person.avoid) {
    if (product.ingredients.includes(id)) add("low", `Contains ${INGREDIENTS[id].name.toLowerCase()}`, [id]);
  }

  reasons.sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank);
  return { level: reasons.length ? reasons[0].level : "none", reasons, flags };
}

/* ---------- Good points and things to watch ---------- */
function notes(p) {
  const n = p.nutrition, l = limits(p), good = [], watch = [];
  const proteinShare = n.kcal ? n.protein * 4 / n.kcal : 0;

  if (n.fibre >= 6) good.push("High in fibre"); else if (n.fibre >= 3) good.push("Source of fibre");
  if (n.kcal > 20 && proteinShare >= 0.2) good.push("High in protein"); else if (n.kcal > 20 && proteinShare >= 0.12) good.push("Source of protein");
  if (n.sugars <= l.low.sugars) good.push("Low in sugar");
  if (n.salt <= l.low.salt) good.push("Low in salt");
  if (n.satfat <= l.low.satfat) good.push("Low in saturated fat");
  if (p.organic) good.push("Organic");

  if (n.sugars > l.high.sugars) watch.push("High in sugar");
  if (n.salt > l.high.salt) watch.push("High in salt");
  if (n.satfat > l.high.satfat) watch.push("High in saturated fat");
  if (p.additiveRisk === "high") watch.push("Contains a high-risk additive");
  if (p.additiveRisk === "moderate") watch.push("Contains a moderate-risk additive");
  return { good, watch };
}

/* ---------- Better products of the same kind that also suit this person ---------- */
function alternatives(product, person) {
  return PRODUCTS
    .filter(p => p.rated && p.category === product.category && p.code !== product.code)
    .filter(p => p.score > (product.score ?? -1) && check(p, person).level === "none")
    .sort((a, b) => b.score - a.score);
}

/* ---------- Search and filters ----------
   Hiding an allergen also hides "may contain" and products with missing labels. */
function search({ text = "", hide = [], diets = [], category = "", suits = null, sort = "score" }) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return PRODUCTS
    .filter(p => {
      const all = `${p.name} ${p.brand} ${p.category} ${p.code}`.toLowerCase();
      if (!words.every(w => all.includes(w))) return false;
      if (category && p.category !== category) return false;
      if (hide.length && (!p.rated || hide.some(a => p.allergens.includes(a) || p.traces.includes(a)))) return false;
      if (diets.length && (!p.rated || !diets.every(d => p.diets.includes(d)))) return false;
      if (suits && (!p.rated || check(p, suits).level !== "none")) return false;
      return true;
    })
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : (b.score ?? -1) - (a.score ?? -1));
}
