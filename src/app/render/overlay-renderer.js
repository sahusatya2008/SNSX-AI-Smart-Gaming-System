import * as THREE from "three";

import { BODY_JOINTS, FACE_POINT_KEYS } from "../../motion/pipeline.js";

const BODY_CONNECTIONS = [
  ["head", "neck"],
  ["neck", "chest"],
  ["chest", "spine"],
  ["spine", "pelvis"],
  ["chest", "leftShoulder"],
  ["leftShoulder", "leftElbow"],
  ["leftElbow", "leftWrist"],
  ["chest", "rightShoulder"],
  ["rightShoulder", "rightElbow"],
  ["rightElbow", "rightWrist"],
  ["pelvis", "leftHip"],
  ["leftHip", "leftKnee"],
  ["leftKnee", "leftAnkle"],
  ["pelvis", "rightHip"],
  ["rightHip", "rightKnee"],
  ["rightKnee", "rightAnkle"],
  ["leftShoulder", "rightShoulder"],
  ["leftHip", "rightHip"]
];

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20]
];

const FACE_CONNECTIONS = [
  ["leftEyeOuter", "leftEyeInner"],
  ["rightEyeInner", "rightEyeOuter"],
  ["leftBrow", "rightBrow"],
  ["leftEyeOuter", "leftBrow"],
  ["rightEyeOuter", "rightBrow"],
  ["noseTip", "leftEyeInner"],
  ["noseTip", "rightEyeInner"],
  ["noseTip", "upperLip"],
  ["mouthLeft", "upperLip"],
  ["upperLip", "mouthRight"],
  ["mouthLeft", "lowerLip"],
  ["lowerLip", "mouthRight"],
  ["lowerLip", "chin"]
];

function pointToOverlayVector(point) {
  if (!point) {
    return null;
  }

  return new THREE.Vector3(
    (0.5 - point.x) * 4.2,
    (0.5 - point.y) * 2.4,
    point.z * 4.5
  );
}

function averageVectors(vectors) {
  const filtered = vectors.filter(Boolean);
  if (!filtered.length) {
    return null;
  }

  const sum = filtered.reduce((accumulator, vector) => accumulator.add(vector), new THREE.Vector3());
  return sum.multiplyScalar(1 / filtered.length);
}

function updateBoneTransform(mesh, start, end, radiusScale = 1) {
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
  mesh.scale.set(radiusScale, length, radiusScale);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
}

function updateShell(mesh, center, scale) {
  if (!mesh || !center || !scale) {
    if (mesh) {
      mesh.visible = false;
    }
    return;
  }

  mesh.visible = true;
  mesh.position.copy(center);
  mesh.scale.copy(scale);
}

