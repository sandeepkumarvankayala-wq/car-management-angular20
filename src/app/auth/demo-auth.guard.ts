import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DemoSessionService } from '../services/demo-session.service';

export const requireDemoLogin: CanActivateFn = () => {
  const session = inject(DemoSessionService);
  return session.currentUser() ? true : inject(Router).createUrlTree(['/login']);
};

export const redirectSignedInUser: CanActivateFn = () => {
  const session = inject(DemoSessionService);
  return session.currentUser() ? inject(Router).createUrlTree(['/']) : true;
};
