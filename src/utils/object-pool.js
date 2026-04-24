/**
 * object-pool.js — Generic object pool pattern
 *
 * Prevents garbage collection stutter in VR by reusing objects
 * instead of creating/destroying them every frame.
 */

export class ObjectPool {
  /**
   * @param {Function} factory - () => T — creates a new object
   * @param {Function} reset - (obj: T) => void — resets object to initial state
   * @param {number} initialSize - pre-allocate this many objects
   */
  constructor(factory, reset, initialSize = 10) {
    this._factory = factory;
    this._reset = reset;
    this._pool = [];
    this._active = new Set();

    // Pre-allocate
    for (let i = 0; i < initialSize; i++) {
      const obj = this._factory();
      this._reset(obj);
      this._pool.push(obj);
    }
  }

  /**
   * Acquire an object from the pool.
   * Creates a new one if the pool is empty.
   * @returns {T}
   */
  acquire() {
    let obj;
    if (this._pool.length > 0) {
      obj = this._pool.pop();
    } else {
      obj = this._factory();
    }
    this._active.add(obj);
    return obj;
  }

  /**
   * Release an object back to the pool.
   * @param {T} obj
   */
  release(obj) {
    if (!this._active.has(obj)) return;
    this._active.delete(obj);
    this._reset(obj);
    this._pool.push(obj);
  }

  /**
   * Release all active objects back to the pool.
   */
  releaseAll() {
    for (const obj of this._active) {
      this._reset(obj);
      this._pool.push(obj);
    }
    this._active.clear();
  }

  /**
   * Get all currently active objects.
   * @returns {Set<T>}
   */
  getActive() {
    return this._active;
  }

  /**
   * Get count of active objects.
   */
  get activeCount() {
    return this._active.size;
  }

  /**
   * Get count of pooled (available) objects.
   */
  get availableCount() {
    return this._pool.length;
  }
}
