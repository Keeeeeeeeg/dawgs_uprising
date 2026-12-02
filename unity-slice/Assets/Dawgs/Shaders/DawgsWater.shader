// Dawgs Uprising -> Unity: realistic water for the battle maps (DawgsWater drives it).
// Surface: 8 Gerstner swells in wave groups (the web game's set, js/battle.js WAVES), calmed over the shallows, with
// breakers that build over the shoals and roll up the beach, and three scrolling normal maps for the chop.
// Body: the scene behind is refracted (_CameraOpaqueTexture) and absorbed by the water column it is seen through
// (Beer-Lambert, red goes first), with light scattered back out of the deep; caustics dance on the sea bed in the shallows.
// Top: planar reflection of the scene (a mirrored camera) over a sky gradient, Fresnel-weighted; a sharp sun glitter.
// Foam: surf at the waterline and around anything standing in the water, the breakers' crests and run-up, churning
// white water at the foot of cliffs, whitecaps, and the wakes and splash rings DawgsWater paints into _EffectsTex.
// Data: _DataTex (from the terrain): R = depth below the surface (m), G = distance to the shoreline (m, + = at sea),
// B = cliff. Everything is in world metres, so it holds on every map.
Shader "Dawgs/Water"
{
    Properties
    {
        [NoScaleOffset] _NormalA ("Swell Normals", 2D) = "bump" {}
        [NoScaleOffset] _NormalB ("Chop Normals", 2D) = "bump" {}
        [NoScaleOffset] _NormalC ("Ripple Normals", 2D) = "bump" {}
        [NoScaleOffset] _FoamTex ("Foam (R lace, G density, B noise)", 2D) = "black" {}
        [NoScaleOffset] _DataTex ("Shore Data", 2D) = "black" {}
        [NoScaleOffset] _EffectsTex ("Wakes and Rings", 2D) = "black" {}
        [NoScaleOffset] _ReflectionTex ("Planar Reflection", 2D) = "black" {}
        _ShallowColor ("Shallow Tint (sRGB)", Color) = (0.17, 0.48, 0.50, 1)
        _DeepColor ("Deep Scatter (sRGB)", Color) = (0.035, 0.17, 0.24, 1)
        _Absorb ("Absorption per m (RGB)", Vector) = (0.42, 0.085, 0.055, 0)
        _SkyHorizon ("Sky Horizon", Color) = (0.62, 0.70, 0.76, 1)
        _SkyZenith ("Sky Zenith", Color) = (0.22, 0.40, 0.62, 1)
        _WaveAmp ("Wave Height", Range(0, 3)) = 1.15
        _ChopStrength ("Chop", Range(0, 2)) = 1
        _Refraction ("Refraction", Range(0, 0.2)) = 0.05
        _Caustics ("Caustics", Range(0, 3)) = 1.2
        _FoamAmount ("Foam", Range(0, 2)) = 1
        _Breakers ("Breakers", Range(0, 2)) = 1
        _Reflect ("Reflection", Range(0, 1)) = 1
        _Smoothness ("Smoothness", Range(0.5, 1)) = 0.94
        _ReflOn ("Planar Reflection On", Float) = 0
        _Debug ("Debug view", Float) = 0
    }

    HLSLINCLUDE
    #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
    #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Color.hlsl"

    TEXTURE2D(_NormalA); SAMPLER(sampler_NormalA);
    TEXTURE2D(_NormalB); SAMPLER(sampler_NormalB);
    TEXTURE2D(_NormalC); SAMPLER(sampler_NormalC);
    TEXTURE2D(_FoamTex); SAMPLER(sampler_FoamTex);
    TEXTURE2D(_DataTex); SAMPLER(sampler_DataTex);
    TEXTURE2D(_EffectsTex); SAMPLER(sampler_EffectsTex);
    TEXTURE2D(_ReflectionTex); SAMPLER(sampler_ReflectionTex);

    CBUFFER_START(UnityPerMaterial)
        half4 _ShallowColor, _DeepColor, _SkyHorizon, _SkyZenith;
        float4 _Absorb;
        half _WaveAmp, _ChopStrength, _Refraction, _Caustics, _FoamAmount, _Breakers, _Reflect, _Smoothness, _ReflOn, _Debug;
    CBUFFER_END
    // set by DawgsWater
    float4 _WaveA[8];          // dir.x, dir.z, k, amplitude
    float4 _WaveB[8];          // speed, steepness, group, 0
    float4 _DataRect;          // x0, z0 (Unity world), 1/width, 1/depth
    float4 _EffectsRect;       // x0, z0, 1/size, texel (m)
    float _WaterY, _WaterTime;

    float WHash(float2 p) { return frac(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }
    float WNoise(float2 p)
    {
        float2 i = floor(p), f = frac(p); f = f * f * (3.0 - 2.0 * f);
        return lerp(lerp(WHash(i), WHash(i + float2(1, 0)), f.x), lerp(WHash(i + float2(0, 1)), WHash(i + float2(1, 1)), f.x), f.y);
    }
    float WFbm(float2 p) { return 0.55 * WNoise(p) + 0.3 * WNoise(p * 2.13 + 7.1) + 0.15 * WNoise(p * 4.37 - 3.3); }

    // R depth (m), G distance to shore (m, + at sea), B cliff; out at sea beyond the map: deep and far from land
    float4 ShoreData(float2 xz)
    {
        float2 uv = (xz - _DataRect.xy) * _DataRect.zw;
        if (any(uv < 0) || any(uv > 1)) return float4(40, 400, 0, 0);
        return SAMPLE_TEXTURE2D_LOD(_DataTex, sampler_DataTex, uv, 0);
    }
    float4 Effects(float2 xz)
    {
        float2 uv = (xz - _EffectsRect.xy) * _EffectsRect.z;
        if (any(uv < 0.002) || any(uv > 0.998)) return 0;
        return SAMPLE_TEXTURE2D_LOD(_EffectsTex, sampler_EffectsTex, uv, 0);
    }

    // Gerstner sum: displacement D, normal N, height H (the web's waveSum)
    void Waves(float2 p, float t, float amp, float cell, out float3 D, out float3 N, out float H)
    {
        float g0 = 0.3 + 1.3 * WNoise(p * 0.0058 + float2(t * 0.010, -t * 0.006));
        float g1 = 0.3 + 1.3 * WNoise(p * 0.0083 + float2(-t * 0.008, t * 0.011) + 17.0);
        D = 0; H = 0;
        float3 T = float3(1, 0, 0), B = float3(0, 0, 1);
        [unroll] for (int i = 0; i < 8; i++)
        {
            float2 d = _WaveA[i].xy; float k = _WaveA[i].z; float L = 6.2831853 / k;
            float a = _WaveA[i].w * amp * (_WaveB[i].z > 0.5 ? g1 : g0) * smoothstep(2.4 * cell, 4.0 * cell, L);
            float q = _WaveB[i].y;
            float f = k * (dot(d, p) - _WaveB[i].x * t);
            float co = cos(f), si = sin(f);
            D += float3(d.x * q * a * co, a * si, d.y * q * a * co);
            T += float3(-d.x * d.x * q * k * a * si, d.x * k * a * co, -d.x * d.y * q * k * a * si);
            B += float3(-d.x * d.y * q * k * a * si, d.y * k * a * co, -d.y * d.y * q * k * a * si);
            H += a * si;
        }
        N = normalize(cross(B, T));
    }

    // breakers: bands rolling in toward the shore, steep face landward; shoal = where they stand up and break
    float Breaker(float2 p, float sd, float depth, float t, out float face)
    {
        float lam = 11.0, c = 2.6;
        float ph = (sd + c * t) / lam + WNoise(p * 0.035) * 1.4 + WNoise(p * 0.11) * 0.25;
        float f = frac(ph);
        float set = smoothstep(0.2, 0.6, WNoise(p * 0.02 + float2(t * 0.02, -t * 0.015)));   // sets come and go along the coast
        float shape = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.12, 0.85, f));
        face = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.12, 0.3, f));
        float shoal = smoothstep(4.5, 1.0, depth) * smoothstep(0.05, 0.6, depth);
        return shape * shoal * (0.55 + 0.45 * set);
    }
    ENDHLSL

    SubShader
    {
        Tags { "RenderType" = "Transparent" "RenderPipeline" = "UniversalPipeline" "Queue" = "Transparent-50" }

        Pass
        {
            Name "Water"
            Tags { "LightMode" = "UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            Cull Off

            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareOpaqueTexture.hlsl"

            struct A { float4 positionOS : POSITION; float2 uv : TEXCOORD0; };
            struct V
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
                float3 waveN      : TEXCOORD1;
                float4 shore      : TEXCOORD2;   // depth, distance to shore, cliff, wave height
                float4 extra      : TEXCOORD3;   // breaker, breaker face, run-up, cell
                float4 screen     : TEXCOORD4;
                half   fogCoord   : TEXCOORD5;
            };

            V vert(A v)
            {
                V o = (V)0;
                float3 wp = TransformObjectToWorld(v.positionOS.xyz);
                wp.y = _WaterY;
                float cell = v.uv.x, t = _WaterTime;
                float4 sd = ShoreData(wp.xz);
                float depth = sd.r;
                float still = sd.a;   // (27.28) a harbour basin inside its sea gate
                float amp = _WaveAmp * smoothstep(0.25, 4.5, depth) * (1.0 - 0.94 * still);
                float3 D, N; float H;
                Waves(wp.xz, t, amp, cell, D, N, H);
                float face;
                float brk = Breaker(wp.xz, sd.g, depth, t, face) * _Breakers * (1.0 - still);
                // a breaker lifts the surface as it comes in; the swash runs up the beach and drains back
                float surge = 0.5 + 0.5 * sin(t * 0.95 + WNoise(wp.xz * 0.03) * 5.0);
                float runIn = 1.0 + 3.2 * surge;   // how far up the beach this swash reaches (m)
                float run = smoothstep(-runIn, -runIn * 0.35, sd.g) * (1.0 - smoothstep(0.0, 1.2, sd.g)) * (0.35 + 0.65 * surge) * (1.0 - still);
                float lift = brk * 0.32 * smoothstep(1.5 * cell, 3.0 * cell, 4.0) + run * 0.16 * _Breakers;
                // wakes and splash rings
                float4 fx = Effects(wp.xz);
                D.y = max(D.y + lift + fx.g * 0.6, -max(0.0, depth) + 0.05);   // a trough never dips under the sea bed
                float3 p = wp + D;
                o.positionWS = p;
                o.positionCS = TransformWorldToHClip(p);
                o.waveN = N;
                o.shore = float4(depth - D.y, sd.g, sd.b, H + lift);
                o.extra = float4(brk, face, run, cell);
                o.screen = ComputeScreenPos(o.positionCS);
                o.fogCoord = ComputeFogFactor(o.positionCS.z);
                return o;
            }

            half3 Lin(half3 c)
            {
                #if defined(UNITY_COLORSPACE_GAMMA)
                    return c;
                #else
                    return SRGBToLinear(c);
                #endif
            }

            half3 Sky(float3 dir, Light sun)
            {
                half3 c = lerp(Lin(_SkyHorizon.rgb), Lin(_SkyZenith.rgb), pow(saturate(dir.y), 0.55));
                c += sun.color * pow(saturate(dot(dir, sun.direction)), 64.0) * 0.6;
                return c;
            }

            // caustics: two warped cell layers crossed, sharpened (light focused by the moving surface)
            float Caust(float2 p, float t)
            {
                float c = 0;
                [unroll] for (int i = 0; i < 2; i++)
                {
                    float2 q = p * (i == 0 ? 0.36 : 0.53) + float2(t * 0.09, -t * 0.06) * (i == 0 ? 1 : -1.3);
                    q += float2(WNoise(q * 0.7 + t * 0.2), WNoise(q * 0.7 - t * 0.17 + 9.1)) * 1.6;
                    float2 g = floor(q), f = frac(q); float d1 = 9, d2 = 9;
                    [unroll] for (int y = -1; y <= 1; y++)
                    [unroll] for (int x = -1; x <= 1; x++)
                    {
                        float2 o = float2(x, y), pt = float2(WHash(g + o), WHash(g + o + 31.7));
                        pt = 0.5 + 0.45 * sin(t * 0.8 + 6.2831 * pt);
                        float d = length(o + pt - f);
                        if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d);
                    }
                    c += pow(saturate(1.0 - (d2 - d1) * 1.6), 3.5);
                }
                return c * 0.32;
            }

            half4 frag(V i, bool front : SV_IsFrontFace) : SV_Target
            {
                if (_Debug > 6.5) return half4(1, 0, 0, 1);
                float t = _WaterTime;
                float3 p = i.positionWS;
                float depth = i.shore.x, shoreD = i.shore.y, cliff = i.shore.z, waveH = i.shore.w;
                float3 camP = GetCameraPositionWS();
                float3 toCam = camP - p; float dist = length(toCam); float3 vd = toCam / dist;

                // ---- normal: swell + chop + ripples, quieter in the shallows and far away; wakes and rings on top
                float still = ShoreData(p.xz).a;   // a harbour basin: barely a ripple, no surf
                float near = 1.0 / (1.0 + dist / 220.0), calm = smoothstep(0.05, 1.2, depth) * (1.0 - 0.8 * still);
                float2 xz = p.xz;
                half3 na = UnpackNormal(SAMPLE_TEXTURE2D(_NormalA, sampler_NormalA, xz / 61.0 + float2(t * 0.011, t * 0.005)));
                half3 nb = UnpackNormal(SAMPLE_TEXTURE2D(_NormalB, sampler_NormalB, xz / 16.5 + float2(-t * 0.019, t * 0.014)));
                half3 nc = UnpackNormal(SAMPLE_TEXTURE2D(_NormalC, sampler_NormalC, xz / 6.3 + float2(t * 0.031, -t * 0.026)));
                float2 s = (na.xy * 0.32 + nb.xy * 0.42 * (0.5 + 0.5 * near) + nc.xy * 0.26 * near) * _ChopStrength * (0.35 + 0.65 * calm) * (1.0 - 0.65 * still);
                float e = _EffectsRect.w;
                float hx = Effects(xz + float2(e, 0)).g - Effects(xz - float2(e, 0)).g;
                float hz = Effects(xz + float2(0, e)).g - Effects(xz - float2(0, e)).g;
                s += float2(-hx, -hz) / (2.0 * e) * 0.9;
                float3 n = normalize(i.waveN + float3(s.x, 0, s.y));
                if (!front) n = -n;

                // ---- the scene behind: depth, refraction, the sea bed
                float2 suv = i.screen.xy / i.screen.w;
                float surfZ = i.screen.w;
                float sceneZ = LinearEyeDepth(SampleSceneDepth(suv), _ZBufferParams);
                float thick = max(0.0, sceneZ - surfZ);
                thick = lerp(thick, max(thick, 3.0), still);   // a harbour basin reads as deep water (its terrain floor lies just under the surface)
                float2 ruv = suv + n.xz * _Refraction * saturate(thick * 0.35) * saturate(1.5 - dist / 400.0);
                float rZ = LinearEyeDepth(SampleSceneDepth(ruv), _ZBufferParams);
                if (rZ < surfZ) { ruv = suv; rZ = sceneZ; }                  // nothing in front of the water gets refracted
                float rThick = lerp(max(0.0, rZ - surfZ), max(max(0.0, rZ - surfZ), 3.0), still);
                half3 behind = SampleSceneColor(ruv);
                // the sea bed under this pixel: along the view ray as far as the depth buffer says
                float3 viewRay = -vd;
                float3 fwd = -UNITY_MATRIX_V[2].xyz;
                float3 bed = camP + viewRay * (rZ / max(1e-3, dot(viewRay, fwd)));
                float bedDepth = max(0.0, _WaterY - bed.y);
                float path = min(rThick, 60.0) + bedDepth * 0.6 + saturate(shoreD / 140.0) * 38.0;   // down to the bed and back; open water is deep
                path = lerp(path, max(path, 18.0), still);

                // ---- light
                float4 sc = TransformWorldToShadowCoord(p);
                Light sun = GetMainLight(sc);
                half shadow = lerp(1.0h, sun.shadowAttenuation, 0.75h);
                half3 amb = SampleSH(float3(0, 1, 0));
                float ndl = saturate(dot(n, sun.direction));

                // caustics on the bed, strongest a metre or two down, gone in the deep
                float ck = Caust(bed.xz, t) * _Caustics * smoothstep(0.05, 0.6, bedDepth) * exp(-bedDepth * 0.25) * shadow * saturate(1.3 - dist / 260.0);
                behind *= 1.0 + ck * sun.color * 1.6;

                // the water column: absorbed with depth (red first), scattered back out of the deep
                float3 Tr = exp(-_Absorb.xyz * path);
                half3 scatter = Lin(_DeepColor.rgb) * (amb * 1.1 + sun.color * (0.35 + 0.45 * ndl) * shadow);
                half3 tint = lerp(Lin(_ShallowColor.rgb), 1.0h, 0.35h);
                half3 body = behind * Tr * tint + scatter * (1.0 - Tr);
                // light through the crests
                body += Lin(half3(0.08, 0.26, 0.24)) * sun.color * saturate(waveH * 1.6) * saturate(dot(-vd, sun.direction) * 0.5 + 0.6) * 0.35;

                // ---- reflection: the mirrored scene where there is one, the sky everywhere else
                float3 r = reflect(-vd, n); r.y = abs(r.y);
                half3 refl = Sky(r, sun);
                if (_ReflOn > 0.5)
                {
                    float2 puv = float2(1.0 - suv.x, suv.y) + float2(-n.x, n.z) * 0.04 * saturate(1.2 - dist / 500.0);
                    half3 pr = SAMPLE_TEXTURE2D(_ReflectionTex, sampler_ReflectionTex, puv).rgb;
                    refl = lerp(refl, pr, 0.85);   // the mirrored scene (its sky is the sky colour), a touch of the gradient for the sun's glow
                }
                float nv = saturate(dot(n, vd));
                float fres = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
                fres *= _Reflect;
                half3 col = lerp(body, refl, fres);

                // sun glitter: GGX, roughened with distance so it doesn't sparkle into noise
                float rough = lerp(1.0 - _Smoothness, 0.32, saturate(dist / 900.0));
                float a2 = rough * rough * rough * rough;
                float3 hv = normalize(sun.direction + vd);
                float nh = saturate(dot(n, hv));
                float dd = nh * nh * (a2 - 1.0) + 1.0;
                float ggx = a2 / (PI * dd * dd + 1e-5);
                col += sun.color * ggx * fres * 4.0 * shadow * ndl;

                // ---- foam
                float4 fx = Effects(xz);
                float lap = 0.5 + 0.5 * sin(t * 1.2 + xz.x * 0.045 + xz.y * 0.03);
                float nz = 0.5 + 0.5 * sin(xz.x * 0.9 + xz.y * 0.7 + t * 0.7) * sin(xz.x * 0.31 - xz.y * 1.1 - t * 0.5);
                float surf = (1.0 - smoothstep(0.0, 1.2 + nz * 1.1 + lap * 0.9, shoreD)) * (1.0 - smoothstep(0.02, 0.35, depth) * 0.5) * (1.0 - cliff * 0.6);   // the waterline
                float hug = 1.0 - smoothstep(0.0, 0.35 + 0.25 * lap, thick);                                   // around rocks, legs, hulls
                float brk = i.extra.x, face = i.extra.y, run = i.extra.z;
                float brkN = smoothstep(0.25, 0.75, WFbm(xz * 0.13 + float2(t * 0.11, -t * 0.07)));
                float breaking = max(brk * smoothstep(1.8, 0.4, depth) * 0.9, face * brk * 1.1) * (0.35 + 0.65 * brkN);
                float runf = run * smoothstep(0.03, 0.0, depth + 0.02) * 0.6 + run * 0.25;
                float cl = 0;
                if (cliff > 0.04)
                {
                    float nn = WFbm(xz * 0.42 + float2(t * 0.34, -t * 0.27)), pul = 0.5 + 0.5 * sin(t * 1.15 + dot(xz, float2(0.06, 0.045)) + WNoise(xz * 0.025) * 6.0);
                    float band = 1.0 - smoothstep(0.0, 1.6 + 3.0 * pul * (0.5 + nn), depth);
                    cl = cliff * band * smoothstep(0.32, 0.62, nn + 0.3 * pul) * 1.2;
                }
                float field = WFbm(xz * 0.012 + float2(t * 0.01, -t * 0.007));
                float caps = smoothstep(0.72, 0.9, WFbm(xz * 0.09 + float2(t * 0.05, t * 0.03))) * smoothstep(0.5, 0.75, field) * smoothstep(2.0, 6.0, depth) * 0.45;
                float crest = smoothstep(0.45, 0.95, waveH) * smoothstep(0.4, 0.8, WFbm(xz * 0.11 + float2(t * 0.06, -t * 0.04))) * 0.5;
                float amount = lerp(max(max(surf, hug * 0.9), max(breaking, runf)) + cl + caps + crest, hug * 0.5, still) + fx.r;
                amount *= _FoamAmount;
                // the lace: the foam texture, drifting, eaten away as the amount falls
                half4 ft = SAMPLE_TEXTURE2D(_FoamTex, sampler_FoamTex, xz / 9.0 + float2(t * 0.012, -t * 0.009));
                half4 ft2 = SAMPLE_TEXTURE2D(_FoamTex, sampler_FoamTex, xz / 3.7 + float2(-t * 0.02, t * 0.017) + n.xz * 0.05);
                float lace = saturate(ft.r * 1.1 + ft2.r * 0.8 + ft.g * 0.5);
                float foam = saturate(amount * 1.35 - (1.0 - lace) * 1.25) + saturate(amount - 1.1) * 0.35;
                foam = saturate(foam) * saturate(0.35 + dist / 300.0 + amount * 0.6);   // up close the lace reads, far off it fills in
                half3 foamCol = 0.92h * (amb * 0.8 + sun.color * (0.25 + 0.75 * saturate(dot(i.waveN, sun.direction))) * shadow);
                col = lerp(col, foamCol, saturate(foam * 0.92));

                // soft where it meets the shore and anything in it
                float alpha = saturate(thick / 0.12) * saturate((depth + 0.1) / 0.2 + run * 1.5);
                alpha = max(alpha, saturate(foam) * saturate(thick / 0.03));
                alpha = lerp(alpha, 1.0, still);
                if (_Debug > 0.5) { if (_Debug < 1.5) return half4(saturate(depth / 10.0), saturate(shoreD / 50.0), cliff, 1); if (_Debug < 2.5) return half4(saturate(thick / 10.0), saturate(rThick / 10.0), 0, 1); if (_Debug < 3.5) return half4(behind, 1); if (_Debug < 4.5) return half4(body, 1); if (_Debug < 5.5) return half4(refl, 1); return half4(saturate(foam), saturate(alpha), 0, 1); }
                col = MixFog(col, i.fogCoord);
                return half4(col, saturate(alpha));
            }
            ENDHLSL
        }
    }
    FallBack Off
}
