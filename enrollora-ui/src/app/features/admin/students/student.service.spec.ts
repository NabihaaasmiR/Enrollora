
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { StudentService } from './student.service';
import {
  StudentFilter,
  StudentResponse,
  UpdateStudentRequest,
} from './student.models';

import { PagedResult } from '../../../shared/models/paged-result.model';
import { ApiMessage } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';

describe('StudentService', () => {
  let service: StudentService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/students`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        StudentService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(StudentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // GET STUDENTS

  it('should get students with default pagination parameters', () => {
    const mockResponse = {
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    } as unknown as PagedResult<StudentResponse>;

    service.getStudents().subscribe((response) => {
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

  it('should get students with custom pagination parameters', () => {
    service.getStudents(2, 5).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('pageNumber')).toBe('2');
    expect(req.request.params.get('pageSize')).toBe('5');

    req.flush({
      items: [],
      pageNumber: 2,
      pageSize: 5,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should apply all student filters correctly', () => {
    const filters = {
      search: 'Nabiha',
      status: false,
      department: 'CSE',
      minAge: 18,
      maxAge: 25,
      minCgpa: 7,
      maxCgpa: 10,
    } as unknown as StudentFilter;

    service.getStudents(1, 10, filters).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('Nabiha');
    expect(req.request.params.get('status')).toBe('false');
    expect(req.request.params.get('department')).toBe('CSE');
    expect(req.request.params.get('minAge')).toBe('18');
    expect(req.request.params.get('maxAge')).toBe('25');
    expect(req.request.params.get('minCgpa')).toBe('7');
    expect(req.request.params.get('maxCgpa')).toBe('10');

    req.flush({
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should not add optional parameters when filters are empty', () => {
    service.getStudents(1, 10, {} as StudentFilter).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.has('department')).toBe(false);
    expect(req.request.params.has('minAge')).toBe(false);
    expect(req.request.params.has('maxAge')).toBe(false);
    expect(req.request.params.has('minCgpa')).toBe(false);
    expect(req.request.params.has('maxCgpa')).toBe(false);

    req.flush({
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should not add optional parameters when filter values are null', () => {
    const filters = {
      search: '',
      status: null,
      department: '',
      minAge: null,
      maxAge: null,
      minCgpa: null,
      maxCgpa: null,
    } as unknown as StudentFilter;

    service.getStudents(1, 10, filters).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.params.has('search')).toBe(false);
    expect(req.request.params.has('status')).toBe(false);
    expect(req.request.params.has('department')).toBe(false);
    expect(req.request.params.has('minAge')).toBe(false);
    expect(req.request.params.has('maxAge')).toBe(false);
    expect(req.request.params.has('minCgpa')).toBe(false);
    expect(req.request.params.has('maxCgpa')).toBe(false);

    req.flush({
      items: [],
      pageNumber: 1,
      pageSize: 10,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('should handle get students HTTP error', () => {
    let errorReceived = false;

    service.getStudents().subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    req.flush(
      { message: 'Unable to fetch students' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(errorReceived).toBe(true);
  });

  // GET STUDENT BY ID

  it('should get a student by ID', () => {
    const mockStudent = {
      id: 1,
      studentId: 1,
      name: 'Nabiha',
      email: 'nabiha@example.com',
      department: 'CSE',
      age: 21,
      cgpa: 8.5,
      status: false,
      registeredAt: '2026-12-01T10:00:00',
      reviewedAt: null,
    } as unknown as StudentResponse;

    service.getStudentById(1).subscribe((response) => {
      expect(response).toEqual(mockStudent);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(mockStudent);
  });

  it('should handle get student by ID HTTP error', () => {
    let errorReceived = false;

    service.getStudentById(999).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush(
      { message: 'Student not found' },
      { status: 404, statusText: 'Not Found' },
    );

    expect(errorReceived).toBe(true);
  });

  // APPROVE STUDENT

  it('should approve a student', () => {
    const mockResponse = {
      message: 'Student approved successfully',
    } as ApiMessage;

    service.approveStudent(1).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/approve`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({});

    req.flush(mockResponse);
  });

  it('should handle approve student HTTP error', () => {
    let errorReceived = false;

    service.approveStudent(1).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/approve`);

    req.flush(
      { message: 'Approval failed' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(errorReceived).toBe(true);
  });

  // REJECT STUDENT

  it('should reject a student', () => {
    const mockResponse = {
      message: 'Student rejected successfully',
    } as ApiMessage;

    service.rejectStudent(2).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/2/reject`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({});

    req.flush(mockResponse);
  });

  it('should handle reject student HTTP error', () => {
    let errorReceived = false;

    service.rejectStudent(2).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/2/reject`);

    req.flush(
      { message: 'Rejection failed' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(errorReceived).toBe(true);
  });

  // UPDATE STUDENT

  it('should update a student', () => {
    const updateData = {
      name: 'Updated Student',
      email: 'updated@example.com',
      department: 'CSE',
      age: 22,
      cgpa: 9,
    } as UpdateStudentRequest;

    const mockResponse = {
      id: 1,
      studentId: 1,
      ...updateData,
      status: false,
      registeredAt: '2026-12-01T10:00:00',
      reviewedAt: null,
    } as unknown as StudentResponse;

    service.updateStudent(1, updateData).subscribe((response) => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(updateData);

    req.flush(mockResponse);
  });

  it('should handle update student HTTP error', () => {
    const updateData = {
      name: 'Updated Student',
      email: 'updated@example.com',
      department: 'CSE',
      age: 22,
      cgpa: 9,
    } as UpdateStudentRequest;

    let errorReceived = false;

    service.updateStudent(1, updateData).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush(
      { message: 'Update failed' },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(errorReceived).toBe(true);
  });

  // DELETE STUDENT

  it('should delete a student', () => {
    service.deleteStudent(1).subscribe((response) => {
      expect(response).toBeNull();
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null);
  });

  it('should handle delete student HTTP error', () => {
    let errorReceived = false;

    service.deleteStudent(1).subscribe({
      error: () => {
        errorReceived = true;
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush(
      { message: 'Delete failed' },
      { status: 500, statusText: 'Server Error' },
    );

    expect(errorReceived).toBe(true);
  });
});
