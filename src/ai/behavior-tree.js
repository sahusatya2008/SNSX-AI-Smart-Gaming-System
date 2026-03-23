export const BT_STATUS = {
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  RUNNING: "RUNNING"
};

export class Blackboard {
  constructor(seed = {}) {
    this.state = new Map(Object.entries(seed));
  }

  get(key) {
    return this.state.get(key);
  }

  set(key, value) {
    this.state.set(key, value);
  }
}

export class Node {
  tick(_context) {
    return BT_STATUS.FAILURE;
  }
}

export class Condition extends Node {
  constructor(predicate) {
    super();
    this.predicate = predicate;
  }

  tick(context) {
    return this.predicate(context) ? BT_STATUS.SUCCESS : BT_STATUS.FAILURE;
  }
}

export class Action extends Node {
  constructor(handler) {
    super();
    this.handler = handler;
  }

  tick(context) {
    return this.handler(context);
  }
}

export class Sequence extends Node {
  constructor(children) {
    super();
    this.children = children;
  }

  tick(context) {
    for (const child of this.children) {
      const result = child.tick(context);
      if (result !== BT_STATUS.SUCCESS) {
        return result;
      }
    }

    return BT_STATUS.SUCCESS;
  }
}

export class Selector extends Node {
  constructor(children) {
    super();
    this.children = children;
  }

  tick(context) {
    for (const child of this.children) {
      const result = child.tick(context);
      if (result === BT_STATUS.SUCCESS || result === BT_STATUS.RUNNING) {
        return result;
      }
    }

    return BT_STATUS.FAILURE;
  }
}
