import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    inject,
    NgZone,
    viewChild,
} from '@angular/core';

import { ChaseScene } from './chase-scene';

@Component({
    selector: 'fb-chase-loader',
    template: '<canvas #scene width="440" height="208" aria-hidden="true"></canvas>',
    styleUrl: './chase-loader.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChaseLoaderComponent {
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('scene');
    private readonly document = inject(DOCUMENT);
    private readonly destroyRef = inject(DestroyRef);
    private readonly zone = inject(NgZone);

    constructor() {
        afterNextRender(() => this.zone.runOutsideAngular(() => this.animate()));
    }

    private animate(): void {
        const context = this.canvas().nativeElement.getContext('2d');
        if (!context) {
            return;
        }

        const scene = new ChaseScene(context);
        const root = this.document.documentElement;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let dark = root.classList.contains('fb-dark');
        let frame = 0;
        let start = 0;

        const drawFrame = (now: number) => {
            scene.draw(now - start, dark);
            frame = window.requestAnimationFrame(drawFrame);
        };
        const updateMotion = () => {
            window.cancelAnimationFrame(frame);
            scene.draw(0, dark);
            if (!reducedMotion.matches) {
                start = window.performance.now();
                frame = window.requestAnimationFrame(drawFrame);
            }
        };
        const themeObserver = new MutationObserver(() => {
            dark = root.classList.contains('fb-dark');
            if (reducedMotion.matches) {
                scene.draw(0, dark);
            }
        });

        themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
        reducedMotion.addEventListener('change', updateMotion);
        this.destroyRef.onDestroy(() => {
            window.cancelAnimationFrame(frame);
            reducedMotion.removeEventListener('change', updateMotion);
            themeObserver.disconnect();
        });

        updateMotion();
    }
}
