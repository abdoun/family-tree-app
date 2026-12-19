import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { extractApiError } from '../../error';
import { I18n } from '../../i18n/i18n.service';
import { TranslatePipe } from '../../i18n/translate.pipe';
import type { Family, User } from '../../models';

type Role = 'editor' | 'reader';

@Component({
  imports: [FormsModule, RouterLink, TranslatePipe],
  selector: 'app-user-form',
  templateUrl: './user-form.html',
  styleUrl: './user-form.css',
})
export class UserForm implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef);
  private i18n = inject(I18n);

  id: string | null = null;
  editing = false;
  name = '';
  email = '';
  password = '';
  password_confirmation = '';
  role: Role = 'editor';
  familyId: number | null = null;
  isActive = true;
  families: Family[] = [];
  user: User | null = null;
  error: string | null = null;
  loading = false;

  ngOnInit(): void {
    const paramId = this.route.snapshot.paramMap.get('id');
    if (paramId) {
      this.id = paramId;
      this.editing = true;
      void this.load();
    }
    void this.loadOptions();
  }

  async load(): Promise<void> {
    if (!this.id) {
      return;
    }
    try {
      this.user = await this.api.getOne<User>(`/users/${this.id}`);
      this.name = this.user.name;
      this.email = this.user.email;
      this.role = this.user.role === 'reader' ? 'reader' : 'editor';
      this.familyId = this.user.family_id;
      this.isActive = !!this.user.is_active;
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.cd.detectChanges();
    }
  }

  async loadOptions(): Promise<void> {
    try {
      this.families = await this.api.getAll<Family>('/families');
      if (!this.editing && this.familyId === null && this.families.length > 0) {
        this.familyId = this.families[0].id;
      }
    } catch {
      // Ignore; family options are optional for editing.
    } finally {
      this.cd.detectChanges();
    }
  }

  async submit(): Promise<void> {
    this.error = null;
    if (!this.name || !this.email) {
      this.error = this.i18n.t('userForm.nameEmailRequired');
      return;
    }
    if (!this.editing || this.password) {
      if (this.password.length < 8) {
        this.error = this.i18n.t('userForm.passwordMin');
        return;
      }
      if (this.password !== this.password_confirmation) {
        this.error = this.i18n.t('userForm.passwordsMismatch');
        return;
      }
    }
    if (!this.editing && this.familyId === null) {
      this.error = this.i18n.t('userForm.selectFamily');
      return;
    }
    this.loading = true;
    try {
      if (this.editing && this.id) {
        const current = this.user;
        const body: Record<string, unknown> = { name: this.name };
        if (this.email !== (current?.email ?? this.email)) {
          body['email'] = this.email;
        }
        if (this.password) {
          body['password'] = this.password;
          body['password_confirmation'] = this.password_confirmation;
        }
        if (this.role !== (current?.role === 'reader' ? 'reader' : 'editor')) {
          body['role'] = this.role;
        }
        if (this.familyId !== (current?.family_id ?? null)) {
          body['family_id'] = this.familyId;
        }
        if (this.isActive !== !!current?.is_active) {
          body['is_active'] = this.isActive;
        }
        await this.api.put(`/users/${this.id}`, body);
      } else {
        await this.api.post('/users', {
          name: this.name,
          email: this.email,
          password: this.password,
          password_confirmation: this.password_confirmation,
          role: this.role,
          family_id: this.familyId,
        });
      }
      await this.router.navigate(['/users']);
    } catch (err: unknown) {
      this.error = extractApiError(err, this.i18n.t('common.error'));
    } finally {
      this.loading = false;
    }
  }
}
