import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { extractApiError } from '../../error';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import type { Family } from '../../models';

@Component({
  imports: [FormsModule, RouterLink, TranslatePipe],
  selector: 'app-family-form',
  templateUrl: './family-form.html',
  styleUrl: './family-form.css',
})
export class FamilyForm implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef);
  private i18n = inject(I18n);

  id: string | null = null;
  name = '';
  description = '';
  isPublic = false;
  error: string | null = null;

  get isSuper(): boolean {
    return this.auth.currentUser()?.role === 'super';
  }
  loading = false;

  ngOnInit(): void {
    const paramId = this.route.snapshot.paramMap.get('id');
    if (paramId) {
      this.id = paramId;
      void this.load();
    }
  }

  async load(): Promise<void> {
    if (!this.id) {
      return;
    }
    try {
      const family = await this.api.getOne<Family>(`/families/${this.id}`);
      this.name = family.name;
      this.description = family.description ?? '';
      this.isPublic = !!family.is_public;
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.cd.detectChanges();
    }
  }

  async submit(): Promise<void> {
    this.error = null;
    if (!this.name) {
      this.error = this.i18n.t('familyForm.nameRequired');
      return;
    }
    this.loading = true;
    try {
      const body = {
        name: this.name,
        description: this.description || null,
        is_public: this.isSuper ? this.isPublic : false,
      };
      if (this.id) {
        await this.api.put(`/families/${this.id}`, body);
      } else {
        await this.api.post('/families', body);
      }
      await this.router.navigate(['/families']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n);
    } finally {
      this.loading = false;
    }
  }
}
