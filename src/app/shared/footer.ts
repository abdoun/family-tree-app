import { Component } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';

@Component({
  imports: [TranslatePipe],
  selector: 'app-footer',
  template: `
    <footer class="border-t border-stone-200 bg-white">
      <div
        class="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-4 text-center text-sm text-stone-500"
      >
        <span class="font-medium text-stone-600">Family Tree App</span>
        <span aria-hidden="true">·</span>
        <span>{{ 'footer.demoApplication' | t }}</span>
        <span aria-hidden="true">·</span>
        <span>Abdullah Alaswad</span>
        <span aria-hidden="true">·</span>
        <a
          class="transition-colors hover:text-stone-800 hover:underline"
          href="https://www.abdullah-alaswad.link"
          target="_blank"
          rel="noopener noreferrer"
          >www.abdullah-alaswad.link</a
        >
        <span aria-hidden="true">·</span>
        <a
          class="transition-colors hover:text-stone-800 hover:underline"
          href="https://github.com/abdoun/family-tree-app"
          target="_blank"
          rel="noopener noreferrer"
          >GitHub</a
        >
      </div>
    </footer>
  `,
})
export class Footer {}
