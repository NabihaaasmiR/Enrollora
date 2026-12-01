
import { TestBed } from '@angular/core/testing';
import { TokenService } from './token.service';

describe('TokenService', () => {
  let service: TokenService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [TokenService],
    });

    service = TestBed.inject(TokenService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should store the token in localStorage', () => {
    service.setToken('test-token');

    expect(localStorage.getItem('enrollora_token')).toBe('test-token');
  });

  it('should retrieve the stored token', () => {
    localStorage.setItem('enrollora_token', 'stored-token');

    expect(service.getToken()).toBe('stored-token');
  });

  it('should return null when no token is stored', () => {
    expect(service.getToken()).toBeNull();
  });

  it('should store the user role in localStorage', () => {
    service.setRole('Student');

    expect(localStorage.getItem('enrollora_role')).toBe('Student');
  });

  it('should retrieve the stored role', () => {
    localStorage.setItem('enrollora_role', 'Administrator');

    expect(service.getRole()).toBe('Administrator');
  });

  it('should return null when no role is stored', () => {
    expect(service.getRole()).toBeNull();
  });

  it('should remove both token and role', () => {
    service.setToken('test-token');
    service.setRole('Student');

    service.removeToken();

    expect(localStorage.getItem('enrollora_token')).toBeNull();
    expect(localStorage.getItem('enrollora_role')).toBeNull();
  });

  it('should return true when a token exists', () => {
    service.setToken('valid-token');

    expect(service.hasToken()).toBe(true);
  });

  it('should return false when no token exists', () => {
    expect(service.hasToken()).toBe(false);
  });
});
