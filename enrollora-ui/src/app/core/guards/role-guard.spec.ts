
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  provideRouter
} from '@angular/router';
import { vi } from 'vitest';

import { roleGuard } from './role-guard';
import { TokenService } from '../auth/token.service';

describe('roleGuard', () => {
  let router: Router;
  let getRoleMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getRoleMock = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: TokenService,
          useValue: {
            getRole: getRoleMock
          }
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  const executeGuard = (requiredRole: string) => {
    const route = {
      data: { role: requiredRole }
    } as unknown as ActivatedRouteSnapshot;

    return TestBed.runInInjectionContext(() =>
      roleGuard(route, {} as any)
    );
  };

  it('should allow access when the current role matches the required role', () => {
    getRoleMock.mockReturnValue('Student');

    const result = executeGuard('Student');

    expect(result).toBe(true);
  });

  it('should allow Administrator access to an Administrator route', () => {
    getRoleMock.mockReturnValue('Administrator');

    const result = executeGuard('Administrator');

    expect(result).toBe(true);
  });

  it('should redirect Administrator to admin dashboard when role does not match', () => {
    getRoleMock.mockReturnValue('Administrator');

    const result = executeGuard('Student');

    expect(router.serializeUrl(result as any)).toBe('/admin/dashboard');
  });

  it('should redirect Student to student dashboard when role does not match', () => {
    getRoleMock.mockReturnValue('Student');

    const result = executeGuard('Administrator');

    expect(router.serializeUrl(result as any)).toBe('/student/dashboard');
  });

  it('should redirect unknown roles to login', () => {
    getRoleMock.mockReturnValue(null);

    const result = executeGuard('Administrator');

    expect(router.serializeUrl(result as any)).toBe('/login');
  });
});
