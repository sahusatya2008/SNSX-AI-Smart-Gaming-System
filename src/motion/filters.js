import {
  clamp,
  clonePoint,
  computeVelocity,
  lerp
} from "../shared/math.js";

export class ScalarKalmanFilter {
  constructor({
    processNoise = 0.008,
    measurementNoise = 0.12,
    estimate = 0,
    estimationError = 1
  } = {}) {
    this.processNoise = processNoise;
    this.measurementNoise = measurementNoise;
    this.estimate = estimate;
    this.estimationError = estimationError;
    this.initialized = false;
  }

  update(measurement) {
    if (!this.initialized) {
      this.estimate = measurement;
      this.initialized = true;
      return this.estimate;
    }

    this.estimationError += this.processNoise;
    const kalmanGain = this.estimationError / (this.estimationError + this.measurementNoise);
    this.estimate = this.estimate + kalmanGain * (measurement - this.estimate);
    this.estimationError = (1 - kalmanGain) * this.estimationError;
    return this.estimate;
  }

  predict() {
    return this.estimate;
  }
}

export class VectorKalmanFilter {
  constructor(options = {}) {
    this.x = new ScalarKalmanFilter(options);
    this.y = new ScalarKalmanFilter(options);
    this.z = new ScalarKalmanFilter(options);
  }

  update(point) {
    return {
      x: this.x.update(point.x),
      y: this.y.update(point.y),
      z: this.z.update(point.z)
    };
  }

  predict() {
    return {
      x: this.x.predict(),
      y: this.y.predict(),
      z: this.z.predict()
    };
  }
}

export class TemporalSmoother {
  constructor(alpha = 0.55) {
    this.alpha = alpha;
    this.value = null;
  }

  update(point, confidence = 1) {
    if (!this.value) {
      this.value = clonePoint(point);
      return this.value;
    }

    const blend = lerp(this.alpha, 0.88, clamp(1 - confidence, 0, 1));
    this.value = {
      x: lerp(point.x, this.value.x, blend),
      y: lerp(point.y, this.value.y, blend),
      z: lerp(point.z, this.value.z, blend)
    };
    return this.value;
  }
}

export class LowPassFilter {
  constructor(alpha = 0.65) {
    this.alpha = alpha;
    this.value = null;
  }

  update(value, alpha = this.alpha) {
    if (!Number.isFinite(value)) {
      return this.value ?? 0;
    }

    if (this.value === null) {
      this.value = value;
      return this.value;
    }

    this.value = alpha * value + (1 - alpha) * this.value;
    return this.value;
  }

  hasValue() {
    return this.value !== null;
  }

  lastValue() {
    return this.value ?? 0;
  }
}

export class OneEuroScalarFilter {
  constructor({
    minCutoff = 1.1,
    beta = 0.18,
    derivativeCutoff = 1.4
  } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.derivativeCutoff = derivativeCutoff;
    this.valueFilter = new LowPassFilter();
    this.derivativeFilter = new LowPassFilter();
    this.lastRawValue = null;
    this.lastTimestamp = null;
  }

  alpha(deltaSeconds, cutoff) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(deltaSeconds, 1e-6));
  }

  update(value, timestamp) {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
      this.lastRawValue = value;
      return this.valueFilter.update(value, 1);
    }

    const deltaSeconds = Math.max((timestamp - this.lastTimestamp) / 1000, 1 / 240);
    const derivative = (value - (this.lastRawValue ?? value)) / deltaSeconds;
    const filteredDerivative = this.derivativeFilter.update(
      derivative,
      this.alpha(deltaSeconds, this.derivativeCutoff)
    );
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative);
    const filteredValue = this.valueFilter.update(value, this.alpha(deltaSeconds, cutoff));

    this.lastTimestamp = timestamp;
    this.lastRawValue = value;
    return filteredValue;
  }
}

