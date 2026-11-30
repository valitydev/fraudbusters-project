const PALETTE = [
    {
        shadow: '#3547562c',
        cape: '#28766a',
        hem: '#164f47',
        trim: '#73b7a2',
        coat: '#70414b',
        pants: '#493c4d',
        foot: '#ba7855',
        skin: '#efad7e',
        hair: '#533626',
        curl: '#8a5335',
        leanSkin: '#a2a28c',
        leanShade: '#6e7466',
        leanLight: '#c5c4ad',
        loincloth: '#67564b',
        eye: '#fff3ce',
        pupil: '#26313a',
        gold: '#a97108',
        gleam: '#f3bc39',
    },
    {
        shadow: '#080e1780',
        cape: '#3c9a83',
        hem: '#235d55',
        trim: '#80d7bd',
        coat: '#ae6e78',
        pants: '#796379',
        foot: '#d99b73',
        skin: '#ffbd8d',
        hair: '#6e4433',
        curl: '#ac7150',
        leanSkin: '#b1b6a1',
        leanShade: '#7a8375',
        leanLight: '#d4d7c1',
        loincloth: '#827065',
        eye: '#fff3d0',
        pupil: '#202a33',
        gold: '#dfa72f',
        gleam: '#ffde70',
    },
];
const STRIDE = [
    [9, 9, 15, 20],
    [5, 13, 7, 22],
    [-3, 14, -7, 23],
    [-11, 10, -19, 19],
    [-12, 8, -19, 9],
    [-5, 10, -14, 6],
    [8, 7, -1, 13],
    [12, 7, 10, 17],
];

type ChasePalette = (typeof PALETTE)[number];
type Point = [number, number];

export class ChaseScene {
    constructor(private readonly context: CanvasRenderingContext2D) {}

    draw(elapsed: number, dark: boolean): void {
        const colors = PALETTE[dark ? 1 : 0];
        const gap = 102 + Math.sin(elapsed / 310) * 8;

        this.context.setTransform(2, 0, 0, 2, 0, 0);
        this.context.clearRect(0, 0, 220, 104);
        this.context.lineCap = 'round';
        this.context.lineJoin = 'round';
        this.drawFrodo(47, (0.08 + elapsed / 490) % 1, colors);
        this.drawGollum(47 + gap, (0.32 + elapsed / 360) % 1, colors);
    }

    private pose(phase: number): number[] {
        const step = (phase % 1) * STRIDE.length;
        const index = Math.floor(step);
        const next = STRIDE[(index + 1) % STRIDE.length];
        return STRIDE[index].map((value, axis) => value + (next[axis] - value) * (step - index));
    }

    private fill(color: string, path: () => void): void {
        this.context.beginPath();
        path();
        this.context.fillStyle = color;
        this.context.fill();
    }

    private line(color: string, width: number, ...points: Point[]): void {
        this.context.beginPath();
        for (const [index, [x, y]] of points.entries()) {
            if (index === 0) {
                this.context.moveTo(x, y);
            } else {
                this.context.lineTo(x, y);
            }
        }
        this.context.lineWidth = width;
        this.context.strokeStyle = color;
        this.context.stroke();
    }

