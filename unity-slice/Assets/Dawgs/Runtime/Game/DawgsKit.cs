// Dawgs Uprising -> Unity: small models from the web game that Unity builds at run time (Resources/DawgsSiloKit.json, exported
// by tools/unity_export/probe_silo_crane.js and already turned to Unity's axes): the HQ's Nuke Silo (the wall kit's silo body,
// its lamps and team-coloured trim), the tactical nuke (Keegan's Blender ICBM, about 5.3 m, built along +Y) and the harbour
// freighter (the Blender cargo ship, about 12 m, bow along +X). Plus a few plain materials for the boxes cranes are made of.
using System;
using System.Collections.Generic;
using UnityEngine;

public static class DawgsKit
{
    [Serializable] class G { public float[] pos, col; }
    [Serializable] class Kit { public G silo_body, silo_lamp, silo_team, icbm, ship; }
    static Kit kit; static bool tried;
    static readonly Dictionary<string, Mesh> meshes = new Dictionary<string, Mesh>();
    static readonly Dictionary<Color, Material> flat = new Dictionary<Color, Material>();
    static Material vc, glowMat; static Mesh box, quad; static Texture2D glowTex;

    static Shader Lit => Shader.Find("Dawgs/Lit") ?? Shader.Find("Universal Render Pipeline/Lit");

    /// a mesh from the kit: silo_body, silo_lamp, silo_team, icbm or ship (null when the kit is missing)
    public static Mesh Get(string name)
    {
        if (meshes.TryGetValue(name, out var m)) return m;
        if (!tried) { tried = true; var ta = Resources.Load<TextAsset>("DawgsSiloKit"); if (ta) kit = JsonUtility.FromJson<Kit>(ta.text); }
        if (kit == null) return null;
        G g = name == "silo_body" ? kit.silo_body : name == "silo_lamp" ? kit.silo_lamp : name == "silo_team" ? kit.silo_team : name == "icbm" ? kit.icbm : name == "ship" ? kit.ship : null;
        if (g == null || g.pos == null) return null;
        int n = g.pos.Length / 3; var v = new Vector3[n]; var c = new Color[n]; var t = new int[n];
        for (int i = 0; i < n; i++) { v[i] = new Vector3(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); c[i] = new Color(g.col[i * 3], g.col[i * 3 + 1], g.col[i * 3 + 2], 1f); t[i] = i; }
        m = new Mesh { name = "Kit " + name }; m.vertices = v; m.colors = c; m.triangles = t; m.RecalculateNormals(); m.RecalculateBounds();
        return meshes[name] = m;
    }

    /// the vertex-coloured lit material every kit mesh uses
    public static Material VertexLit()
    {
        if (vc) return vc;
        vc = new Material(Lit) { name = "Kit vertex colour", enableInstancing = true };
        if (vc.HasProperty("_VertexColor")) vc.SetFloat("_VertexColor", 1f);
        vc.SetColor("_BaseColor", Color.white); if (vc.HasProperty("_Smoothness")) vc.SetFloat("_Smoothness", 0.25f);
        return vc;
    }

    /// a plain lit colour (crane steel, containers, the silo's doors)
    public static Material Flat(Color c)
    {
        if (flat.TryGetValue(c, out var m)) return m;
        m = new Material(Lit) { name = "Kit flat " + ColorUtility.ToHtmlStringRGB(c), enableInstancing = true };
        if (m.HasProperty("_VertexColor")) m.SetFloat("_VertexColor", 0f);
        m.SetColor("_BaseColor", c); if (m.HasProperty("_Smoothness")) m.SetFloat("_Smoothness", 0.2f);
        return flat[c] = m;
    }

    /// an additive glow (motor flares, warning lamps)
    public static Material Glow()
    {
        if (glowMat) return glowMat;
        var sh = Shader.Find("Universal Render Pipeline/Particles/Unlit") ?? Shader.Find("Sprites/Default");
        glowMat = new Material(sh) { name = "Kit glow" };
        if (glowMat.HasProperty("_Surface")) { glowMat.SetFloat("_Surface", 1f); glowMat.SetFloat("_Blend", 2f); }   // transparent, additive
        glowMat.SetColor("_BaseColor", new Color(1f, 0.8f, 0.5f, 1f));
        if (glowMat.HasProperty("_BaseMap")) glowMat.SetTexture("_BaseMap", GlowTex()); glowMat.mainTexture = GlowTex();
        glowMat.EnableKeyword("_SURFACE_TYPE_TRANSPARENT"); glowMat.EnableKeyword("_BLENDMODE_ADD");
        glowMat.SetInt("_SrcBlend", (int)UnityEngine.Rendering.BlendMode.SrcAlpha); glowMat.SetInt("_DstBlend", (int)UnityEngine.Rendering.BlendMode.One);
        glowMat.SetInt("_ZWrite", 0); glowMat.renderQueue = 3100;
        return glowMat;
    }

    /// a soft round glow: white in the middle, warm, fading out to nothing
    static Texture2D GlowTex()
    {
        if (glowTex) return glowTex;
        int n = 64; glowTex = new Texture2D(n, n, TextureFormat.RGBA32, false) { name = "Kit glow", wrapMode = TextureWrapMode.Clamp };
        for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
        {
            float d = Mathf.Clamp01(new Vector2(x - n / 2f + 0.5f, y - n / 2f + 0.5f).magnitude / (n / 2f));
            float a = Mathf.Pow(1f - d, 2.2f); Color c = Color.Lerp(new Color(1f, 0.6f, 0.25f), Color.white, Mathf.Clamp01(1f - d * 2.2f));
            glowTex.SetPixel(x, y, new Color(c.r, c.g, c.b, a));
        }
        glowTex.Apply(); return glowTex;
    }
    /// a 1 m quad facing +Z (turn it to the camera for a sprite)
    public static Mesh Quad()
    {
        if (quad) return quad;
        quad = new Mesh { name = "Kit quad" };
        quad.vertices = new[] { new Vector3(-.5f, -.5f), new Vector3(.5f, -.5f), new Vector3(.5f, .5f), new Vector3(-.5f, .5f) };
        quad.uv = new[] { new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1) };
        quad.triangles = new[] { 0, 2, 1, 0, 3, 2 }; quad.RecalculateBounds(); return quad;
    }

    public static Mesh Box()
    {
        if (box) return box;
        var go = GameObject.CreatePrimitive(PrimitiveType.Cube); box = go.GetComponent<MeshFilter>().sharedMesh; UnityEngine.Object.Destroy(go);
        return box;
    }

    /// a child object showing a mesh
    public static Transform Part(Transform parent, string name, Mesh mesh, Material mat, Vector3 at, Vector3 scale, bool shadows = true)
    {
        var go = new GameObject(name); go.transform.SetParent(parent, false); go.transform.localPosition = at; go.transform.localScale = scale;
        go.AddComponent<MeshFilter>().sharedMesh = mesh;
        var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = mat;
        r.shadowCastingMode = shadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
        return go.transform;
    }
    /// a box (the web game's B(w, h, d)) centred at `at`
    public static Transform Block(Transform parent, string name, Color c, Vector3 at, Vector3 size) => Part(parent, name, Box(), Flat(c), at, size);
}
