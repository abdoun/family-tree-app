import { Component, input } from '@angular/core';

@Component({
  selector: 'app-icon',
  template: `
    <span
      class="app-icon"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.--icon-mask]="'url(/icons/' + name() + '.svg)'"
      aria-hidden="true"
    ></span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
    .app-icon {
      display: inline-block;
      background-color: currentColor;
      -webkit-mask: var(--icon-mask) center / contain no-repeat;
      mask: var(--icon-mask) center / contain no-repeat;
      flex-shrink: 0;
    }
  `,
})
export class Icon {
  name = input.required<string>();
  size = input(16);
}
