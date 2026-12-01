
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { Dashboard } from './dashboard';
import { DashboardService } from './dashboard.service';
import { DashboardSummary } from './dashboard.models';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let getSummaryMock: ReturnType<typeof vi.fn>;

  const mockSummary: DashboardSummary = {
    totalStudents: 120,
    pendingApprovals: 15,
    approvedStudents: 90,
    rejectedStudents: 15,
    totalCourses: 25,
    activeCourses: 20,
    activeEnrollments: 85,
    cancelledEnrollments: 10,
    pendingCancellationRequests: 5,
    averageCgpa: 8.456,
    totalAvailableSeats: 250
  };

  beforeEach(async () => {
    getSummaryMock = vi.fn();

    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        {
          provide: DashboardService,
          useValue: {
            getSummary: getSummaryMock
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create the dashboard component', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.summary).toBeNull();
    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('should call loadDashboard during initialization', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();

    expect(getSummaryMock).toHaveBeenCalledTimes(1);
    expect(component.summary).toEqual(mockSummary);
  });

  it('should display loading state while API request is pending', () => {
    const responseSubject = new Subject<DashboardSummary>();
    getSummaryMock.mockReturnValue(responseSubject.asObservable());

    fixture.detectChanges();

    expect(component.isLoading).toBe(true);

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Loading dashboard...');

    responseSubject.next(mockSummary);
    responseSubject.complete();

    fixture.detectChanges();

    expect(component.isLoading).toBe(false);
  });

  it('should load dashboard summary successfully', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    component.loadDashboard();

    expect(component.summary).toEqual(mockSummary);
    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
  });

  it('should clear previous error before loading', () => {
    component.errorMessage = 'Previous error';
    getSummaryMock.mockReturnValue(of(mockSummary));

    component.loadDashboard();

    expect(component.errorMessage).toBe('');
  });

  it('should handle API errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    getSummaryMock.mockReturnValue(
      throwError(() => new Error('API failed'))
    );

    component.loadDashboard();

    expect(component.errorMessage)
      .toBe('Unable to load dashboard data.');

    expect(component.isLoading).toBe(false);
    expect(console.error).toHaveBeenCalled();
  });

  it('should display error message in the template', () => {
    getSummaryMock.mockReturnValue(
      throwError(() => new Error('API failed'))
    );

    vi.spyOn(console, 'error').mockImplementation(() => {});

    fixture.detectChanges();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Unable to load dashboard data.');
  });

  it('should successfully retry after an API error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    getSummaryMock
      .mockReturnValueOnce(
        throwError(() => new Error('API failed'))
      )
      .mockReturnValueOnce(of(mockSummary));

    component.loadDashboard();

    expect(component.errorMessage).not.toBe('');

    component.loadDashboard();

    expect(component.summary).toEqual(mockSummary);
    expect(component.errorMessage).toBe('');
    expect(component.isLoading).toBe(false);
    expect(getSummaryMock).toHaveBeenCalledTimes(2);
  });

  it('should display student overview statistics', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Student Overview');
    expect(text).toContain('Total Students');
    expect(text).toContain('Pending Approvals');
    expect(text).toContain('Approved Students');
    expect(text).toContain('Rejected Students');

    expect(text).toContain('120');
    expect(text).toContain('15');
    expect(text).toContain('90');
  });

  it('should display course overview statistics', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Course Overview');
    expect(text).toContain('Total Courses');
    expect(text).toContain('Active Courses');
    expect(text).toContain('Available Seats');

    expect(text).toContain('25');
    expect(text).toContain('20');
    expect(text).toContain('250');
  });

  it('should display enrollment overview statistics', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Enrollment Overview');
    expect(text).toContain('Active Enrollments');
    expect(text).toContain('Cancelled Enrollments');
    expect(text).toContain('Pending Cancellation Requests');

    expect(text).toContain('85');
    expect(text).toContain('10');
    expect(text).toContain('5');
  });

  it('should display academic performance information', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Academic Performance');
    expect(text).toContain('AVERAGE STUDENT CGPA');
    expect(text).toContain('8.46');
  });

  it('should display dashboard heading and system status', () => {
    getSummaryMock.mockReturnValue(of(mockSummary));

    fixture.detectChanges();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('ENROLLORA ADMINISTRATION');
    expect(text).toContain('Dashboard Overview');
    expect(text).toContain('System Overview');
  });

  it('should hide dashboard statistics when summary is unavailable', () => {
    getSummaryMock.mockReturnValue(of(null as any));

    fixture.detectChanges();
    fixture.detectChanges();

    expect(component.summary).toBeNull();

    expect(fixture.nativeElement.textContent)
      .not.toContain('Student Overview');
  });
});
