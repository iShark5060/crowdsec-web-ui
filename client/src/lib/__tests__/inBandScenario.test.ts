import { describe, expect, test } from 'vitest';

import { isInBandScenario } from '../inBandScenario';

describe('isInBandScenario', () => {
  test('treats WAF rule-message titles and native CRS init rules as in-band', () => {
    expect(isInBandScenario('Enabling body inspection')).toBe(true);
    expect(isInBandScenario('Detect php execution in wordpress uploads directory')).toBe(true);
    expect(isInBandScenario('native_rule:901340')).toBe(true);
    expect(isInBandScenario('anomaly score block: lfi: 5, anomaly: 5')).toBe(true);
  });

  test('treats generic, CRS, and virtual-patch AppSec rule names as in-band', () => {
    expect(isInBandScenario('crowdsecurity/generic-wordpress-uploads-php')).toBe(true);
    expect(isInBandScenario('crowdsecurity/generic-wordpress-uploads-listing')).toBe(true);
    expect(isInBandScenario('crowdsecurity/vpatch-CVE-2025-29927')).toBe(true);
    expect(isInBandScenario('crowdsecurity/crs-942100')).toBe(true);
  });

  test('keeps overflow scenarios that should remediate as profile-gap candidates', () => {
    expect(isInBandScenario('crowdsecurity/appsec-native')).toBe(false);
    expect(isInBandScenario('crowdsecurity/appsec-vpatch')).toBe(false);
    expect(isInBandScenario('crowdsecurity/http-probing')).toBe(false);
    expect(isInBandScenario('crowdsecurity/http-generic-bf')).toBe(false);
    expect(isInBandScenario('LePresidente/http-generic-403-bf')).toBe(false);
    expect(isInBandScenario('crowdsecurity/ssh-bf')).toBe(false);
    expect(isInBandScenario('Unknown')).toBe(false);
    expect(isInBandScenario('')).toBe(false);
  });
});
