// Dawgs Uprising -> Unity: the real ground plants (Poly Haven scans, CC0, simplified) that replace the web maps' flat
// plant cards. Lives at Resources/DawgsPlantSet so DawgsPropInstancer finds it on every map without scene edits; made
// and refreshed by DawgsPlantPreview.Install (menu Dawgs/Install Real Plants).
using System;
using UnityEngine;

[CreateAssetMenu(menuName = "Dawgs/Plant Set")]
public class DawgsPlantSet : ScriptableObject
{
    [Serializable]
    public class Plant
    {
        public string id;
        public Mesh[] meshes;
        [Tooltip("cheaper versions of meshes (same order), drawn beyond lodDistance")] public Mesh[] far;
        public Material material;
        [Tooltip("size multiplier: the scans are true-size and tiny from an RTS camera")] public float scale = 1f;
        [Tooltip("plants scattered for each old card")] public int per = 1;
        [Tooltip("scatter radius around the card (m)")] public float spread = 0.5f;
        [Tooltip("how often this plant is picked for a card, relative to the others")] public float weight = 1f;
        [Tooltip("not drawn beyond this distance (0: the set's draw distance); thin plants vanish early anyway")] public float maxDistance = 0f;
    }

    public Plant[] plants = new Plant[0];
    [Tooltip("plants further than this from the camera are not drawn")] public float drawDistance = 260f;
    [Tooltip("beyond this, every other variant is skipped (half the plants)")] public float thinDistance = 170f;
    [Tooltip("beyond this, the far (cheaper) meshes are drawn")] public float lodDistance = 45f;
    [Tooltip("plants cast shadows only within this distance")] public float shadowDistance = 70f;

    public static DawgsPlantSet Load() => Resources.Load<DawgsPlantSet>("DawgsPlantSet");

    /// the web game's ground plant cards: tiny crossed quads (a few dozen vertices, under 2.5 m tall) in a cut-out,
    /// two-sided Dawgs/Lit material. Tree canopies are cut-out cards too, but real meshes, so they don't match.
    public static bool IsCard(Mesh[] meshes, Material[] materials)
    {
        if (meshes == null || materials == null || meshes.Length == 0) return false;
        foreach (var me in meshes) if (!me || me.vertexCount > 32 || me.bounds.size.y > 2.5f) return false;
        foreach (var m in materials)
            if (m && m.shader && m.shader.name == "Dawgs/Lit" && m.HasProperty("_Cutoff") && m.GetFloat("_Cutoff") > 0.001f
                && m.HasProperty("_Cull") && m.GetFloat("_Cull") < 0.5f) return true;
        return false;
    }
}
