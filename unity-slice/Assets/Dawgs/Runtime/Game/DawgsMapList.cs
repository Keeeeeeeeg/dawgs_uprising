// Dawgs Uprising -> Unity: the maps the main menu offers, and the armies it lets you pick (Data/DawgsMaps.asset,
// written by Dawgs > Build Skirmish Maps).
using System;
using System.Collections.Generic;
using UnityEngine;

[CreateAssetMenu(menuName = "Dawgs/Map List")]
public class DawgsMapList : ScriptableObject
{
    [Serializable] public class Map
    {
        public string id, name, scene, blurb;
        public int maxPlayers = 2, zones;
        public float width, height;
        public Texture2D preview;
    }
    [Serializable] public class Faction { public string name, shortName, css; }

    public List<Map> maps = new List<Map>();
    public List<Faction> factions = new List<Faction>();   // [0] = you, then the AI armies the web game picks from
    public string devtestScene = "DawgsSkirmish";
}
