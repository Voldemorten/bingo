import { Ball, BALL_RADIUS, CAGE_RADIUS, createBall, kick, step } from './cagePhysics';

const lowestToHighest = (balls: Ball[]) => Math.max(...balls.map(b => b.y)) - Math.min(...balls.map(b => b.y))
const run = (balls: Ball[], steps: number, spin: number, shake = false) => {
    for (let i = 0; i < steps; i++) {
        if (shake) kick(balls)
        step(balls, spin)
        balls.forEach(b => expect(Math.hypot(b.x, b.y, b.z)).toBeLessThanOrEqual(CAGE_RADIUS - BALL_RADIUS + 0.001))
    }
}

test('balls stay in the cage, settle at the bottom and are lifted when it spins', () => {
    const balls = Array.from({length: 90}, (_, i) => createBall(i + 1))
    run(balls, 400, 0)
    const resting = lowestToHighest(balls)
    expect(Math.min(...balls.map(b => b.y))).toBeGreaterThan(-60)
    run(balls, 200, 5 / 120)
    expect(lowestToHighest(balls)).toBeGreaterThan(resting + 20)
    run(balls, 100, 0, true)
})
