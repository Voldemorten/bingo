import React, { Component } from 'react';
import './BingoCage.css';
import { Ball, BALL_RADIUS, CAGE_RADIUS, STEPS_PER_SECOND, createBall, kick, step } from './cagePhysics';
import { playBell, playClick } from './sound';

const WIDTH = 470, HEIGHT = 560
const CX = 215, CY = 175 // middle of the cage
const TILT = 0.3 // we look slightly down at it
const WIRES = 18
const WIRE_COLOR = '#1b1b1d'
const COLORS = ['#2f9fd0', '#c3202f', '#f1efe6', '#1f9d5b', '#f5bd1f'] // one per column of ten

const SPIN_TIME = 2.2, PULL_TIME = 0.35, DROP_TIME = 0.18, SHAKE_TIME = 1.3, SETTLE_TIME = 2.5 // seconds
const SPIN_SPEED = 5 // radians per second

const CHUTE_TOP = {x: 262, y: 375}, CHUTE_END = {x: 138, y: 512}
const CHUTE_LENGTH = Math.hypot(CHUTE_END.x - CHUTE_TOP.x, CHUTE_END.y - CHUTE_TOP.y)
const CHUTE_SIZE = 5
const CHUTE_SPEED = 330 // px per second

const range = (length: number) => Array.from({length}, (_, i) => i)
export const ballColor = (number: number) => COLORS[Math.min(Math.floor((number - 1) / 10), 8) % COLORS.length]

type BingoCageProps = {
    amountOfNumbers: number,
    drawnNumbers: number[],
    muted: boolean
}

type Exit = {ball: Ball, time: number, from: {x: number, y: number}, done: () => void}

class BingoCage extends Component<BingoCageProps> {
    canvas = React.createRef<HTMLCanvasElement>()
    balls: Ball[] = []
    chute: {number: number, distance: number}[] = [] // distance is px from the end of the chute
    frame = 0
    lastTime = 0
    leftover = 0
    angle = 0
    spinLeft = 0
    shakeLeft = 0
    settleLeft = 0
    exit?: Exit
    onSpun?: () => void
    onArrived?: () => void

    componentDidMount = () => this.fill(this.props.drawnNumbers)
    componentWillUnmount = () => cancelAnimationFrame(this.frame)

    fill = (drawnNumbers: number[]) => {
        this.balls = range(this.props.amountOfNumbers).map(i => i + 1)
            .filter(number => drawnNumbers.indexOf(number) === -1).map(createBall)
        this.chute = drawnNumbers.slice(-CHUTE_SIZE).map((number, i) => ({number, distance: i * 2 * BALL_RADIUS}))
        range(250).forEach(() => step(this.balls, 0))
        this.paint()
    }

    // Turns the cage and lets the ball with this number out. Calls done when it lies in the chute.
    draw = (number: number, done: () => void) => {
        const release = () => {
            const ball = this.balls.filter(b => b.number === number)[0]
            this.balls = this.balls.filter(b => b !== ball)
            this.exit = {ball, time: 0, from: this.project(ball), done}
        }
        if (this.prefersNoMotion()) {
            release()
            this.exit = undefined
            this.chute = this.chute.concat({number, distance: 0}).slice(-CHUTE_SIZE)
            this.chute.forEach((b, i) => b.distance = i * 2 * BALL_RADIUS)
            this.paint()
            this.ring()
            done()
            return
        }
        this.spinLeft = SPIN_TIME
        this.onSpun = release
        this.start()
    }

    shake = () => {
        if (this.prefersNoMotion()) return
        this.shakeLeft = SHAKE_TIME
        this.start()
    }

    prefersNoMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

    ring = () => { if (!this.props.muted) playBell() }
    click = (volume: number) => { if (!this.props.muted) playClick(volume) }

    start = () => {
        this.settleLeft = SETTLE_TIME
        cancelAnimationFrame(this.frame)
        this.lastTime = performance.now()
        this.frame = requestAnimationFrame(this.tick)
    }

    tick = (now: number) => {
        const seconds = Math.min(Math.max(now - this.lastTime, 0) / 1000, 0.05)
        this.lastTime = now
        this.leftover += seconds * STEPS_PER_SECOND
        for (; this.leftover >= 1; this.leftover--) this.advance(1 / STEPS_PER_SECOND)
        this.paint()
        // stand still when nothing happens, to save battery
        if (this.settleLeft > 0) this.frame = requestAnimationFrame(this.tick)
    }

