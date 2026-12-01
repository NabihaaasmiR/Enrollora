
import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let tokenService: TokenService;

  const apiUrl = `${environment.apiUrl}/auth`;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        TokenService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    tokenService = TestBed.inject(TokenService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send login request to the correct endpoint', () => {
    const requestBody = {
      email: 'student@example.com',
      password: 'Password@123',
    };

    const responseBody = {
      token: 'sample-jwt-token',
      role: 'Student',
      name: 'Student One',
      email: 'student@example.com',
      expiresAt: '2026-12-01T12:00:00',
    };

    service.login(requestBody).subscribe((response) => {
      expect(response).toEqual(responseBody);
    });

    const req = httpMock.expectOne(`${apiUrl}/login`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);

    req.flush(responseBody);
  });

  it('should store the token and role after successful login', () => {
    const requestBody = {
      email: 'student@example.com',
      password: 'Password@123',
    };

    const responseBody = {
      token: 'sample-jwt-token',
      role: 'Student',
      name: 'Student One',
      email: 'student@example.com',
      expiresAt: '2026-12-01T12:00:00',
    };

    service.login(requestBody).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/login`);
    req.flush(responseBody);

    expect(tokenService.getToken()).toBe('sample-jwt-token');
    expect(tokenService.getRole()).toBe('Student');
  });

  it('should not store token when login request fails', () => {
    const requestBody = {
      email: 'student@example.com',
      password: 'wrong-password',
    };

    let errorReceived = false;

    service.login(requestBody).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/login`);
    req.flush(
      { message: 'Invalid credentials' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(errorReceived).toBe(true);
    expect(tokenService.getToken()).toBeNull();
    expect(tokenService.getRole()).toBeNull();
  });

  it('should send registration request to the correct endpoint', () => {
    const requestBody = {
      name: 'Student One',
      email: 'student@example.com',
      password: 'Password@123',
      department: 'CSE',
      age: 21,
      cgpa: 8.5,
    };

    const responseBody = {
      message: 'Registration successful',
    };

    service.register(requestBody).subscribe((response) => {
      expect(response).toEqual(responseBody);
    });

    const req = httpMock.expectOne(`${apiUrl}/register`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);

    req.flush(responseBody);
  });

  it('should handle registration failure', () => {
    const requestBody = {
      name: 'Student One',
      email: 'student@example.com',
      password: 'Password@123',
      department: 'CSE',
      age: 21,
      cgpa: 8.5,
    };

    let errorReceived = false;

    service.register(requestBody).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/register`);

    req.flush(
      { message: 'Email already exists' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(errorReceived).toBe(true);
  });

  it('should remove token and role during logout', () => {
    tokenService.setToken('sample-jwt-token');
    tokenService.setRole('Student');

    service.logout();

    expect(tokenService.getToken()).toBeNull();
    expect(tokenService.getRole()).toBeNull();
  });
});
