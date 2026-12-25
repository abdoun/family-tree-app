import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Nav } from './nav/nav';
import { Footer } from './shared/footer';
import { ConsentBanner } from './consent/consent-banner';
import { TranslatePipe } from './i18n/translate.pipe';

const DEMO_DISMISSED_KEY = 'family-tree-app-demo-dismissed';

@Component({
  imports: [RouterOutlet, RouterLink, Nav, Footer, ConsentBanner, TranslatePipe],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  demoDismissed = signal(localStorage.getItem(DEMO_DISMISSED_KEY) === '1');

  dismissDemo(): void {
    this.demoDismissed.set(true);
    localStorage.setItem(DEMO_DISMISSED_KEY, '1');
  }
}
