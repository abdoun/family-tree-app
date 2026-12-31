import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';
import { ApiService } from '../api.service';
import { TranslatePipe } from '../i18n/translate.pipe';
import type { Family, Person } from '../models';

@Component({
  imports: [RouterLink, NgTemplateOutlet, TranslatePipe],
  selector: 'app-public-family',
  templateUrl: './public.html',
})
export class PublicFamily implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private cd = inject(ChangeDetectorRef);

  family: Family | null = null;
  roots: Person[] = [];
  loading = true;
  notFound = false;

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.notFound = true;
      this.loading = false;
      return;
    }
    try {
      const [family, roots] = await Promise.all([
        this.api.get<Family>(`/public/families/${id}`),
        this.api.getAll<Person>(`/public/families/${id}/tree`),
      ]);
      this.family = family;
      this.roots = roots;
    } catch {
      this.notFound = true;
    } finally {
      this.loading = false;
      this.cd.detectChanges();
    }
  }
}