    advance = (seconds: number) => {
        let spin = 0
        if (this.spinLeft > 0) {
            this.spinLeft -= seconds
            const elapsed = SPIN_TIME - this.spinLeft
            spin = SPIN_SPEED * seconds * Math.min(1, elapsed / 0.3, Math.max(this.spinLeft, 0) / 0.4)
            this.angle += spin
            if (this.spinLeft <= 0 && this.onSpun) this.onSpun()
        }
        if (this.shakeLeft > 0) {
            this.shakeLeft -= seconds
            kick(this.balls)
        }
        const hit = step(this.balls, spin)
        if (hit > 1.2) this.click(hit / 8)

        if (this.exit) {
            this.exit.time += seconds
            if (this.exit.time >= PULL_TIME + DROP_TIME) {
                this.chute.push({number: this.exit.ball.number, distance: CHUTE_LENGTH})
                this.onArrived = this.exit.done
                this.exit = undefined
                this.click(1)
            }
        }
        this.moveChute(seconds)

        if (this.spinLeft > 0 || this.shakeLeft > 0 || this.exit || this.onArrived) this.settleLeft = SETTLE_TIME
        else this.settleLeft -= seconds
    }

    moveChute = (seconds: number) => {
        // when the chute is full, the front ball leaves and the rest roll one place down
        const leaving = Math.max(this.chute.length - CHUTE_SIZE, 0)
        this.chute.forEach((b, i) => {
            b.distance = Math.max(b.distance - CHUTE_SPEED * seconds, (i - leaving) * 2 * BALL_RADIUS)
        })
        const last = this.chute.length - 1
        if (this.onArrived && this.chute[last].distance <= (last - leaving) * 2 * BALL_RADIUS) {
            const done = this.onArrived
            this.onArrived = undefined
            this.chute.splice(0, leaving)
            this.click(1)
            this.ring()
            done()
        }
    }

    project = (b: Ball) => ({
        x: CX + b.x,
        y: CY + b.y * Math.cos(TILT) + b.z * Math.sin(TILT)
    })

    paint = () => {
        const canvas = this.canvas.current, c = canvas && canvas.getContext('2d')
        if (!c) return
        c.setTransform(2, 0, 0, 2, 0, 0)
        c.clearRect(0, 0, WIDTH, HEIGHT)
        c.lineCap = c.lineJoin = 'round'
        c.textAlign = 'center'
        c.textBaseline = 'middle'

        this.paintStand(c)
        this.paintChute(c)

        c.save()
        if (this.shakeLeft > 0) c.translate(Math.sin(this.shakeLeft * 45) * 9, Math.sin(this.shakeLeft * 31) * 5)
        this.paintWires(c, false)
        const depth = (b: Ball) => b.z * Math.cos(TILT) - b.y * Math.sin(TILT)
        this.balls.slice().sort((a, b) => depth(a) - depth(b)).forEach(b => {
            const {x, y} = this.project(b)
            this.paintBall(c, b.number, x, y, b.angle)
        })
        if (this.exit) this.paintExit(c, this.exit)
        this.paintWires(c, true)
        this.paintCrank(c)
        c.restore()
    }

    line = (c: CanvasRenderingContext2D, width: number, points: number[][]) => {
        c.strokeStyle = WIRE_COLOR
        c.lineWidth = width
        c.beginPath()
        points.forEach(([x, y]) => c.lineTo(x, y))
        c.stroke()
    }

    paintStand = (c: CanvasRenderingContext2D) => {
        const left = CX - CAGE_RADIUS - 12, right = CX + CAGE_RADIUS + 12;
        [[left, -1], [right, 1]].forEach(([x, side]) => {
            this.line(c, 6, [[x + side * 14, 440], [x, CY], [x - side * 6, 500]])
            c.lineWidth = 7
            c.beginPath()
            c.ellipse(x + side * 2, 500, 46, 17, side * -0.15, 0, Math.PI * 2)
            c.stroke()
        })
        this.line(c, 6, [[left + 6, 500], [right - 6, 500]])
        this.line(c, 5, [[left - 14, 440], [right + 14, 440]])
        this.line(c, 7, [[left - 8, CY], [left + 14, CY]])
    }

