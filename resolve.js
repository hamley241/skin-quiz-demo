/*
 * resolve.js — the pure recommendation resolver (phase-1 quiz flow).
 *
 * resolveRoutine(answers, data) is the single source of truth for turning a quiz
 * answer set into a routine. It is PURE [design-inputs HC6]: no DOM, no clock, no
 * randomness, no I/O, no persistence — so the same answers always produce the same
 * result, and every recommendation traces back to one seed row.
 *
 * Consumed from BOTH the browser (window.resolveRoutine, wired into app/index.html)
 * and Node (module export, exercised headless by test/resolve.test.mjs) — the two
 * paths share this one implementation instead of duplicating the logic.
 *
 *   answers : { skinType, concern }        — the quiz's two axes.
 *   data    : the recommendations table    — window.DERMA / the recommendations.js export.
 *   returns : {
 *     ruleId,  // id of the exact row matched — surfaced in the UI as "How this was chosen"
 *     why,     // the stated reason, copied from that row
 *     hero,    // product id of the headline step (the one to start with)
 *     steps: [ { step, productId, name, note } ]   // ordered Cleanse → Treat → Hydrate → Protect
 *   }
 *   or null when no row matches — fail closed, never invent a recommendation [HC6].
 */

// The fixed routine sequence. Protect (the mineral SPF) is always the last step.
// This is also the ALLOW-LIST of valid step names: a product whose step is not a key
// here is malformed, and the resolver fails closed rather than trying to order it.
var STEP_RANK = { Cleanse: 1, Treat: 2, Hydrate: 3, Protect: 4 };

function isNonEmptyString(x) { return typeof x === "string" && x.length > 0; }
// An OWN, non-empty string field — so an inherited value (e.g. Object.prototype.name)
// can never masquerade as data, and a blank display/traceability field is rejected.
function ownStr(o, k) {
  return o != null && Object.prototype.hasOwnProperty.call(o, k) && isNonEmptyString(o[k]);
}

// A product is USABLE only if it is an OWN catalogue entry, a real object, with an own
// valid step name and the OWN, non-empty display fields the UI renders. Anything else →
// not a product, so the resolver fails closed rather than emit a partial/"undefined"/crashing
// routine. Every field is checked as an OWN property (no inherited value slips through).
function ownProduct(products, id) {
  if (!Object.prototype.hasOwnProperty.call(products, id)) return null;
  var p = products[id];
  if (!p || typeof p !== "object") return null;
  if (!ownStr(p, "step") || !Object.prototype.hasOwnProperty.call(STEP_RANK, p.step)) return null;
  if (!ownStr(p, "name") || !ownStr(p, "note")) return null;
  return p;
}

function resolveRoutine(answers, data) {
  // Container guards: everything downstream assumes these shapes. Truthy is not enough —
  // an operator could set rules to {} (crashes .filter) or products to null.
  if (!answers || typeof answers !== "object") return null;
  if (!data || typeof data !== "object") return null;
  if (!Array.isArray(data.rules) || !data.products || typeof data.products !== "object") return null;

  // Deterministic, UNAMBIGUOUS match: exactly one row whose axes equal the answers.
  // Zero → null (no invented rec). More than one → null: an operator edit (HC6, no
  // redeploy) duplicated the axes, so refuse rather than silently pick a row.
  var matches = data.rules.filter(function (r) {
    return r && r.skinType === answers.skinType && r.concern === answers.concern;
  });
  if (matches.length !== 1) return null;
  var rule = matches[0];

  // Traceability (HC6): the id and reason must be OWN, non-empty strings (no inherited
  // value, no blank "" / "undefined" in the UI).
  if (!ownStr(rule, "id") || !ownStr(rule, "why")) return null;
  // The displayed id must be UNIQUE across the table, or it no longer identifies one row.
  // (H1 guards the fixture; this guards later operator edits that duplicate an id.)
  var sameId = 0;
  for (var j = 0; j < data.rules.length; j++) if (data.rules[j] && data.rules[j].id === rule.id) sameId++;
  if (sameId !== 1) return null;
  // `also`, if present at all, must be an array — a malformed value must not silently
  // degrade to an empty supporting list.
  if (rule.also !== undefined && !Array.isArray(rule.also)) return null;

  // SPF is MANDATORY and must itself be a valid own product whose step is Protect —
  // otherwise the "always ends in sunscreen" guarantee silently breaks.
  var spfId = data.alwaysProtect;
  if (spfId == null) return null;
  var spf = ownProduct(data.products, spfId);
  if (!spf || spf.step !== "Protect") return null;

  // Assemble ids: hero, then supporting, then the mandatory SPF (once).
  var also = Array.isArray(rule.also) ? rule.also : [];
  var ids = [rule.hero].concat(also);
  if (ids.indexOf(spfId) === -1) ids.push(spfId);

  // Every referenced product must be usable — fail closed on any that is not.
  for (var i = 0; i < ids.length; i++) {
    if (!ownProduct(data.products, ids[i])) return null;
  }

  // Dedup (Set: prototype-key-safe), then order by routine step. Stable sort keeps the
  // hero first among same-rank Treat products.
  var seen = new Set();
  var steps = ids
    .filter(function (id) { if (seen.has(id)) return false; seen.add(id); return true; })
    .sort(function (a, b) { return STEP_RANK[data.products[a].step] - STEP_RANK[data.products[b].step]; })
    .map(function (id) {
      var p = data.products[id];
      return { step: p.step, productId: id, name: p.name, note: p.note };
    });

  // SPF is the last step (Protect is the top rank, but assert it rather than trust it).
  if (steps.length === 0 || steps[steps.length - 1].productId !== spfId) return null;

  return { ruleId: rule.id, why: rule.why, hero: rule.hero, steps: steps };
}

// Dual-mode: importable in Node (headless gate) and usable in the browser (index.html).
// Both guards are typeof checks so neither environment throws on the other's global.
if (typeof module !== "undefined" && module.exports) module.exports = { resolveRoutine };
if (typeof window !== "undefined") window.resolveRoutine = resolveRoutine;