export class OverlayRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setClearAlpha(0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
    this.camera.position.set(0, 0, 5.4);
    this.rootGroup = new THREE.Group();
    this.jointMeshes = new Map();
    this.bodyBones = new Map();
    this.facePointMeshes = new Map();
    this.faceBones = new Map();
    this.handBones = [];
    this.handJointMeshes = [];
    this.handPalmMeshes = [];
    this.bodyShells = {};
    this.faceShell = null;
    this.faceHalo = null;
    this.depthLight = new THREE.DirectionalLight(0xffffff, 1.24);
    this.depthLight.position.set(0.8, 1.4, 2.2);
    this.scene.add(new THREE.AmbientLight(0xa6dfff, 0.95));
    this.scene.add(this.depthLight);
    this.scene.add(this.rootGroup);
    this.lastResize = { width: 0, height: 0, pixelRatio: 0 };
    this.createBodyMarkers();
    this.createHandMarkers();
    this.createFaceMarkers();
    this.createVolumeShells();
  }

  createJointMesh(kind = "body") {
    const isHead = kind === "head";
    const isFace = kind === "face";

    return new THREE.Mesh(
      new THREE.SphereGeometry(isHead ? 0.07 : isFace ? 0.025 : 0.046, 12, 12),
      new THREE.MeshPhongMaterial({
        color: isHead ? "#aef8ec" : isFace ? "#ffd9c8" : "#8fc4ff",
        emissive: isHead ? "#255952" : isFace ? "#5b3224" : "#173958",
        shininess: isFace ? 34 : 54,
        transparent: true,
        opacity: isFace ? 0.88 : 0.96
      })
    );
  }

  createBoneMesh(color = "#76bbff", radius = 0.02, opacity = 0.9) {
    return new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, 1, 4, 6),
      new THREE.MeshPhongMaterial({
        color,
        emissive: color,
        shininess: 18,
        transparent: true,
        opacity
      })
    );
  }

  createShellMesh(geometry, color, emissive, opacity) {
    return new THREE.Mesh(
      geometry,
      new THREE.MeshPhongMaterial({
        color,
        emissive,
        shininess: 42,
        transparent: true,
        opacity,
        side: THREE.DoubleSide
      })
    );
  }

  createBodyMarkers() {
    for (const joint of BODY_JOINTS) {
      const mesh = this.createJointMesh(joint === "head" ? "head" : "body");
      this.rootGroup.add(mesh);
      this.jointMeshes.set(joint, mesh);
    }

    for (const [from, to] of BODY_CONNECTIONS) {
      const mesh = this.createBoneMesh(from === "head" || to === "head" ? "#8cf4e3" : "#69b0ff", 0.018, 0.88);
      this.rootGroup.add(mesh);
      this.bodyBones.set(`${from}:${to}`, mesh);
    }
  }

  createHandMarkers() {
    for (let handIndex = 0; handIndex < 2; handIndex += 1) {
      const jointSet = [];
      for (let index = 0; index < 21; index += 1) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(index === 0 ? 0.03 : 0.022, 10, 10),
          new THREE.MeshPhongMaterial({
            color: "#ffd169",
            emissive: "#6f4914",
            shininess: 36,
            transparent: true,
            opacity: 0.96
          })
        );
        this.rootGroup.add(mesh);
        jointSet.push(mesh);
      }
      this.handJointMeshes.push(jointSet);

      const palmMesh = this.createShellMesh(
        new THREE.SphereGeometry(0.08, 12, 12),
        "#f5c874",
        "#6f4914",
        0.26
      );
      this.rootGroup.add(palmMesh);
      this.handPalmMeshes.push(palmMesh);

      const boneSet = [];
      for (const _connection of HAND_CONNECTIONS) {
        const mesh = this.createBoneMesh("#ffcb68", 0.009, 0.88);
        this.rootGroup.add(mesh);
        boneSet.push(mesh);
      }
      this.handBones.push(boneSet);
    }
  }

  createFaceMarkers() {
    for (const key of FACE_POINT_KEYS) {
      const mesh = this.createJointMesh("face");
      this.rootGroup.add(mesh);
      this.facePointMeshes.set(key, mesh);
    }

    for (const [from, to] of FACE_CONNECTIONS) {
      const mesh = this.createBoneMesh("#f6bfad", 0.006, 0.8);
      this.rootGroup.add(mesh);
      this.faceBones.set(`${from}:${to}`, mesh);
    }
  }

  createVolumeShells() {
    this.bodyShells.torso = this.createShellMesh(
      new THREE.CapsuleGeometry(0.13, 1, 4, 8),
      "#6dd7ff",
      "#15566f",
      0.18
    );
    this.bodyShells.shoulders = this.createShellMesh(
      new THREE.CapsuleGeometry(0.09, 1, 4, 8),
      "#7ee6df",
      "#185852",
      0.16
    );
    this.bodyShells.hips = this.createShellMesh(
      new THREE.CapsuleGeometry(0.1, 1, 4, 8),
      "#60b6ff",
      "#173e6e",
      0.18
    );
    this.faceShell = this.createShellMesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      "#ffe3da",
      "#4f3026",
      0.16
    );
    this.faceHalo = this.createShellMesh(
      new THREE.TorusGeometry(0.22, 0.022, 8, 28),
      "#9ef6ff",
      "#1f5360",
      0.2
    );

    for (const shell of Object.values(this.bodyShells)) {
      this.rootGroup.add(shell);
    }
    this.rootGroup.add(this.faceShell);
    this.rootGroup.add(this.faceHalo);
  }

  resize() {
    const width = Math.max(this.canvas.clientWidth, 1);
    const height = Math.max(this.canvas.clientHeight, 1);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);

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

  updateBodyVolumes(frame) {
    const pelvis = pointToOverlayVector(frame.body.pelvis?.position);
    const spine = pointToOverlayVector(frame.body.spine?.position);
    const chest = pointToOverlayVector(frame.body.chest?.position);
    const leftShoulder = pointToOverlayVector(frame.body.leftShoulder?.position);
    const rightShoulder = pointToOverlayVector(frame.body.rightShoulder?.position);
    const leftHip = pointToOverlayVector(frame.body.leftHip?.position);
    const rightHip = pointToOverlayVector(frame.body.rightHip?.position);

    const shoulderSpan = leftShoulder && rightShoulder ? leftShoulder.distanceTo(rightShoulder) : 0.42;
    const hipSpan = leftHip && rightHip ? leftHip.distanceTo(rightHip) : 0.34;

    updateBoneTransform(this.bodyShells.torso, pelvis ?? spine, chest, Math.max(shoulderSpan * 0.85, 0.9));
    updateBoneTransform(this.bodyShells.shoulders, leftShoulder, rightShoulder, Math.max(shoulderSpan * 0.9, 0.88));
    updateBoneTransform(this.bodyShells.hips, leftHip, rightHip, Math.max(hipSpan * 1.4, 0.9));
  }

  updateFaceOverlay(frame) {
    for (const key of FACE_POINT_KEYS) {
      const state = frame.facePoints?.[key];
      const mesh = this.facePointMeshes.get(key);
      const position = pointToOverlayVector(state?.position);

      if (!mesh || !position) {
        if (mesh) {
          mesh.visible = false;
        }
        continue;
      }

      mesh.visible = true;
      mesh.position.copy(position);
      mesh.scale.setScalar(state?.predicted ? 0.88 : 1);
    }

    for (const [from, to] of FACE_CONNECTIONS) {
      updateBoneTransform(
        this.faceBones.get(`${from}:${to}`),
        pointToOverlayVector(frame.facePoints?.[from]?.position),
        pointToOverlayVector(frame.facePoints?.[to]?.position),
        1
      );
    }

    const leftEye = averageVectors([
      pointToOverlayVector(frame.facePoints?.leftEyeOuter?.position),
      pointToOverlayVector(frame.facePoints?.leftEyeInner?.position)
    ]);
    const rightEye = averageVectors([
      pointToOverlayVector(frame.facePoints?.rightEyeInner?.position),
      pointToOverlayVector(frame.facePoints?.rightEyeOuter?.position)
    ]);
    const browCenter = averageVectors([
      pointToOverlayVector(frame.facePoints?.leftBrow?.position),
      pointToOverlayVector(frame.facePoints?.rightBrow?.position)
    ]);
    const chin = pointToOverlayVector(frame.facePoints?.chin?.position);
    const nose = pointToOverlayVector(frame.facePoints?.noseTip?.position);
    const upperLip = pointToOverlayVector(frame.facePoints?.upperLip?.position);
    const lowerLip = pointToOverlayVector(frame.facePoints?.lowerLip?.position);
    const faceCenter = averageVectors([leftEye, rightEye, nose, upperLip, lowerLip, chin]);

    if (!faceCenter || !leftEye || !rightEye || !browCenter || !chin) {
      this.faceShell.visible = false;
      this.faceHalo.visible = false;
      return;
    }

    const faceWidth = Math.max(leftEye.distanceTo(rightEye) * 1.45, 0.22);
    const faceHeight = Math.max(browCenter.distanceTo(chin) * 1.08, 0.32);
    const shellDepth = Math.max(faceWidth * 0.56, 0.18);
    const faceAngle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);

    updateShell(
      this.faceShell,
      faceCenter.clone().add(new THREE.Vector3(0, -faceHeight * 0.05, shellDepth * 0.09)),
      new THREE.Vector3(faceWidth, faceHeight, shellDepth)
    );
    this.faceShell.rotation.set(0, 0, faceAngle);

    updateShell(
      this.faceHalo,
      faceCenter.clone().add(new THREE.Vector3(0, 0, shellDepth * 0.3)),
      new THREE.Vector3(faceWidth * 1.08, faceHeight * 0.95, 1)
    );
    this.faceHalo.rotation.set(0.12, 0, faceAngle);
  }

  render(frame, calibrationState) {
    this.resize();

    if (!frame) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    for (const joint of BODY_JOINTS) {
      const state = frame.body[joint];
      const mesh = this.jointMeshes.get(joint);
      const position = pointToOverlayVector(state?.position);
      if (!mesh) {
        continue;
      }

      if (!position) {
        mesh.visible = false;
        continue;
      }

      mesh.visible = true;
      mesh.position.copy(position);
      const scale = state?.predicted ? 0.92 : 1;
      mesh.scale.setScalar(scale);
      mesh.material.color.set(state?.predicted ? "#ffd169" : joint === "head" ? "#aef8ec" : "#8fc4ff");
      mesh.material.emissive.set(state?.predicted ? "#5a3b0d" : joint === "head" ? "#255952" : "#173958");
    }

    for (const [from, to] of BODY_CONNECTIONS) {
      updateBoneTransform(
        this.bodyBones.get(`${from}:${to}`),
        pointToOverlayVector(frame.body[from]?.position),
        pointToOverlayVector(frame.body[to]?.position),
        1
      );
    }

    this.updateBodyVolumes(frame);
    this.updateFaceOverlay(frame);

    for (let handIndex = 0; handIndex < this.handJointMeshes.length; handIndex += 1) {
      const hand = frame.hands?.[handIndex];
      const handMeshes = this.handJointMeshes[handIndex];
      const handBones = this.handBones[handIndex];

      for (let landmarkIndex = 0; landmarkIndex < handMeshes.length; landmarkIndex += 1) {
        const mesh = handMeshes[landmarkIndex];
        const position = pointToOverlayVector(hand?.landmarks?.[landmarkIndex]?.position);
        if (!position) {
          mesh.visible = false;
          continue;
        }
        mesh.visible = true;
        mesh.position.copy(position);
      }

      const wrist = pointToOverlayVector(hand?.landmarks?.[0]?.position);
      const indexBase = pointToOverlayVector(hand?.landmarks?.[5]?.position);
      const pinkyBase = pointToOverlayVector(hand?.landmarks?.[17]?.position);
      const palmCenter = averageVectors([wrist, indexBase, pinkyBase]);
      const palmMesh = this.handPalmMeshes[handIndex];
      if (!palmCenter || !wrist || !indexBase || !pinkyBase) {
        palmMesh.visible = false;
      } else {
        palmMesh.visible = true;
        palmMesh.position.copy(palmCenter);
        palmMesh.scale.set(
          Math.max(indexBase.distanceTo(pinkyBase) * 1.4, 0.12),
          Math.max(wrist.distanceTo(averageVectors([indexBase, pinkyBase])) * 1.3, 0.12),
          0.9
        );
      }

      for (let connectionIndex = 0; connectionIndex < HAND_CONNECTIONS.length; connectionIndex += 1) {
        const [from, to] = HAND_CONNECTIONS[connectionIndex];
        updateBoneTransform(
          handBones[connectionIndex],
          pointToOverlayVector(hand?.landmarks?.[from]?.position),
          pointToOverlayVector(hand?.landmarks?.[to]?.position),
          0.75
        );
      }
    }

    const facePointCount = Object.values(frame.facePoints ?? {}).filter((point) => point?.position).length;
    this.depthLight.intensity = calibrationState?.phase === "collecting"
      ? 1.38
      : facePointCount >= 6
        ? 1.18
        : 1;
    this.renderer.render(this.scene, this.camera);
  }
}
