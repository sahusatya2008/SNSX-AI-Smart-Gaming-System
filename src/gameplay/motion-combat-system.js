import { GestureEngine } from "../motion/gesture-engine.js";
import { SkeletalRetargeter } from "../avatar/retargeter.js";

export class MotionCombatSystem {
  constructor({
    gestureEngine = new GestureEngine(),
    retargeter = new SkeletalRetargeter()
  } = {}) {
    this.gestureEngine = gestureEngine;
    this.retargeter = retargeter;
  }

  update(frame) {
    const gestureState = this.gestureEngine.update(frame);
    const avatarPose = this.retargeter.retarget(frame);
    const eventFlags = Object.fromEntries(gestureState.events.map((event) => [event.action, true]));

    return {
      input: {
        movement: {
          mode: gestureState.locomotion.run
            ? "run"
            : gestureState.locomotion.walk
              ? "walk"
              : gestureState.locomotion.stop
                ? "stop"
                : "idle",
          strafe: gestureState.locomotion.strafe,
          crouch: gestureState.locomotion.crouch,
          intensity: gestureState.locomotion.moveIntensity,
          armDrive: gestureState.locomotion.armDrive,
          gaitDrive: gestureState.locomotion.gaitDrive,
          torsoTwist: gestureState.locomotion.torsoTwist,
          shoulderDrive: gestureState.locomotion.shoulderDrive
        },
        camera: {
          yaw: gestureState.look.yaw,
          pitch: gestureState.look.pitch,
          roll: gestureState.look.roll,
          zoom: gestureState.states.zoom
        },
        combat: {
          fire: Boolean(eventFlags.fire),
          reload: Boolean(eventFlags.reload),
          meleeAttack: Boolean(eventFlags.melee_attack),
          heavyAttack: Boolean(eventFlags.heavy_attack),
          jump: Boolean(eventFlags.jump)
        },
        interaction: {
          grab: gestureState.states.hold,
          grabStart: Boolean(eventFlags.grab_start),
          grabRelease: Boolean(eventFlags.grab_release),
          reach: gestureState.states.reach,
          armsBack: gestureState.states.armsBack,
          gripStrength: gestureState.organs.gripStrength
        },
        organs: gestureState.organs
      },
      avatarPose,
      gestureState
    };
  }
}
