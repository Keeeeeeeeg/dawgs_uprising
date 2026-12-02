// Dawgs Uprising -> Unity: the Colour Party's banner, a cloth hung from the top of the pole (+x back along the fly) that
// ripples in the wind and streams harder when the bearer moves (the web game's flagCloth, simplified).
using UnityEngine;

[RequireComponent(typeof(MeshFilter))]
public class DawgsFlagCloth : MonoBehaviour
{
    public float width = 1.456f, height = 0.955f;
    const int NX = 12, NY = 5;
    Mesh mesh; Vector3[] v0, v; float ph; Vector3 lastPos; float spd;

    void Awake()
    {
        mesh = new Mesh { name = "flag" };
        v0 = new Vector3[(NX + 1) * (NY + 1)]; var uv = new Vector2[v0.Length]; var tri = new int[NX * NY * 6];
        for (int j = 0; j <= NY; j++) for (int i = 0; i <= NX; i++)
        {
            int k = j * (NX + 1) + i; float u = (float)i / NX, w = (float)j / NY;
            v0[k] = new Vector3(-u * width, -w * height, 0f); uv[k] = new Vector2(1f - u, 1f - w);
        }
        int t = 0;
        for (int j = 0; j < NY; j++) for (int i = 0; i < NX; i++)
        {
            int a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
            tri[t++] = a; tri[t++] = c; tri[t++] = b; tri[t++] = b; tri[t++] = c; tri[t++] = d;
        }
        v = (Vector3[])v0.Clone();
        mesh.vertices = v; mesh.uv = uv; mesh.triangles = tri; mesh.RecalculateNormals(); mesh.RecalculateBounds();
        mesh.MarkDynamic();
        GetComponent<MeshFilter>().sharedMesh = mesh;
        ph = Random.value * 9f; lastPos = transform.position;
    }

    void LateUpdate()
    {
        float dt = Time.deltaTime; if (dt <= 0f) return;
        float s = (transform.position - lastPos).magnitude / dt; lastPos = transform.position;
        spd += (s - spd) * Mathf.Min(1f, dt * 3f);
        ph += dt * (3.2f + spd * 0.8f);
        float amp = 0.06f + 0.05f * Mathf.Min(1f, spd / 3f);
        for (int k = 0; k < v.Length; k++)
        {
            float u = -v0[k].x / width;   // 0 at the pole, 1 at the fly
            v[k] = v0[k] + new Vector3(0f, -u * u * 0.08f * (1f - Mathf.Min(1f, spd / 3f)), Mathf.Sin(ph - u * 5.5f) * amp * u * width);
        }
        mesh.vertices = v; mesh.RecalculateNormals();
    }
}
