import * as THREE from "three";

import { BODY_JOINTS } from "../../motion/pipeline.js";

function remapJoint(point, root) {
  if (!point || !root) {
    return null;
  }

  return new THREE.Vector3(
    (root.x - point.x) * 2.2,
    (root.y - point.y) * 2.5 + 0.95,
    (root.z - point.z) * 2.4
  );
}

function createMaterial(color, emissive, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: options.emissiveIntensity ?? 0.18,
    roughness: options.roughness ?? 0.58,
    metalness: options.metalness ?? 0.08
  });
}

function alignLimb(mesh, start, end, thickness = 1) {
  if (!mesh || !start || !end) {
    if (mesh) {
      mesh.visible = false;
    }
    return;
  }

  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  if (length < 0.001) {
    mesh.visible = false;
    return;
  }

  mesh.visible = true;
  mesh.position.copy(start).lerp(end, 0.5);
  mesh.scale.set(thickness, length, thickness);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
}

function averageVectors(vectors) {
  const filtered = vectors.filter(Boolean);
  if (!filtered.length) {
    return null;
  }

  const sum = filtered.reduce((accumulator, vector) => accumulator.add(vector), new THREE.Vector3());
  return sum.multiplyScalar(1 / filtered.length);
}

function hashId(value = "") {
  return [...value].reduce((sum, character) => sum + character.charCodeAt(0), 0);
}

