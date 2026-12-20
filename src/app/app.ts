import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Nav } from './nav/nav';
import { Footer } from './shared/footer';
import { TranslatePipe } from './i18n/translate.pipe';

@Component({
  imports: [RouterOutlet, RouterLink, Nav, Footer, TranslatePipe],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
