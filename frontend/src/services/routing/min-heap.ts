/** Hàng đợi ưu tiên nhị phân (min-heap) trên mảng số, cho phép phần tử trùng (xoá lười). */
export class MinHeap {
  private keys: Float64Array;
  private values: Int32Array;
  private count = 0;

  constructor(initialCapacity = 1024) {
    this.keys = new Float64Array(initialCapacity);
    this.values = new Int32Array(initialCapacity);
  }

  get size(): number {
    return this.count;
  }

  push(key: number, value: number): void {
    if (this.count === this.keys.length) this.grow();
    let i = this.count;
    this.count += 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const pk = this.keys[parent] ?? 0;
      if (pk <= key) break;
      this.keys[i] = pk;
      this.values[i] = this.values[parent] ?? 0;
      i = parent;
    }
    this.keys[i] = key;
    this.values[i] = value;
  }

  /** Lấy phần tử nhỏ nhất. Gọi khi size > 0. */
  pop(): { key: number; value: number } {
    const key = this.keys[0] ?? 0;
    const value = this.values[0] ?? 0;
    this.count -= 1;
    if (this.count > 0) {
      const lastKey = this.keys[this.count] ?? 0;
      const lastValue = this.values[this.count] ?? 0;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= this.count) break;
        const right = left + 1;
        const child = right < this.count && (this.keys[right] ?? 0) < (this.keys[left] ?? 0) ? right : left;
        const ck = this.keys[child] ?? 0;
        if (ck >= lastKey) break;
        this.keys[i] = ck;
        this.values[i] = this.values[child] ?? 0;
        i = child;
      }
      this.keys[i] = lastKey;
      this.values[i] = lastValue;
    }
    return { key, value };
  }

  private grow(): void {
    const keys = new Float64Array(this.keys.length * 2);
    keys.set(this.keys);
    const values = new Int32Array(this.values.length * 2);
    values.set(this.values);
    this.keys = keys;
    this.values = values;
  }
}