function createHumanoid(palette = {}) {
  const resolved = {
    skin: palette.skin ?? "#d6b29d",
    hair: palette.hair ?? "#251915",
    top: palette.top ?? "#2a5467",
    outer: palette.outer ?? "#4f7188",
    pants: palette.pants ?? "#242d35",
    shoes: palette.shoes ?? "#151a21",
    accent: palette.accent ?? "#86ddff",
    eye: palette.eye ?? "#0a1015"
  };

  const root = new THREE.Group();
  const avatar = { root, palette: resolved };

  avatar.shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 28),
    new THREE.MeshBasicMaterial({ color: 0x051015, transparent: true, opacity: 0.34 })
  );
  avatar.shadowDisc.rotation.x = -Math.PI / 2;
  avatar.shadowDisc.position.y = 0.03;
  root.add(avatar.shadowDisc);

  avatar.pelvis = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.15, 0.28, 4, 10),
    createMaterial(resolved.pants, "#0c1319", { roughness: 0.74 })
  );
  avatar.abdomen = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.17, 0.32, 4, 10),
    createMaterial(resolved.top, "#102836", { roughness: 0.66 })
  );
  avatar.torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.21, 0.5, 4, 10),
    createMaterial(resolved.top, "#102b39", { roughness: 0.54 })
  );
  avatar.outerShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    createMaterial(resolved.outer, "#13374a", { emissiveIntensity: 0.24, roughness: 0.42 })
  );
  avatar.outerShell.rotation.x = Math.PI;
  avatar.neck = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.055, 0.08, 4, 8),
    createMaterial(resolved.skin, "#3a251f", { roughness: 0.42, metalness: 0.02 })
  );

  avatar.headGroup = new THREE.Group();
  avatar.head = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 14),
    createMaterial(resolved.skin, "#36211d", { roughness: 0.4, metalness: 0.02 })
  );
  avatar.hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 14, 12, 0, Math.PI * 2, 0, Math.PI / 1.75),
    createMaterial(resolved.hair, "#100907", { roughness: 0.86 })
  );
  avatar.hair.position.y = 0.028;
  avatar.leftEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 8, 8),
    createMaterial("#f7f7f7", "#161616", { roughness: 0.12, metalness: 0.04 })
  );
  avatar.rightEye = avatar.leftEye.clone();
  avatar.leftEye.position.set(-0.058, 0.02, 0.145);
  avatar.rightEye.position.set(0.058, 0.02, 0.145);
  avatar.leftIris = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 8, 8),
    createMaterial(resolved.eye, "#000000", { roughness: 0.18 })
  );
  avatar.rightIris = avatar.leftIris.clone();
  avatar.leftIris.position.set(-0.058, 0.02, 0.158);
  avatar.rightIris.position.set(0.058, 0.02, 0.158);
  avatar.leftBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.012, 0.012),
    createMaterial(resolved.hair, "#0c0908", { roughness: 0.88 })
  );
  avatar.rightBrow = avatar.leftBrow.clone();
  avatar.leftBrow.position.set(-0.058, 0.078, 0.138);
  avatar.rightBrow.position.set(0.058, 0.078, 0.138);
  avatar.nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.018, 0.055, 10),
    createMaterial(resolved.skin, "#36211d", { roughness: 0.46 })
  );
  avatar.nose.position.set(0, -0.008, 0.162);
  avatar.nose.rotation.x = Math.PI / 2;
  avatar.mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.01, 0.014),
    createMaterial("#6e322e", "#220b08", { roughness: 0.68 })
  );
  avatar.mouth.position.set(0, -0.075, 0.14);

  avatar.headGroup.add(
    avatar.head,
    avatar.hair,
    avatar.leftEye,
    avatar.rightEye,
    avatar.leftIris,
    avatar.rightIris,
    avatar.leftBrow,
    avatar.rightBrow,
    avatar.nose,
    avatar.mouth
  );

  avatar.leftUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.42, 4, 10),
    createMaterial(resolved.outer, "#0f2230", { roughness: 0.56 })
  );
  avatar.leftLowerArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.4, 4, 10),
    createMaterial(resolved.skin, "#3a251f", { roughness: 0.46, metalness: 0.02 })
  );
  avatar.rightUpperArm = avatar.leftUpperArm.clone();
  avatar.rightLowerArm = avatar.leftLowerArm.clone();
  avatar.leftUpperLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.1, 0.56, 4, 10),
    createMaterial(resolved.pants, "#0d1116", { roughness: 0.76 })
  );
  avatar.leftLowerLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.078, 0.52, 4, 10),
    createMaterial(resolved.pants, "#0d1116", { roughness: 0.72 })
  );
  avatar.rightUpperLeg = avatar.leftUpperLeg.clone();
  avatar.rightLowerLeg = avatar.leftLowerLeg.clone();
  avatar.leftHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 10, 10),
    createMaterial(resolved.skin, "#3a251f", { roughness: 0.42, metalness: 0.02 })
  );
  avatar.rightHand = avatar.leftHand.clone();
  avatar.leftFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.34),
    createMaterial(resolved.shoes, "#05080b", { roughness: 0.88 })
  );
  avatar.rightFoot = avatar.leftFoot.clone();

  root.add(
    avatar.pelvis,
    avatar.abdomen,
    avatar.torso,
    avatar.outerShell,
    avatar.neck,
    avatar.headGroup,
    avatar.leftUpperArm,
    avatar.leftLowerArm,
    avatar.rightUpperArm,
    avatar.rightLowerArm,
    avatar.leftUpperLeg,
    avatar.leftLowerLeg,
    avatar.rightUpperLeg,
    avatar.rightLowerLeg,
    avatar.leftHand,
    avatar.rightHand,
    avatar.leftFoot,
    avatar.rightFoot
  );

  return avatar;
}

