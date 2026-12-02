// Dawgs Uprising -> Unity: paints wakes, foam and splash rings into DawgsWater's effects texture (R foam, G surface
// height), seen straight down. One instanced quad per stamp; DawgsWater fills the per-instance data each frame.
//   _Stamp[i]   x, z (world), radius (m), kind (0 foam patch, 1 ring, 2 ring with a foam crest)
//   _Stamp2[i]  strength, age (s), wavelength (m), ring width (m)
Shader "Hidden/Dawgs/WaterStamp"
{
    SubShader
    {
        Tags { "RenderType" = "Transparent" }
        Pass
        {
            Blend One One
            ZWrite Off ZTest Always Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 4.5
            #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Common.hlsl"

            float4 _Stamp[512];
            float4 _Stamp2[512];
            float4 _FxRect;   // x0, z0, size (m)

            struct A { float3 pos : POSITION; uint id : SV_InstanceID; };
            struct V { float4 pos : SV_POSITION; float2 q : TEXCOORD0; nointerpolation float4 s : TEXCOORD1; nointerpolation float4 s2 : TEXCOORD2; };

            float Hash(float2 p) { return frac(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }
            float Noise(float2 p)
            {
                float2 i = floor(p), f = frac(p); f = f * f * (3.0 - 2.0 * f);
                return lerp(lerp(Hash(i), Hash(i + float2(1, 0)), f.x), lerp(Hash(i + float2(0, 1)), Hash(i + float2(1, 1)), f.x), f.y);
            }

            V vert(A v)
            {
                V o;
                float4 s = _Stamp[v.id], s2 = _Stamp2[v.id];
                float R = s.z * 1.15 + s2.w;
                float2 w = s.xy + v.pos.xy * R;                     // quad corners at +-1
                float2 uv = (w - _FxRect.xy) / _FxRect.z;
                o.pos = float4(uv * 2.0 - 1.0, 0.5, 1.0);
                #if UNITY_UV_STARTS_AT_TOP
                    o.pos.y = -o.pos.y;
                #endif
                o.q = v.pos.xy * R;
                o.s = s; o.s2 = s2;
                return o;
            }

            float4 frag(V i) : SV_Target
            {
                float r = length(i.q), R = i.s.z, kind = i.s.w, str = i.s2.x, age = i.s2.y, lam = max(0.2, i.s2.z), wid = max(0.1, i.s2.w);
                float foam = 0, h = 0;
                if (kind < 0.5)
                {   // churned foam: a soft patch broken up by noise
                    float k = 1.0 - smoothstep(R * 0.35, R, r);
                    float nn = Noise((i.s.xy + i.q) * 0.9 + age * 0.6) * 0.6 + Noise((i.s.xy + i.q) * 2.7 - age) * 0.4;
                    foam = k * str * saturate(nn * 1.6 - 0.2);
                    h = -k * str * 0.05;
                }
                else
                {   // a ring of waves travelling out from where something hit or passed: a short wave train at the front
                    float x = (r - R) / wid;
                    float env = exp(-x * x);
                    h = sin((r - R) / lam * 6.2831853) * env * str;
                    if (kind > 1.5) foam = saturate(env * 1.2 - 0.3) * str * 0.5 * (0.5 + 0.5 * Noise((i.s.xy + i.q) * 1.3));
                }
                return float4(foam, h, 0, 1);
            }
            ENDHLSL
        }
    }
}
