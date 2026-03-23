export const RENDERING_PROFILES = {
  desktopUltra: {
    target: "desktop",
    backend: "directx12-or-vulkan",
    rayTracing: true,
    dynamicLighting: "lumen-or-ddgi",
    shadows: "virtual-shadow-maps",
    reflections: "hybrid-rt",
    particles: "high",
    textureBudgetGb: 8,
    npcBudget: 48,
    postProcessing: "cinematic"
  },
  desktopBalanced: {
    target: "desktop",
    backend: "directx12-or-vulkan",
    rayTracing: false,
    dynamicLighting: "screen-space-plus-probes",
    shadows: "cascaded",
    reflections: "ssr-plus-probes",
    particles: "medium",
    textureBudgetGb: 4,
    npcBudget: 28,
    postProcessing: "balanced"
  },
  webHigh: {
    target: "web",
    backend: "webgpu",
    rayTracing: false,
    dynamicLighting: "clustered-forward",
    shadows: "pcf",
    reflections: "reflection-probes",
    particles: "medium",
    textureBudgetGb: 2,
    npcBudget: 18,
    postProcessing: "compact"
  },
  webFallback: {
    target: "web",
    backend: "webgl2",
    rayTracing: false,
    dynamicLighting: "forward",
    shadows: "single-cascade",
    reflections: "baked",
    particles: "low",
    textureBudgetGb: 1,
    npcBudget: 10,
    postProcessing: "minimal"
  }
};

export function selectRenderingProfile(target = "desktop", capabilities = {}) {
  if (target === "web") {
    return capabilities.webgpu ? RENDERING_PROFILES.webHigh : RENDERING_PROFILES.webFallback;
  }

  const desktopBudget = (capabilities.deviceMemory ?? 8) >= 8 && (capabilities.hardwareConcurrency ?? 8) >= 8;
  return desktopBudget ? RENDERING_PROFILES.desktopUltra : RENDERING_PROFILES.desktopBalanced;
}
