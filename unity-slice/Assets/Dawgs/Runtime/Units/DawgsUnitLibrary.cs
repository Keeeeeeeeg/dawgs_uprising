// Dawgs Uprising -> Unity: every unit model imported from the web game (Dawgs > Import Web Units writes
// Assets/Dawgs/Resources/DawgsUnits.asset), and the armies' colours and flags the models are painted with.
//   Prefab(type, faction, seed)  the model a new unit of that type wears (riflemen pick one of several kits)
//   TeamColor(faction)           the web game's FACTIONS[f].color: the army paint on the models (rings and the HUD use css)
//   Flag(faction)                the army's flag (the Colour Party's banner, the zeppelin's markings)
using System;
using System.Collections.Generic;
using UnityEngine;

public class DawgsUnitLibrary : ScriptableObject
{
    [Serializable] public class Entry
    {
        public string type;
        public List<GameObject> variants = new List<GameObject>();
        public List<GameObject> locals = new List<GameObject>();   // the Locals' own kits (and their pickup), if an army is ever Locals
    }
    [Serializable] public class FactionLook { public string flag; public int div = 1; public Color color = Color.white; public Texture2D flagTex; }

    public List<Entry> units = new List<Entry>();
    public List<FactionLook> factions = new List<FactionLook>();   // the menu's order: [0] Free Militia, then the AI pool
    public List<GameObject> kits = new List<GameObject>();         // every marine kit, for reference

    Dictionary<string, Entry> byType;
    static DawgsUnitLibrary inst;
    public static DawgsUnitLibrary Get()
    {
        if (!inst) inst = Resources.Load<DawgsUnitLibrary>("DawgsUnits");
        return inst;
    }

    public GameObject Prefab(string type, int faction, int seed, bool locals = false)
    {
        if (byType == null) { byType = new Dictionary<string, Entry>(); foreach (var e in units) byType[e.type] = e; }
        if (!byType.TryGetValue(type, out var en)) return null;
        var list = locals && en.locals.Count > 0 ? en.locals : en.variants;
        if (list.Count == 0) return null;
        return list[Mathf.Abs(seed) % list.Count];
    }

    public Color TeamColor(int faction) => factions.Count == 0 ? new Color(0.31f, 0.6f, 0.17f) : factions[Mathf.Clamp(faction, 0, factions.Count - 1)].color;
    public Texture2D Flag(int faction) => factions.Count == 0 ? null : factions[Mathf.Clamp(faction, 0, factions.Count - 1)].flagTex;
}
