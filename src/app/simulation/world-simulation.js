import {
  add,
  clamp,
  distance,
  normalize,
  scale,
  subtract
} from "../../shared/math.js";

const PLAY_AREA = {
  minX: -6.4,
  maxX: 6.4,
  minZ: -15.5,
  maxZ: 15.5
};

function cloneVector(point) {
  return { x: point.x, y: point.y ?? 0, z: point.z };
}

function degToRad(degrees) {
  return degrees * (Math.PI / 180);
}

function moveTowards(current, target, speed, deltaMs) {
  const direction = subtract(target, current);
  const length = distance(current, target);

  if (length < 0.001) {
    return cloneVector(target);
  }

  const step = Math.min((speed * deltaMs) / 1000, length);
  return add(current, scale(normalize(direction), step));
}

function confineToPlayArea(position) {
  return {
    x: clamp(position.x, PLAY_AREA.minX, PLAY_AREA.maxX),
    y: position.y ?? 0,
    z: clamp(position.z, PLAY_AREA.minZ, PLAY_AREA.maxZ)
  };
}

function createInitialState() {
  return {
    frame: 0,
    timeMs: 0,
    player: {
      id: "player",
      position: { x: 0, y: 0, z: 0 },
      lastKnownPosition: { x: 0, y: 0, z: 0 },
      facingYaw: 0,
      health: 1,
      ammo: 24,
      reserveAmmo: 96,
      stamina: 1,
      isZooming: false,
      heldObjectId: null
    },
    npcs: [
      {
        id: "enemy-alpha",
        type: "enemy",
        position: { x: 4, y: 0, z: -2 },
        velocity: { x: 0, y: 0, z: 0 },
        health: 0.9,
        ammo: 0.9,
        hasLineOfSight: true,
        state: "hold",
        cooldownMs: 0
      },
      {
        id: "enemy-bravo",
        type: "enemy",
        position: { x: -3.5, y: 0, z: 3.5 },
        velocity: { x: 0, y: 0, z: 0 },
        health: 0.75,
        ammo: 0.7,
        hasLineOfSight: false,
        state: "hold",
        cooldownMs: 0
      },
      {
        id: "civilian-01",
        type: "civilian",
        position: { x: 5.5, y: 0, z: 4.5 },
        velocity: { x: 0, y: 0, z: 0 },
        health: 1,
        ammo: 0,
        hasLineOfSight: false,
        state: "idle",
        cooldownMs: 0
      },
      {
        id: "enemy-charlie",
        type: "enemy",
        position: { x: 2.6, y: 0, z: 6.6 },
        velocity: { x: 0, y: 0, z: 0 },
        health: 0.82,
        ammo: 0.85,
        hasLineOfSight: false,
        state: "patrol",
        cooldownMs: 0
      },
      {
        id: "civilian-02",
        type: "civilian",
        position: { x: -5.8, y: 0, z: -4.4 },
        velocity: { x: 0, y: 0, z: 0 },
        health: 1,
        ammo: 0,
        hasLineOfSight: false,
        state: "investigate",
        cooldownMs: 0
      }
    ],
    coverPoints: [
      { id: "cover-a", position: { x: 2.5, y: 0, z: -0.8 }, protection: 0.9, occupied: false },
      { id: "cover-b", position: { x: -2.2, y: 0, z: 1.9 }, protection: 0.82, occupied: false },
      { id: "cover-c", position: { x: 3.4, y: 0, z: 5.1 }, protection: 0.78, occupied: false },
      { id: "cover-d", position: { x: -3.9, y: 0, z: -3.1 }, protection: 0.84, occupied: false }
    ],
    flankRoutes: [
      { id: "route-left", targetPosition: { x: -4.5, y: 0, z: 0.5 }, laneScore: 0.88 },
      { id: "route-right", targetPosition: { x: 4.2, y: 0, z: -3.2 }, laneScore: 0.76 },
      { id: "route-north", targetPosition: { x: 0.8, y: 0, z: 6.4 }, laneScore: 0.72 }
    ],
    safeZone: { x: -8, y: 0, z: 8 },
    defaultPatrolRoute: ["cover-a", "cover-b"],
    props: [
      {
        id: "prop-crate-01",
        kind: "crate",
        position: { x: 1.8, y: 0, z: 1.6 },
        velocity: { x: 0, y: 0, z: 0 },
        heldBy: null
      },
      {
        id: "prop-orb-01",
        kind: "orb",
        position: { x: -1.6, y: 0, z: -1.4 },
        velocity: { x: 0, y: 0, z: 0 },
        heldBy: null
      },
      {
        id: "prop-crate-02",
        kind: "crate",
        position: { x: -4.1, y: 0, z: 2.6 },
        velocity: { x: 0, y: 0, z: 0 },
        heldBy: null
      },
      {
        id: "prop-orb-02",
        kind: "orb",
        position: { x: 3.3, y: 0, z: -3.9 },
        velocity: { x: 0, y: 0, z: 0 },
        heldBy: null
      }
    ],
    environment: {
      threatLevel: 0.3,
      weather: "clear",
      soundtrackMode: "ambient-tense"
    },
    telemetry: {
      shotsFired: 0,
      shotsHit: 0,
      damageInflicted: 0,
      kills: 0,
      damagePerMinute: 0.45,
      accuracy: 0.5,
      survivalTimeMinutes: 0
    }
  };
}

