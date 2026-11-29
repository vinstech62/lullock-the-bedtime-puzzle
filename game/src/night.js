// Session state for one Lullock night: which rings have settled, how dim the
// scene is, and which phase the session is in (play, breath, goodnight).
// There is no score, no timer and no fail state: settling a ring only deepens
// the night, and the third settled ring opens the breathing cue.

export function createNight() {
  return {
    phase: 'play', // 'play' | 'breath' | 'goodnight'
    settled: [false, false, false],
    selected: 0,
    breathTime: 0,
    breathsDone: 0,
  };
}

export function settledCount(night) {
  return night.settled.filter(Boolean).length;
}

// 0 at dusk, 1 when the last ring settles: the dimming and the quieting
// both follow this one number, so they can never jump out of step.
export function dimLevel(night) {
  return settledCount(night) / 3;
}

export function allSettled(night) {
  return settledCount(night) === 3;
}

// Deterministic presets for screenshots: the same code renders each phase
// of the session, frozen, so a still image shows the night as it is.
export function applyShot(night, rings, shot) {
  if (shot === 'start') {
    rings[0].angle = rings[0].target = -0.66;
    rings[1].angle = rings[1].target = 1.12;
    rings[2].angle = rings[2].target = -2.10;
    night.settled = [false, false, false];
    night.phase = 'play';
  } else if (shot === 'dim') {
    rings[0].angle = rings[0].target = 0;
    rings[1].angle = rings[1].target = 0;
    rings[2].angle = rings[2].target = 0.91;
    night.settled = [true, true, false];
    night.phase = 'play';
  } else if (shot === 'breath') {
    rings[0].angle = rings[0].target = 0;
    rings[1].angle = rings[1].target = 0;
    rings[2].angle = rings[2].target = 0;
    night.settled = [true, true, true];
    night.phase = 'breath';
    night.breathTime = 2; // mid in-breath: the circle is wide, text reads in.
    night.breathsDone = 0;
  }
}
