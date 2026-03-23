import { average } from "../../shared/math.js";

export class PerformanceMonitor {
  constructor(maxSamples = 90) {
    this.maxSamples = maxSamples;
    this.samples = [];
  }

  pushSample(sample) {
    this.samples.push(sample);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }

    return this.getSnapshot();
  }

  getSnapshot() {
    if (!this.samples.length) {
      return {
        fps: 0,
        inferenceMs: 0,
        frameMs: 0,
        trackingHealth: 0
      };
    }

    const intervals = [];
    for (let index = 1; index < this.samples.length; index += 1) {
      intervals.push(this.samples[index].timestamp - this.samples[index - 1].timestamp);
    }

    const averageInterval = average(intervals) || 16.67;
    return {
      fps: 1000 / averageInterval,
      inferenceMs: average(this.samples.map((sample) => sample.inferenceMs ?? 0)),
      frameMs: average(this.samples.map((sample) => sample.frameMs ?? 0)),
      trackingHealth: average(this.samples.map((sample) => sample.trackingHealth ?? 0))
    };
  }
}