export class WorldSimulation {
  constructor() {
    this.state = createInitialState();
  }

  reset() {
    this.state = createInitialState();
    return this.getState();
  }

  getState() {
    return {
      frame: this.state.frame,
      timeMs: this.state.timeMs,
      player: {
        ...this.state.player,
        position: cloneVector(this.state.player.position),
        lastKnownPosition: cloneVector(this.state.player.lastKnownPosition)
      },
      props: this.state.props.map((prop) => ({
        ...prop,
        position: cloneVector(prop.position),
        velocity: cloneVector(prop.velocity)
      })),
      npcs: this.state.npcs
        .filter((npc) => npc.health > 0)
        .map((npc) => ({
          ...npc,
          position: cloneVector(npc.position),
          velocity: cloneVector(npc.velocity)
        })),
      coverPoints: this.state.coverPoints.map((cover) => ({
        ...cover,
        position: cloneVector(cover.position)
      })),
      flankRoutes: this.state.flankRoutes.map((route) => ({
        ...route,
        targetPosition: cloneVector(route.targetPosition)
      })),
      safeZone: cloneVector(this.state.safeZone),
      defaultPatrolRoute: [...this.state.defaultPatrolRoute],
      telemetry: { ...this.state.telemetry },
      environment: { ...this.state.environment }
    };
  }

  step(engineOutput, deltaMs = 16) {
    this.state.frame += 1;
    this.state.timeMs += deltaMs;
    this.updatePlayer(engineOutput.playerState.input, deltaMs);
    this.updateHeldObjects(engineOutput.playerState.input, deltaMs);
    this.resolvePlayerCombat(engineOutput.playerState, deltaMs);
    this.applyNpcCommands(engineOutput.npcState.commands, deltaMs);
    this.updateEnvironment(engineOutput.npcState.environmentDirectives);
    this.refreshTelemetry();
    return this.getState();
  }

  updatePlayer(input, deltaMs) {
    const player = this.state.player;
    const yaw = input.camera.yaw ?? 0;
    const yawRad = degToRad(yaw);
    const forward = { x: Math.sin(yawRad), y: 0, z: -Math.cos(yawRad) };
    const right = { x: Math.cos(yawRad), y: 0, z: Math.sin(yawRad) };
    const armDrive = clamp(input.movement.armDrive ?? 0, 0, 1);
    const gaitDrive = clamp(input.movement.gaitDrive ?? 0, 0, 1);
    const torsoTwist = clamp(Math.abs(input.movement.torsoTwist ?? 0) * 8, 0, 1);
    const crouchScale = input.movement.crouch ? 0.72 : 1;
    const forwardSpeed = input.movement.mode === "run"
      ? (5.3 + armDrive * 1.2 + gaitDrive * 1.65) * crouchScale
      : input.movement.mode === "walk"
        ? (2.8 + armDrive * 0.65 + gaitDrive * 1.05) * crouchScale
        : 0;
    const strafeSpeed = input.movement.strafe === "none" ? 0 : 2 + torsoTwist * 0.4;
    const staminaDrain = input.movement.mode === "run" ? 0.18 : 0.04;
    const staminaRecovery = input.movement.mode === "idle" ? 0.14 : 0.05;

    player.facingYaw = yaw;
    player.isZooming = input.camera.zoom;
    player.lastKnownPosition = cloneVector(player.position);

    const movementScale = input.movement.mode === "stop"
      ? 0
      : clamp(input.movement.intensity * (0.82 + armDrive * 0.18 + gaitDrive * 0.26), 0, 1.24);
    let velocity = scale(forward, forwardSpeed * movementScale);
    if (input.movement.strafe === "left") {
      velocity = add(velocity, scale(right, -strafeSpeed));
    } else if (input.movement.strafe === "right") {
      velocity = add(velocity, scale(right, strafeSpeed));
    }

    player.position = confineToPlayArea(add(player.position, scale(velocity, deltaMs / 1000)));
    player.stamina = clamp(
      player.stamina + (input.movement.mode === "idle" ? staminaRecovery : -staminaDrain) * (deltaMs / 1000),
      0,
      1
    );
  }

