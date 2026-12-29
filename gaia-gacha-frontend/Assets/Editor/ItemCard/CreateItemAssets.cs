// CreateItemAssets.cs: builds/updates the ItemDefinition, ItemRegistry, and TypeVisuals
// ScriptableObject assets from the hardcoded Items list below.

using UnityEditor;
using UnityEngine;
using System.Collections.Generic;

public static class CreateItemAssets
{
    struct ItemData
    {
        public int    id;
        public string displayName;
        public string scientificName;
        public string spritePath;
        public string abilityText;
    }

    static readonly ItemData[] Items = new[]
    {
        new ItemData { id = 1, displayName = "Red Mangrove",           scientificName = "Rhizophora mangle",    spritePath = "Assets/Sprites/item_red_mangrove.png",     abilityText = "WIP" },
        new ItemData { id = 2, displayName = "Staghorn Coral",         scientificName = "Acropora cervicornis", spritePath = "Assets/Sprites/item_staghorn_coral.png",    abilityText = "WIP" },
        new ItemData { id = 3, displayName = "Leatherback Sea Turtle", scientificName = "Dermochelys coriacea", spritePath = "Assets/Sprites/item_leatherback_sea_turtle.png",        abilityText = "WIP" },
        new ItemData { id = 4, displayName = "Percula Clownfish",      scientificName = "Amphiprion percula",   spritePath = "Assets/Sprites/item_percula_clownfish.png", abilityText = "WIP" },
        new ItemData { id = 5, displayName = "Tumbleweed",             scientificName = "Kali tragus",          spritePath = "Assets/Sprites/item_tumbleweed.png",        abilityText = "WIP" },
        new ItemData { id = 6, displayName = "Saguaro Cactus",         scientificName = "Carnegiea gigantea",   spritePath = "Assets/Sprites/item_saguaro_cactus.png",    abilityText = "WIP" },
        new ItemData { id = 7, displayName = "Bactrian Camel",         scientificName = "Camelus bactrianus",   spritePath = "Assets/Sprites/item_bactrian_camel.png",    abilityText = "WIP" },
        new ItemData { id = 8, displayName = "Arabian Oryx",           scientificName = "Oryx leucoryx",        spritePath = "Assets/Sprites/item_arabian_oryx.png",      abilityText = "WIP" },
    };

    [MenuItem("GaiaGacha/ItemCard/Create Item Assets", priority = 100)]
    static void Create()
    {
        EnsureFolder("Assets/ScriptableObjects");
        EnsureFolder("Assets/ScriptableObjects/Items");

        var existingById = new Dictionary<int, ItemDefinition>();
        foreach (var guid in AssetDatabase.FindAssets("t:ItemDefinition", new[] { "Assets/ScriptableObjects/Items" }))
        {
            var existing = AssetDatabase.LoadAssetAtPath<ItemDefinition>(AssetDatabase.GUIDToAssetPath(guid));
            if (existing != null) existingById[existing.id] = existing;
        }

        var definitions = new List<ItemDefinition>();

        foreach (var data in Items)
        {
            string desiredPath = $"Assets/ScriptableObjects/Items/{data.displayName}.asset";

            ItemDefinition def;
            if (existingById.TryGetValue(data.id, out def))
            {
                string currentPath = AssetDatabase.GetAssetPath(def);
                if (currentPath != desiredPath)
                    AssetDatabase.RenameAsset(currentPath, data.displayName);
            }
            else
            {
                def = CreateAssetAt<ItemDefinition>(desiredPath);
            }

            def.id             = data.id;
            def.scientificName = data.scientificName;
            def.itemSprite     = AssetDatabase.LoadAssetAtPath<Sprite>(data.spritePath);
            def.abilityText    = data.abilityText;

            EditorUtility.SetDirty(def);
            definitions.Add(def);
        }

        const string registryPath = "Assets/ScriptableObjects/ItemRegistry.asset";
        var registry = AssetDatabase.LoadAssetAtPath<ItemRegistry>(registryPath)
                    ?? CreateAssetAt<ItemRegistry>(registryPath);

        registry.items = definitions;
        EditorUtility.SetDirty(registry);

        const string typeVisualsPath = "Assets/ScriptableObjects/TypeVisuals.asset";
        var typeVisuals = AssetDatabase.LoadAssetAtPath<TypeVisuals>(typeVisualsPath)
                       ?? CreateAssetAt<TypeVisuals>(typeVisualsPath);

        typeVisuals.floraIcon = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/Sprites/icon_flora.png");
        typeVisuals.faunaIcon = AssetDatabase.LoadAssetAtPath<Sprite>("Assets/Sprites/icon_fauna.png");
        EditorUtility.SetDirty(typeVisuals);

        AssetDatabase.SaveAssets();
        AssetDatabase.Refresh();
        Debug.Log($"<color=green>[CreateItemAssets] {definitions.Count} items written to ItemRegistry.</color>");
    }

    static void EnsureFolder(string path)
    {
        if (!AssetDatabase.IsValidFolder(path))
        {
            int slash = path.LastIndexOf('/');
            AssetDatabase.CreateFolder(path.Substring(0, slash), path.Substring(slash + 1));
        }
    }

    static T CreateAssetAt<T>(string path) where T : ScriptableObject
    {
        var asset = ScriptableObject.CreateInstance<T>();
        AssetDatabase.CreateAsset(asset, path);
        return asset;
    }
}
