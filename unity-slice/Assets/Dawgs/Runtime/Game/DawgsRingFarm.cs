// Dawgs Uprising -> Unity: one of Keegan's Colony Ring Farms on a map (27.26 in the web game; placed by DawgsRingFarmBuilder).
// Follows its zone in the battle: the glow strips round the capture pad and on the gate door take the holder's colour (muted
// steel while nobody holds it); the south-west gate door stays down while nobody holds the farm, and otherwise drops only for the
// holder's troops (DawgsGame.Farm.gateOpen: the road is locked to everyone else in the walk grid); the crop drone hovers and drifts
// over the soybeans with its scan cone pulsing; the floodlights stay on. (27.28) Shot down it swaps to Keegan's rubble model (lights
// out, drone down), and a rebuilding Construction Rover raises a pulsing work light over the pad.
using UnityEngine;

public class DawgsRingFarm : MonoBehaviour
{
    public string zoneName;
    public string size = "landmark";                    // landmark | compact
    public Transform gateDoor, drone, scanCone;
    public Renderer[] teamGlow;
    public Light[] floodlights;
    [Tooltip("the gate door's road at the wall, in this farm's local space")] public Vector3 gateLocal;
    public GameObject intact, rubble;                    // the two models (rubble hidden till it falls)
    public float[] deckY;                                // each fighting deck's floor (world y), in DGFarm.decks order

    public static readonly Color Neutral = new Color(0.604f, 0.651f, 0.682f);   // #9AA6AE
    const float OpenR = 7.5f, Hold = 2.5f, Drop = 1.85f, OpenTime = 0.55f;

    DawgsGame game; DawgsGame.Zone zone; DawgsGame.Farm farm; bool isRubble; Light work; float rebuildK;
    MaterialPropertyBlock mpb, conePb;
    int shownOwner = -2; float open, lastNear = -99f, phase, nextLook;
    Vector3 door0, drone0; bool seen;
    static readonly int BaseColor = Shader.PropertyToID("_BaseColor"), Emission = Shader.PropertyToID("_EmissionColor");

    void Start()
    {
        mpb = new MaterialPropertyBlock(); conePb = new MaterialPropertyBlock();
        if (gateDoor) door0 = gateDoor.localPosition;
        if (drone) drone0 = drone.localPosition;
        phase = (transform.position.x * 0.37f + transform.position.z * 0.11f) % 17f;
        Tint(-1);
    }

    /// the battle has this farm: follow its state (DawgsGame.SetupPortsAndFarms)
    public void Bind(DawgsGame g, DawgsGame.Farm f)
    {
        game = g; farm = f; zone = f.z; seen = true; SetRubble(false); Rebuilding(0f);
        if (mpb != null) Tint(zone.owner);
    }

    public void SetRubble(bool on)
    {
        isRubble = on;
        if (rubble) rubble.SetActive(on);
        if (intact) intact.SetActive(!on);
        foreach (var l in floodlights) if (l) l.enabled = !on;
    }

    /// the share of a rebuild done (0: none under way)
    public void Rebuilding(float k)
    {
        rebuildK = k;
        if (k <= 0f) { if (work) work.enabled = false; return; }
        if (!work && farm != null)
        {
            work = new GameObject("Rebuild light").AddComponent<Light>(); work.transform.SetParent(transform, false);
            var pad = new Vector3(farm.d.pad[0], 0f, -farm.d.pad[1]); pad.y = transform.position.y + 6f; work.transform.position = pad;
            work.type = LightType.Point; work.color = new Color(1f, 0.72f, 0.3f); work.range = 18f; work.shadows = LightShadows.None;
        }
        if (work) work.enabled = true;
    }

    void Tint(int owner)
    {
        shownOwner = owner;
        Color c = owner >= 0 && game && owner < game.armies.Count ? game.armies[owner].color : Neutral;
        float k = owner >= 0 ? 2.2f : 0.8f;
        mpb.SetColor(BaseColor, c); mpb.SetColor(Emission, c * k);
        foreach (var r in teamGlow) if (r) r.SetPropertyBlock(mpb);
    }

    void Update()
    {
        float t = Time.time + phase, dt = Time.deltaTime;
        if (work && work.enabled) work.intensity = 2f + 1.5f * Mathf.Sin(Time.time * 6f) + 3f * rebuildK;
        if (!seen && Time.time >= nextLook)
        {   // the battle's zone of the same name (none in an editor preview)
            nextLook = Time.time + 1f;
            if (!game) game = FindFirstObjectByType<DawgsGame>();
            if (game) foreach (var z in game.zones) if (z.name == zoneName) { zone = z; seen = true; break; }
        }
        int owner = zone != null ? zone.owner : -1;
        if (owner != shownOwner) Tint(owner);

        if (gateDoor && !isRubble)
        {
            float want;
            if (farm != null) want = farm.gateOpen ? 1f : 0f;
            else
            {   // an editor preview: open for anyone near
                if (game && Time.frameCount % 6 == 0)
                {
                    Vector3 g = transform.TransformPoint(gateLocal); float r2 = OpenR * OpenR;
                    foreach (var u in game.units)
                        if (u && u.alive) { var d = u.Pos - g; d.y = 0f; if (d.sqrMagnitude < r2) { lastNear = Time.time; break; } }
                }
                want = Time.time - lastNear < Hold ? 1f : 0f;
            }
            open = Mathf.MoveTowards(open, want, dt / OpenTime);
            float e = open < 0.5f ? 2f * open * open : 1f - Mathf.Pow(-2f * open + 2f, 2f) / 2f;
            gateDoor.localPosition = door0 + Vector3.down * Drop * e / Mathf.Max(1e-4f, gateDoor.parent ? gateDoor.parent.lossyScale.y : 1f);
        }
        if (drone && !isRubble)
        {
            drone.localPosition = drone0 + new Vector3(Mathf.Cos(t * 0.75f) * 0.35f, Mathf.Sin(t * 2.8f) * 0.16f, Mathf.Sin(t * 1.5f) * 0.22f);
            drone.localRotation = Quaternion.Euler(Mathf.Sin(t * 0.9f) * 3.5f, t * 14f, Mathf.Cos(t * 1.1f) * 3f);
        }
        if (scanCone && scanCone.TryGetComponent<Renderer>(out var cr))
        {
            conePb.SetColor(BaseColor, new Color(0.10f, 0.82f, 0.96f, 0.22f + 0.06f * Mathf.Sin(t * 10f)));
            cr.SetPropertyBlock(conePb);
        }
    }
}