export class VectorOneEuroFilter {
  constructor(options = {}) {
    this.x = new OneEuroScalarFilter(options);
    this.y = new OneEuroScalarFilter(options);
    this.z = new OneEuroScalarFilter(options);
  }

  update(point, timestamp) {
    return {
      x: this.x.update(point.x, timestamp),
      y: this.y.update(point.y, timestamp),
      z: this.z.update(point.z, timestamp)
    };
  }
}

export class MotionPredictor {
  constructor(maxHistory = 6) {
    this.maxHistory = maxHistory;
    this.samples = [];
  }

  update(point, timestamp) {
    this.samples.push({ point: clonePoint(point), timestamp });
    if (this.samples.length > this.maxHistory) {
      this.samples.shift();
    }
  }

  getVelocity() {
    if (this.samples.length < 2) {
      return { x: 0, y: 0, z: 0 };
    }

    const current = this.samples[this.samples.length - 1];
    const previous = this.samples[this.samples.length - 2];
    return computeVelocity(current.point, previous.point, current.timestamp - previous.timestamp);
  }

  predict(timestamp) {
    if (!this.samples.length) {
      return null;
    }

    const latest = this.samples[this.samples.length - 1];
    const velocity = this.getVelocity();
    const deltaSeconds = Math.max(timestamp - latest.timestamp, 0) / 1000;
    return {
      x: latest.point.x + velocity.x * deltaSeconds,
      y: latest.point.y + velocity.y * deltaSeconds,
      z: latest.point.z + velocity.z * deltaSeconds
    };
  }
}

export class StableJointTracker {
  constructor({
    minConfidence = 0.4,
    maxPredictionWindowMs = 180,
    processNoise = 0.008,
    measurementNoise = 0.12,
    smoothingAlpha = 0.55,
    euroMinCutoff = 1.05,
    euroBeta = 0.14,
    euroDerivativeCutoff = 1.45
  } = {}) {
    this.minConfidence = minConfidence;
    this.maxPredictionWindowMs = maxPredictionWindowMs;
    this.kalman = new VectorKalmanFilter({ processNoise, measurementNoise });
    this.smoother = new TemporalSmoother(smoothingAlpha);
    this.adaptiveFilter = new VectorOneEuroFilter({
      minCutoff: euroMinCutoff,
      beta: euroBeta,
      derivativeCutoff: euroDerivativeCutoff
    });
    this.predictor = new MotionPredictor();
    this.lastTimestamp = null;
    this.lastVisibleTimestamp = null;
    this.lastStable = null;
  }

  update(rawPoint, confidence = 0, timestamp) {
    const hasMeasurement = rawPoint && confidence >= this.minConfidence;
    let stablePoint = this.lastStable;
    let predicted = false;
    let visible = false;

    if (hasMeasurement) {
      const filtered = this.kalman.update(rawPoint);
      const smoothed = this.smoother.update(filtered, confidence);
      stablePoint = this.adaptiveFilter.update(smoothed, timestamp);
      this.predictor.update(stablePoint, timestamp);
      this.lastVisibleTimestamp = timestamp;
      visible = true;
    } else if (this.lastStable && this.lastVisibleTimestamp !== null) {
      const hiddenDuration = timestamp - this.lastVisibleTimestamp;

      if (hiddenDuration <= this.maxPredictionWindowMs) {
        const prediction = this.predictor.predict(timestamp) ?? this.lastStable;
        const smoothedPrediction = this.smoother.update(prediction, 0);
        stablePoint = this.adaptiveFilter.update(smoothedPrediction, timestamp);
        predicted = true;
        visible = true;
      }
    }

    this.lastStable = clonePoint(stablePoint);
    this.lastTimestamp = timestamp;

    return {
      position: clonePoint(stablePoint),
      confidence: hasMeasurement ? confidence : 0,
      predicted,
      visible,
      velocity: this.predictor.getVelocity()
    };
  }
}
