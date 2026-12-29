// gacha.js: handles the coin-spend gacha pull. Verifies the caller via requireAuth,
// picks a weighted-random item, and updates the player's coins and inventory in Supabase.

import express from 'express';

// Drop rates by rarity tier, in percent.
const RARITY_WEIGHTS = { Common: 65, Rare: 25, Epic: 7, Legendary: 3 };

// Selects an item in two stages: rolls a rarity tier, then picks evenly among that
// tier's items, so adding an item never changes the odds of its rarity. Tiers with
// no items are skipped, and the rest keep their relative odds. Exported at module
// level so that unit tests can exercise it directly without a real Supabase call.
export function selectWeightedRandomItem(items) {
  // 1. Keep Only Tiers That Have Items
  const tiers = Object.entries(RARITY_WEIGHTS)
    .filter(([rarity]) => items.some((item) => item.rarity === rarity));
  if (tiers.length === 0) return undefined;

  // 2. Roll a Rarity Tier
  const totalWeight = tiers.reduce((sum, [, weight]) => sum + weight, 0);
  const roll = Math.random() * totalWeight;
  let cumulativeWeight = 0;
  const [selectedRarity] = tiers.find(([, weight]) => {
    cumulativeWeight += weight;
    return roll < cumulativeWeight;
  });

  // 3. Pick Evenly Within the Tier
  const pool = items.filter((item) => item.rarity === selectedRarity);
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function (supabase, requireAuth) {
  const router = express.Router();

  // --- Gacha Configuration ---
  const GACHA_COST = 10;

  // --- Gacha Pull Route ---
  router.post('/pull', requireAuth, async (req, res) => {
    const userId = req.userId;

    try {
      // 1. Fetch Player Data
      const { data: player, error: playerError } = await supabase
        .from('profiles')
        .select('coins')
        .eq('id', userId)
        .single();

      if (playerError || !player) {
        console.error("Fetch Player Error:", playerError?.message);
        return res.status(404).json({ error: "Player not found" });
      }

      // 2. Check Currency
      if (player.coins < GACHA_COST) {
        return res.status(400).json({ error: "Not enough coins!" });
      }

      // 3. Select a Weighted Random Item
      const { data: items, error: itemsError } = await supabase
        .from('items')
        .select('id, name, rarity, type');

      if (itemsError || !items || items.length === 0) {
        console.error("Fetch Items Error:", JSON.stringify(itemsError, null, 2));
        return res.status(500).json({ error: "Failed to load items" });
      }

      const selectedItem = selectWeightedRandomItem(items);

      const newBalance = player.coins - GACHA_COST;

      // 4. Deduct the Gacha Cost
      const { error: deductError } = await supabase
        .from('profiles')
        .update({ coins: newBalance })
        .eq('id', userId);

      if (deductError) {
        console.error("Deduct Coins Database Error:", deductError.message);
        return res.status(500).json({ error: "Failed to process coin deduction" });
      }

      // 5. Add the Item to Inventory
      const { error: insertError } = await supabase
        .from('inventory')
        .insert([{
          user_id: userId,
          item_id: selectedItem.id
        }]);

      if (insertError) {
        console.error("Inventory Insertion Database Error:", insertError.message);
        return res.status(500).json({ error: 'Failed to secure item in inventory' });
      }

      // 6. Send Result back to Unity
      return res.json({
        message: `You found a ${selectedItem.name}!`,
        item: { id: selectedItem.id, name: selectedItem.name, rarity: selectedItem.rarity, type: selectedItem.type },
        newBalance: newBalance
      });

    } catch (err) {
      console.error("System Route Exception Caught:", err);
      return res.status(500).json({ error: "Server Error" });
    }
  });

  return router;
}