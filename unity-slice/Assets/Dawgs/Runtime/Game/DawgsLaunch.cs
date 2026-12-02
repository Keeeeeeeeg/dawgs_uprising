// Dawgs Uprising -> Unity: what the main menu hands the battle (map, how many AI armies, which armies).
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

public static class DawgsLaunch
{
    public const string MenuScene = "DawgsMainMenu";
    public static string mapId = "";
    public static int aiCount = -1;                 // -1: the scene's default (one AI army)
    public static List<int> aiFactions;             // each AI army's faction (index into the map data's factions), null = in order

    /// the menu is in the build (a scene opened straight from the editor still plays without it)
    public static bool HasMenu => SceneUtility.GetBuildIndexByScenePath("Assets/Dawgs/Scenes/" + MenuScene + ".unity") >= 0;

    public static void ToMenu() { Time.timeScale = 1f; SceneManager.LoadScene(MenuScene); }
}
