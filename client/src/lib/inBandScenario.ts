/**
 * Overflow scenarios that should issue remediations for AppSec offenders.
 * Custom names such as shockwave/appsec-vpatch-trigger are not included:
 * they already match the in-band `appsec` pattern below.
 */
export const REMEDIATING_APPSEC_SCENARIO =
  /(^|\/)appsec-(native|vpatch|bot-challenge-too-many-(requests|submissions))$/i;

const IN_BAND_APPSEC_RULE = /(^|\/)(vpatch-|appsec|crs-|generic-)/i;
const IN_BAND_RULE_MESSAGE = /^anomaly score block\b/i;
const NATIVE_RULE = /^native_rule:/i;
const NAMESPACED_SCENARIO = /^[^/\s]+\/[^/\s]+/;

/**
 * Whether this statistics label is an AppSec / WAF in-band rule rather than a
 * scenario that should itself raise a decision.
 *
 * CrowdSec titles kind=waf alerts after the first matched rule. That is often
 * a CRS initialization message such as "Enabling body inspection", or a
 * generic virtual-patch / CRS / generic-* rule name, none of which go through
 * profiles. Repeat offenders are banned by a separate overflow scenario.
 */
export const isInBandScenario = (label: string): boolean => {
  const name = label.trim();
  if (!name || name.toLowerCase() === 'unknown') return false;
  if (REMEDIATING_APPSEC_SCENARIO.test(name)) return false;
  if (IN_BAND_APPSEC_RULE.test(name) || IN_BAND_RULE_MESSAGE.test(name) || NATIVE_RULE.test(name)) {
    return true;
  }
  // Rule-message titles have no author/name scenario id.
  return !NAMESPACED_SCENARIO.test(name);
};