function updateHumanoidFromPose(avatar, pose, options = {}) {
  const pelvis = pose.pelvis;
  const spine = pose.spine ?? averageVectors([pose.pelvis, pose.chest]);
  const chest = pose.chest;
  const neck = pose.neck ?? averageVectors([pose.chest, pose.head]);
  const head = pose.head;
  const leftShoulder = pose.leftShoulder;
  const leftElbow = pose.leftElbow;
  const leftWrist = pose.leftWrist;
  const rightShoulder = pose.rightShoulder;
  const rightElbow = pose.rightElbow;
  const rightWrist = pose.rightWrist;
  const leftHip = pose.leftHip;
  const leftKnee = pose.leftKnee;
  const leftAnkle = pose.leftAnkle;
  const rightHip = pose.rightHip;
  const rightKnee = pose.rightKnee;
  const rightAnkle = pose.rightAnkle;

  if (!pelvis || !chest || !head) {
    avatar.root.visible = false;
    return;
  }

  avatar.root.visible = true;
  avatar.shadowDisc.scale.setScalar(
    0.92 + Math.abs((leftAnkle?.y ?? 0) - (rightAnkle?.y ?? 0)) * 0.11 + (options.movementIntensity ?? 0) * 0.08
  );

  const shoulderSpan = leftShoulder && rightShoulder ? leftShoulder.distanceTo(rightShoulder) : 0.52;
  const hipSpan = leftHip && rightHip ? leftHip.distanceTo(rightHip) : 0.34;
  const spinePoint = spine ?? pelvis.clone().lerp(chest, 0.5);

  avatar.pelvis.position.copy(pelvis);
  avatar.pelvis.scale.set(1 + hipSpan * 0.45, 1, 1);

  alignLimb(avatar.abdomen, pelvis, spinePoint, Math.max(0.95, hipSpan * 2.2));
  alignLimb(avatar.torso, spinePoint, chest, Math.max(1.02, shoulderSpan * 1.7));
  avatar.outerShell.position.copy(chest).add(new THREE.Vector3(0, -0.03, 0.12));
  avatar.outerShell.scale.set(1 + shoulderSpan * 0.24, 1.08, 0.92);

  alignLimb(avatar.neck, neck ?? chest, head.clone().lerp(neck ?? chest, 0.55), Math.max(0.82, shoulderSpan * 0.55));

  avatar.headGroup.position.copy(head);
  avatar.headGroup.rotation.set(
    options.headRotation?.x ?? 0,
    options.headRotation?.y ?? 0,
    options.headRotation?.z ?? 0
  );

  alignLimb(avatar.leftUpperArm, leftShoulder, leftElbow, Math.max(0.86, shoulderSpan * 1.45));
  alignLimb(avatar.leftLowerArm, leftElbow, leftWrist, Math.max(0.72, shoulderSpan * 1.08));
  alignLimb(avatar.rightUpperArm, rightShoulder, rightElbow, Math.max(0.86, shoulderSpan * 1.45));
  alignLimb(avatar.rightLowerArm, rightElbow, rightWrist, Math.max(0.72, shoulderSpan * 1.08));
  alignLimb(avatar.leftUpperLeg, leftHip, leftKnee, Math.max(0.98, hipSpan * 2.6));
  alignLimb(avatar.leftLowerLeg, leftKnee, leftAnkle, Math.max(0.84, hipSpan * 1.95));
  alignLimb(avatar.rightUpperLeg, rightHip, rightKnee, Math.max(0.98, hipSpan * 2.6));
  alignLimb(avatar.rightLowerLeg, rightKnee, rightAnkle, Math.max(0.84, hipSpan * 1.95));

  if (leftWrist) {
    avatar.leftHand.visible = true;
    avatar.leftHand.position.copy(leftWrist);
  } else {
    avatar.leftHand.visible = false;
  }

  if (rightWrist) {
    avatar.rightHand.visible = true;
    avatar.rightHand.position.copy(rightWrist);
  } else {
    avatar.rightHand.visible = false;
  }

  if (leftAnkle) {
    avatar.leftFoot.visible = true;
    avatar.leftFoot.position.copy(leftAnkle).add(new THREE.Vector3(0, -0.03, 0.09));
    avatar.leftFoot.rotation.set(0, 0, 0);
  } else {
    avatar.leftFoot.visible = false;
  }

  if (rightAnkle) {
    avatar.rightFoot.visible = true;
    avatar.rightFoot.position.copy(rightAnkle).add(new THREE.Vector3(0, -0.03, 0.09));
    avatar.rightFoot.rotation.set(0, 0, 0);
  } else {
    avatar.rightFoot.visible = false;
  }

  avatar.leftIris.position.z = 0.157;
  avatar.rightIris.position.z = 0.157;
}

