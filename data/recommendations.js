/*
 * recommendations.js — the operator-editable recommendation table (phase-1 mock).
 *
 * Contract [design-inputs HC6]: a static, pre-seeded skin-type -> product mapping,
 * editable by a non-engineer with no redeploy, and the source row is shown with every
 * recommendation. In phase 1 that "table" is this file (a later phase moves the same
 * rows to an operator-editable data store). Editing a row here — or adding one — changes
 * the recommendation with no code change. Each rule has a stable id so a recommendation
 * can cite exactly the row it came from (traceability).
 *
 * Determinism [HC6]: identical answers always resolve to the same rule id, so the same
 * recommendation. Nothing here reads the clock, randomness, or any per-session state.
 *
 * Dual-mode: this file is consumed BOTH from the browser (window.DERMA, via a classic
 * <script> in index.html) and from Node (the { DERMA } export, so the resolver can be
 * tested headless). The exports at the bottom are typeof-guarded so neither environment
 * trips over the other's global.
 */
var DERMA = {
  brand: { name: "Meridian", tagline: "Skincare, by the doctor who prescribes it." },

  // The catalogue — the doctor's own line (seeded demo products).
  products: {
    "cln-gel":   { name: "Clarifying Gel Cleanser",     step: "Cleanse", note: "A low-foam gel that clears oil and sweat without stripping." },
    "cln-cream": { name: "Cream-to-Milk Cleanser",       step: "Cleanse", note: "A softening cleanser for skin that feels tight after washing." },
    "ton-bha":   { name: "2% BHA Clarifying Toner",       step: "Treat",   note: "Salicylic acid to keep pores clear; a few nights a week." },
    "ser-niac":  { name: "10% Niacinamide Serum",         step: "Treat",   note: "Balances oil and calms the look of breakouts." },
    "ser-ha":    { name: "Hyaluronic Hydrating Serum",    step: "Treat",   note: "Draws water into the skin for lasting hydration." },
    "ser-vitc":  { name: "15% Vitamin C Serum",           step: "Treat",   note: "Brightens dullness and evens tone over weeks." },
    "ser-reta":  { name: "Retinal Renewal Serum",         step: "Treat",   note: "A gentle retinaldehyde for fine lines; nights only." },
    "ser-cica":  { name: "Centella Soothing Serum",       step: "Treat",   note: "Calms visible redness and reactivity." },
    "moi-light": { name: "Oil-Free Gel Moisturiser",      step: "Hydrate", note: "A weightless finish for oily and combination skin." },
    "moi-cera":  { name: "Ceramide Barrier Cream",        step: "Hydrate", note: "Rebuilds a compromised moisture barrier." },
    "spf-fluid": { name: "Mineral SPF 50 Fluid",          step: "Protect", note: "Daily mineral sunscreen; the last step every morning." },
  },

  // The quiz — questions and options, editable here (add/remove options, no code change).
  quiz: [
    { id: "skinType", prompt: "How does your skin usually feel?",
      help: "By mid-afternoon, without touching it up.",
      options: [
        { value: "dry",         label: "Tight or flaky",            hint: "Dry" },
        { value: "oily",        label: "Shiny, especially the T-zone", hint: "Oily" },
        { value: "combination", label: "Oily in places, dry in others", hint: "Combination" },
        { value: "sensitive",   label: "Easily red or stinging",     hint: "Sensitive" },
        { value: "normal",      label: "Comfortable and even",       hint: "Balanced" },
      ] },
    { id: "concern", prompt: "What would you most like to change?",
      help: "Pick the one that bothers you most.",
      options: [
        { value: "breakouts", label: "Breakouts & clogged pores", hint: "Blemishes" },
        { value: "aging",     label: "Fine lines & firmness",     hint: "Ageing" },
        { value: "dullness",  label: "Dark spots & dullness",     hint: "Tone" },
        { value: "redness",   label: "Redness & reactivity",      hint: "Calm" },
        { value: "dryness",   label: "Dehydration & rough texture", hint: "Hydration" },
      ] },
  ],

  /*
   * The rules — one row per (skinType × concern). This IS the mapping. `hero` is the
   * headline product; `also` are the supporting steps; `why` is the stated reason the
   * customer and the doctor both read. Change a `hero` or a `why` and the recommendation
   * changes, no redeploy. Every morning routine ends in SPF (spf-fluid) by rule, added
   * at resolve time so it need not be repeated in every row.
   */
  rules: [
    { id: "R-dry-breakouts",   skinType: "dry",         concern: "breakouts", hero: "ser-niac",  also: ["cln-cream","moi-cera"], why: "Dry, breakout-prone skin needs oil balance without stripping — niacinamide over a cream cleanser and a barrier cream." },
    { id: "R-dry-aging",       skinType: "dry",         concern: "aging",     hero: "ser-reta",  also: ["cln-cream","moi-cera"], why: "Retinal for fine lines, buffered by a rich barrier cream so dry skin tolerates it." },
    { id: "R-dry-dullness",    skinType: "dry",         concern: "dullness",  hero: "ser-vitc",  also: ["cln-cream","moi-cera"], why: "Vitamin C brightens; the cream cleanser and barrier cream keep dry skin comfortable." },
    { id: "R-dry-redness",     skinType: "dry",         concern: "redness",   hero: "ser-cica",  also: ["cln-cream","moi-cera"], why: "Centella calms redness; nothing here disrupts an already-dry, reactive barrier." },
    { id: "R-dry-dryness",     skinType: "dry",         concern: "dryness",   hero: "ser-ha",    also: ["cln-cream","moi-cera"], why: "Hyaluronic acid under a ceramide cream is the core hydration pairing for dry skin." },

    { id: "R-oily-breakouts",  skinType: "oily",        concern: "breakouts", hero: "ton-bha",   also: ["cln-gel","moi-light"],  why: "Salicylic acid clears pores; a gel cleanser and oil-free gel keep oily skin light." },
    { id: "R-oily-aging",      skinType: "oily",        concern: "aging",     hero: "ser-reta",  also: ["cln-gel","moi-light"],  why: "Retinal for fine lines with an oil-free finish oily skin won't feel weighed down by." },
    { id: "R-oily-dullness",   skinType: "oily",        concern: "dullness",  hero: "ser-vitc",  also: ["cln-gel","moi-light"],  why: "Vitamin C evens tone; the gel routine suits oily skin." },
    { id: "R-oily-redness",    skinType: "oily",        concern: "redness",   hero: "ser-cica",  also: ["cln-gel","moi-light"],  why: "Centella calms reactivity while keeping the routine oil-free." },
    { id: "R-oily-dryness",    skinType: "oily",        concern: "dryness",   hero: "ser-ha",    also: ["cln-gel","moi-light"],  why: "Even oily skin dehydrates — hyaluronic hydration without heavy oils." },

    { id: "R-combination-breakouts", skinType: "combination", concern: "breakouts", hero: "ser-niac",  also: ["cln-gel","moi-light"],  why: "Niacinamide balances the oily zones without over-drying the dry ones." },
    { id: "R-combination-aging",     skinType: "combination", concern: "aging",     hero: "ser-reta",  also: ["cln-gel","moi-cera"],   why: "Retinal for fine lines; a barrier cream where it's dry, kept light elsewhere." },
    { id: "R-combination-dullness",  skinType: "combination", concern: "dullness",  hero: "ser-vitc",  also: ["cln-gel","moi-light"],  why: "Vitamin C for tone across a mixed complexion." },
    { id: "R-combination-redness",   skinType: "combination", concern: "redness",   hero: "ser-cica",  also: ["cln-gel","moi-cera"],   why: "Centella calms flare-prone areas without unbalancing the rest." },
    { id: "R-combination-dryness",   skinType: "combination", concern: "dryness",   hero: "ser-ha",    also: ["cln-gel","moi-cera"],   why: "Hyaluronic hydration with a richer cream only where skin is dry." },

    { id: "R-sensitive-breakouts", skinType: "sensitive", concern: "breakouts", hero: "ser-niac",  also: ["cln-cream","moi-cera"], why: "Niacinamide is the gentlest route to clearer skin for reactive complexions — no acids to start." },
    { id: "R-sensitive-aging",     skinType: "sensitive", concern: "aging",     hero: "ser-cica",  also: ["cln-cream","moi-cera"], why: "Calm the barrier first; introduce actives slowly once sensitive skin is settled." },
    { id: "R-sensitive-dullness",  skinType: "sensitive", concern: "dullness",  hero: "ser-vitc",  also: ["cln-cream","moi-cera"], why: "A buffered vitamin C for tone, over a calming, barrier-supporting base." },
    { id: "R-sensitive-redness",   skinType: "sensitive", concern: "redness",   hero: "ser-cica",  also: ["cln-cream","moi-cera"], why: "Centella and a ceramide cream are the core routine for visible redness." },
    { id: "R-sensitive-dryness",   skinType: "sensitive", concern: "dryness",   hero: "ser-ha",    also: ["cln-cream","moi-cera"], why: "Hydration and barrier repair, nothing that could sting sensitive skin." },

    { id: "R-normal-breakouts", skinType: "normal", concern: "breakouts", hero: "ton-bha",   also: ["cln-gel","moi-light"],  why: "An occasional BHA keeps balanced skin clear without over-treating." },
    { id: "R-normal-aging",     skinType: "normal", concern: "aging",     hero: "ser-reta",  also: ["cln-gel","moi-cera"],   why: "Retinal is the highest-evidence step for fine lines on skin that tolerates it well." },
    { id: "R-normal-dullness",  skinType: "normal", concern: "dullness",  hero: "ser-vitc",  also: ["cln-gel","moi-light"],  why: "Vitamin C for everyday radiance." },
    { id: "R-normal-redness",   skinType: "normal", concern: "redness",   hero: "ser-cica",  also: ["cln-gel","moi-cera"],   why: "Centella settles the occasional flush." },
    { id: "R-normal-dryness",   skinType: "normal", concern: "dryness",   hero: "ser-ha",    also: ["cln-gel","moi-cera"],   why: "A hydration boost for when balanced skin turns dry." },
  ],

  // Added to every morning routine by rule (so it isn't repeated in each row above).
  alwaysProtect: "spf-fluid",
};

if (typeof module !== "undefined" && module.exports) module.exports = { DERMA };
if (typeof window !== "undefined") window.DERMA = DERMA;
