
import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { DashboardService } from './dashboard.service';
import { DashboardSummary } from './dashboard.models';
import { environment } from '../../../../environments/environment';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;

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
    averageCgpa: 8.45,
    totalAvailableSeats: 250
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send GET request to dashboard summary endpoint', () => {
    service.getSummary().subscribe();

    const request = httpMock.expectOne(
      `${environment.apiUrl}/dashboard/summary`
    );

    expect(request.request.method).toBe('GET');

    request.flush(mockSummary);
  });

  it('should return dashboard summary data', () => {
    let response: DashboardSummary | undefined;

    service.getSummary().subscribe(result => {
      response = result;
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/dashboard/summary`
    );

    request.flush(mockSummary);

    expect(response).toEqual(mockSummary);
  });

  it('should handle HTTP errors', () => {
    let errorResponse: any;

    service.getSummary().subscribe({
      error: error => {
        errorResponse = error;
      }
    });

    const request = httpMock.expectOne(
      `${environment.apiUrl}/dashboard/summary`
    );

    request.flush(
      { message: 'Server error' },
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    );

    expect(errorResponse.status).toBe(500);
  });
});
