import * as THREE from 'three';
import { vec3 } from '../../../engine/Math/Convert';
import type { SimpleVector } from '../../../engine/Math/Vector';
import type { Physics , PhysicsTimingInfo } from '../../../engine/Physics';
import type { ChassisWrapper } from '../components/Chassis';
import type { Sensor } from './types';

type Color = { r: number, g: number, b: number };

export type ColorSensorConfig = {
  size: {
    height: number;
    width: number;
  };
  displacement: SimpleVector;
  camera: unknown;
  tickRateInSeconds: number;
  debug: boolean;
};

/** Returned when the sensor's downward raycast doesn't hit any registered surface (e.g. hovering
 * over the edge of the floor) - matches the white background the pre-migration renderer cleared
 *   to.
 */
const DEFAULT_COLOR: Color = { r: 255, g: 255, b: 255 };

/**
 * Detects the nearest surface's registered flat color with a downward physics raycast.
 * Raycasting works without WebGL in the simulation worker. Decorative Paper has no collider,
 * so the sensor cannot detect its color or texture; use a collidable color patch instead.
 */
export class ColorSensor implements Sensor<Color> {
  chassisWrapper: ChassisWrapper;
  physics: Physics;
  displacement: THREE.Vector3;
  config: ColorSensorConfig;
  accumulator = 0;
  colorSensed: Color = DEFAULT_COLOR;

  constructor(
    chassisWrapper: ChassisWrapper,
    physics: Physics,
    config: ColorSensorConfig,
  ) {
    this.chassisWrapper = chassisWrapper;
    this.physics = physics;
    this.displacement = vec3(config.displacement);
    this.config = config;
  }

  getColorSensorPosition() {
    const chassis = this.chassisWrapper.getEntity();
    return chassis.worldTranslation(this.displacement.clone());
  }

  sense(): Color {
    return this.colorSensed;
  }

  // Even though sensing no longer renders, we use fixedUpdate because the student's code can be
  // affected by the values of sense() and could affect the determinism of the simulation.
  fixedUpdate(timingInfo: PhysicsTimingInfo) {
    this.accumulator += timingInfo.timestep;

    const tickRateInMilliseconds = this.config.tickRateInSeconds * 1000;
    if (this.accumulator < tickRateInMilliseconds) {
      return;
    }
    this.accumulator -= tickRateInMilliseconds;

    const chassis = this.chassisWrapper.getEntity();
    const position = this.getColorSensorPosition();
    const down = vec3({ x: 0, y: -1, z: 0 });

    const result = this.physics.castRay(position, down, 1, chassis.getCollider());
    if (result === null) {
      this.colorSensed = DEFAULT_COLOR;
      return;
    }

    const hex = this.physics.getColor(result.collider);
    if (hex === undefined) {
      this.colorSensed = DEFAULT_COLOR;
      return;
    }

    const color = new THREE.Color(hex);
    this.colorSensed = {
      r: color.r * 255,
      g: color.g * 255,
      b: color.b * 255,
    };
  }
}
