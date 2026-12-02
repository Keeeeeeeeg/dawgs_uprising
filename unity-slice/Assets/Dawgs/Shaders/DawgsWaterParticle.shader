// Dawgs Uprising -> Unity: spray, droplets and mist for DawgsWater (premultiplied alpha, lit by the sun and sky,
// faded where it meets the ground, fogged). _Premul: the texture is already premultiplied (the web game's spray sheet).
Shader "Dawgs/WaterParticle"
{
    Properties
    {
        _MainTex ("Texture", 2D) = "white" {}
        _Premul ("Texture Premultiplied", Float) = 0
        _Soft ("Soft Edge (m)", Float) = 0.8
    }
    SubShader
    {
        Tags { "RenderType" = "Transparent" "Queue" = "Transparent" "RenderPipeline" = "UniversalPipeline" "IgnoreProjector" = "True" }
        Pass
        {
            Tags { "LightMode" = "UniversalForward" }
            Blend One OneMinusSrcAlpha
            ZWrite Off Cull Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
            CBUFFER_START(UnityPerMaterial)
                float4 _MainTex_ST; half _Premul; half _Soft;
            CBUFFER_END
            struct A { float4 pos : POSITION; half4 col : COLOR; float2 uv : TEXCOORD0; };
            struct V { float4 pos : SV_POSITION; half4 col : COLOR; float2 uv : TEXCOORD0; float4 scr : TEXCOORD1; half fog : TEXCOORD2; };
            V vert(A v)
            {
                V o; o.pos = TransformObjectToHClip(v.pos.xyz); o.col = v.col; o.uv = TRANSFORM_TEX(v.uv, _MainTex);
                o.scr = ComputeScreenPos(o.pos); o.fog = ComputeFogFactor(o.pos.z); return o;
            }
            half4 frag(V i) : SV_Target
            {
                half4 t = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv);
                Light sun = GetMainLight();
                half3 light = SampleSH(half3(0, 1, 0)) * 0.55h + sun.color * 0.42h;
                half a = t.a * i.col.a;
                float2 suv = i.scr.xy / i.scr.w;
                float sceneZ = LinearEyeDepth(SampleSceneDepth(suv), _ZBufferParams);
                a *= saturate((sceneZ - i.scr.w) / max(0.05h, _Soft));
                half3 rgb = (_Premul > 0.5h ? t.rgb * i.col.a * saturate((sceneZ - i.scr.w) / max(0.05h, _Soft)) : t.rgb * a) * i.col.rgb * light;
                rgb = MixFogColor(rgb, unity_FogColor.rgb * a, i.fog);
                return half4(rgb, a);
            }
            ENDHLSL
        }
    }
}
