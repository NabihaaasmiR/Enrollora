
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { CourseService } from './course.service';
import {
  CourseResponse,
  SaveCourseRequest,
  CourseFilter,
} from './course.models';

import { PagedResult } from '../../../shared/models/paged-result.model';
import { environment } from '../../../../environments/environment';

describe('CourseService', () => {
  let service: CourseService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/courses`;

  const mockCourse: CourseResponse = {
    courseId: 1,
    courseName: 'Full Stack Development',
    duration: '6 Months',
    fees: 25000,
    capacity: 40,
    enrolledCount: 20,
    availableSeats: 20,
    isActive: true,
  };

  const mockCourseRequest: SaveCourseRequest = {
    courseName: 'Full Stack Development',
    duration: '6 Months',
    fees: 25000,
    capacity: 40,
    isActive: true,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CourseService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CourseService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // GET COURSES

  it('should get courses with default pagination parameters', () => {
    const mockResponse = {
      items: [mockCourse],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 1,
      totalPages: 1,
    } as unknown as PagedResult<CourseResponse>;

    service.getCourses().subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('pageNumber')).toBe('1');
    expect(req.request.params.get('pageSize')).toBe('10');

    req.flush(mockResponse);
  });

  it('should get courses with custom pagination parameters', () => {
    service.getCourses(2, 5).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('pageNumber')).toBe('2');
    expect(req.request.params.get('pageSize')).toBe('5');

    req.flush({
      items: [mockCourse],
      pageNumber: 2,
      pageSize: 5,
      totalCount: 1,
      totalPages: 1,
    });
  });

  it('should apply all course filters correctly', () => {
    const filters: CourseFilter = {
      search: 'Java',
      isActive: false,
      availability: 'Available',
      minFees: 0,
      maxFees: 50000,
      minCapacity: 0,
      maxCapacity: 100,
      sortBy: 'courseName',
      sortOrder: 'desc',
    };

    service.getCourses(1, 10, filters).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');

    expect(req.request.params.get('search')).toBe('Java');
    expect(req.request.params.get('isActive')).toBe('false');
    expect(req.request.params.get('availability')).toBe('Available');
    expect(req.request.params.get('minFees')).toBe('0');
    expect(req.request.params.get('maxFees')).toBe('50000');
    expect(req.request.params.get('minCapacity')).toBe('0');
    expect(req.request.params.get('maxCapacity')).toBe('100');
    expect(req.request.params.get('sortBy')).toBe('courseName');
    expect(req.request.params.get('sortOrder')).toBe('desc');

    req.flush({
      items: [mockCourse],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 1,
      totalPages: 1,
    });
  });

  it('should not add optional parameters when filters are empty', () => {
    service.getCourses(1, 10, {} as CourseFilter).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('isActive')).toBe(false);
    expect(req.request.params.has('availability')).toBe(false);
    expect(req.request.params.has('minFees')).toBe(false);
    expect(req.request.params.has('maxFees')).toBe(false);
    expect(req.request.params.has('minCapacity')).toBe(false);
    expect(req.request.params.has('maxCapacity')).toBe(false);
    expect(req.request.params.has('sortBy')).toBe(false);
    expect(req.request.params.has('sortOrder')).toBe(false);

    req.flush({
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should not add optional parameters when filter values are null or empty', () => {
    const filters: CourseFilter = {
      search: '',
      isActive: null,
      availability: '',
      minFees: null,
      maxFees: null,
      minCapacity: null,
      maxCapacity: null,
      sortBy: '',
      sortOrder: '',
    };

    service.getCourses(1, 10, filters).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('isActive')).toBe(false);
    expect(req.request.params.has('availability')).toBe(false);
    expect(req.request.params.has('minFees')).toBe(false);
    expect(req.request.params.has('maxFees')).toBe(false);
    expect(req.request.params.has('minCapacity')).toBe(false);
    expect(req.request.params.has('maxCapacity')).toBe(false);
    expect(req.request.params.has('sortBy')).toBe(false);
    expect(req.request.params.has('sortOrder')).toBe(false);

    req.flush({
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should handle get courses HTTP error', () => {
    let errorReceived = false;

    service.getCourses().subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    req.flush(
      { message: 'Unable to fetch courses' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(errorReceived).toBe(true);
  });

  // GET COURSE BY ID

  it('should get a course by ID', () => {
    service.getCourseById(1).subscribe((response) => {
      expect(response).toEqual(mockCourse);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(mockCourse);
  });

  it('should handle get course by ID HTTP error', () => {
    let errorReceived = false;

    service.getCourseById(999).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush(
      { message: 'Course not found' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(errorReceived).toBe(true);
  });

  // CREATE COURSE

  it('should create a course', () => {
    service.createCourse(mockCourseRequest).subscribe((response) => {
      expect(response).toEqual(mockCourse);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(mockCourseRequest);

    req.flush(mockCourse);
  });

  it('should handle create course HTTP error', () => {
    let errorReceived = false;

    service.createCourse(mockCourseRequest).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');

    req.flush(
      { message: 'Course creation failed' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(errorReceived).toBe(true);
  });

  // UPDATE COURSE

  it('should update a course', () => {
    const updatedCourse: CourseResponse = {
      ...mockCourse,
      courseName: 'Advanced Java',
      fees: 30000,
    };

    const updateRequest: SaveCourseRequest = {
      ...mockCourseRequest,
      courseName: 'Advanced Java',
      fees: 30000,
    };

    service.updateCourse(1, updateRequest).subscribe((response) => {
      expect(response).toEqual(updatedCourse);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(updateRequest);

    req.flush(updatedCourse);
  });

  it('should handle update course HTTP error', () => {
    let errorReceived = false;

    service.updateCourse(1, mockCourseRequest).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');

    req.flush(
      { message: 'Course update failed' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(errorReceived).toBe(true);
  });

  // DEACTIVATE COURSE

  it('should deactivate a course', () => {
    const mockResponse = {
      message: 'Course deactivated successfully',
    };

    service.deactivateCourse(1).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(mockResponse);
  });

  it('should handle deactivate course HTTP error', () => {
    let errorReceived = false;

    service.deactivateCourse(1).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(
      { message: 'Course deactivation failed' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(errorReceived).toBe(true);
  });
});