  getHoldAnchor(input) {
    const player = this.state.player;
    const interaction = input.interaction ?? {};
    const yawRad = degToRad(player.facingYaw);
    const forward = { x: Math.sin(yawRad), y: 0, z: -Math.cos(yawRad) };
    const right = { x: Math.cos(yawRad), y: 0, z: Math.sin(yawRad) };
    const gripStrength = clamp(interaction.gripStrength ?? 0, 0, 1);
    const height = input.movement.crouch
      ? 0.82
      : interaction.reach
        ? 1.24
        : 1.14;
    const forwardOffset = interaction.armsBack
      ? 0.3
      : interaction.reach
        ? 0.78
        : 0.58;
    const lateralOffset = interaction.armsBack ? 0.08 : 0.24 - gripStrength * 0.06;

    return add(
      add(
        add(player.position, scale(forward, forwardOffset)),
        scale(right, lateralOffset)
      ),
      { x: 0, y: height, z: 0 }
    );
  }

  findClosestLooseProp(maxDistance = 2.2) {
    return this.state.props
      .filter((prop) => !prop.heldBy)
      .map((prop) => ({
        prop,
        distance: distance(prop.position, this.state.player.position)
      }))
      .filter((candidate) => candidate.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance)[0]?.prop ?? null;
  }

  updateHeldObjects(input, deltaMs) {
    const interaction = input.interaction ?? {};
    const player = this.state.player;
    const forwardYaw = degToRad(player.facingYaw);
    const forward = { x: Math.sin(forwardYaw), y: 0, z: -Math.cos(forwardYaw) };

    if (interaction.grabStart && !player.heldObjectId) {
      const nearbyProp = this.findClosestLooseProp();
      if (nearbyProp) {
        nearbyProp.heldBy = player.id;
        nearbyProp.velocity = { x: 0, y: 0, z: 0 };
        player.heldObjectId = nearbyProp.id;
      }
    }

    const heldProp = player.heldObjectId
      ? this.state.props.find((prop) => prop.id === player.heldObjectId)
      : null;

    if (heldProp && (!interaction.grab || interaction.grabRelease || (interaction.gripStrength ?? 1) < 0.35)) {
      heldProp.heldBy = null;
      heldProp.velocity = add(scale(forward, 1.5 + input.movement.intensity * 1.8), { x: 0, y: 1.1, z: 0 });
      player.heldObjectId = null;
    }

    for (const prop of this.state.props) {
      if (prop.heldBy === player.id && player.heldObjectId === prop.id) {
        prop.position = this.getHoldAnchor(input);
        prop.velocity = { x: 0, y: 0, z: 0 };
        continue;
      }

      prop.velocity.y -= 5.4 * (deltaMs / 1000);
      prop.position = add(prop.position, scale(prop.velocity, deltaMs / 1000));
      if (prop.position.y < 0) {
        prop.position.y = 0;
        prop.velocity.y = 0;
        prop.velocity.x *= 0.92;
        prop.velocity.z *= 0.92;
      }
    }
  }

  resolvePlayerCombat(playerState, _deltaMs) {
    const player = this.state.player;
    const combat = playerState.input.combat;

    if (combat.reload && player.reserveAmmo > 0 && player.ammo < 24) {
      const needed = 24 - player.ammo;
      const refill = Math.min(needed, player.reserveAmmo);
      player.ammo += refill;
      player.reserveAmmo -= refill;
    }

    if (combat.fire && player.ammo > 0) {
      player.ammo -= 1;
      this.state.telemetry.shotsFired += 1;
      const target = this.findAimedTarget(player.facingYaw);
      if (target) {
        target.health = Math.max(target.health - (player.isZooming ? 0.22 : 0.14), 0);
        this.state.telemetry.shotsHit += 1;
        this.state.telemetry.damageInflicted += player.isZooming ? 22 : 14;
        if (target.health === 0) {
          this.state.telemetry.kills += 1;
        }
      }
    }

    if (combat.meleeAttack || combat.heavyAttack) {
      const nearest = this.findClosestEnemy(2.1);
      if (nearest) {
        const damage = combat.heavyAttack ? 0.34 : 0.18;
        nearest.health = Math.max(nearest.health - damage, 0);
        this.state.telemetry.damageInflicted += damage * 100;
        if (nearest.health === 0) {
          this.state.telemetry.kills += 1;
        }
      }
    }
  }