function buildNpcPose(npc, timeMs) {
  const seed = hashId(npc.id) * 0.013;
  const gaitMode = ["flank", "patrol", "investigate", "flee"].includes(npc.state) ? 1 : npc.state === "cover" ? 0.3 : 0.18;
  const phase = timeMs / (npc.state === "flee" ? 170 : 240) + seed;
  const stride = Math.sin(phase) * 0.22 * gaitMode;
  const counterStride = Math.sin(phase + Math.PI) * 0.22 * gaitMode;
  const armSwing = stride * 0.95;
  const crouched = npc.state === "cover";
  const pelvisY = crouched ? 0.95 : 1.04;
  const chestYOffset = crouched ? 0.74 : 0.9;
  const headYOffset = crouched ? 1.36 : 1.55;

  return {
    pelvis: new THREE.Vector3(0, pelvisY, 0),
    spine: new THREE.Vector3(0, pelvisY + 0.42, crouched ? -0.02 : 0.02),
    chest: new THREE.Vector3(0, pelvisY + chestYOffset, crouched ? 0.03 : 0.05),
    neck: new THREE.Vector3(0, pelvisY + chestYOffset + 0.18, crouched ? 0.03 : 0.04),
    head: new THREE.Vector3(0, pelvisY + headYOffset, crouched ? 0.04 : 0.05),
    leftShoulder: new THREE.Vector3(-0.3, pelvisY + chestYOffset - 0.06, 0.03),
    leftElbow: new THREE.Vector3(-0.48, pelvisY + chestYOffset - 0.34, 0.08 + armSwing),
    leftWrist: new THREE.Vector3(-0.56, pelvisY + chestYOffset - 0.66, 0.06 + armSwing * 1.35),
    rightShoulder: new THREE.Vector3(0.3, pelvisY + chestYOffset - 0.06, 0.03),
    rightElbow: new THREE.Vector3(0.48, pelvisY + chestYOffset - 0.34, 0.08 - armSwing),
    rightWrist: new THREE.Vector3(0.56, pelvisY + chestYOffset - 0.66, 0.06 - armSwing * 1.35),
    leftHip: new THREE.Vector3(-0.16, pelvisY - 0.08, 0),
    leftKnee: new THREE.Vector3(-0.17, 0.55 + (crouched ? -0.12 : 0), -stride * 0.55),
    leftAnkle: new THREE.Vector3(-0.16, 0.07, stride * 0.58),
    rightHip: new THREE.Vector3(0.16, pelvisY - 0.08, 0),
    rightKnee: new THREE.Vector3(0.17, 0.55 + (crouched ? -0.12 : 0), -counterStride * 0.55),
    rightAnkle: new THREE.Vector3(0.16, 0.07, counterStride * 0.58),
    headRotation: {
      x: crouched ? -0.12 : 0.03,
      y: npc.type === "civilian" ? Math.sin(phase * 0.35) * 0.16 : Math.sin(phase * 0.18) * 0.08,
      z: Math.sin(phase * 0.26) * 0.04
    },
    movementIntensity: gaitMode
  };
}

function createBuilding(width, height, depth, palette) {
  const group = new THREE.Group();

  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    createMaterial(palette.body, palette.emissive, { roughness: 0.84, metalness: 0.12, emissiveIntensity: 0.12 })
  );
  tower.position.y = height / 2;
  group.add(tower);

  for (let index = 0; index < 4; index += 1) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.14, height * 0.55),
      new THREE.MeshBasicMaterial({ color: palette.window, transparent: true, opacity: 0.18 })
    );
    strip.position.set(
      -width * 0.28 + index * width * 0.18,
      height * 0.52,
      depth * 0.501
    );
    group.add(strip);
  }

  return group;
}

function createStreetLamp(height = 3.2) {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.05, height, 10),
    createMaterial("#2b373f", "#081014", { roughness: 0.82, metalness: 0.18 })
  );
  pole.position.y = height / 2;
  group.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.03, 0.03),
    createMaterial("#36454e", "#0b151a", { roughness: 0.78, metalness: 0.12 })
  );
  arm.position.set(0.18, height - 0.1, 0);
  group.add(arm);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    createMaterial("#f7dba6", "#f1bc6d", { emissiveIntensity: 0.44, roughness: 0.26 })
  );
  lamp.position.set(0.38, height - 0.18, 0);
  group.add(lamp);

  return group;
}

