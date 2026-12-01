
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { authGuard } from './auth-guard';
import { TokenService } from '../auth/token.service';

describe('authGuard', () => {
  let router: Router;
  let hasToken: boolean;

  const tokenServiceMock = {
    hasToken: () => hasToken,
    getRole: () => null
  };

  beforeEach(() => {
    hasToken = true;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: TokenService,
          useValue: tokenServiceMock
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  it('should allow access when a token exists', () => {
    hasToken = true;

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any)
    );

    expect(result).toBe(true);
  });

  it('should redirect to login when no token exists', () => {
    hasToken = false;

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as any, {} as any)
    ) as UrlTree;

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result)).toBe('/login');
  });
});
