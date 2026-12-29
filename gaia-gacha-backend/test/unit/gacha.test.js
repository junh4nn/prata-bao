// gacha.test.js: unit tests for gacha.js's exported selectWeightedRandomItem
// function, run in isolation from Express and Supabase.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { selectWeightedRandomItem } from '../../routes/gacha.js';

const ONE_ITEM_PER_RARITY = [
  { id: 1, rarity: 'Common' },
  { id: 2, rarity: 'Rare' },
  { id: 3, rarity: 'Epic' },
  { id: 4, rarity: 'Legendary' }
];

describe('selectWeightedRandomItem', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns undefined for an empty pool', () => {
    expect(selectWeightedRandomItem([])).toBeUndefined();
  });

  it('returns the only item when the pool has a single item', () => {
    const items = [{ id: 1, rarity: 'Common' }];
    expect(selectWeightedRandomItem(items)).toEqual(items[0]);
  });

  // Math.random() is scaled to a roll out of 100, so 0.65 is a roll of 65: the first
  // value past Common's 65% share.
  it.each([
    [0, 'Common'],
    [0.6499, 'Common'],
    [0.65, 'Rare'],
    [0.8999, 'Rare'],
    [0.9, 'Epic'],
    [0.9699, 'Epic'],
    [0.97, 'Legendary'],
    [0.9999, 'Legendary']
  ])('maps a random value of %d to %s', (randomValue, expectedRarity) => {
    vi.spyOn(Math, 'random').mockReturnValue(randomValue);
    expect(selectWeightedRandomItem(ONE_ITEM_PER_RARITY).rarity).toBe(expectedRarity);
  });

  it('skips rarities that have no items', () => {
    const items = ONE_ITEM_PER_RARITY.filter((item) => item.rarity !== 'Epic');

    // Sweeping the whole [0, 1) range confirms that every roll still finds an item.
    for (let randomValue = 0; randomValue < 1; randomValue += 0.01) {
      vi.spyOn(Math, 'random').mockReturnValue(randomValue);
      expect(items).toContain(selectWeightedRandomItem(items));
    }
  });

  it('selects higher-weighted rarities more often over many trials', () => {
    const counts = { Common: 0, Rare: 0, Epic: 0, Legendary: 0 };
    for (let i = 0; i < 1000; i++) {
      counts[selectWeightedRandomItem(ONE_ITEM_PER_RARITY).rarity]++;
    }

    expect(counts.Common).toBeGreaterThan(counts.Legendary);
  });

  it('picks evenly among items that share a rarity', () => {
    const items = [
      { id: 'first', rarity: 'Common' },
      { id: 'second', rarity: 'Common' }
    ];

    const counts = { first: 0, second: 0 };
    for (let i = 0; i < 10000; i++) {
      counts[selectWeightedRandomItem(items).id]++;
    }

    // An even split is 5000 each. The wide margin keeps random variation from
    // failing the test.
    expect(counts.first).toBeGreaterThan(4500);
    expect(counts.second).toBeGreaterThan(4500);
  });
});
