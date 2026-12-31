import * as THREE from 'three';

/**
 * Fast, mobile-GPU-friendly anatomical local-space PBR fur coat shader.
 * Preserves the active breed's real 3D geometry, normal/roughness maps, micro fur detail,
 * eyes, and pink nose while rendering authentic coats (tabby stripes, silver/golden shaded
 * dorsal tipping, calico patches, colourpoint mask, tuxedo bib, blue, chocolate).
 *
 * Uses pure trigonometric fBM (zero lattice hash loops) + ssRev(hi, lo, x) safe helper
 * so every WebGL2 GPU (iOS Safari, Android Chrome, Desktop) stays fast and glitch-free.
 */
export function applyCoatShader(material, {
  boxMin,
  boxSize,
  headDir = [0, 1],
  coatMode = 0,
  avgLum = 0.35,
  eyeMode = 0,
  defaultTint = '#ffffff',
  hairless = false
}) {
  const hd = new THREE.Vector2(headDir[0], headDir[1]).normalize();
  const baseTint = new THREE.Color(defaultTint);

  const uniforms = {
    uBoxMin: { value: boxMin.clone() },
    uBoxSize: { value: boxSize.clone().max(new THREE.Vector3(0.001, 0.001, 0.001)) },
    uHeadDir: { value: hd },
    uCoatMode: { value: coatMode },
    uAvgLum: { value: avgLum },
    uEyeMode: { value: eyeMode },
    uHairless: { value: hairless ? 1.0 : 0.0 },
    uDefaultTint: { value: baseTint }
  };

  material.userData.coatUniforms = uniforms;
  material.customProgramCacheKey = () => 'skycat_coat_v3';

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCatObjPos;
        varying vec3 vCatObjNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCatObjPos = position;
        vCatObjNormal = normalize(normal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uBoxMin;
        uniform vec3 uBoxSize;
        uniform vec2 uHeadDir;
        uniform int uCoatMode;
        uniform float uAvgLum;
        uniform int uEyeMode;
        uniform float uHairless;
        uniform vec3 uDefaultTint;
        varying vec3 vCatObjPos;
        varying vec3 vCatObjNormal;

        float ssRev(float hi, float lo, float x) {
          return 1.0 - smoothstep(lo, hi, x);
        }

        vec3 srgb2lin(vec3 c) {
          return pow(max(c, vec3(0.0001)), vec3(2.2));
        }

        // Ultra-fast smooth organic noise (zero loop / hash overhead on mobile WebGL)
        float fastOrg(vec3 p) {
          float a = sin(p.x * 1.7 + sin(p.z * 2.1 + p.y * 1.3));
          float b = cos(p.y * 2.3 + sin(p.x * 1.9 - p.z * 1.7));
          float c = sin(p.z * 2.9 + cos(p.x * 2.4 + p.y * 2.0));
          return clamp((a + b + c) * 0.1667 + 0.5, 0.0, 1.0);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec3 orig = diffuseColor.rgb;
          vec3 origS = pow(max(orig, vec3(0.0001)), vec3(1.0 / 2.2));
          float maxC = max(origS.r, max(origS.g, origS.b));
          float minC = min(origS.r, min(origS.g, origS.b));
          float sat = (maxC > 0.001) ? (maxC - minC) / maxC : 0.0;
          float origLum = dot(orig, vec3(0.2126, 0.7152, 0.0722));
          float origLumS = dot(origS, vec3(0.299, 0.587, 0.114));

          vec3 nPos = (vCatObjPos - uBoxMin) / uBoxSize;
          vec3 centered = vCatObjPos - (uBoxMin + uBoxSize * 0.5);
          float h = clamp(nPos.y, 0.0, 1.0);
          vec2 hDir = normalize(uHeadDir);
          vec2 sDir = vec2(hDir.y, -hDir.x);
          float maxHoriz = max(0.001, max(uBoxSize.x, uBoxSize.z) * 0.5);
          float fwd = dot(centered.xz, hDir) / maxHoriz;
          float side = dot(centered.xz, sDir) / maxHoriz;

          vec3 nrm = normalize(vCatObjNormal);
          float up = nrm.y;
          float frontDot = dot(nrm.xz, hDir);

          // Protect eyes and pink nose in the upper front face region
          float inFaceZone = smoothstep(0.48, 0.62, h) * smoothstep(0.05, 0.30, fwd) * smoothstep(0.05, 0.38, frontDot);
          float isEye = 0.0;
          if (uEyeMode == 0) {
            // Strict green iris check so warm brown/tan fur around kitten face never leaks
            isEye = inFaceZone * smoothstep(0.06, 0.14, origS.g - origS.b) * smoothstep(-0.02, 0.05, origS.g - origS.r) * smoothstep(0.20, 0.36, sat);
            isEye = max(isEye, smoothstep(0.56, 0.68, h) * smoothstep(0.05, 0.14, origS.g - origS.r) * smoothstep(0.22, 0.36, sat));
          } else if (uEyeMode == 1) {
            isEye = smoothstep(0.52, 0.66, h) * smoothstep(0.08, 0.22, origS.b - origS.r) * smoothstep(0.18, 0.36, sat);
          } else if (uEyeMode == 2) {
            isEye = inFaceZone * smoothstep(0.26, 0.48, sat) * smoothstep(0.08, 0.22, origS.r - origS.b) * smoothstep(0.18, 0.38, origLumS);
          } else if (uEyeMode == 3) {
            isEye = smoothstep(0.38, 0.56, h) * smoothstep(0.05, 0.32, fwd) * ssRev(0.68, 0.42, origLumS) * smoothstep(0.14, 0.30, sat);
          }
          float isNose = inFaceZone * smoothstep(0.22, 0.38, sat) * smoothstep(0.11, 0.24, origS.r - origS.g) * (1.0 - step(0.84, h)) * smoothstep(0.45, 0.72, frontDot);
          float keepOrig = clamp(max(isEye, isNose * 0.8), 0.0, 1.0);

          if (uCoatMode == 0) {
            diffuseColor.rgb = mix(orig * uDefaultTint, orig, keepOrig);
          } else {
            float rel = (origLum + 0.02) / (uAvgLum + 0.02);
            float micro = clamp(mix(1.0, rel, 0.40), 0.64, 1.26);
            float n1 = fastOrg(vec3(side * 2.2, h * 2.0, fwd * 2.2));
            float n2 = fastOrg(vec3(side * 4.8 + 1.7, h * 4.4, fwd * 4.8 - 2.3));

            float softBelly = ssRev(0.18, -0.42, up) * ssRev(0.58, 0.12, h);
            float chestBib = smoothstep(0.20, 0.65, frontDot) * ssRev(0.24, 0.04, abs(side)) * ssRev(0.66, 0.42, h) * smoothstep(0.14, 0.28, h);
            float muzzleLight = smoothstep(0.35, 0.66, fwd) * ssRev(0.24, 0.02, abs(side)) * ssRev(0.70, 0.56, h) * smoothstep(0.42, 0.54, h);

            vec3 outSrgb = origS;

            if (uCoatMode <= 3) {
              // Mackerel tabby stripe mask (rib stripes + dorsal line + forehead M + leg/tail rings)
              float stripeCoord = fwd * 14.0 + sin(h * 11.0) * 1.2 + n1 * 2.0 + abs(side) * 3.0;
              float flankStripes = smoothstep(0.26, 0.74, sin(stripeCoord * 1.55) * 0.5 + 0.5);
              float dorsalLine = ssRev(0.24, 0.03, abs(side)) * ssRev(0.35, -0.05, frontDot);
              float legRings = ssRev(0.36, 0.08, h) * smoothstep(0.34, 0.74, sin(h * 44.0 + n2 * 2.0) * 0.5 + 0.5);
              float tailRings = ssRev(-0.30, -0.66, fwd) * smoothstep(0.34, 0.74, sin(fwd * 28.0 + h * 18.0 + n1 * 1.6) * 0.5 + 0.5);
              float headM = smoothstep(0.66, 0.80, h) * smoothstep(0.16, 0.52, fwd) * smoothstep(0.30, 0.72, sin(side * 24.0 + h * 9.0) * 0.5 + 0.5);
              float chestNecklace = smoothstep(0.28, 0.62, frontDot) * smoothstep(0.42, 0.58, h) * ssRev(0.68, 0.56, h) * smoothstep(0.35, 0.72, sin(h * 38.0 + abs(side) * 8.0) * 0.5 + 0.5);
              float tabbyMask = clamp(max(max(flankStripes * 0.84, dorsalLine * 0.90), max(max(legRings * 0.80, tailRings * 0.88), max(headM * 0.84, chestNecklace * 0.68))), 0.0, 1.0);

              if (uCoatMode == 1) {
                // 橘貓
                vec3 baseCol = vec3(0.88, 0.54, 0.24);
                vec3 stripeCol = vec3(0.56, 0.23, 0.08);
                vec3 creamCol = vec3(0.95, 0.88, 0.76);
                outSrgb = mix(baseCol, stripeCol, tabbyMask * (0.68 + 0.24 * n2));
                float lightZone = clamp(softBelly * 0.68 + chestBib * 0.85 + muzzleLight * 0.75 + ssRev(0.12, 0.0, h) * 0.55, 0.0, 1.0);
                outSrgb = mix(outSrgb, creamCol, lightZone * (1.0 - uHairless * 0.6));
              } else if (uCoatMode == 2) {
                // 棕色虎斑 (rich chestnut brown with dark espresso STRIPES — NOT spots)
                vec3 baseCol = vec3(0.57, 0.41, 0.27);
                vec3 stripeCol = vec3(0.15, 0.09, 0.05);
                vec3 chinCol = vec3(0.84, 0.75, 0.63);
                outSrgb = mix(baseCol, stripeCol, tabbyMask * (0.78 + 0.20 * n2));
                float lightZone = clamp(softBelly * 0.55 + chestBib * 0.68 + muzzleLight * 0.70, 0.0, 1.0);
                outSrgb = mix(outSrgb, chinCol, lightZone * 0.8);
              } else {
                // 銀虎斑
                vec3 baseCol = vec3(0.76, 0.79, 0.83);
                vec3 stripeCol = vec3(0.13, 0.15, 0.19);
                vec3 paleCol = vec3(0.91, 0.93, 0.95);
                outSrgb = mix(baseCol, stripeCol, tabbyMask * (0.78 + 0.20 * n2));
                outSrgb = mix(outSrgb, paleCol, clamp(chestBib * 0.6 + muzzleLight * 0.6 + softBelly * 0.5, 0.0, 1.0));
              }
            } else if (uCoatMode == 4) {
              // 銀影 (Silver Shaded: white body + charcoal-silver dorsal/ear/tail tipping)
              vec3 whiteCol = vec3(0.95, 0.96, 0.98);
              vec3 tipCol = vec3(0.28, 0.32, 0.39);
              float dorsal = smoothstep(-0.08, 0.72, up) * smoothstep(0.20, 0.62, h);
              float tailTip = ssRev(-0.22, -0.78, fwd);
              float earTip = smoothstep(0.80, 0.95, h);
              float flankDust = smoothstep(0.30, 0.86, h) * (1.0 - smoothstep(0.35, 0.82, frontDot)) * 0.56;
              float shade = clamp(max(max(dorsal * 0.88, tailTip * 0.82), max(earTip * 0.76, flankDust)), 0.0, 1.0);
              shade *= smoothstep(0.12, 0.90, 0.45 + n2 * 0.70);
              shade *= (1.0 - clamp(chestBib + softBelly, 0.0, 1.0) * 0.92);
              outSrgb = mix(whiteCol, tipCol, shade * 0.90);
            } else if (uCoatMode == 5) {
              // 金影 (Golden Shaded: cream belly/chest + warm apricot-gold dorsal/ear/tail tipping)
              vec3 creamCol = vec3(0.99, 0.95, 0.86);
              vec3 midGold = vec3(0.86, 0.61, 0.28);
              vec3 deepGold = vec3(0.56, 0.34, 0.12);
              float dorsal = smoothstep(-0.10, 0.72, up) * smoothstep(0.18, 0.58, h);
              float tailTip = ssRev(-0.22, -0.78, fwd);
              float earTip = smoothstep(0.80, 0.95, h);
              float flankGold = smoothstep(0.26, 0.85, h) * (1.0 - smoothstep(0.35, 0.85, frontDot)) * 0.64;
              float shade = clamp(max(max(dorsal * 0.92, tailTip * 0.85), max(earTip * 0.80, flankGold)), 0.0, 1.0);
              shade *= smoothstep(0.10, 0.90, 0.48 + n2 * 0.68);
              shade *= (1.0 - clamp(chestBib + softBelly, 0.0, 1.0) * 0.90);
              vec3 goldCol = mix(midGold, deepGold, smoothstep(0.45, 0.95, shade));
              outSrgb = mix(creamCol, goldCol, shade);
            } else if (uCoatMode == 6) {
              // 三花 (Calico)
              vec3 whiteCol = vec3(0.94, 0.92, 0.88);
              vec3 orgCol = vec3(0.86, 0.42, 0.13);
              vec3 blkCol = vec3(0.10, 0.10, 0.12);
              float pOrg = fastOrg(vec3(side * 1.9 + 1.1, h * 2.1, fwd * 1.8 - 0.6));
              float pBlk = fastOrg(vec3(side * 2.0 - 2.3, h * 1.9 + 1.4, fwd * 2.0 + 1.7));
              float underWhite = clamp(softBelly * 0.85 + chestBib * 0.95 + muzzleLight * 0.80 + ssRev(0.14, 0.02, h) * 0.85, 0.0, 1.0);
              float topMask = smoothstep(0.12, 0.40, h) * (1.0 - underWhite);
              outSrgb = whiteCol;
              outSrgb = mix(outSrgb, orgCol, smoothstep(0.48, 0.56, pOrg) * topMask);
              outSrgb = mix(outSrgb, blkCol, smoothstep(0.55, 0.63, pBlk) * topMask);
            } else if (uCoatMode == 7) {
              // 重點色 (Colourpoint)
              vec3 bodyCol = vec3(0.91, 0.86, 0.77);
              vec3 sealCol = vec3(0.20, 0.13, 0.09);
              float faceMask = smoothstep(0.14, 0.58, fwd) * smoothstep(0.44, 0.66, h) * smoothstep(-0.12, 0.52, frontDot);
              float ears = smoothstep(0.76, 0.93, h);
              float paws = ssRev(0.24, 0.03, h);
              float tail = ssRev(-0.22, -0.72, fwd);
              float pt = clamp(max(max(faceMask * 0.96, ears * 0.96), max(paws * 0.88, tail * 0.96)), 0.0, 1.0);
              outSrgb = mix(bodyCol, sealCol, pt);
            } else if (uCoatMode == 8) {
              // 乳牛 (Tuxedo)
              vec3 blkCol = vec3(0.10, 0.11, 0.14);
              vec3 whtCol = vec3(0.94, 0.93, 0.90);
              float whiteMask = clamp(max(
                max(chestBib * 1.15, softBelly * 0.95),
                max(muzzleLight * 1.05, ssRev(0.17, 0.07, h))
              ), 0.0, 1.0);
              outSrgb = mix(blkCol, whtCol, smoothstep(0.32, 0.58, whiteMask));
            } else if (uCoatMode == 9) {
              // 藍灰
              vec3 baseCol = vec3(0.38, 0.44, 0.52);
              vec3 silverEdge = vec3(0.54, 0.60, 0.68);
              float sheen = clamp(smoothstep(0.2, 0.9, up) * 0.45 + (n2 - 0.5) * 0.25, 0.0, 1.0);
              outSrgb = mix(baseCol, silverEdge, sheen * 0.65);
            } else if (uCoatMode == 10) {
              // 朱古力
              vec3 baseCol = vec3(0.30, 0.18, 0.12);
              vec3 warmMid = vec3(0.46, 0.29, 0.19);
              float sheen = clamp(smoothstep(0.15, 0.85, up) * 0.4 + (n2 - 0.5) * 0.2, 0.0, 1.0);
              outSrgb = mix(baseCol, warmMid, sheen * 0.65);
            }

            vec3 paintedLin = srgb2lin(clamp(outSrgb, 0.0, 1.0)) * micro;
            diffuseColor.rgb = mix(paintedLin, orig, keepOrig);
          }
        }`
      );
  };
  material.needsUpdate = true;
}
