// Spielzeit in Millisekunden. Die Uhr darf nur vorwärts laufen.
const hour = 3600000
function advanceClock(state, now = Date.now()) {
  const elapsed = Math.max(0, now - state.lastSeen)
  state.bioTime += Math.min(elapsed, 12 * hour)
  state.lastSeen = Math.max(state.lastSeen, now)
}

function newShoot(state, source) {
  const id = 'trieb-' + (++state.lastShoot)
  const length = 69 + Math.random() * 17
  return {
    id, source: source.id, parent: source.parent ?? 'b1',
    x: source.x, y: source.y,
    dx: source.side * (32 + Math.random() * 16),
    dy: -Math.min(38, Math.max(0, source.y - 92)),
    born: state.bioTime, duration: 2 * hour,
    pair: [-1, 1].map(side => ({
      id: id + (side < 0 ? '-l' : '-r'), side,
      length: length * (side === source.side ? 1 : .81),
      width: length * (.51 + Math.random() * .09),
      angle: -(side === source.side ? 21 : 36) - Math.random() * 9,
      color: side < 0 ? '#8db73b' : '#a3c84b'
    }))
  }
}

function shootForm(shoot, time) {
  const progress = Math.min(1, Math.max(0, (time - shoot.born) / shoot.duration))
  const growth = Math.sqrt(progress)
  const reach = .19 + .81 * growth
  const x = shoot.x + shoot.dx * reach
  const y = shoot.y + shoot.dy * reach
  return {
    x, y, progress,
    pair: shoot.pair.map(part => ({
      id: part.id, parent: shoot.id, x, y, side: part.side,
      l: part.length * (.25 + .75 * growth),
      w: part.width * (.17 + .83 * growth),
      a: -68 + (part.angle + 68) * growth, color: part.color
    }))
  }
}

function loadGarden(raw, baseLeaves) {
  if (![1, 2].includes(raw.schemaVersion) || !Array.isArray(raw.moisture) ||
      raw.moisture.length !== 17 || !raw.moisture.every(Number.isFinite) ||
      !Number.isSafeInteger(raw.revision) || raw.plants?.[0]?.id !== 'b1') {
    throw Error('Unbekannter Spielstand')
  }
  const state = structuredClone(raw)
  const plant = state.plants[0]
  const cuts = plant.cuts ??= []
  const known = new Map(baseLeaves.map(b => [b.id, b]))
  if (!Array.isArray(cuts) || new Set(cuts).size !== cuts.length) throw Error('Schnitte')
  if (state.schemaVersion === 1) {
    // Frühere Schnitte haben keinen eigenen Zeitstempel.
    Object.assign(state, {schemaVersion: 2, bioTime: 0, lastSeen: Date.now(), lastShoot: 0})
    plant.shoots = cuts.map(id => newShoot(state, known.get(id)))
  }
  if (![state.bioTime, state.lastSeen, state.lastShoot].every(n => Number.isSafeInteger(n) && n >= 0)
      || !Array.isArray(plant.shoots) || cuts.length !== plant.shoots.length) throw Error('Zeit oder Triebe')
  for (const [i, shoot] of plant.shoots.entries()) {
    if (shoot.source !== cuts[i] || !known.has(shoot.source) ||
        ![shoot.x,shoot.y,shoot.dx,shoot.dy,shoot.duration,shoot.born].every(Number.isFinite) ||
        shoot.duration <= 0 || shoot.pair.length !== 2) throw Error('Trieb')
    for (const part of shoot.pair) {
      if (!part.id || known.has(part.id) || ![-1,1].includes(part.side) ||
          ![part.length,part.width,part.angle].every(Number.isFinite) ||
          !/^#[0-9a-f]{6}$/i.test(part.color)) throw Error('Blatt')
      known.set(part.id, part)
    }
  }
  return state
}
