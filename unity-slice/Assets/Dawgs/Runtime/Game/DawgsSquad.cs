// Dawgs Uprising -> Unity: a squad's other men (27.29, the web game's squads). The unit's own model is the squad leader (its
// gunner, sniper or bearer); the rest stand round and behind him as extra soldier models parented to the unit, step with it
// on the ground and copy what he does: walk, kneel or go prone, aim, fire, reload, and fall. A man lost falls where he stands
// and is left behind; a reinforcement steps in.
using System.Collections.Generic;
using UnityEngine;

public class DawgsSquad : MonoBehaviour
{
    public class Man { public string role; public GameObject go; public DawgsUnitRig rig; public Vector3 slot; }
    public readonly List<Man> men = new List<Man>();
    DawgsUnit u; DawgsGame g;
    // where the others stand, in the leader's frame (+x is his front)
    static readonly Vector3[] Slots = { new Vector3(-1.0f, 0f, 0.95f), new Vector3(-1.0f, 0f, -0.95f), new Vector3(-2.0f, 0f, 0f), new Vector3(-2.1f, 0f, 1.6f) };
    /// the model a role wears: a crewman for anyone without his own kit
    public static string ModelOf(string role, string leaderType) =>
        role == "rifle" || role == "mg" || role == "at" || role == "sniper" || role == "flagb" ? role : "rifle";

    public void Init(DawgsGame game, DawgsUnit unit)
    {
        g = game; u = unit;
        var mem = u.def.sq.mem;
        for (int i = 1; i < mem.Length; i++) Add(mem[i]);
    }

    public void Add(string role)
    {
        int k = men.Count; var slot = Slots[Mathf.Min(k, Slots.Length - 1)];
        var go = g.ModelFor(ModelOf(role, u.type), u.army, u.id * 13 + k);
        if (!go) return;
        go.name = role; go.transform.SetParent(transform, false); go.transform.localPosition = slot; go.transform.localRotation = Quaternion.identity;
        var rig = go.GetComponent<DawgsUnitRig>();
        men.Add(new Man { role = role, go = go, rig = rig, slot = slot });
    }

    /// a man falls: his model stays where he dropped and is cleared away a little later
    public void Lose(string role)
    {
        int i = men.FindIndex(m => m.role == role); if (i < 0) i = men.Count - 1; if (i < 0) return;
        var m = men[i]; men.RemoveAt(i);
        if (!m.go) return;
        m.go.transform.SetParent(transform.parent, true);
        bool anim = m.rig && m.rig.Die();
        if (!anim) m.go.transform.rotation *= Quaternion.Euler(0f, 0f, 85f);
        Destroy(m.go, 12f);
    }

    /// one of them (or the leader) fires: the shot's flash and recoil on his model
    public DawgsUnitRig Shooter(bool anyone)
    {
        if (!anyone || men.Count == 0) return u.rig;
        int k = Random.Range(0, men.Count + 1);
        return k == men.Count ? u.rig : men[k].rig;
    }

    public void Die() { foreach (var m in men) if (m.rig) m.rig.Die(); }

    void LateUpdate()
    {
        if (!u || !u.alive || men.Count == 0) return;
        float sp = u.velocity.magnitude; var tgt = u.target;
        foreach (var m in men)
        {
            if (!m.go) continue;
            // stand on the ground where they are (the leader's height is his own spot's)
            var p = m.go.transform.position; float gy = g.GroundY(p);
            if (Mathf.Abs(gy - p.y) > 0.02f) m.go.transform.position = new Vector3(p.x, gy, p.z);
            if (!m.rig) continue;
            m.rig.SetMotion(sp, false);
            m.rig.SetDeployed(u.def.kneel && u.deployed); m.rig.Deploy(u.deployed);
            if (tgt && tgt.alive) m.rig.Aim(tgt.Pos + Vector3.up * tgt.AimHeight);
            else if (u.hasGround) m.rig.Aim(u.groundAt + Vector3.up * 0.3f);
        }
    }
}
