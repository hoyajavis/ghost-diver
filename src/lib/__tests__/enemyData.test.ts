import { describe, expect, it } from 'vitest';
import {
  ENEMY_TIERS,
  formatEnemyName,
  formatSectorName,
  getSectorBossIntercept,
} from '../enemyData';

describe('enemyData display formatters and boss intercepts', () => {
  it('preserves internal ENEMY_TIERS SCREAMING_SNAKE_CASE keys untouched', () => {
    expect(ENEMY_TIERS[1].name).toBe('SURFACE_WASTES');
    expect(ENEMY_TIERS[2].name).toBe('LOGIC_CORE');
    expect(ENEMY_TIERS[12].name).toBe('RATIONAL_ABYSS');
  });

  it('formats Tiers 1-12 and raw enum strings into clean Title Case with zero underscores', () => {
    const expected = [
      'Surface Wastes',
      'Logic Core',
      'Data Vaults',
      'The Archive',
      'Neural Network',
      'Quantum Core',
      'Synapse Relay',
      'Void Walker',
      'Chrono Wraith',
      'Omega Construct',
      'Proportion Matrix',
      'Rational Abyss',
      'Expression Nexus',
      'Probability Grid',
      'Geometry Vault',
      'Root Chamber',
      'Linear Conduit',
      'System Nexus',
      'Transform Grid',
      'Root Breach',
    ];

    expected.forEach((title, idx) => {
      const formatted = formatSectorName(idx + 1);
      expect(formatted).toBe(title);
      expect(formatted).not.toContain('_');
    });

    expect(formatSectorName('SURFACE_WASTES')).toBe('Surface Wastes');
    expect(formatSectorName('SURFACE_WASTES_APEX')).toBe('Surface Wastes');
    expect(formatSectorName('FRACTURED_BRIDGES_APEX')).toBe('Fractured Bridges');

    // Out-of-range graceful handling
    expect(formatSectorName(0)).toBe('Surface Wastes');
    expect(formatSectorName(-5)).toBe('Surface Wastes');
    expect(formatSectorName(99)).toBe('Root Breach');
    expect(formatSectorName(Number.NaN)).toBe('Surface Wastes');
    expect(formatSectorName('')).toBe('Surface Wastes');
  });

  it('formats patrol and Apex enemy names cleanly without underscores', () => {
    expect(formatEnemyName(1, 1, false)).toBe('Surface Wastes · Place Value');
    expect(formatEnemyName(2, 4, false)).toBe('Logic Core · Prime Composite');
    expect(formatEnemyName(3, 1, false)).toBe('Data Vaults · Multiplication 2x2');
    expect(formatEnemyName(10, 3, false)).toBe('Omega Construct · Area (Tri/Para)');
    expect(formatEnemyName(1, 4, true)).toBe('Surface Wastes Apex Sentinel');
    expect(formatEnemyName(12, 4, true)).toBe('Rational Abyss Apex Sentinel');
    expect(formatEnemyName(15, 4, true)).toBe('Geometry Vault Apex Sentinel');
    expect(formatEnemyName(17, 4, true)).toBe('Linear Conduit Apex Sentinel');
    expect(formatEnemyName(20, 4, true)).toBe('Root Breach Apex Sentinel');
    expect(formatEnemyName(1, 99, false)).toBe('Surface Wastes Sentinel');

    for (let tier = 1; tier <= 20; tier += 1) {
      for (const variantKey of Object.keys(ENEMY_TIERS[tier].variants)) {
        const name = formatEnemyName(tier, Number(variantKey), false);
        expect(name).not.toContain('_');
      }
      expect(formatEnemyName(tier, 1, true)).not.toContain('_');
    }
  });

  it('ignores prototype keys and non-finite variants in formatEnemyName without throwing or leaking', () => {
    expect(formatEnemyName(2, 'toString' as unknown as number, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, 'constructor' as unknown as number, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, '__proto__' as unknown as number, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, 'valueOf' as unknown as number, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, Number.NaN, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, Number.POSITIVE_INFINITY, false)).toBe('Logic Core Sentinel');
    expect(formatEnemyName(2, Number.NEGATIVE_INFINITY, false)).toBe('Logic Core Sentinel');
  });

  it('provides concise 1-2 line Grade 6-8 Boss Intercepts across Sectors 1-20 with Architect Key Seal milestones', () => {
    const forbidden = [
      'dissociation',
      'synaptic pathways',
      'organic flora',
      'procedural',
      'conceptual',
      'digesting us',
      'nobody escapes',
      'trapped forever',
      'you will die',
      'SURFACE_WASTES',
      'RATIONAL_ABYSS',
    ];

    for (let tier = 1; tier <= 20; tier += 1) {
      const intercept = getSectorBossIntercept(tier);
      expect(intercept.length).toBeGreaterThan(20);
      expect(intercept.length).toBeLessThan(200);
      for (const term of forbidden) {
        expect(intercept.toLowerCase()).not.toContain(term.toLowerCase());
      }
    }

    expect(getSectorBossIntercept(1, 5)).toMatch(/first Architect Key Seal/i);
    expect(getSectorBossIntercept(3, 15)).toMatch(/second Architect Key Seal/i);
    expect(getSectorBossIntercept(6, 30)).toMatch(/third Architect Key Seal/i);
    expect(getSectorBossIntercept(12, 60)).toMatch(/fourth Architect Key Seal/i);
  });
});
