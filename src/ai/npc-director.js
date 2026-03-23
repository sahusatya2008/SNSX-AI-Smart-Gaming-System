import { distance, projectScalar } from "../shared/math.js";
import {
  Action,
  Blackboard,
  BT_STATUS,
  Condition,
  Selector,
  Sequence
} from "./behavior-tree.js";

function scoreCover(cover, playerPosition) {
  const coverDistance = distance(cover.position, playerPosition);
  return (cover.protection ?? 0.5) * 2 - coverDistance * 0.35 - (cover.occupied ? 1.2 : 0);
}

function scoreFlank(route, playerPosition) {
  return (route.laneScore ?? 0.5) * 1.6 - distance(route.targetPosition, playerPosition) * 0.25;
}

function chooseBestCover(npc, worldState) {
  const covers = worldState.coverPoints ?? [];
  return covers
    .map((cover) => ({
      cover,
      score: scoreCover(cover, worldState.player.position) - distance(npc.position, cover.position) * 0.18
    }))
    .sort((a, b) => b.score - a.score)[0]?.cover ?? null;
}

function chooseBestFlank(worldState) {
  const routes = worldState.flankRoutes ?? [];
  return routes
    .map((route) => ({ route, score: scoreFlank(route, worldState.player.position) }))
    .sort((a, b) => b.score - a.score)[0]?.route ?? null;
}

function createCommand(type, payload = {}) {
  return { type, ...payload };
}

function createCombatTree() {
  return new Selector([
    new Sequence([
      new Condition(({ npc }) => npc.type === "civilian"),
      new Action(({ context }) => {
        context.command = createCommand("flee", {
          destination: context.blackboard.get("safeZone"),
          urgency: 1
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Sequence([
      new Condition(({ npc }) => npc.health < 0.35 || npc.ammo < 0.15),
      new Action(({ context }) => {
        context.command = createCommand("take_cover", {
          coverId: context.blackboard.get("bestCover")?.id ?? null
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Sequence([
      new Condition(({ context }) => context.blackboard.get("role") === "flank"),
      new Condition(({ context }) => Boolean(context.blackboard.get("bestFlank"))),
      new Action(({ context }) => {
        context.command = createCommand("flank", {
          routeId: context.blackboard.get("bestFlank").id
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Sequence([
      new Condition(({ npc }) => npc.hasLineOfSight),
      new Condition(({ context }) => context.blackboard.get("role") === "suppress"),
      new Action(({ context }) => {
        context.command = createCommand("suppress_fire", {
          targetId: context.blackboard.get("playerId"),
          burstLength: 0.7 + context.blackboard.get("difficulty").aggression * 0.6
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Sequence([
      new Condition(({ npc }) => npc.hasLineOfSight),
      new Action(({ context }) => {
        context.command = createCommand("burst_fire", {
          targetId: context.blackboard.get("playerId"),
          precision: context.blackboard.get("difficulty").accuracy
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Sequence([
      new Condition(({ context }) => Boolean(context.blackboard.get("lastKnownPlayerPosition"))),
      new Action(({ context }) => {
        context.command = createCommand("investigate", {
          destination: context.blackboard.get("lastKnownPlayerPosition")
        });
        return BT_STATUS.SUCCESS;
      })
    ]),
    new Action(({ context }) => {
      context.command = createCommand("patrol", {
        patrolRoute: context.blackboard.get("fallbackRoute") ?? null
      });
      return BT_STATUS.SUCCESS;
    })
  ]);
}

export class NPCDirector {
  constructor(config = {}) {
    this.config = {
      aggressionFloor: 0.35,
      aggressionCeiling: 0.95,
      ...config
    };
    this.combatTree = createCombatTree();
  }

  computeDifficulty(telemetry = {}) {
    const pressure = projectScalar((telemetry.damagePerMinute ?? 0) + (telemetry.accuracy ?? 0.4), 0.4, 1.6);
    const survivalDominance = projectScalar(telemetry.survivalTimeMinutes ?? 0, 2, 15);
    const difficultyScalar = (pressure + survivalDominance) * 0.5;
    return {
      aggression: this.config.aggressionFloor + difficultyScalar * (this.config.aggressionCeiling - this.config.aggressionFloor),
      coordination: 0.4 + difficultyScalar * 0.5,
      accuracy: 0.35 + difficultyScalar * 0.45,
      spawnPressure: 0.3 + difficultyScalar * 0.5
    };
  }

  assignRoles(npcs, difficulty) {
    const combatants = npcs.filter((npc) => npc.type !== "civilian");
    const sorted = [...combatants].sort((a, b) => a.health - b.health);
    const assignments = new Map();

    if (sorted[0]) {
      assignments.set(sorted[0].id, "suppress");
    }
    if (sorted[1]) {
      assignments.set(sorted[1].id, difficulty.coordination > 0.55 ? "flank" : "push");
    }

    for (const npc of combatants) {
      if (!assignments.has(npc.id)) {
        assignments.set(npc.id, "push");
      }
    }

    for (const npc of npcs.filter((npc) => npc.type === "civilian")) {
      assignments.set(npc.id, "flee");
    }

    return assignments;
  }

  update(worldState, deltaMs = 16) {
    const difficulty = this.computeDifficulty(worldState.telemetry);
    const roleAssignments = this.assignRoles(worldState.npcs ?? [], difficulty);
    const commands = [];
    const squadPlans = [];

    for (const npc of worldState.npcs ?? []) {
      const blackboard = new Blackboard({
        playerId: worldState.player.id,
        difficulty,
        role: roleAssignments.get(npc.id),
        bestCover: chooseBestCover(npc, worldState),
        bestFlank: chooseBestFlank(worldState),
        safeZone: worldState.safeZone ?? { x: -2, y: 0, z: 4 },
        lastKnownPlayerPosition: worldState.player.lastKnownPosition ?? worldState.player.position,
        fallbackRoute: worldState.defaultPatrolRoute ?? ["alpha", "beta"]
      });
      const context = {
        npc,
        worldState,
        deltaMs,
        blackboard,
        command: null
      };

      this.combatTree.tick({ npc, context });
      commands.push({
        npcId: npc.id,
        role: blackboard.get("role"),
        command: context.command ?? createCommand("idle")
      });
    }

    for (const [npcId, role] of roleAssignments.entries()) {
      squadPlans.push({ npcId, role });
    }

    return {
      difficulty,
      commands,
      squadPlans,
      environmentDirectives: {
        threatLevel: difficulty.aggression,
        spawnPressure: difficulty.spawnPressure,
        weatherBias: difficulty.aggression > 0.75 ? "storm-front" : "clear",
        soundtrackMode: difficulty.coordination > 0.6 ? "combat-high" : "ambient-tense"
      }
    };
  }
}
