
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Login } from './login';
import { AuthService } from '../../../core/auth/auth.service';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authService: {
    login: ReturnType<typeof vi.fn>;
  };
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;

  const loginRequest = {
    email: 'student@test.com',
    password: 'Password@123',
  };

  beforeEach(async () => {
    authService = {
      login: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;

    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate');

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Component creation and initial state

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize login request with empty email and password', () => {
    expect(component.loginRequest).toEqual({
      email: '',
      password: '',
    });
  });

  it('should initialize loading as false', () => {
    expect(component.isLoading).toBe(false);
  });

  it('should initialize error message as empty', () => {
    expect(component.errorMessage).toBe('');
  });

  // Login success scenarios

  it('should call AuthService login with login credentials', () => {
    authService.login.mockReturnValue(
      of({ role: 'Student' }),
    );

    component.loginRequest = { ...loginRequest };
    component.onLogin();

    expect(authService.login).toHaveBeenCalledWith(loginRequest);
  });

  it('should navigate to admin dashboard when role is Administrator', () => {
    authService.login.mockReturnValue(
      of({ role: 'Administrator' }),
    );

    component.onLogin();

    expect(navigateSpy).toHaveBeenCalledWith([
      '/admin/dashboard',
    ]);
    expect(component.isLoading).toBe(false);
  });

  it('should navigate to student dashboard when role is Student', () => {
    authService.login.mockReturnValue(
      of({ role: 'Student' }),
    );

    component.onLogin();

    expect(navigateSpy).toHaveBeenCalledWith([
      '/student/dashboard',
    ]);
    expect(component.isLoading).toBe(false);
  });

  it('should display error for an unrecognized user role', () => {
    authService.login.mockReturnValue(
      of({ role: 'Guest' }),
    );

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Unrecognized user role.',
    );
    expect(component.isLoading).toBe(false);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  // Loading scenarios

  it('should set loading to true while login request is pending', () => {
    const loginSubject = new Subject<any>();

    authService.login.mockReturnValue(loginSubject);

    component.onLogin();

    expect(component.isLoading).toBe(true);

    loginSubject.next({ role: 'Student' });

    expect(component.isLoading).toBe(false);
  });

  it('should not call login again when already loading', () => {
    component.isLoading = true;

    component.onLogin();

    expect(authService.login).not.toHaveBeenCalled();
  });

  it('should clear previous error message before login', () => {
    authService.login.mockReturnValue(
      of({ role: 'Student' }),
    );

    component.errorMessage = 'Previous error';

    component.onLogin();

    expect(component.errorMessage).toBe('');
  });

  // Login error scenarios

  it('should display error detail from server response', () => {
    const error = {
      error: {
        detail: 'Your account is not approved.',
      },
    };

    authService.login.mockReturnValue(
      throwError(() => error),
    );

    const consoleSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Your account is not approved.',
    );
    expect(component.isLoading).toBe(false);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it('should display error message when detail is unavailable', () => {
    const error = {
      error: {
        message: 'Invalid credentials.',
      },
    };

    authService.login.mockReturnValue(
      throwError(() => error),
    );

    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Invalid credentials.',
    );
    expect(component.isLoading).toBe(false);
  });

  it('should display default error when detail and message are unavailable', () => {
    const error = {
      error: {},
    };

    authService.login.mockReturnValue(
      throwError(() => error),
    );

    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Invalid email, password, or account not approved.',
    );
    expect(component.isLoading).toBe(false);
  });

  it('should display default error when server error body is missing', () => {
    authService.login.mockReturnValue(
      throwError(() => ({})),
    );

    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.onLogin();

    expect(component.errorMessage).toBe(
      'Invalid email, password, or account not approved.',
    );
    expect(component.isLoading).toBe(false);
  });

  // Template tests

  it('should display the login heading', () => {
    const heading: HTMLElement | null =
      fixture.nativeElement.querySelector('h3');

    expect(heading?.textContent).toContain('Enrollora Login');
  });

  it('should display email and password inputs', () => {
    const emailInput: HTMLInputElement | null =
      fixture.nativeElement.querySelector('#email');

    const passwordInput: HTMLInputElement | null =
      fixture.nativeElement.querySelector('#password');

    expect(emailInput).toBeTruthy();
    expect(passwordInput).toBeTruthy();
  });

  it('should disable login button when form is initially invalid', () => {
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    expect(button.disabled).toBe(true);
  });

  it('should enable login button when valid credentials are entered', async () => {
    const emailInput: HTMLInputElement =
      fixture.nativeElement.querySelector('#email');

    const passwordInput: HTMLInputElement =
      fixture.nativeElement.querySelector('#password');

    emailInput.value = 'student@test.com';
    emailInput.dispatchEvent(new Event('input'));

    passwordInput.value = 'Password@123';
    passwordInput.dispatchEvent(new Event('input'));

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    expect(button.disabled).toBe(false);
  });

  it('should display error message when errorMessage is set', () => {
    component.errorMessage = 'Invalid credentials.';

    fixture.detectChanges();

    const alert: HTMLElement | null =
      fixture.nativeElement.querySelector('.alert-danger');

    expect(alert).toBeTruthy();
    expect(alert?.textContent).toContain('Invalid credentials.');
  });

  it('should not display error alert when errorMessage is empty', () => {
    component.errorMessage = '';

    fixture.detectChanges();

    const alert =
      fixture.nativeElement.querySelector('.alert-danger');

    expect(alert).toBeNull();
  });

  it('should display Logging in text while loading', () => {
    component.isLoading = true;

    fixture.detectChanges();

    const button: HTMLElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    expect(button.textContent).toContain('Logging in...');
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it('should display Login text when not loading', () => {
    component.isLoading = false;

    fixture.detectChanges();

    const button: HTMLElement =
      fixture.nativeElement.querySelector('button[type="submit"]');

    expect(button.textContent).toContain('Login');
  });

  it('should contain a link to the registration page', () => {
    const link: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('a[routerLink="/register"]');

    expect(link).toBeTruthy();
    expect(link?.textContent).toContain('Create an account');
  });
});
