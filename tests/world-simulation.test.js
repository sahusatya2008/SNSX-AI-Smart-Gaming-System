import test from "node:test";
import assert from "node:assert/strict";

import { WorldSimulation } from "../src/app/simulation/world-simulation.js";

function createEngineOutput(fire = false) {
  return {
    playerState: {
      input: {
        movement: {
          mode: "walk",
          strafe: "none",
          crouch: false,
          intensity: 0.8
        },
        camera: {
          yaw: -63,
          pitch: 0,
          roll: 0,
          zoom: false
        },
        combat: {
          fire,
          reload: false,
          meleeAttack: false,
          heavyAttack: false,
          jump: false
        }
      }
    },
    npcState: {
      commands: [
        {
          npcId: "enemy-alpha",
          role: "push",
          command: {
            type: "burst_fire"
          }
        }
      ],
      environmentDirectives: {
        threatLevel: 0.8,
        soundtrackMode: "combat-high",
        weatherBias: "storm-front"
      }
    }
  };
}

test("WorldSimulation updates combat telemetry and environment", () => {
  const world = new WorldSimulation();
  const initial = world.getState();
  const result = world.step(createEngineOutput(true), 16);

  assert.notDeepEqual(result.player.position, initial.player.position);
  assert.equal(result.environment.weather, "storm-front");
  assert.ok(result.telemetry.shotsFired >= 1);
});
