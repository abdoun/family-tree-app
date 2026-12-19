import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#047857" />
      <circle cx="16" cy="10" r="3.6" fill="#fbbf24" />
      <circle cx="9" cy="22" r="3.6" fill="#ecfdf5" />
      <circle cx="23" cy="22" r="3.6" fill="#ecfdf5" />
      <path
        d="M16 13.6v3M16 16.6H9v1.8M16 16.6h7v1.8"
        stroke="#ecfdf5"
        stroke-width="1.8"
        stroke-linecap="round"
      />
    </svg>
  `,
})
export class Logo {
  readonly size = input(32);
}
