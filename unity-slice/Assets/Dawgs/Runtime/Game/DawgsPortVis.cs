// Dawgs Uprising -> Unity: a port's moving parts, which the map bake leaves out (tools/unity_export hides them):
//   the sea gate's two doors (the web's port kit meshes, Resources/DawgsSeaGateDoors.json) slide apart while the holder's ships
//   come through (DawgsGame.Port.GateOpen), and are blown out of their track when the gate is shot down;
//   the boat that sits in the Shipyard's slip, in its holder's colours (grey while nobody holds it), riding the swell, hidden
//   while a new boat sails out of the slip; a welding light flickers in the slip while a boat is being built.
using System.Collections.Generic;
using UnityEngine;

public class DawgsPortVis : MonoBehaviour
{
    [System.Serializable] class DoorMesh { public float[] pos, col; }
    [System.Serializable] class DoorSet { public DoorMesh seagate_doorL, seagate_doorR; }
    static Mesh doorL, doorR; static Material doorMat;

    DawgsGame game; DawgsGame.Port P;
    Transform gateRoot, dL, dR; float open, offX; bool broken;
    GameObject slipBoat; DawgsUnitModel slipModel; int slipOwner = -2; Vector3 slipPos; float slipHeading;
    Light weld; float phase;

    static Mesh Build(DoorMesh d, string name)
    {
        int n = d.pos.Length / 3; var v = new Vector3[n]; var c = new Color[n]; var t = new int[n];
        for (int i = 0; i < n; i++) { v[i] = new Vector3(d.pos[i * 3], d.pos[i * 3 + 1], d.pos[i * 3 + 2]); c[i] = new Color(d.col[i * 3], d.col[i * 3 + 1], d.col[i * 3 + 2], 1f); t[i] = i; }
        var m = new Mesh { name = name }; m.vertices = v; m.colors = c; m.triangles = t; m.RecalculateNormals(); m.RecalculateBounds(); return m;
    }
    static bool Doors()
    {
        if (doorL) return true;
        var ta = Resources.Load<TextAsset>("DawgsSeaGateDoors"); if (!ta) return false;
        var s = JsonUtility.FromJson<DoorSet>(ta.text); if (s == null || s.seagate_doorL == null) return false;
        doorL = Build(s.seagate_doorL, "SeaGateDoorL"); doorR = Build(s.seagate_doorR, "SeaGateDoorR");
        var sh = Shader.Find("Dawgs/Lit") ?? Shader.Find("Universal Render Pipeline/Lit");
        doorMat = new Material(sh) { name = "SeaGateDoor", enableInstancing = true };
        if (doorMat.HasProperty("_VertexColor")) doorMat.SetFloat("_VertexColor", 1f);
        doorMat.SetColor("_BaseColor", Color.white);
        if (doorMat.HasProperty("_Smoothness")) doorMat.SetFloat("_Smoothness", 0.2f);
        return true;
    }

    public void Init(DawgsGame g, DawgsGame.Port port)
    {
        game = g; P = port; var d = P.z.d;
        phase = Mathf.Abs(P.z.pos.x * 0.13f + P.z.pos.z * 0.07f) % 9f;
        if (d.HasGateVis && Doors())
        {   // the gate root as the web game places it (three.js rotation.y -> the other way round here, the meshes already mirrored)
            gateRoot = new GameObject("Sea gate doors").transform; gateRoot.SetParent(transform, false);
            gateRoot.SetPositionAndRotation(new Vector3(d.gateVis.x, 0f, -d.gateVis.z), Quaternion.Euler(0f, -d.gateVis.ry * Mathf.Rad2Deg, 0f));
            offX = d.gateVis.off;
            dL = Door("Door L", doorL); dR = Door("Door R", doorR);
        }
        if (d.HasSlip && P.hasDock)
        {
            slipPos = new Vector3(d.slip.x, 0f, -d.slip.z);
            Vector3 e = P.water - P.dock; e.y = 0f; slipHeading = Mathf.Atan2(-e.z, e.x);
            var L = new GameObject("Slip welding light").AddComponent<Light>(); weld = L;
            L.transform.SetParent(transform, false); L.transform.position = slipPos + Vector3.up * 2.2f;
            L.type = LightType.Point; L.color = new Color(0.45f, 0.85f, 1f); L.range = 9f; L.intensity = 0f; L.shadows = LightShadows.None; L.enabled = false;
        }
    }

