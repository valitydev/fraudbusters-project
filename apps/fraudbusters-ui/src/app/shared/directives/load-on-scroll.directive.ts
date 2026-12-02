import { DOCUMENT, DestroyRef, Directive, ElementRef, inject, input, NgZone, output } from '@angular/core';

type Page = number | string | readonly unknown[];

@Directive({
    selector: '[fbLoadOnScroll]',
    host: { 'aria-hidden': 'true', style: 'height: 1px' },
})
export class LoadOnScrollDirective {
    readonly page = input.required<Page>({ alias: 'fbLoadOnScroll' });
    readonly enabled = input.required<boolean>();
    readonly loadNextPage = output<void>();

    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly document = inject(DOCUMENT);
    private readonly zone = inject(NgZone);
    private readonly scrollPositions = new WeakMap<Element, number>();
    private requestedPage?: Page;
    private touchStartY?: number;

    constructor() {
        const listeners = new AbortController();
        const { scrollingElement } = this.document;
        if (scrollingElement) {
            this.scrollPositions.set(scrollingElement, scrollingElement.scrollTop);
        }

        this.zone.runOutsideAngular(() => {
            const options = { passive: true, signal: listeners.signal };
            this.document.addEventListener('scroll', this.onScroll, { ...options, capture: true });
            this.document.addEventListener('wheel', this.onWheel, options);
            this.document.addEventListener('keydown', this.onKeydown, options);
            this.document.addEventListener('touchstart', this.onTouchStart, options);
            this.document.addEventListener('touchend', this.onTouchEnd, options);
        });
        inject(DestroyRef).onDestroy(() => listeners.abort());
    }

    private readonly onScroll = (event: Event): void => {
        const scroller = event.target === this.document ? this.document.scrollingElement : event.target;
        if (!(scroller instanceof Element) || !scroller.contains(this.element)) {
            return;
        }

        const previous = this.scrollPositions.get(scroller) ?? 0;
        const position = scroller.scrollTop;
        this.scrollPositions.set(scroller, position);
        this.checkEnd(scroller, position > previous);
    };

    private readonly onWheel = (event: WheelEvent): void => {
        if (!event.ctrlKey && !event.shiftKey && event.deltaY > 0) {
            this.checkAtBottom();
        }
    };

    private readonly onKeydown = (event: KeyboardEvent): void => {
        if (
            ['PageDown', 'End', 'ArrowDown'].includes(event.key) &&
            event.target instanceof Element &&
            !event.target.closest('input, textarea, select, [contenteditable], [role="combobox"]')
        ) {
            this.checkAtBottom();
        }
    };

    private readonly onTouchStart = (event: TouchEvent): void => {
        this.touchStartY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
    };

    private readonly onTouchEnd = (event: TouchEvent): void => {
        if (this.touchStartY !== undefined && this.touchStartY - event.changedTouches[0]?.clientY > 20) {
            this.checkAtBottom();
        }
        this.touchStartY = undefined;
    };

    private checkAtBottom(): void {
        const { scrollingElement } = this.document;
        // A downward gesture can be the only event when a short page fits in the viewport.
        if (
            scrollingElement &&
            scrollingElement.scrollHeight - scrollingElement.scrollTop - scrollingElement.clientHeight <= 1
        ) {
            this.checkEnd(scrollingElement, true);
        }
    }

    private checkEnd(scroller: Element, scrollingDown: boolean): void {
        const viewportBottom = this.document.documentElement.clientHeight;
        const bounds = scroller === this.document.scrollingElement ? null : scroller.getBoundingClientRect();
        const bottom = bounds ? Math.min(bounds.top + scroller.clientHeight, viewportBottom) : viewportBottom;
        const top = Math.max(bounds?.top ?? 0, 0);
        const markerTop = this.element.getBoundingClientRect().top;
        if (markerTop < top || markerTop > bottom + 160) {
            // Scrolling away also lets the user retry an unchanged page.
            this.requestedPage = undefined;
            return;
        }

        const page = this.page();
        if (scrollingDown && this.enabled() && this.requestedPage !== page) {
            this.requestedPage = page;
            this.zone.run(() => this.loadNextPage.emit());
        }
    }
}
