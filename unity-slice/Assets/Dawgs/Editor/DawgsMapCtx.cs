// Dawgs Uprising -> Unity: where the builders read a map's exported files and write what they make from them.
// The Devtest slice reads Assets/Dawgs/Data and writes Assets/Dawgs/Generated (the defaults). A skirmish map exported
// from the web game (tools/unity_export in the repo) reads MapData/<id> next to Assets (kept out of git: it can be
// re-exported any time) and writes Assets/Dawgs/Generated/Maps/<id>, Textures/Maps/<id> and Scenes/Maps/<id>.unity.
// Files may sit gzipped (world.bytes.gz): Read() unpacks them.
using System.IO;
using System.IO.Compression;
using System.Text;
using UnityEngine;

public static class DawgsMapCtx
{
    public const string Root = "Assets/Dawgs";
    public static string MapId = "";                                   // "" = the Devtest slice
    public static string Data = Root + "/Data";                        // exported files (may be outside Assets)
    public static string Gen = Root + "/Generated";                    // generated assets
    public static string Baked = Root + "/Textures/Baked";             // the map's own textures (inside Assets)
    public static string Scene = Root + "/Scenes/DawgsTestTown.unity"; // the slice scene
    public static bool IsMap => MapId.Length > 0;

    public static void UseSlice()
    {
        MapId = ""; Data = Root + "/Data"; Gen = Root + "/Generated"; Baked = Root + "/Textures/Baked"; Scene = Root + "/Scenes/DawgsTestTown.unity";
    }
    public static void UseMap(string id)
    {
        MapId = id; Data = "MapData/" + id; Gen = Root + "/Generated/Maps/" + id; Baked = Root + "/Textures/Maps/" + id;
        Scene = Root + "/Scenes/Maps/" + id + ".unity";
    }

    public static string Abs(string p) => Path.Combine(Path.GetDirectoryName(Application.dataPath), p);
    public static bool Exists(string p) => File.Exists(Abs(p)) || File.Exists(Abs(p) + ".gz");
    public static byte[] Read(string p)
    {
        string a = Abs(p);
        if (File.Exists(a)) return File.ReadAllBytes(a);
        if (!File.Exists(a + ".gz")) throw new FileNotFoundException(p);
        using (var fs = File.OpenRead(a + ".gz")) using (var gz = new GZipStream(fs, CompressionMode.Decompress)) using (var ms = new MemoryStream())
        { gz.CopyTo(ms); return ms.ToArray(); }
    }
    public static string ReadText(string p) => Encoding.UTF8.GetString(Read(p));
}