    Transform Door(string name, Mesh m)
    {
        var go = new GameObject(name); go.transform.SetParent(gateRoot, false); go.transform.localPosition = new Vector3(offX, 0f, 0f);
        go.AddComponent<MeshFilter>().sharedMesh = m;
        var r = go.AddComponent<MeshRenderer>(); r.sharedMaterial = doorMat; r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
        return go.transform;
    }

    public void Breach()
    {
        if (!gateRoot) return;
        game.Fx.Blast(gateRoot.position + Vector3.up * 2f, 9f, true); game.Fx.Play("wreck", gateRoot.position, 1f);
    }

    void SlipBoat(int owner)
    {
        slipOwner = owner;
        var lib = DawgsUnitLibrary.Get(); if (!lib) return;
        int fac = owner >= 0 ? game.armies[owner].faction : 0;
        if (!slipBoat)
        {
            var pf = lib.Prefab("boat", fac, 0); if (!pf) return;
            slipBoat = Instantiate(pf, transform); slipBoat.name = "Slip boat";
            slipModel = slipBoat.GetComponent<DawgsUnitModel>();
        }
        if (slipModel) slipModel.SetArmy(owner >= 0 ? lib.TeamColor(fac) : new Color(0.55f, 0.58f, 0.6f), owner >= 0 ? lib.Flag(fac) : null);
    }

    void Update()
    {
        if (game == null || P == null) return;
        float t = Time.time + phase, dt = Time.deltaTime;
        if (gateRoot)
        {
            bool b = P.breached;
            if (b != broken) { broken = b; dL.gameObject.SetActive(!b); dR.gameObject.SetActive(!b); open = 0f; }
            if (!broken)
            {
                float want = P.GateOpen(game.time) ? 1f : 0f, sp = want > open ? 0.75f : 1f;
                open = Mathf.MoveTowards(open, want, dt * sp);
                float e = open < 0.5f ? 2f * open * open : 1f - Mathf.Pow(-2f * open + 2f, 2f) / 2f;
                dL.localPosition = new Vector3(offX - 7.2f * e, 0f, 0f); dR.localPosition = new Vector3(offX + 7.2f * e, 0f, 0f);
            }
        }
        if (slipPos != Vector3.zero || weld)
        {
            if (P.z.owner != slipOwner) SlipBoat(P.z.owner);
            if (slipBoat)
            {   // hidden while the new boat sails out of the slip
                var u = P.launchU; bool out_ = u != null && u.alive && (u.launching || (u.Pos - slipPos).sqrMagnitude < 12f * 12f);
                if (u != null && !out_) P.launchU = null;
                slipBoat.SetActive(!out_);
                float wy = DawgsWater.Instance ? DawgsWater.Instance.WaterY : 0f;
                var p = slipPos; p.y = wy - 0.12f + Mathf.Sin(t * 1.3f) * 0.06f;
                slipBoat.transform.SetPositionAndRotation(p, Quaternion.Euler(0f, slipHeading * Mathf.Rad2Deg, 0f) * Quaternion.Euler(Mathf.Sin(t * 0.9f) * 0.8f, 0f, Mathf.Sin(t * 1.1f) * 1.2f));
            }
            if (weld)
            {
                bool on = P.building; weld.enabled = on;
                if (on) weld.intensity = 2.2f + 2.6f * Mathf.PerlinNoise(t * 9f, 0.3f) * (Mathf.Repeat(t, 1.7f) < 1.2f ? 1f : 0.15f);
            }
        }
    }
}
