// Balls tumbling in a sphere that turns around the x axis. y points down, z towards the viewer.
export const CAGE_RADIUS = 150
export const BALL_RADIUS = 19
export const STEPS_PER_SECOND = 120

const GRAVITY = 0.28 // px per step, per step
const WALL_GRIP = 0.2

// ox, oy, oz is the position one step ago, so velocity is the difference
export type Ball = {
    number: number,
    x: number, y: number, z: number,
    ox: number, oy: number, oz: number,
    angle: number
}

export const createBall = (number: number): Ball => {
    const random = () => (Math.random() - 0.5) * CAGE_RADIUS
    const x = random(), y = random(), z = random()
    return {number, x, y, z, ox: x, oy: y, oz: z, angle: Math.random() * 6}
}

// Throws the balls around, for "shake the bag"
export const kick = (balls: Ball[]) => {
    balls.forEach(b => {
        if (Math.random() > 0.06) return
        b.ox = b.x - (Math.random() - 0.5) * 12
        b.oy = b.y + Math.random() * 10
        b.oz = b.z - (Math.random() - 0.5) * 12
    })
}

// Moves everything one step. spin is radians per step. Returns the hardest hit, for the sound.
export const step = (balls: Ball[], spin: number): number => {
    let hit = 0
    balls.forEach(b => {
        const vx = (b.x - b.ox) * 0.997, vy = (b.y - b.oy) * 0.997, vz = (b.z - b.oz) * 0.997
        b.ox = b.x; b.oy = b.y; b.oz = b.z
        b.x += vx; b.y += vy + GRAVITY; b.z += vz
        b.angle += vx / BALL_RADIUS
    })
    for (let round = 0; round < 4; round++) {
        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                const a = balls[i], b = balls[j]
                const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
                const d2 = dx * dx + dy * dy + dz * dz
                if (d2 >= 4 * BALL_RADIUS * BALL_RADIUS || d2 === 0) continue
                const d = Math.sqrt(d2), overlap = 2 * BALL_RADIUS - d
                if (round === 0) hit = Math.max(hit, overlap)
                const push = overlap / d / 2
                a.x -= dx * push; a.y -= dy * push; a.z -= dz * push
                b.x += dx * push; b.y += dy * push; b.z += dz * push
            }
        }
        balls.forEach(b => {
            const d = Math.sqrt(b.x * b.x + b.y * b.y + b.z * b.z), max = CAGE_RADIUS - BALL_RADIUS
            if (d <= max) return
            b.x *= max / d; b.y *= max / d; b.z *= max / d
            if (round !== 3) return
            // the wires drag the ball along
            b.ox += (b.x - b.ox) * WALL_GRIP
            b.oy += (b.y - b.oy - spin * b.z) * WALL_GRIP
            b.oz += (b.z - b.oz + spin * b.y) * WALL_GRIP
        })
    }
    return hit
}