    paintChute = (c: CanvasRenderingContext2D) => {
        const ux = (CHUTE_END.x - CHUTE_TOP.x) / CHUTE_LENGTH, uy = (CHUTE_END.y - CHUTE_TOP.y) / CHUTE_LENGTH
        const rail = (side: number) => [CHUTE_TOP, CHUTE_END].map(p => [p.x - uy * side, p.y + ux * side])
        this.line(c, 5, rail(-13))
        this.line(c, 5, rail(13))
        this.chute.slice().reverse().forEach(b => {
            c.globalAlpha = Math.max(0, Math.min(1, 1 + b.distance / (2 * BALL_RADIUS)))
            this.paintBall(c, b.number, CHUTE_END.x - ux * b.distance, CHUTE_END.y - uy * b.distance - 4, 0)
            c.globalAlpha = 1
        })
        // the hook that stops the first ball
        c.strokeStyle = WIRE_COLOR
        c.lineWidth = 5
        c.beginPath()
        c.arc(CHUTE_END.x, CHUTE_END.y, BALL_RADIUS + 4, 0.2, Math.PI)
        c.stroke()
    }

    paintExit = (c: CanvasRenderingContext2D, {ball, time, from}: Exit) => {
        const bottom = {x: CX, y: CY + CAGE_RADIUS - BALL_RADIUS}
        const pulling = time < PULL_TIME
        const [start, end] = pulling ? [from, bottom] : [bottom, CHUTE_TOP]
        const part = Math.min(1, pulling ? time / PULL_TIME : (time - PULL_TIME) / DROP_TIME)
        const eased = part * part
        this.paintBall(c, ball.number, start.x + (end.x - start.x) * eased, start.y + (end.y - start.y) * eased, 0)
    }

    // Each wire runs from the left end to the right end, so seen from the front it is half an ellipse
    paintWires = (c: CanvasRenderingContext2D, front: boolean) => {
        c.strokeStyle = front ? WIRE_COLOR : '#77777d'
        c.lineWidth = front ? 3 : 2.5
        range(WIRES).forEach(i => {
            const a = this.angle + i * 2 * Math.PI / WIRES
            if ((Math.cos(a) > 0) !== front) return
            const height = Math.sin(a) * CAGE_RADIUS
            c.beginPath()
            c.ellipse(CX, CY, CAGE_RADIUS, Math.abs(height), 0, 0, Math.PI, height < 0)
            c.stroke()
        })
    }

    paintCrank = (c: CanvasRenderingContext2D) => {
        const right = CX + CAGE_RADIUS, y = CY + Math.sin(this.angle) * 36
        c.fillStyle = WIRE_COLOR;
        [CX - CAGE_RADIUS, right].forEach(x => {
            c.beginPath()
            c.ellipse(x, CY, 6, 20, 0, 0, Math.PI * 2)
            c.fill()
        })
        this.line(c, 7, [[right, CY], [right + 26, CY], [right + 26, y], [right + 40, y]])
        this.line(c, 20, [[right + 48, y], [right + 88, y]])
    }

    paintBall = (c: CanvasRenderingContext2D, number: number, x: number, y: number, angle: number) => {
        const r = BALL_RADIUS
        c.save()
        c.translate(x, y)
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        c.fillStyle = ballColor(number)
        c.fill()
        const shade = c.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r)
        shade.addColorStop(0, 'rgba(255,255,255,0.55)')
        shade.addColorStop(0.4, 'rgba(255,255,255,0)')
        shade.addColorStop(1, 'rgba(0,0,0,0.4)')
        c.fillStyle = shade
        c.fill()
        c.rotate(angle)
        c.beginPath()
        c.arc(0, 0, r * 0.62, 0, Math.PI * 2)
        c.fillStyle = '#fff'
        c.fill()
        c.fillStyle = '#111'
        c.font = 'bold 15px sans-serif'
        c.fillText(number + '', 0, 1)
        c.restore()
    }

    render = () => <canvas ref={this.canvas} className="bingoCage" width={WIDTH * 2} height={HEIGHT * 2} role="img" aria-label="Bingo cage with balls"/>
}

export default BingoCage;
