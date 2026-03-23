import { MotionTrackingPipeline } from "../motion/pipeline.js";
import { MotionCombatSystem } from "../gameplay/motion-combat-system.js";
import { NPCDirector } from "../ai/npc-director.js";
import { selectRenderingProfile } from "../rendering/rendering-profiles.js";

function createDefaultWorldState() {
  return {
    player: {
      id: "player",
      position: { x: 0, y: 0, z: 0 },
      lastKnownPosition: { x: 0, y: 0, z: 0 }
    },
    npcs: [],
    coverPoints: [],
    flankRoutes: [],
    telemetry: {}
  };
}

export class SNSXImmersiveXEngine {
  constructor({
    target = "desktop",
    motionPipeline = new MotionTrackingPipeline(),
    motionCombatSystem = new MotionCombatSystem(),
    npcDirector = new NPCDirector()
  } = {}) {
    this.target = target;
    this.motionPipeline = motionPipeline;
    this.motionCombatSystem = motionCombatSystem;
    this.npcDirector = npcDirector;
    this.lastTimestamp = null;
  }

  tick(sensorFrame, worldState = createDefaultWorldState(), capabilities = {}, timestamp = sensorFrame?.timestamp) {
    const stableFrame = this.motionPipeline.update({ ...(sensorFrame ?? {}), timestamp });
    const playerState = this.motionCombatSystem.update(stableFrame);
    const deltaMs = this.lastTimestamp === null ? 16 : Math.max(stableFrame.timestamp - this.lastTimestamp, 1);
    this.lastTimestamp = stableFrame.timestamp;

    const playerPose = stableFrame.root ?? worldState.player.position;
    const updatedWorldState = {
      ...worldState,
      player: {
        ...worldState.player,
        position: playerPose,
        lastKnownPosition: playerPose,
        controlState: playerState.input
      }
    };

    const npcState = this.npcDirector.update(updatedWorldState, deltaMs);
    const rendering = selectRenderingProfile(this.target, capabilities);

    return {
      timestamp: stableFrame.timestamp,
      stableFrame,
      playerState,
      npcState,
      rendering,
      diagnostics: {
        inputLatencyBudgetMs: 30,
        trackingHealth: stableFrame.diagnostics.trackingHealth,
        predictedJointCount: stableFrame.diagnostics.predictedJointCount,
        npcCount: updatedWorldState.npcs.length
      }
    };
  }
}

export function createDefaultEngine(config = {}) {
  return new SNSXImmersiveXEngine(config);
}