  findAimedTarget(yawDegrees) {
    const player = this.state.player;
    const yawRad = degToRad(yawDegrees);
    const facing = normalize({ x: Math.sin(yawRad), y: 0, z: -Math.cos(yawRad) });

    const candidates = this.state.npcs
      .filter((npc) => npc.type === "enemy" && npc.health > 0)
      .map((npc) => {
        const toNpc = subtract(npc.position, player.position);
        const normalized = normalize(toNpc);
        const alignment = facing.x * normalized.x + facing.z * normalized.z;
        return {
          npc,
          alignment,
          distance: distance(player.position, npc.position)
        };
      })
      .filter((candidate) => candidate.alignment > 0.82 && candidate.distance < 14)
      .sort((a, b) => b.alignment - a.alignment || a.distance - b.distance);

    return candidates[0]?.npc ?? null;
  }

  findClosestEnemy(maxDistance) {
    return this.state.npcs
      .filter((npc) => npc.type === "enemy" && npc.health > 0)
      .map((npc) => ({
        npc,
        distance: distance(this.state.player.position, npc.position)
      }))
      .filter((candidate) => candidate.distance <= maxDistance)
      .sort((a, b) => a.distance - b.distance)[0]?.npc ?? null;
  }

  applyNpcCommands(commands, deltaMs) {
    for (const cover of this.state.coverPoints) {
      cover.occupied = false;
    }

    for (const entry of commands) {
      const npc = this.state.npcs.find((candidate) => candidate.id === entry.npcId);
      if (!npc || npc.health <= 0) {
        continue;
      }

      npc.cooldownMs = Math.max((npc.cooldownMs ?? 0) - deltaMs, 0);
      npc.hasLineOfSight = distance(npc.position, this.state.player.position) < 11;

      switch (entry.command.type) {
        case "take_cover": {
          const cover = this.state.coverPoints.find((item) => item.id === entry.command.coverId)
            ?? this.state.coverPoints[0];
          if (cover) {
            npc.position = moveTowards(npc.position, cover.position, 2.8, deltaMs);
            cover.occupied = true;
            npc.state = "cover";
          }
          break;
        }
        case "flank": {
          const route = this.state.flankRoutes.find((item) => item.id === entry.command.routeId)
            ?? this.state.flankRoutes[0];
          if (route) {
            npc.position = moveTowards(npc.position, route.targetPosition, 3.2, deltaMs);
            npc.state = "flank";
          }
          break;
        }
        case "flee": {
          npc.position = moveTowards(npc.position, this.state.safeZone, 3.7, deltaMs);
          npc.state = "flee";
          break;
        }
        case "investigate": {
          npc.position = moveTowards(npc.position, entry.command.destination, 2.4, deltaMs);
          npc.state = "investigate";
          break;
        }
        case "suppress_fire":
        case "burst_fire": {
          npc.state = entry.command.type;
          if (npc.hasLineOfSight && npc.cooldownMs <= 0) {
            const damage = entry.command.type === "suppress_fire" ? 0.018 : 0.032;
            this.state.player.health = clamp(this.state.player.health - damage, 0, 1);
            npc.cooldownMs = entry.command.type === "suppress_fire" ? 240 : 420;
          }
          break;
        }
        case "patrol":
        default: {
          const patrolTarget = this.state.coverPoints[this.state.frame % this.state.coverPoints.length]?.position
            ?? this.state.player.position;
          npc.position = moveTowards(npc.position, patrolTarget, 1.2, deltaMs);
          npc.state = "patrol";
          break;
        }
      }
    }
  }

  updateEnvironment(environmentDirectives = {}) {
    this.state.environment = {
      threatLevel: environmentDirectives.threatLevel ?? this.state.environment.threatLevel,
      weather: environmentDirectives.weatherBias ?? this.state.environment.weather,
      soundtrackMode: environmentDirectives.soundtrackMode ?? this.state.environment.soundtrackMode
    };
  }

  refreshTelemetry() {
    const minutes = Math.max(this.state.timeMs / 60000, 1 / 60);
    this.state.telemetry.survivalTimeMinutes = this.state.timeMs / 60000;
    this.state.telemetry.accuracy = this.state.telemetry.shotsFired
      ? this.state.telemetry.shotsHit / this.state.telemetry.shotsFired
      : 0.5;
    this.state.telemetry.damagePerMinute = this.state.telemetry.damageInflicted / minutes;
  }
}
