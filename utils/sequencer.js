function sequencer({ bpm, isLooped, isRunningByDefault }, phraseBuilder) {
  const DEFAULT_GATE_DURATION = 1 / 64;
  const GATE_ON_VOLTAGE = 12;
  const GATE_OFF_VOLTAGE = 0;
  const TYPES = {
    PHRASE: 'PHRASE',
    DELAY: 'DELAY',
    GATE: 'GATE',
    VOLTAGE: 'VOLTAGE',
    LOOPED_PHRASE: 'LOOPED_PHRASE',
    CHECKPOINT: 'CHECKPOINT',
  };
  const ACTION_STATUSES = {
    NEW: 'NEW',
    PROCESSING: 'PROCESSING',
    PROCESSED: 'PROCESSED',
  };
  class Sequencer {
    constructor(phrase) {
      this.phrase = phrase;
      this.currentActionIndex = 0;
      this.currentActionObject = phrase[0];
      this.currentActionStatus = ACTION_STATUSES.NEW;
      this.currentActionState = undefined;
      this.time = 0;
      this.deltaTime = 1; // TODO: calc
      this.bpm = bpm;
      this.isLooped = isLooped;
      this.isRunning = isRunningByDefault === undefined
        ? true
        : isRunningByDefault;
      this.gates = [0, 0, 0, 0, 0, 0];
      this.gateDeactivationTimestamps = [0, 0, 0, 0, 0, 0];
      this.voltages = [0, 0, 0, 0, 0, 0];
    }
    toggle = () => {
      this.isRunning = !this.isRunning;
    }
    processActions = () => {
      if (!this.phrase) return;
      while (true) {
        if (this.currentActionIndex >= this.phrase.length) return;
        const action = this.currentActionObject;
        switch (this.currentActionStatus) {
          case ACTION_STATUSES.NEW:
            switch (action.type) {
              case TYPES.GATE:
                this.gates[action.data.index] = GATE_ON_VOLTAGE;
                this.gateDeactivationTimestamps[action.data.index] = this.time + action.data.duration; // TODO: calc
                this.currentActionStatus = ACTION_STATUSES.PROCESSED;
                break;
              case TYPES.VOLTAGE:
                this.voltages[action.data.index] = action.data.value;
                this.currentActionStatus = ACTION_STATUSES.PROCESSED;
                break;
              case TYPES.DELAY:
                this.currentActionState = this.time + action.data.duration;
                this.currentActionStatus = ACTION_STATUSES.PROCESSING;
                break;
              default:
                throw new Error(`processActions: Invalid action type '${action.type}' in status '${this.currentActionStatus}'`);
            }
            break;
          case ACTION_STATUSES.PROCESSING:
            switch (action.type) {
              case TYPES.DELAY:
                if (this.time > this.currentActionState) {
                  this.currentActionStatus = ACTION_STATUSES.PROCESSED;
                }
                break;
              default:
                throw new Error(`processActions: Invalid action type '${action.type}' in status '${this.currentActionStatus}'`);
            }
            break;
          default:
            throw new Error(`processActions: Invalid action type '${action.type}' in status '${this.currentActionStatus}'`);
        }
        switch (this.currentActionStatus) {
          case ACTION_STATUSES.PROCESSING:
            return;
          case ACTION_STATUSES.PROCESSED:
            this.currentActionIndex += 1;
            this.currentActionObject = phrase[this.currentActionIndex];
            this.currentActionStatus = ACTION_STATUSES.NEW;
            break;
          default:
            throw new Error(`processActions: Invalid action status '${this.currentActionStatus}' at post-processing stage`);
        }
      }
    }
    tick = () => {
      if (!this.isRunning) return;
      this.processActions();
      this.time += this.deltaTime;
    }
  };
  class Phrase extends Array {
    constructor(...args) {
      super(...args);
    }
    cycleToBars = () => {
      return this;
    }
    mapGates = (f) => {
      let gateIterationIndex = 0;
      return this.map(action => action.type === TYPES.GATE
        ? ({ ...action, data: { ...action.data, index: f(action.data.index, gateIterationIndex++) } })
        : action
      );
    }
  }
  function evalDuration(syntax) {
    if (syntax.indexOf('/') !== -1) {
      const [q, d] = syntax.split('/').map(s => Number(s.trim()));
      return Number(q) / Number(d);
    } else {
      return Number(syntax);
    }
  }
  function $(phrase) {
    return {
      type: TYPES.LOOPED_PHRASE,
      data: phrase,
    };
  }
  function g(index, duration) {
    return {
      type: TYPES.GATE,
      data: {
        index: index || 0,
        duration: duration
          ? evalDuration(duration)
          : DEFAULT_GATE_DURATION,
      }
    };
  }
  function reify(syntax) {
    if (syntax === $) {
      return {
        type: TYPES.CHECKPOINT,
      };
    } else if (syntax === g) {
      return g(0);
    } else if (typeof syntax === 'string') {
      return {
        type: TYPES.DELAY,
        data: {
          duration: evalDuration(syntax),
        }
      };
    }
    else if (typeof syntax === 'number') {
      return {
        type: TYPES.VOLTAGE,
        data: {
          index: 0,
          value: Number(syntax),
        },
      }
    } else {
      if (!syntax || !syntax.type || TYPES.indexOf(syntax.type) === -1) {
        throw new Error(`Unknown syntax: ${syntax}`);
      }
      return syntax;
    }
  }
  function phrase(...args) {
    return new Phrase(...args.map(reify));
  }
  function concat(...args) {
    return new Phrase(...[].concat(...args));
  }
  function interleave(...phrasesArgs) {
    const result = new Phrase();
    let phrases = phrasesArgs.map(p => [...p]);
    while (true) {
      for (const phrase of phrases) {
        while (phrase.length > 0 && phrase[0].type !== TYPES.DELAY) {
          result.push(phrase.shift());
        }
      }
      phrases = phrases.filter(p => p.length > 0);
      if (phrases.length === 0)
        return result;
      // console.log(phrases[0]);
      let minDelayDuration = phrases[0][0].data.duration;
      for (const phrase of phrases) {
        if (phrase[0].data.duration < minDelayDuration) {
          minDelayDuration = phrase[0].data.duration;
        }
      }
      result.push({
        type: TYPES.DELAY,
        data: {
          duration: minDelayDuration,
        }
      });
      for (const phrase of phrases) {
        if (Math.abs(phrase[0].data.duration - minDelayDuration) < Number.EPSILON) {
          phrase.shift();
        } else {
          phrase[0] = {
            type: TYPES.DELAY,
            data: {
              duration: phrase[0].data.duration - minDelayDuration,
            }
          };
        }
      }
    }
  }
  function irand() { }
  return new Sequencer(phraseBuilder({
    phrase, concat, interleave, g, irand, $
  }));
}

const seq = sequencer(120, ({ phrase, concat, interleave, g, irand, $ }) => {
  const fourToFloor = phrase(g, '1/4', g, '1/4', g, '1/4', g, '1/4');
  const fourToFloorAlt = phrase(g, '1/4').cycleToBars(1);
  const fourToFloorWithRandomGates = fourToFloorAlt.mapGates(_ => g(irand(1, 3)));
  const tresillo = phrase(g, '3/8', g, '3/8', g, '2/8');
  console.log([...interleave(fourToFloor, tresillo)]);
  return concat(
    fourToFloor.cycleToBars(2),
    $,
    interleave(fourToFloor, tresillo).cycleToBars(6),
    interleave(
      fourToFloorWithRandomGates,
      tresillo.mapGates((_, i) => g(i % 2)).cycleToBars(8)
    )
  );
});

// console.log(JSON.stringify([...seq.phrase], null, 2));

// x x x x x x x x
// o x x x x o x x
// o x x o x x o x
// o x x x o x o x
