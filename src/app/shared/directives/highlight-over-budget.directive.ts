import { Directive, ElementRef, Input, OnChanges, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appHighlightOverBudget]',
  standalone: false
})
export class HighlightOverBudgetDirective implements OnChanges {
  @Input() appHighlightOverBudget = false;

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnChanges(): void {
    if (this.appHighlightOverBudget) {
      this.renderer.setStyle(this.el.nativeElement, 'border-left', '5px solid #d32f2f');
      this.renderer.setStyle(this.el.nativeElement, 'background-color', 'rgba(211, 47, 47, 0.04)');
    } else {
      this.renderer.removeStyle(this.el.nativeElement, 'border-left');
      this.renderer.removeStyle(this.el.nativeElement, 'background-color');
    }
  }
}