export class ThreeSceneRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#08141d");
    this.scene.fog = new THREE.Fog("#08141d", 16, 42);
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    this.camera.position.set(0, 4, 7);
    this.playerGroup = new THREE.Group();
    this.playerJointTargets = new Map();
    this.playerAvatar = createHumanoid({
      skin: "#d9b39a",
      hair: "#201612",
      top: "#294e5e",
      outer: "#54768c",
      pants: "#202830",
      shoes: "#151920",
      accent: "#87dcff"
    });
    this.npcMeshes = new Map();
    this.coverMeshes = new Map();
    this.propMeshes = new Map();
    this.safeZoneGroup = null;
    this.safeZonePulse = null;
    this.safeZoneColumn = null;
    this.roadSurface = null;
    this.roadMarks = [];
    this.lastResize = { width: 0, height: 0, pixelRatio: 0 };
    this.tempVector = new THREE.Vector3();
    this.createEnvironment();
    this.createPlayerRig();
  }

  createEnvironment() {
    const ambient = new THREE.HemisphereLight(0xbfeeff, 0x091117, 1.14);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xf3fbff, 1.34);
    this.keyLight.position.set(7, 10, 5);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x87cfff, 0.45);
    this.fillLight.position.set(-5, 7, -4);
    this.scene.add(this.fillLight);

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(45, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x0c1b28, side: THREE.BackSide })
    );
    this.scene.add(skyDome);

    const terrain = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 42),
      new THREE.MeshStandardMaterial({
        color: 0x162128,
        roughness: 0.95,
        metalness: 0.03
      })
    );
    terrain.rotation.x = -Math.PI / 2;
    this.scene.add(terrain);

    this.roadSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 34),
      new THREE.MeshStandardMaterial({
        color: 0x1d2328,
        emissive: 0x0c1014,
        roughness: 0.88,
        metalness: 0.06
      })
    );
    this.roadSurface.rotation.x = -Math.PI / 2;
    this.roadSurface.position.y = 0.015;
    this.scene.add(this.roadSurface);

    const sidewalkMaterial = new THREE.MeshStandardMaterial({
      color: 0x68747e,
      roughness: 0.94,
      metalness: 0.04
    });
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 34), sidewalkMaterial);
      sidewalk.rotation.x = -Math.PI / 2;
      sidewalk.position.set(side * 4.7, 0.02, 0);
      this.scene.add(sidewalk);

      const curb = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.1, 34),
        createMaterial("#7b858e", "#0f1317", { roughness: 0.9 })
      );
      curb.position.set(side * 3.68, 0.05, 0);
      this.scene.add(curb);
    }

    const crosswalkGroup = new THREE.Group();
    for (let index = 0; index < 6; index += 1) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.7, 0.55),
        new THREE.MeshBasicMaterial({ color: 0xd8ecef, transparent: true, opacity: 0.8 })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(-1.75 + index * 0.7, 0.03, 3.4);
      crosswalkGroup.add(strip);
    }
    this.scene.add(crosswalkGroup);

    for (let index = 0; index < 10; index += 1) {
      const stripe = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 1.05),
        new THREE.MeshBasicMaterial({ color: 0xeed79b, transparent: true, opacity: 0.76 })
      );
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(0, 0.025, -14 + index * 3);
      this.scene.add(stripe);
      this.roadMarks.push(stripe);
    }

    const buildingConfigs = [
      { x: -9.8, z: -9, width: 3.6, height: 7.6, depth: 4.8, palette: { body: "#22313b", emissive: "#0f1820", window: "#8ec7ff" } },
      { x: -10.2, z: 1.5, width: 3.1, height: 6.8, depth: 4.2, palette: { body: "#20303a", emissive: "#101820", window: "#7fdaf7" } },
      { x: -9.4, z: 11.5, width: 4.2, height: 8.9, depth: 5.2, palette: { body: "#243640", emissive: "#101922", window: "#ffdca0" } },
      { x: 9.2, z: -10.5, width: 3.8, height: 8.2, depth: 4.8, palette: { body: "#283743", emissive: "#121a22", window: "#8ac6ff" } },
      { x: 10, z: 0.4, width: 3.4, height: 7.2, depth: 4.4, palette: { body: "#263641", emissive: "#101921", window: "#ffcf82" } },
      { x: 9.4, z: 11.2, width: 4.4, height: 9.4, depth: 5.4, palette: { body: "#2a3b46", emissive: "#131a22", window: "#8fd6ff" } }
    ];

    for (const config of buildingConfigs) {
      const building = createBuilding(config.width, config.height, config.depth, config.palette);
      building.position.set(config.x, 0, config.z);
      this.scene.add(building);
    }

    for (const position of [
      [-4.55, -11.5],
      [-4.55, 2.8],
      [4.55, -5.8],
      [4.55, 10.2]
    ]) {
      const lamp = createStreetLamp();
      lamp.position.set(position[0], 0, position[1]);
      this.scene.add(lamp);
    }
  }

  createPlayerRig() {
    this.scene.add(this.playerGroup);

    for (const joint of BODY_JOINTS) {
      this.playerJointTargets.set(joint, new THREE.Vector3());
    }

    this.playerGroup.add(this.playerAvatar.root);
  }

  ensureNpcMesh(npc) {
    if (this.npcMeshes.has(npc.id)) {
      return this.npcMeshes.get(npc.id);
    }

    const palette = npc.type === "civilian"
      ? {
          skin: "#d8b8a4",
          hair: "#241915",
          top: "#4c756a",
          outer: "#6fa08d",
          pants: "#273039",
          shoes: "#141920",
          accent: "#8ce8d6"
        }
      : {
          skin: "#cfab94",
          hair: "#1e1310",
          top: "#5c3945",
          outer: "#8b4a57",
          pants: "#21252d",
          shoes: "#11161d",
          accent: "#ff9ba5"
        };
    const avatar = createHumanoid(palette);
    const group = new THREE.Group();
    group.add(avatar.root);

    const stateRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.05, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x7cf7de })
    );
    stateRing.rotation.x = Math.PI / 2;
    stateRing.position.y = 0.04;
    group.add(stateRing);

    this.scene.add(group);
    this.npcMeshes.set(npc.id, { group, avatar, stateRing, seed: hashId(npc.id) });
    return this.npcMeshes.get(npc.id);
  }

  ensurePropMesh(prop) {
    if (this.propMeshes.has(prop.id)) {
      return this.propMeshes.get(prop.id);
    }

    const group = new THREE.Group();
    let core;

    switch (prop.kind) {
      case "orb": {
        core = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 14, 12),
          createMaterial("#7fdcff", "#36b8ff", { emissiveIntensity: 0.46, roughness: 0.16, metalness: 0.18 })
        );
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.025, 8, 24),
          createMaterial("#aef6ff", "#44d9ff", { emissiveIntensity: 0.38, roughness: 0.26 })
        );
        halo.rotation.x = Math.PI / 2;
        group.add(core, halo);
        break;
      }
      case "crate":
      default: {
        core = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.38, 0.38),
          createMaterial("#7c5a38", "#2b1a11", { roughness: 0.88, metalness: 0.04 })
        );
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.06, 0.4),
          createMaterial("#55606a", "#13171b", { roughness: 0.82, metalness: 0.18 })
        );
        band.position.y = 0.06;
        group.add(core, band);
        break;
      }
    }

    const groundShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 18),
      new THREE.MeshBasicMaterial({ color: 0x04090d, transparent: true, opacity: 0.24 })
    );
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.y = 0.02;
    group.add(groundShadow);

    this.scene.add(group);
    this.propMeshes.set(prop.id, { group, kind: prop.kind });
    return this.propMeshes.get(prop.id);
  }

  updateStaticWorld(worldState) {
    for (const cover of worldState.coverPoints ?? []) {
      if (this.coverMeshes.has(cover.id)) {
        continue;
      }

      const group = new THREE.Group();
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.8, 0.45),
        createMaterial("#3a5563", "#0e1a22", { roughness: 0.82 })
      );
      barrier.position.y = 0.4;
      group.add(barrier);

      const topLip = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.08, 0.22),
        createMaterial("#536f7f", "#162734", { roughness: 0.74 })
      );
      topLip.position.set(0, 0.82, 0);
      group.add(topLip);

      group.position.set(cover.position.x, 0, cover.position.z);
      this.scene.add(group);
      this.coverMeshes.set(cover.id, group);
    }

    if (!this.safeZoneGroup && worldState.safeZone) {
      this.safeZoneGroup = new THREE.Group();
      this.safeZonePulse = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.35, 40),
        new THREE.MeshBasicMaterial({ color: 0x77f1d6, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      this.safeZonePulse.rotation.x = -Math.PI / 2;
      this.safeZoneColumn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.82, 2.8, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x77f1d6, transparent: true, opacity: 0.13, side: THREE.DoubleSide })
      );
      this.safeZoneColumn.position.y = 1.4;
      this.safeZoneGroup.add(this.safeZonePulse, this.safeZoneColumn);
      this.safeZoneGroup.position.set(worldState.safeZone.x, 0.03, worldState.safeZone.z);
      this.scene.add(this.safeZoneGroup);
    }
  }

  resize() {
    const width = Math.max(this.canvas.clientWidth, 1);
    const height = Math.max(this.canvas.clientHeight, 1);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);

    if (
      width === this.lastResize.width
      && height === this.lastResize.height
      && pixelRatio === this.lastResize.pixelRatio
    ) {
      return;
    }

    this.lastResize = { width, height, pixelRatio };
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
  }

  updateAvatar(frame, playerState, worldState) {
    const root = frame?.body?.pelvis?.position ?? frame?.root;
    this.playerGroup.position.set(worldState.player.position.x, 0, worldState.player.position.z);
    const movementIntensity = playerState?.input?.movement?.intensity ?? 0;
    const poseBlend = THREE.MathUtils.lerp(0.62, 0.82, movementIntensity);
    this.playerGroup.rotation.y = THREE.MathUtils.lerp(
      this.playerGroup.rotation.y,
      THREE.MathUtils.degToRad(worldState.player.facingYaw ?? 0),
      0.2
    );

    for (const joint of BODY_JOINTS) {
      const position = remapJoint(frame?.body?.[joint]?.position, root);
      const target = this.playerJointTargets.get(joint);
      if (position && target) {
        target.lerp(position, poseBlend);
      }
    }

    const pose = Object.fromEntries(
      BODY_JOINTS.map((joint) => [joint, this.playerJointTargets.get(joint)?.clone?.() ?? null])
    );

    const headYaw = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(playerState?.input?.camera?.yaw ?? 0, -30, 30)
    ) * 0.75;
    const headPitch = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(playerState?.input?.camera?.pitch ?? 0, -22, 22)
    ) * 0.8;
    const headRoll = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(playerState?.input?.camera?.roll ?? 0, -18, 18)
    ) * 0.6;

    updateHumanoidFromPose(this.playerAvatar, {
      pelvis: pose.pelvis,
      spine: pose.spine,
      chest: pose.chest,
      neck: pose.neck,
      head: pose.head,
      leftShoulder: pose.leftShoulder,
      leftElbow: pose.leftElbow,
      leftWrist: pose.leftWrist,
      rightShoulder: pose.rightShoulder,
      rightElbow: pose.rightElbow,
      rightWrist: pose.rightWrist,
      leftHip: pose.leftHip,
      leftKnee: pose.leftKnee,
      leftAnkle: pose.leftAnkle,
      rightHip: pose.rightHip,
      rightKnee: pose.rightKnee,
      rightAnkle: pose.rightAnkle
    }, {
      movementIntensity,
      headRotation: {
        x: headPitch,
        y: headYaw,
        z: headRoll
      }
    });

    if (this.playerAvatar.root.visible) {
      this.playerAvatar.outerShell.material.emissiveIntensity = 0.18 + movementIntensity * 0.16;
    }
  }

  updateProps(worldState) {
    const activeIds = new Set();

    for (const prop of worldState.props ?? []) {
      const entry = this.ensurePropMesh(prop);
      activeIds.add(prop.id);
      entry.group.visible = true;
      entry.group.position.set(prop.position.x, prop.position.y + (prop.kind === "orb" ? 0.17 : 0.19), prop.position.z);
      entry.group.rotation.y += prop.kind === "orb" ? 0.02 : 0.008;
      entry.group.rotation.z = prop.heldBy ? Math.sin(worldState.timeMs / 180) * 0.08 : entry.group.rotation.z * 0.92;
      entry.group.scale.setScalar(prop.heldBy ? 1.08 : 1);
    }

    for (const [id, entry] of this.propMeshes.entries()) {
      if (!activeIds.has(id)) {
        entry.group.visible = false;
      }
    }
  }

  updateNpcs(worldState) {
    const activeIds = new Set();

    for (const npc of worldState.npcs ?? []) {
      const entry = this.ensureNpcMesh(npc);
      activeIds.add(npc.id);
      entry.group.visible = true;
      entry.group.position.set(npc.position.x, 0, npc.position.z);

      const lookYaw = npc.type === "enemy"
        ? Math.atan2(worldState.player.position.x - npc.position.x, worldState.player.position.z - npc.position.z)
        : Math.sin((worldState.timeMs + entry.seed * 20) / 1100) * 0.4;
      entry.group.rotation.y = THREE.MathUtils.lerp(entry.group.rotation.y, lookYaw, 0.08);

      const pose = buildNpcPose(npc, worldState.timeMs);
      updateHumanoidFromPose(entry.avatar, pose, {
        headRotation: pose.headRotation,
        movementIntensity: ["flank", "patrol", "investigate", "flee"].includes(npc.state) ? 1 : 0.28
      });

      entry.stateRing.material.color.set(
        npc.state === "flank"
          ? "#70f0d4"
          : npc.state === "cover"
            ? "#7db4ff"
            : npc.state === "flee"
              ? "#ffd169"
              : npc.type === "civilian"
                ? "#8ce8d6"
                : "#ff7b81"
      );
      entry.stateRing.scale.setScalar(1 + Math.sin((worldState.timeMs + entry.seed) / 260) * 0.06);
      entry.avatar.outerShell.material.emissiveIntensity = npc.type === "enemy" ? 0.22 : 0.16;
    }

    for (const [id, entry] of this.npcMeshes.entries()) {
      if (!activeIds.has(id)) {
        entry.group.visible = false;
      }
    }
  }

  updateCamera(playerPosition, yawDegrees, threat = 0.3) {
    const yaw = THREE.MathUtils.degToRad(yawDegrees);
    const distance = THREE.MathUtils.lerp(6.4, 5.2, threat);
    const desired = new THREE.Vector3(
      playerPosition.x - Math.sin(yaw) * distance,
      3.3 + threat * 0.42,
      playerPosition.z + Math.cos(yaw) * distance
    );
    this.camera.position.lerp(desired, 0.18);
    this.tempVector.set(playerPosition.x, 1.4, playerPosition.z);
    this.camera.lookAt(this.tempVector);
  }

  updateEnvironment(worldState, npcState) {
    const threat = npcState?.environmentDirectives?.threatLevel ?? worldState.environment?.threatLevel ?? 0.3;
    const weather = npcState?.environmentDirectives?.weatherBias ?? worldState.environment?.weather ?? "clear";
    const background = weather === "storm-front" ? "#060b11" : threat > 0.7 ? "#09121a" : "#08141d";
    this.scene.background = new THREE.Color(background);
    this.scene.fog.color = new THREE.Color(background);
    this.keyLight.intensity = 1.1 + threat * 0.58;
    this.fillLight.intensity = 0.34 + (1 - threat) * 0.16;
    this.keyLight.color = new THREE.Color(threat > 0.72 ? "#ffd0ad" : "#eefbff");

    if (this.roadSurface) {
      this.roadSurface.material.emissive.set(weather === "storm-front" ? "#101820" : "#0b1014");
    }

    for (const stripe of this.roadMarks) {
      stripe.material.opacity = weather === "storm-front" ? 0.62 : 0.76;
    }

    if (this.safeZonePulse && this.safeZoneColumn) {
      const pulse = 1 + Math.sin(worldState.timeMs / 220) * 0.08;
      this.safeZonePulse.scale.setScalar(pulse);
      this.safeZoneColumn.material.opacity = 0.11 + threat * 0.08;
    }
  }

  render(snapshot) {
    if (!snapshot?.worldState) {
      return;
    }

    this.resize();
    this.updateStaticWorld(snapshot.worldState);
    this.updateAvatar(snapshot.stableFrame, snapshot.playerState, snapshot.worldState);
    this.updateProps(snapshot.worldState);
    this.updateNpcs(snapshot.worldState);
    this.updateEnvironment(snapshot.worldState, snapshot.npcState);
    this.updateCamera(
      snapshot.worldState.player.position,
      snapshot.playerState?.input?.camera?.yaw ?? 0,
      snapshot.npcState?.environmentDirectives?.threatLevel ?? snapshot.worldState.environment?.threatLevel ?? 0.3
    );
    this.renderer.render(this.scene, this.camera);
  }
}
