// Dawgs Uprising -> Unity: a small JSON reader for the importers (objects -> Dictionary<string, object>, arrays ->
// List<object>, numbers -> double), for data whose shape JsonUtility can't describe.
using System.Collections.Generic;
using System.Globalization;
using System.Text;

public static class DawgsJson
{
    public static object Parse(string s) { int i = 0; var v = Val(s, ref i); return v; }

    static void Ws(string s, ref int i) { while (i < s.Length && char.IsWhiteSpace(s[i])) i++; }

    static object Val(string s, ref int i)
    {
        Ws(s, ref i);
        char c = s[i];
        if (c == '{')
        {
            var d = new Dictionary<string, object>(); i++;
            Ws(s, ref i); if (s[i] == '}') { i++; return d; }
            while (true)
            {
                Ws(s, ref i); string k = Str(s, ref i); Ws(s, ref i); i++;   // ':'
                d[k] = Val(s, ref i); Ws(s, ref i);
                if (s[i] == ',') { i++; continue; }
                i++; return d;
            }
        }
        if (c == '[')
        {
            var l = new List<object>(); i++;
            Ws(s, ref i); if (s[i] == ']') { i++; return l; }
            while (true)
            {
                l.Add(Val(s, ref i)); Ws(s, ref i);
                if (s[i] == ',') { i++; continue; }
                i++; return l;
            }
        }
        if (c == '"') return Str(s, ref i);
        if (s.Length - i >= 4 && string.CompareOrdinal(s, i, "true", 0, 4) == 0) { i += 4; return true; }
        if (s.Length - i >= 5 && string.CompareOrdinal(s, i, "false", 0, 5) == 0) { i += 5; return false; }
        if (s.Length - i >= 4 && string.CompareOrdinal(s, i, "null", 0, 4) == 0) { i += 4; return null; }
        if (s.Length - i >= 3 && string.CompareOrdinal(s, i, "NaN", 0, 3) == 0) { i += 3; return 0.0; }
        if (s.Length - i >= 8 && string.CompareOrdinal(s, i, "Infinity", 0, 8) == 0) { i += 8; return double.MaxValue; }
        if (s.Length - i >= 9 && string.CompareOrdinal(s, i, "-Infinity", 0, 9) == 0) { i += 9; return double.MinValue; }
        int st = i;
        while (i < s.Length && "+-0123456789.eE".IndexOf(s[i]) >= 0) i++;
        return double.Parse(s.Substring(st, i - st), CultureInfo.InvariantCulture);
    }

    static string Str(string s, ref int i)
    {
        i++; var sb = new StringBuilder();
        while (true)
        {
            char c = s[i++];
            if (c == '"') return sb.ToString();
            if (c != '\\') { sb.Append(c); continue; }
            char e = s[i++];
            switch (e)
            {
                case 'n': sb.Append('\n'); break;
                case 't': sb.Append('\t'); break;
                case 'r': sb.Append('\r'); break;
                case 'b': sb.Append('\b'); break;
                case 'f': sb.Append('\f'); break;
                case 'u': sb.Append((char)int.Parse(s.Substring(i, 4), NumberStyles.HexNumber)); i += 4; break;
                default: sb.Append(e); break;
            }
        }
    }

    // ---- helpers for reading the parsed tree
    public static Dictionary<string, object> O(object o, string k) => o is Dictionary<string, object> d && d.TryGetValue(k, out var v) ? v as Dictionary<string, object> : null;
    public static List<object> L(object o, string k) => o is Dictionary<string, object> d && d.TryGetValue(k, out var v) ? v as List<object> : null;
    public static string S(object o, string k) => o is Dictionary<string, object> d && d.TryGetValue(k, out var v) ? v as string : null;
    public static bool Has(object o, string k) => o is Dictionary<string, object> d && d.ContainsKey(k) && d[k] != null;
    public static double N(object o, string k, double def = 0) => o is Dictionary<string, object> d && d.TryGetValue(k, out var v) && v is double x ? x : def;
    public static bool B(object o, string k) => o is Dictionary<string, object> d && d.TryGetValue(k, out var v) && (v is bool b ? b : v is double x && x != 0);
    public static float F(object v) => v is double x ? (float)x : 0f;
    public static float[] Fs(object v) { var l = v as List<object>; if (l == null) return null; var r = new float[l.Count]; for (int i = 0; i < r.Length; i++) r[i] = F(l[i]); return r; }
}
