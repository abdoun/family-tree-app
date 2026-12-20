import { Component, ElementRef, afterNextRender, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../i18n/translate.pipe';

/** Characters without visually ambiguous ones (0/O, 1/I/L). */
const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 5;
const WIDTH = 180;
const HEIGHT = 56;

/**
 * A small image captcha rendered on a canvas. It deters casual bots in the UI,
 * but is client-side only: the API itself is not protected by it.
 */
@Component({
  imports: [FormsModule, TranslatePipe],
  selector: 'app-captcha',
  template: `
    <div class="flex flex-col gap-1.5">
      <span class="text-sm font-medium text-stone-700">{{ 'captcha.label' | t }}</span>
      <div class="flex items-center gap-2">
        <canvas
          #canvas
          class="rounded-lg border border-stone-300 bg-stone-50"
          role="img"
          [attr.aria-label]="'captcha.label' | t"
        ></canvas>
        <button type="button" class="btn btn-secondary btn-sm" (click)="refresh()">
          {{ 'captcha.refresh' | t }}
        </button>
      </div>
      <input
        class="input"
        type="text"
        name="captchaAnswer"
        [(ngModel)]="answer"
        [placeholder]="'captcha.placeholder' | t"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
      />
    </div>
  `,
})
export class Captcha {
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private code = '';
  protected answer = '';

  constructor() {
    afterNextRender(() => this.refresh());
  }

  refresh(): void {
    this.answer = '';
    this.code = this.randomCode();
    this.draw();
  }

  isSolved(): boolean {
    return this.code !== '' && this.answer.trim().toUpperCase() === this.code;
  }

  private randomCode(): string {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
    }
    return code;
  }

  private draw(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = '#fafaf9';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Noise lines
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = this.randomColor(140, 200, 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.random() * WIDTH, Math.random() * HEIGHT);
      ctx.bezierCurveTo(
        Math.random() * WIDTH,
        Math.random() * HEIGHT,
        Math.random() * WIDTH,
        Math.random() * HEIGHT,
        Math.random() * WIDTH,
        Math.random() * HEIGHT,
      );
      ctx.stroke();
    }

    // Characters
    const slot = WIDTH / (CODE_LENGTH + 1);
    for (let i = 0; i < this.code.length; i++) {
      const char = this.code.charAt(i);
      const x = slot * (i + 0.9) + slot / 2;
      const y = HEIGHT / 2 + (Math.random() * 10 - 5);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((Math.random() * 0.6 - 0.3));
      ctx.font = `${Math.round(22 + Math.random() * 6)}px "Comic Sans MS", "Segoe Print", cursive, sans-serif`;
      ctx.fillStyle = this.randomColor(20, 120, 1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(char, 0, 0);
      ctx.restore();
    }

    // Noise dots
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = this.randomColor(120, 200, 0.5);
      ctx.beginPath();
      ctx.arc(Math.random() * WIDTH, Math.random() * HEIGHT, Math.random() * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private randomColor(min: number, max: number, alpha: number): string {
    const range = max - min;
    const r = Math.floor(min + Math.random() * range);
    const g = Math.floor(min + Math.random() * range);
    const b = Math.floor(min + Math.random() * range);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