    private oval(color: string, x: number, y: number, rx: number, ry: number, tilt = 0): void {
        this.fill(color, () => this.context.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI));
    }

    private drawFrodo(x: number, phase: number, c: ChasePalette): void {
        const bob = Math.cos(phase * 4 * Math.PI) * 2.1;
        const wave = Math.sin(phase * 2 * Math.PI) * 4;
        this.context.save();
        this.context.translate(x, 0);
        this.oval(c.shadow, 0, 86, 25, 3.2);
        this.context.translate(0, bob);

        for (const [offset, foot] of [
            [0.5, c.foot],
            [0, c.skin],
        ] as const) {
            const [kx, ky, fx, fy] = this.pose(phase + offset);
            this.line(c.pants, 6.2, [-2, 59], [kx, 60 + ky], [fx, 58 + fy]);
            this.oval(foot, fx + 3.4, 59 + fy, 6, 2.8, -0.13);
            this.oval(c.curl, fx + 2, 57.5 + fy, 2.8, 1);
        }

        this.fill(c.hem, () => {
            this.context.moveTo(10, 36);
            this.context.bezierCurveTo(-3, 36, -16, 50 + wave, -36, 46 + wave);
            this.context.bezierCurveTo(-29, 52 + wave, -25, 61 + wave, -30, 65 + wave);
            this.context.bezierCurveTo(-17, 64 + wave, -9, 57, 3, 59);
            this.context.closePath();
        });
        this.fill(c.cape, () => {
            this.context.moveTo(9, 35);
            this.context.bezierCurveTo(-4, 36, -18, 50 + wave, -35, 46 + wave);
            this.context.bezierCurveTo(-27, 54 + wave, -21, 58 + wave, -26, 61 + wave);
            this.context.bezierCurveTo(-11, 59 + wave, -4, 53, 5, 54);
            this.context.closePath();
        });
        this.line(c.trim, 1.2, [-28, 49 + wave], [-18, 51 + wave], [-9, 48], [3, 42]);
        this.line(c.coat, 12, [-1, 57], [6, 46], [10, 39]);
        this.line(c.cape, 9, [2, 42], [9, 37], [14, 38]);
        this.oval(c.trim, 13, 42, 2.4, 2.8, 0.45);

        const reach = Math.sin(phase * 2 * Math.PI);
        this.line(c.coat, 5.5, [9, 45], [8 + 3 * reach, 54], [20 + 6 * reach, 47 + 3 * reach]);
        this.oval(c.skin, 22 + 6 * reach, 46 + 3 * reach, 3.7, 2.9, -0.25);

        this.oval(c.skin, 13, 28, 10, 10, 0.18);
        this.oval(c.skin, 22, 29, 3.6, 2.8, 0.12);
        this.oval(c.hair, 8, 25, 10, 9, -0.24);
        for (const [cx, cy, r] of [
            [2, 20, 5],
            [8, 17, 5.5],
            [15, 18, 5.2],
            [19, 21, 3.5],
            [2, 29, 4.5],
            [6, 33, 3.5],
        ]) {
            this.oval(c.hair, cx, cy, r, r * 0.88);
            this.oval(c.curl, cx - 0.8, cy - 1.2, r * 0.5, 1.05, -0.45);
        }
        this.oval(c.skin, 9, 31, 2.6, 3.2);
        this.oval(c.pupil, 19, 26.6, 1.25, 1.65);
        this.context.restore();
    }

    private drawGollum(x: number, phase: number, c: ChasePalette): void {
        const bob = Math.sin(phase * 4 * Math.PI) * 2.7;
        const [kx, ky, fx, fy] = this.pose(phase);
        const [bx, , hx, hy] = this.pose(phase + 0.5);
        this.context.save();
        this.context.translate(x, 0);
        this.oval(c.shadow, 4, 86, 23, 3.1);
        this.context.translate(0, bob);

        this.line(c.leanShade, 4.6, [10, 52], [17 + bx * 0.65, 63], [21 + hx * 0.63, 56 + hy]);
        this.line(c.leanShade, 5.4, [-12, 62], [-7 + kx * 0.53, 66], [-12 + fx * 0.73, 60 + fy]);

        this.fill(c.leanSkin, () => {
            this.context.moveTo(-19, 62);
            this.context.bezierCurveTo(-23, 52, -7, 46, 6, 44);
            this.context.bezierCurveTo(16, 43, 22, 49, 16, 56);
            this.context.bezierCurveTo(7, 58, 1, 62, -7, 66);
            this.context.quadraticCurveTo(-13, 71, -19, 62);
        });
        this.line(c.leanLight, 1.8, [-12, 54], [-3, 51], [5, 49]);
        this.oval(c.loincloth, -13, 62, 8, 6.8, 0.27);
        this.line(c.leanSkin, 5.5, [-12, 64], [-10 + bx * 0.58, 67], [-13 + hx * 0.8, 61 + hy]);
        this.oval(c.leanLight, -10 + hx * 0.8, 62 + hy, 4.9, 2.4, -0.22);

        const handX = 30 + fx * 0.27;
        const handY = 59 + ky * 0.38;
        this.line(c.leanLight, 4.3, [11, 51], [16 + kx * 0.3, 65], [handX, handY]);
        this.oval(c.leanSkin, handX, handY, 3.5, 2.8);
        this.context.strokeStyle = c.gold;
        this.context.lineWidth = 1.8;
        this.context.beginPath();
        this.context.ellipse(handX + 3.5, handY + 1, 3.1, 4, -0.38, 0, 2 * Math.PI);
        this.context.stroke();
        this.oval(c.gleam, handX + 4, handY - 2, 1.3, 1.3);

        this.oval(c.leanSkin, 21, 43, 12, 10.3, 0.24);
        this.oval(c.leanLight, 28, 47, 7, 4.8, -0.06);
        this.oval(c.leanSkin, 12.1, 42, 3.7, 4.2, -0.2);
        this.oval(c.leanShade, 12.3, 42.2, 1.25, 2);
        this.line(c.leanShade, 1.2, [14, 35], [19, 32], [23, 32]);
        this.line(c.leanShade, 1.1, [16, 36], [21, 34], [25, 34]);
        this.oval(c.eye, 27, 42.2, 4.7, 3.8, 0.26);
        this.oval(c.pupil, 29, 42.2, 1.8, 2.1);
        this.line(c.leanShade, 1.15, [27, 49.2], [31, 49.7], [33, 48.8]);
        this.context.restore();
    }
}
