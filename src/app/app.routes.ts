import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { Tree } from './browse/tree/tree';
import { Diagram } from './diagram/diagram';
import { Account } from './account/account';
import { Families } from './families/families';
import { FamilyForm } from './families/family-form/family-form';
import { Persons } from './persons/persons';
import { PersonForm } from './persons/person-form/person-form';
import { Users } from './users/users';
import { UserForm } from './users/user-form/user-form';
import { Privacy } from './privacy/privacy';
import { PublicFamily } from './public/public';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'privacy', component: Privacy },
  { path: 'public/:id', component: PublicFamily },
  { path: '', pathMatch: 'full', redirectTo: 'tree' },
  { path: 'tree', component: Tree, canActivate: [AuthGuard] },
  { path: 'diagram', component: Diagram, canActivate: [AuthGuard] },
  { path: 'account', component: Account, canActivate: [AuthGuard] },
  { path: 'families', component: Families, canActivate: [AuthGuard] },
  { path: 'families/new', component: FamilyForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['super'] } },
  { path: 'families/:id/edit', component: FamilyForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['super'] } },
  { path: 'persons', component: Persons, canActivate: [AuthGuard] },
  { path: 'persons/new', component: PersonForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['editor', 'super'] } },
  { path: 'persons/:id/edit', component: PersonForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['editor', 'super'] } },
  { path: 'users', component: Users, canActivate: [AuthGuard, RoleGuard], data: { roles: ['super'] } },
  { path: 'users/new', component: UserForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['super'] } },
  { path: 'users/:id/edit', component: UserForm, canActivate: [AuthGuard, RoleGuard], data: { roles: ['super'] } },
  { path: '**', redirectTo: 'tree' },
];
