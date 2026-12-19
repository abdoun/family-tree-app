import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { TOKEN_KEY } from '../config';

export const jwtInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err && typeof err === 'object' && (err as { status?: number }).status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem('family-tree-app-user');
      }
      return throwError(() => err);
    }),
  );
};
