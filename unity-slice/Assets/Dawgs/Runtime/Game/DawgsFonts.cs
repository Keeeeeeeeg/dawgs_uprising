// Dawgs Uprising -> Unity: the UI's fonts (Bahnschrift, Consolas and Segoe UI Symbol from the system), made once and
// kept across scene loads: a font made at runtime would otherwise be unloaded with the scene while the next screen's
// text still points at it.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.TextCore.Text;
using UnityEngine.UIElements;

public static class DawgsFonts
{
    static bool made;
    static FontDefinition display, mono;
    static FontAsset bahnAsset; static bool hadBahn;

    static FontAsset Sys(string fam, string st)
    {
        try { var f = FontAsset.CreateFontAsset(fam, st, 90); if (f) { f.hideFlags = HideFlags.DontUnloadUnusedAsset; if (f.material) f.material.hideFlags = HideFlags.DontUnloadUnusedAsset; } return f; }
        catch { return null; }
    }

    static void Make()
    {
        if (made && (bahnAsset == null ? !hadBahn : bahnAsset.material != null)) return;   // still alive (leaving Play mode destroys them)
        made = true;
        var legacy = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
        var bahn = Sys("Bahnschrift", "Regular"); var cons = Sys("Consolas", "Regular");
        bahnAsset = bahn; hadBahn = bahn != null;
        var sym = Sys("Segoe UI Symbol", "Regular");   // glyphs the game's fonts lack (⇧, ▾, ‹ ›)
        if (sym != null)
        {
            if (bahn != null) bahn.fallbackFontAssetTable = new List<FontAsset> { sym };
            if (cons != null) cons.fallbackFontAssetTable = new List<FontAsset> { sym };
        }
        display = bahn ? FontDefinition.FromSDFFont(bahn) : FontDefinition.FromFont(legacy);
        mono = cons ? FontDefinition.FromSDFFont(cons) : display;
    }

    public static FontDefinition Display { get { Make(); return display; } }
    public static FontDefinition Mono { get { Make(); return mono; } }
}
