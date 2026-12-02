import { Directive, ElementRef, effect, inject, input, output } from '@angular/core';

@Directive({
    selector: '[fbLoadOnScroll]',
    host: { 'aria-hidden': 'true', style: 'height: 1px' },
})
export class LoadOnScrollDirective {
    readonly page = input.required<number | string | readonly unknown[]>({ alias: 'fbLoadOnScroll' });
    readonly enabled = input.required<boolean>();
    readonly loadNextPage = output<void>();

    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private requestedPage?: number | string | readonly unknown[];

    constructor() {
        effect((onCleanup) => {
            const page = this.page();
            const enabled = this.enabled();
            const observer = new IntersectionObserver(
                ([entry]) => {
                    if (!entry.isIntersecting) {
                        this.requestedPage = undefined;
                    } else if (enabled && this.requestedPage !== page) {
                        // An unchanged page can be retried when the user scrolls out and back.
                        this.requestedPage = page;
                        this.loadNextPage.emit();
                    }
                },
                { rootMargin: '0px 0px 160px' }
            );
            observer.observe(this.element.nativeElement);
            onCleanup(() => {
                observer.disconnect();
                observer.takeRecords();
            });
        });
    }
}
