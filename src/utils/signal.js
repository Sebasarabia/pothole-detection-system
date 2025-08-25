// Simple signal-processing helpers

export class EMA {
  constructor(alpha) {
    this.alpha = Math.min(0.999, Math.max(0.001, alpha));
    this.y = null;
  }
  next(x) {
    this.y = this.y == null ? x : this.alpha * x + (1 - this.alpha) * this.y;
    return this.y;
  }
  value() {
    return this.y;
  }
}

export const mag3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

export class HighPassFromLowPass {
  constructor(alphaLP) {
    this.lp = new EMA(alphaLP);
  }
  next(x) {
    const low = this.lp.next(x);
    return x - low;
  }
}
