// Dawgs Uprising -> Unity: the browser's explosion sheets (fx-sheets.js, v25.78). A camera-facing quad plays an 8x8 sheet:
// lit smoke and dust (colour sheet, premultiplied by the battlefield's light) plus the fire's own glow added on top, with the
// two nearest frames slid along the optical-flow sheet so the animation runs smooth. Pushed toward the camera just enough that
// the ground never cuts off its bottom; the bottom edge fades. The browser shades in gamma space, so this does too.
Shader "Dawgs/ExplosionSheet"
{
    Properties
    {
        _MainTex ("Colour sheet (RGBA)", 2D) = "white" {}
        _EmitTex ("Glow sheet (RGB)", 2D) = "black" {}
        _FlowTex ("Flow sheet (RG)", 2D) = "gray" {}
        _Grid ("Cols, rows, frames", Vector) = (8, 8, 64, 0)
        _FR ("Flow range", Float) = 0.008
        _Sat ("Saturation", Float) = 0.85
        _Lift ("Lift", Float) = 1
    }
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent+5" "RenderPipeline" = "UniversalPipeline" "IgnoreProjector" = "True" }
        Blend One OneMinusSrcAlpha
        ZWrite Off
        Cull Off
        Pass
        {
            Name "ExplosionSheet"
            Tags { "LightMode" = "UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
            TEXTURE2D(_EmitTex); SAMPLER(sampler_EmitTex);
            TEXTURE2D(_FlowTex); SAMPLER(sampler_FlowTex);
            float4 _Grid; float _FR, _Sat, _Lift;
            float _F, _Op, _Rot, _Flip, _Glow, _Push;
            float3 _XLight, _XFogC; float _XFogN, _XFogF;

            struct Attributes { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; float depth : TEXCOORD1; };

            Varyings vert (Attributes i)
            {
                Varyings o;
                float3 v = TransformWorldToView(TransformObjectToWorld(i.positionOS.xyz));
                o.depth = -v.z;
                v.z += _Push;                       // toward the camera
                o.positionCS = TransformWViewToHClip(v);
                o.uv = i.uv;
                return o;
            }

            float2 Cell (float f, float2 p)
            {
                float ci = fmod(f, _Grid.x), cj = floor(f / _Grid.x);
                return float2((ci + p.x) / _Grid.x, 1.0 - (cj + 1.0 - p.y) / _Grid.y);
            }
            float3 ToG (float3 c) { return pow(max(c, 0), 1.0 / 2.2); }
            float3 ToL (float3 c) { return pow(max(c, 0), 2.2); }

            half4 frag (Varyings i) : SV_Target
            {
                float2 p = i.uv - 0.5;
                float c = cos(_Rot), s = sin(_Rot);
                p = float2(c * p.x - s * p.y, s * p.x + c * p.y);
                if (_Flip > 0.5) p.x = -p.x;
                p += 0.5;
                if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
                float edge = smoothstep(0.0, 0.07, i.uv.y);
                p = clamp(p, 0.003, 0.997);
                float f0 = floor(_F), k = _F - f0, f1 = min(f0 + 1.0, _Grid.z - 1.0);
                float2 d = (SAMPLE_TEXTURE2D(_FlowTex, sampler_FlowTex, Cell(f0, p)).rg - 0.5) * 2.0 * _FR;
                float2 p0 = clamp(p - d * k, 0.003, 0.997), p1 = clamp(p + d * (1.0 - k), 0.003, 0.997);
                float4 a = lerp(SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, Cell(f0, p0)), SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, Cell(f1, p1)), k);
                float3 e = lerp(SAMPLE_TEXTURE2D(_EmitTex, sampler_EmitTex, Cell(f0, p0)).rgb, SAMPLE_TEXTURE2D(_EmitTex, sampler_EmitTex, Cell(f1, p1)).rgb, k);
                a.rgb = ToG(a.rgb); e = ToG(e) * _Glow;
                float lu = dot(a.rgb, float3(0.3, 0.59, 0.11));
                a.rgb = lerp(lu.xxx, a.rgb, _Sat) * 1.55 * _Lift;
                a.rgb = lerp(a.rgb, float3(0.5, 0.48, 0.45), 0.18);
                float le = dot(e, float3(0.3, 0.59, 0.11));
                e = lerp(le.xxx, e, 0.72); e = e * e * 1.3;
                float fog = smoothstep(_XFogN, _XFogF, i.depth), al = a.a * _Op * edge;
                float3 col = a.rgb * ToG(_XLight) * al + e * _Op * (1.0 - fog * 0.85);
                col = lerp(col, ToG(_XFogC) * al, fog);
                return half4(ToL(col), al);
            }
            ENDHLSL
        }
    }
}
