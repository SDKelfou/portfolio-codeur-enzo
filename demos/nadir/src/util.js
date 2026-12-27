import * as THREE from "three";
import { COMMON } from "./glsl.js";

export const U = (v) => ({ value: v });
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function patch(mat, shared, { vert = "", frag = "", head = "", uniforms = {}, caustics = 1 } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, uniforms);
    const decl = COMMON.replace("precision highp float;", "").replace("precision highp sampler3D;", "") + head;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nprecision highp sampler3D;\n${decl}\nvarying vec3 vW;varying vec3 vL;varying float vId;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvL=position;vId=0.;\n#ifdef USE_INSTANCING\nvId=fract(dot(instanceMatrix[3].xyz,vec3(.137,.317,.731)));\n#endif\n${vert}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvW=(modelMatrix*wp_).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nprecision highp sampler3D;\n${decl}\nuniform float uCaustic;varying vec3 vW;varying vec3 vL;varying float vId;`)
      .replace("#include <opaque_fragment>", `
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        ${caustics ? "if(vW.y<0.&&uCaustic>.001){float cs=caustic(vW.xz-uSun.xz*vW.y*.3);outgoingLight+=diffuseColor.rgb*cs*sat(wn.y*.7+.35)*uCaustic*exp(vW.y*.022)*vec3(1.3,1.6,1.5);}" : ""}
        ${frag}
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => vert + frag + head + caustics;
  return mat;
}
