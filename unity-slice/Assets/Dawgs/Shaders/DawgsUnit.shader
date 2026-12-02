// Dawgs Uprising -> Unity: the web game's unit materials (js/battle.js vkMat / marMat / the detail-textured vertex-colour
// models), lit by URP with shadows.
//   Base Map x Base Color, optional Normal Map (tangents from the importer).
//   Team Mask (R = army colour area, G = glow): the masked albedo becomes  team * (0.35 + luminance * 1.6), exactly the
//   browser's  mix(diffuse, uTeam*(.35+lum*1.6), mask.r);  G adds Glow Color as emission.
//   Vertex colours: the model's own paint. Parts painted in the army colour carry their per-vertex response to it in UV2
//   (colour = vertex + uv2 * team, all in sRGB), so one mesh serves every army.
//   Detail: the web's object-space triplanar metal / cloth grain, multiplied in as  1 + (tex / mean - 1) * strength.
//   Rim: a thin rim in the army colour that grows with distance, so units read against the ground from the RTS camera.
//   Scroll U: tread strips (set per renderer by DawgsUnitModel). Burn: soot over the paint as a vehicle is wrecked.
// The army colour is set per renderer with a MaterialPropertyBlock (_TeamColor), so all armies share the materials.
Shader "Dawgs/Unit"
{
    Properties
    {
        _BaseColor ("Base Color", Color) = (1,1,1,1)
        _BaseMap ("Base Map", 2D) = "white" {}
        [Normal] _BumpMap ("Normal Map", 2D) = "bump" {}
        _BumpScale ("Normal Strength", Range(0,2)) = 1
        [Toggle] _UseNormal ("Use Normal Map", Float) = 0
        [NoScaleOffset] _MaskMap ("Team Mask (R army colour, G glow)", 2D) = "black" {}
        [Toggle] _UseMask ("Use Team Mask", Float) = 0
        _TeamColor ("Army Colour (sRGB)", Color) = (0.31,0.6,0.17,1)
        [HDR] _GlowColor ("Glow (mask G)", Color) = (0,0,0,1)
        _RimStrength ("Army Rim", Range(0,2)) = 0
        [Toggle] _VertexColor ("Use Vertex Colours", Float) = 0
        [Toggle] _VertexTeam ("Vertex Army Colour (UV2)", Float) = 0
        _DetailMap ("Detail (object-space triplanar)", 2D) = "grey" {}
        _DetailMean ("Detail Mean", Color) = (0.5,0.5,0.5,1)
        _DetailStrength ("Detail Strength", Range(0,3)) = 0
        _DetailScale ("Detail Scale (1/m)", Float) = 0.13
        _ScrollU ("Scroll U", Float) = 0
        _Burn ("Burn", Range(0,1)) = 0
        _Smoothness ("Smoothness", Range(0,1)) = 0.3
        _Metallic ("Metallic", Range(0,1)) = 0
        [HDR] _EmissionColor ("Emission", Color) = (0,0,0,1)
        [Toggle] _Unlit ("Unlit", Float) = 0
        _Cutoff ("Alpha Cutoff", Range(0,1)) = 0
        [HideInInspector] _SrcBlend ("__src", Float) = 1
        [HideInInspector] _DstBlend ("__dst", Float) = 0
        [HideInInspector] _ZWrite ("__zw", Float) = 1
        [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 2
    }

    HLSLINCLUDE
    #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
    #include "Packages/com.unity.render-pipelines.core/ShaderLibrary/Color.hlsl"

    TEXTURE2D(_BaseMap);   SAMPLER(sampler_BaseMap);
    TEXTURE2D(_BumpMap);   SAMPLER(sampler_BumpMap);
    TEXTURE2D(_MaskMap);   SAMPLER(sampler_MaskMap);
    TEXTURE2D(_DetailMap); SAMPLER(sampler_DetailMap);

    CBUFFER_START(UnityPerMaterial)
        float4 _BaseMap_ST;
        half4  _BaseColor;
        half   _BumpScale;
        half   _UseNormal;
        half   _UseMask;
        half4  _TeamColor;
        half4  _GlowColor;
        half   _RimStrength;
        half   _VertexColor;
        half   _VertexTeam;
        half4  _DetailMean;
        half   _DetailStrength;
        float  _DetailScale;
        float  _ScrollU;
        half   _Burn;
        half   _Smoothness;
        half   _Metallic;
        half4  _EmissionColor;
        half   _Unlit;
        half   _Cutoff;
    CBUFFER_END

    struct UAttributes
    {
        float4 positionOS : POSITION;
        float3 normalOS   : NORMAL;
        float4 tangentOS  : TANGENT;
        half4  color      : COLOR;
        float2 uv         : TEXCOORD0;
        float3 uv2        : TEXCOORD2;
        UNITY_VERTEX_INPUT_INSTANCE_ID
    };

    half3 ToLin(half3 c)
    {
        #if defined(UNITY_COLORSPACE_GAMMA)
            return c;
        #else
            return SRGBToLinear(c);
        #endif
    }
    half3 ToGamma(half3 c)
    {
        #if defined(UNITY_COLORSPACE_GAMMA)
            return c;
        #else
            return LinearToSRGB(max(c, 0));
        #endif
    }

    // the albedo, worked out in sRGB like the browser does it, returned linear
    half4 UnitAlbedo(float2 uv, half4 vcol, float3 vteam, float3 posOS, float3 nOS)
    {
        half4 t = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, uv);
        half3 c = ToGamma(t.rgb);
        half3 team = _TeamColor.rgb;   // sRGB, as the web game's colour numbers
        if (_VertexColor > 0.5h)
        {
            half3 v = vcol.rgb;
            if (_VertexTeam > 0.5h) v += (half3)vteam * team;
            c *= saturate(v);
        }
        c *= _BaseColor.rgb;
        if (_UseMask > 0.5h)
        {
            half3 mk = SAMPLE_TEXTURE2D(_MaskMap, sampler_MaskMap, uv).rgb;
            half lum = dot(c, half3(0.3h, 0.59h, 0.11h));
            c = lerp(c, team * (0.35h + lum * 1.6h), mk.r);
        }
        if (_DetailStrength > 0.001h)
        {
            float3 w = pow(abs(normalize(nOS)), 4.0); w /= max(w.x + w.y + w.z, 1e-4);
            float3 p = posOS * _DetailScale;
            half3 d = SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, p.zy).rgb * w.x
                    + SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, p.xz).rgb * w.y
                    + SAMPLE_TEXTURE2D(_DetailMap, sampler_DetailMap, p.xy).rgb * w.z;
            d = ToGamma(d);
            c *= clamp(1.0h + (d / max(_DetailMean.rgb, 0.02h) - 1.0h) * _DetailStrength, 0.0h, 2.0h);
        }
        if (_Burn > 0.001h)
        {
            float sn = frac(sin(dot(floor(uv * 96.0), float2(12.9898, 78.233))) * 43758.5453);
            half soot = saturate(_Burn * 1.25h - 0.25h + (half)sn * 0.35h);
            c = lerp(c, half3(0.035h, 0.03h, 0.026h) + c * 0.18h, soot);
        }
        return half4(ToLin(c), t.a * _BaseColor.a);
    }
    ENDHLSL

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Blend [_SrcBlend] [_DstBlend]
            ZWrite [_ZWrite]
            Cull [_Cull]

            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
            #pragma multi_compile_fragment _ _SCREEN_SPACE_OCCLUSION
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fog
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
                float3 normalWS   : TEXCOORD1;
                float4 tangentWS  : TEXCOORD2;
                float2 uv         : TEXCOORD3;
                float3 posOS      : TEXCOORD4;
                float3 nOS        : TEXCOORD5;
                float3 vteam      : TEXCOORD6;
                half   fogCoord   : TEXCOORD7;
                half4  color      : COLOR;
                UNITY_VERTEX_INPUT_INSTANCE_ID
                UNITY_VERTEX_OUTPUT_STEREO
            };

            Varyings vert(UAttributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_TRANSFER_INSTANCE_ID(v, o);
                UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                VertexPositionInputs p = GetVertexPositionInputs(v.positionOS.xyz);
                VertexNormalInputs n = GetVertexNormalInputs(v.normalOS, v.tangentOS);
                o.positionCS = p.positionCS;
                o.positionWS = p.positionWS;
                o.normalWS = n.normalWS;
                o.tangentWS = float4(n.tangentWS, v.tangentOS.w * GetOddNegativeScale());
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap) + float2(_ScrollU, 0);
                o.posOS = v.positionOS.xyz;
                o.nOS = v.normalOS;
                o.vteam = v.uv2;
                o.color = v.color;
                o.fogCoord = ComputeFogFactor(p.positionCS.z);
                return o;
            }

            half4 frag(Varyings i, bool front : SV_IsFrontFace) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(i);
                half4 c = UnitAlbedo(i.uv, i.color, i.vteam, i.posOS, i.nOS);
                if (_Cutoff > 0.001h) clip(c.a - _Cutoff);
                float3 nWS = normalize(i.normalWS);
                if (_UseNormal > 0.5h)
                {
                    half3 nTS = UnpackNormalScale(SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, i.uv), _BumpScale);
                    float3 bit = cross(i.normalWS, i.tangentWS.xyz) * i.tangentWS.w;
                    nWS = normalize(TransformTangentToWorld(nTS, half3x3(i.tangentWS.xyz, bit, i.normalWS)));
                }
                nWS = front ? nWS : -nWS;
                half3 emis = _EmissionColor.rgb;
                if (_UseMask > 0.5h) emis += SAMPLE_TEXTURE2D(_MaskMap, sampler_MaskMap, i.uv).g * _GlowColor.rgb;
                float3 vd = GetWorldSpaceNormalizeViewDir(i.positionWS);
                if (_RimStrength > 0.001h)
                {
                    float dist = distance(_WorldSpaceCameraPos, i.positionWS);
                    half rim = pow(1.0h - saturate(abs(dot(nWS, vd))), 3.0h);
                    emis += ToLin(_TeamColor.rgb) * rim * clamp((dist - 20.0) / 110.0, 0.18, 0.7) * _RimStrength;
                }
                if (_Unlit > 0.5h)
                {
                    half3 u = c.rgb + emis;
                    return half4(MixFog(u, i.fogCoord), c.a);
                }
                InputData input = (InputData)0;
                input.positionWS = i.positionWS;
                input.normalWS = nWS;
                input.viewDirectionWS = vd;
                input.shadowCoord = TransformWorldToShadowCoord(i.positionWS);
                input.fogCoord = i.fogCoord;
                input.bakedGI = SampleSH(nWS);
                input.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(i.positionCS);
                input.shadowMask = half4(1, 1, 1, 1);
                SurfaceData s = (SurfaceData)0;
                s.albedo = c.rgb;
                s.alpha = c.a;
                s.metallic = _Metallic;
                s.smoothness = _Smoothness;
                s.normalTS = half3(0, 0, 1);
                s.occlusion = 1;
                s.emission = emis;
                half4 col = UniversalFragmentPBR(input, s);
                col.rgb = MixFog(col.rgb, i.fogCoord);
                return col;
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode" = "ShadowCaster" }
            ZWrite On
            ZTest LEqual
            ColorMask 0
            Cull [_Cull]

            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            float3 _LightDirection;
            float3 _LightPosition;
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            Varyings vert(UAttributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_TRANSFER_INSTANCE_ID(v, o);
                float3 pws = TransformObjectToWorld(v.positionOS.xyz);
                float3 nws = TransformObjectToWorldNormal(v.normalOS);
                #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                    float3 ld = normalize(_LightPosition - pws);
                #else
                    float3 ld = _LightDirection;
                #endif
                float4 pcs = TransformWorldToHClip(ApplyShadowBias(pws, nws, ld));
                #if UNITY_REVERSED_Z
                    pcs.z = min(pcs.z, UNITY_NEAR_CLIP_VALUE);
                #else
                    pcs.z = max(pcs.z, UNITY_NEAR_CLIP_VALUE);
                #endif
                o.positionCS = pcs;
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap);
                return o;
            }
            half4 frag(Varyings i) : SV_Target
            {
                if (_Cutoff > 0.001h) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a * _BaseColor.a - _Cutoff);
                return 0;
            }
            ENDHLSL
        }

        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode" = "DepthOnly" }
            ZWrite On
            ColorMask R
            Cull [_Cull]
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            struct Varyings { float4 positionCS : SV_POSITION; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            Varyings vert(UAttributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_TRANSFER_INSTANCE_ID(v, o);
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap);
                return o;
            }
            half frag(Varyings i) : SV_Target
            {
                if (_Cutoff > 0.001h) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a * _BaseColor.a - _Cutoff);
                return i.positionCS.z;
            }
            ENDHLSL
        }

        Pass
        {
            Name "DepthNormals"
            Tags { "LightMode" = "DepthNormals" }
            ZWrite On
            Cull [_Cull]
            HLSLPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fragment _ _GBUFFER_NORMALS_OCT
            #pragma multi_compile_instancing
            struct Varyings { float4 positionCS : SV_POSITION; float3 normalWS : TEXCOORD0; float2 uv : TEXCOORD1; UNITY_VERTEX_INPUT_INSTANCE_ID };
            Varyings vert(UAttributes v)
            {
                Varyings o = (Varyings)0;
                UNITY_SETUP_INSTANCE_ID(v);
                UNITY_TRANSFER_INSTANCE_ID(v, o);
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.normalWS = TransformObjectToWorldNormal(v.normalOS);
                o.uv = TRANSFORM_TEX(v.uv, _BaseMap);
                return o;
            }
            half4 frag(Varyings i, bool front : SV_IsFrontFace) : SV_Target
            {
                if (_Cutoff > 0.001h) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv).a * _BaseColor.a - _Cutoff);
                float3 n = normalize(i.normalWS);
                n = front ? n : -n;
                #if defined(_GBUFFER_NORMALS_OCT)
                    float2 oct = PackNormalOctQuadEncode(n);
                    float2 rm = saturate(oct * 0.5 + 0.5);
                    return half4(PackFloat2To888(rm), 0.0);
                #else
                    return half4(n, 0.0);
                #endif
            }
            ENDHLSL
        }
    }
    FallBack "Hidden/Universal Render Pipeline/FallbackError"
}
