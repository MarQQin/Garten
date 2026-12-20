// Spielzeit in Millisekunden. Die Uhr darf nur vorwärts laufen.
const hour = 3600000
function advanceClock(state, now = Date.now(), speed = 1) {
  const elapsed = Math.max(0, now - state.lastSeen)
  state.bioTime += Math.min(elapsed * speed, 12 * hour)
  state.lastSeen = Math.max(state.lastSeen, now)
}

// Die individuelle Form und das Spieltempo stehen schon bei der Aussaat fest.
function sow(state,x,y) {
  if (state.plants.length!==1) return
  const pot=state.pots[1]
  const shapes=[
    [-50,-87,36,'#73a946',0,20], [49,-109,42,'#8db644',3,30],
    [-82,-183,57,'#4d9351',65,65], [68,-211,68,'#599e50',110,70],
    [-13,-288,65,'#79ac43',180,90]
  ]
  state.plants.push({
    id:crypto.randomUUID(),species:'kapuzinerkresse',potId:pot.id,
    x:pot.x+Math.max(-40,Math.min(40,x-pot.x)), y:pot.y+Math.max(-14,Math.min(14,y-pot.y)),
    plantedAt:state.bioTime,coveredAt:null,wateredAt:null,germination:8*60000,
    leaves:shapes.map(([dx,dy,r,color,start,minutes],i)=>({
      id:'schild-'+i,dx:dx+Math.random()*12-6,dy:dy+Math.random()*12-6,
      radius:r*(.93+Math.random()*.14),angle:Math.random()*42-21,color,
      delay:start*60000,duration:minutes*60000
    }))
  })
}

function seedStage(plant,time) {
  if (!plant) return 'empty'
  if (plant.coveredAt===null) return 'seed'
  if (plant.wateredAt===null) return 'covered'
  return time-plant.wateredAt<plant.germination ? 'watered' : 'sprout'
}

function waterPot(state,index,cell,amount,speed=1) {
  const pot=state.pots[index]
  pot.moisture[cell]=Math.min(1,pot.moisture[cell]+amount)
  const plant=state.plants.find(p=>p.potId===pot.id)
  if (plant?.species==='kapuzinerkresse' && plant.coveredAt!==null && plant.wateredAt===null) {
    advanceClock(state,Date.now(),speed)
    plant.wateredAt=state.bioTime
    return true
  }
  return false
}

function growingLeaves(plant,time) {
  if (seedStage(plant,time)!=='sprout') return []
  const age=time-plant.wateredAt-plant.germination
  return plant.leaves.filter(leaf=>age>=leaf.delay).map(leaf=>{
    const progress=Math.min(1,(age-leaf.delay)/leaf.duration)
    const reach=.32+.68*Math.sqrt(progress)
    return {...leaf,progress,dx:leaf.dx*reach,dy:leaf.dy*reach,radius:leaf.radius*(.28+.72*Math.sqrt(progress))}
  })
}

function growthMilestone(state) {
  const plant=state.plants[1]
  const leaves=growingLeaves(plant,state.bioTime)
  return state.plants[0].shoots.filter(s=>state.bioTime>=s.born+s.duration).length+
    leaves.length+leaves.filter(l=>l.progress===1).length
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
