import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../auth.service';

export interface RoleData {
  roles: string[];
}

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.auth.isAuthenticated()) {
      void this.router.navigate(['/login']);
      return false;
    }

    const roles = (route.data as { roles?: string[] })?.roles ?? [];
    const user = this.auth.currentUser();
    if (roles.length > 0 && user && !roles.includes(user.role)) {
      void this.router.navigate([this.defaultRoute(user.role)]);
      return false;
    }
    return true;
  }

  private defaultRoute(role: string): string[] {
    if (role === 'super') {
      return ['/families'];
    }
    return ['/tree'];
  }
}
