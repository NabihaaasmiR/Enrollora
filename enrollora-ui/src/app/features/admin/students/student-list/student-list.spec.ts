
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';

import { StudentList } from './student-list';
import { StudentService } from '../student.service';
import { EnrollmentService } from '../../../enrollments/enrollment.service';

describe('StudentList', () => {
  let component: StudentList;
  let fixture: ComponentFixture<StudentList>;

  let studentService: {
    getStudents: ReturnType<typeof vi.fn>;
    approveStudent: ReturnType<typeof vi.fn>;
    rejectStudent: ReturnType<typeof vi.fn>;
    getStudentById: ReturnType<typeof vi.fn>;
    updateStudent: ReturnType<typeof vi.fn>;
    deleteStudent: ReturnType<typeof vi.fn>;
  };

  let enrollmentService: {
    getEnrollmentsByStudent: ReturnType<typeof vi.fn>;
  };

  const mockStudent: any = {
    studentId: 1,
    name: 'Nabiha Aasmi',
    email: 'nabiha@example.com',
    department: 'CSE',
    age: 21,
    cgpa: 8.5,
    status: 0,
    registeredAt: '2026-01-15T00:00:00',
    reviewedAt: null
  };

  const mockStudentsResponse: any = {
    items: [mockStudent],
    totalRecords: 1,
    totalPages: 1,
    pageNumber: 1,
    pageSize: 5
  };

  const mockEnrollment: any = {
    enrollmentId: 1,
    studentId: 1,
    courseId: 10,
    courseName: 'Java Programming',
    enrolledAt: '2026-02-01T00:00:00',
    status: 0
  };

  const mockHistoryResponse: any = {
    items: [mockEnrollment],
    totalRecords: 1,
    totalPages: 1,
    pageNumber: 1
  };

  beforeEach(async () => {
    studentService = {
      getStudents: vi.fn().mockReturnValue(of(mockStudentsResponse)),
      approveStudent: vi.fn().mockReturnValue(of({ message: 'Approved successfully' })),
      rejectStudent: vi.fn().mockReturnValue(of({ message: 'Rejected successfully' })),
      getStudentById: vi.fn().mockReturnValue(of(mockStudent)),
      updateStudent: vi.fn().mockReturnValue(of(mockStudent)),
      deleteStudent: vi.fn().mockReturnValue(of({}))
    };

    enrollmentService = {
      getEnrollmentsByStudent: vi.fn().mockReturnValue(of(mockHistoryResponse))
    };

    await TestBed.configureTestingModule({
      imports: [StudentList],
      providers: [
        {
          provide: StudentService,
          useValue: studentService
        },
        {
          provide: EnrollmentService,
          useValue: enrollmentService
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StudentList);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  // COMPONENT INITIALIZATION

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.students).toEqual([]);
    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).toBe('');
    expect(component.pageNumber).toBe(1);
    expect(component.pageSize).toBe(5);
    expect(component.totalRecords).toBe(0);
    expect(component.totalPages).toBe(0);
  });

  it('should initialize filters with default values', () => {
    expect(component.filters.search).toBe('');
    expect(component.filters.status).toBeNull();
    expect(component.filters.department).toBe('');
    expect(component.filters.minAge).toBeNull();
    expect(component.filters.maxAge).toBeNull();
    expect(component.filters.minCgpa).toBeNull();
    expect(component.filters.maxCgpa).toBeNull();
  });

  it('should call loadStudents during initialization', () => {
    fixture.detectChanges();

    expect(studentService.getStudents).toHaveBeenCalled();
    expect(component.students).toEqual([mockStudent]);
  });

  // LOAD STUDENTS

  it('should load students successfully', () => {
    component.loadStudents();

    expect(component.students).toEqual([mockStudent]);
    expect(component.totalRecords).toBe(1);
    expect(component.totalPages).toBe(1);
    expect(component.pageNumber).toBe(1);
    expect(component.pageSize).toBe(5);
    expect(component.isLoading).toBe(false);
  });

  it('should pass pagination and filters to student service', () => {
    component.pageNumber = 2;
    component.pageSize = 10;
    component.filters.search = 'Nabiha';

    component.loadStudents();

    expect(studentService.getStudents).toHaveBeenCalledWith(
      2,
      10,
      component.filters
    );
  });

  it('should clear previous error when loading students', () => {
    component.errorMessage = 'Previous error';

    component.loadStudents();

    expect(component.errorMessage).toBe('');
  });

  it('should display loading state while students are being fetched', () => {
    const response = new Subject<any>();
    studentService.getStudents.mockReturnValue(response.asObservable());

    component.loadStudents();

    expect(component.isLoading).toBe(true);

    response.next(mockStudentsResponse);
    response.complete();

    expect(component.isLoading).toBe(false);
  });

  it('should handle student loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.getStudents.mockReturnValue(
      throwError(() => new Error('API error'))
    );

    component.loadStudents();

    expect(component.errorMessage).toBe('Unable to load students.');
    expect(component.isLoading).toBe(false);
  });

  // APPROVE STUDENT

  it('should approve student when confirmation is accepted', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    vi.stubGlobal('alert', vi.fn());

    component.approveStudent(1);

    expect(studentService.approveStudent).toHaveBeenCalledWith(1);
    expect(globalThis.alert).toHaveBeenCalledWith('Approved successfully');
  });

  it('should not approve student when confirmation is cancelled', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    component.approveStudent(1);

    expect(studentService.approveStudent).not.toHaveBeenCalled();
  });

  it('should handle approval errors', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    vi.stubGlobal('alert', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.approveStudent.mockReturnValue(
      throwError(() => new Error('Approval failed'))
    );

    component.approveStudent(1);

    expect(globalThis.alert).toHaveBeenCalledWith(
      'Unable to approve student.'
    );
  });

  // REJECT STUDENT

  it('should reject student when confirmation is accepted', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    vi.stubGlobal('alert', vi.fn());

    component.rejectStudent(1);

    expect(studentService.rejectStudent).toHaveBeenCalledWith(1);
    expect(globalThis.alert).toHaveBeenCalledWith('Rejected successfully');
  });

  it('should not reject student when confirmation is cancelled', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    component.rejectStudent(1);

    expect(studentService.rejectStudent).not.toHaveBeenCalled();
  });

  it('should handle rejection errors', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    vi.stubGlobal('alert', vi.fn());
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.rejectStudent.mockReturnValue(
      throwError(() => new Error('Rejection failed'))
    );

    component.rejectStudent(1);

    expect(globalThis.alert).toHaveBeenCalledWith(
      'Unable to reject student.'
    );
  });

  // STUDENT PAGINATION

  it('should go to previous page', () => {
    component.pageNumber = 2;

    component.goToPreviousPage();

    expect(component.pageNumber).toBe(1);
    expect(studentService.getStudents).toHaveBeenCalled();
  });

  it('should not go to previous page when already on first page', () => {
    component.pageNumber = 1;
    studentService.getStudents.mockClear();

    component.goToPreviousPage();

    expect(component.pageNumber).toBe(1);
    expect(studentService.getStudents).not.toHaveBeenCalled();
  });

  it('should go to next page', () => {
    component.pageNumber = 1;
    component.totalPages = 3;

    studentService.getStudents.mockReturnValue(
      of({
        ...mockStudentsResponse,
        pageNumber: 2
      })
    );

    component.goToNextPage();

    expect(component.pageNumber).toBe(2);
    expect(studentService.getStudents).toHaveBeenCalled();
  });

  it('should not go to next page on last page', () => {
    component.pageNumber = 3;
    component.totalPages = 3;
    studentService.getStudents.mockClear();

    component.goToNextPage();

    expect(component.pageNumber).toBe(3);
    expect(studentService.getStudents).not.toHaveBeenCalled();
  });

  it('should change page size and reset page number', () => {
    component.pageNumber = 3;

    studentService.getStudents.mockReturnValue(
      of({
        ...mockStudentsResponse,
        pageNumber: 1,
        pageSize: 10
      })
    );

    component.changePageSize('10');

    expect(component.pageSize).toBe(10);
    expect(component.pageNumber).toBe(1);
    expect(studentService.getStudents).toHaveBeenCalled();
  });

  // FILTERS

  it('should apply filters and reset pagination', () => {
    component.pageNumber = 3;
    component.filters.search = 'Nabiha';
    component.filters.department = 'CSE';

    component.applyFilters();

    expect(component.pageNumber).toBe(1);
    expect(studentService.getStudents).toHaveBeenCalled();
  });

  it('should clear all filters', () => {
    component.filters.search = 'Nabiha';
    component.filters.status = 1;
    component.filters.department = 'CSE';
    component.filters.minAge = 18;
    component.filters.maxAge = 25;
    component.filters.minCgpa = 7;
    component.filters.maxCgpa = 9;

    component.pageNumber = 3;

    component.clearFilters();

    expect(component.filters).toEqual({
      search: '',
      status: null,
      department: '',
      minAge: null,
      maxAge: null,
      minCgpa: null,
      maxCgpa: null
    });

    expect(component.pageNumber).toBe(1);
    expect(studentService.getStudents).toHaveBeenCalled();
  });

  // STUDENT DETAILS

  it('should load student details successfully', () => {
    component.viewStudent(1);

    expect(studentService.getStudentById).toHaveBeenCalledWith(1);
    expect(component.selectedStudent).toEqual(mockStudent);
    expect(component.isDetailsLoading).toBe(false);
  });

  it('should set loading state while student details are loading', () => {
    const response = new Subject<any>();
    studentService.getStudentById.mockReturnValue(response.asObservable());

    component.viewStudent(1);

    expect(component.isDetailsLoading).toBe(true);
    expect(component.selectedStudent).toBeNull();

    response.next(mockStudent);
    response.complete();

    expect(component.isDetailsLoading).toBe(false);
  });

  it('should handle student details loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.getStudentById.mockReturnValue(
      throwError(() => new Error('Details failed'))
    );

    component.viewStudent(1);

    expect(component.detailsError).toBe(
      'Unable to load student details.'
    );
    expect(component.isDetailsLoading).toBe(false);
  });

  // ENROLLMENT HISTORY

  it('should open enrollment history for a student', () => {
    component.viewEnrollmentHistory(mockStudent);

    expect(component.selectedHistoryStudent).toEqual(mockStudent);
    expect(component.isHistoryModalOpen).toBe(true);
    expect(enrollmentService.getEnrollmentsByStudent)
      .toHaveBeenCalledWith(1, 1, 5);
  });

  it('should reset history pagination when opening history', () => {
    component.historyPageNumber = 3;
    component.historyTotalRecords = 20;
    component.historyTotalPages = 4;

    component.viewEnrollmentHistory(mockStudent);

    expect(component.historyPageNumber).toBe(1);
    expect(component.historyTotalRecords).toBe(1);
    expect(component.historyTotalPages).toBe(1);
  });

  it('should load enrollment history successfully', () => {
    component.selectedHistoryStudent = mockStudent;

    component.loadEnrollmentHistory();

    expect(component.enrollmentHistory).toEqual([mockEnrollment]);
    expect(component.historyTotalRecords).toBe(1);
    expect(component.historyTotalPages).toBe(1);
    expect(component.isHistoryLoading).toBe(false);
  });

  it('should not load history without a selected student', () => {
    component.selectedHistoryStudent = null;

    component.loadEnrollmentHistory();

    expect(enrollmentService.getEnrollmentsByStudent)
      .not.toHaveBeenCalled();
  });

  it('should handle enrollment history errors using detail', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.selectedHistoryStudent = mockStudent;

    enrollmentService.getEnrollmentsByStudent.mockReturnValue(
      throwError(() => ({
        error: { detail: 'History detail error' }
      }))
    );

    component.loadEnrollmentHistory();

    expect(component.historyError).toBe('History detail error');
    expect(component.isHistoryLoading).toBe(false);
  });

  it('should handle enrollment history errors using message', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.selectedHistoryStudent = mockStudent;

    enrollmentService.getEnrollmentsByStudent.mockReturnValue(
      throwError(() => ({
        error: { message: 'History message error' }
      }))
    );

    component.loadEnrollmentHistory();

    expect(component.historyError).toBe('History message error');
  });

  it('should use fallback message when history error has no detail or message', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    component.selectedHistoryStudent = mockStudent;

    enrollmentService.getEnrollmentsByStudent.mockReturnValue(
      throwError(() => new Error('Failed'))
    );

    component.loadEnrollmentHistory();

    expect(component.historyError)
      .toBe('Unable to load enrollment history.');
  });

  it('should identify active enrollment status', () => {
    expect(component.isActiveEnrollment(0)).toBe(true);
    expect(component.isActiveEnrollment(1)).toBe(false);
  });

  it('should calculate active enrollment count', () => {
    component.enrollmentHistory = [
      { status: 0 },
      { status: 0 },
      { status: 1 }
    ] as any;

    expect(component.activeEnrollmentCount).toBe(2);
  });

  it('should calculate cancelled enrollment count', () => {
    component.enrollmentHistory = [
      { status: 0 },
      { status: 1 },
      { status: 1 }
    ] as any;

    expect(component.cancelledEnrollmentCount).toBe(2);
  });

  it('should return zero enrollment counts for empty history', () => {
    component.enrollmentHistory = [];

    expect(component.activeEnrollmentCount).toBe(0);
    expect(component.cancelledEnrollmentCount).toBe(0);
  });

  it('should go to next history page', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 1;
    component.historyTotalPages = 3;

    enrollmentService.getEnrollmentsByStudent.mockReturnValue(
      of({
        ...mockHistoryResponse,
        pageNumber: 2
      })
    );

    component.nextHistoryPage();

    expect(component.historyPageNumber).toBe(2);
    expect(enrollmentService.getEnrollmentsByStudent).toHaveBeenCalled();
  });

  it('should not go to next history page when on last page', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 3;
    component.historyTotalPages = 3;
    enrollmentService.getEnrollmentsByStudent.mockClear();

    component.nextHistoryPage();

    expect(component.historyPageNumber).toBe(3);
    expect(enrollmentService.getEnrollmentsByStudent).not.toHaveBeenCalled();
  });

  it('should not go to next history page while loading', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 1;
    component.historyTotalPages = 3;
    component.isHistoryLoading = true;

    component.nextHistoryPage();

    expect(component.historyPageNumber).toBe(1);
    expect(enrollmentService.getEnrollmentsByStudent).not.toHaveBeenCalled();
  });

  it('should go to previous history page', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 2;

    component.previousHistoryPage();

    expect(component.historyPageNumber).toBe(1);
    expect(enrollmentService.getEnrollmentsByStudent).toHaveBeenCalled();
  });

  it('should not go to previous history page on first page', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 1;
    enrollmentService.getEnrollmentsByStudent.mockClear();

    component.previousHistoryPage();

    expect(component.historyPageNumber).toBe(1);
    expect(enrollmentService.getEnrollmentsByStudent).not.toHaveBeenCalled();
  });

  it('should not go to previous history page while loading', () => {
    component.selectedHistoryStudent = mockStudent;
    component.historyPageNumber = 2;
    component.isHistoryLoading = true;

    component.previousHistoryPage();

    expect(component.historyPageNumber).toBe(2);
    expect(enrollmentService.getEnrollmentsByStudent).not.toHaveBeenCalled();
  });

  it('should close enrollment history and reset its state', () => {
    component.isHistoryModalOpen = true;
    component.selectedHistoryStudent = mockStudent;
    component.enrollmentHistory = [mockEnrollment];
    component.historyError = 'Error';
    component.historyPageNumber = 3;
    component.historyTotalRecords = 10;
    component.historyTotalPages = 2;

    component.closeEnrollmentHistory();

    expect(component.isHistoryModalOpen).toBe(false);
    expect(component.selectedHistoryStudent).toBeNull();
    expect(component.enrollmentHistory).toEqual([]);
    expect(component.historyError).toBe('');
    expect(component.historyPageNumber).toBe(1);
    expect(component.historyTotalRecords).toBe(0);
    expect(component.historyTotalPages).toBe(0);
  });

  // EDIT STUDENT

  it('should open edit modal and load student details', () => {
    component.editStudent(1);

    expect(component.isEditModalOpen).toBe(true);
    expect(component.editingStudentId).toBe(1);
    expect(studentService.getStudentById).toHaveBeenCalledWith(1);
    expect(component.studentForm.value.name).toBe('Nabiha Aasmi');
  });

  it('should handle errors while loading student for editing', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.getStudentById.mockReturnValue(
      throwError(() => new Error('Failed'))
    );

    component.editStudent(1);

    expect(component.isEditModalOpen).toBe(true);
    expect(component.editingStudentId).toBe(1);
    expect(console.error).toHaveBeenCalled();
  });

  it('should close edit modal and reset form', () => {
    component.isEditModalOpen = true;
    component.editingStudentId = 1;

    component.studentForm.patchValue({
      name: 'Test',
      email: 'test@example.com',
      department: 'ECE',
      age: 22,
      cgpa: 9
    });

    component.closeEditModal();

    expect(component.isEditModalOpen).toBe(false);
    expect(component.editingStudentId).toBeNull();
    expect(component.studentForm.value).toEqual({
      name: '',
      email: '',
      department: '',
      age: 18,
      cgpa: 0
    });
  });

  it('should validate required name', () => {
    component.studentForm.controls.name.setValue('');

    expect(component.studentForm.controls.name.invalid).toBe(true);
  });

  it('should validate email format', () => {
    component.studentForm.controls.email.setValue('invalid-email');

    expect(component.studentForm.controls.email.invalid).toBe(true);
  });

  it('should validate age minimum and maximum', () => {
    component.studentForm.controls.age.setValue(16);
    expect(component.studentForm.controls.age.invalid).toBe(true);

    component.studentForm.controls.age.setValue(61);
    expect(component.studentForm.controls.age.invalid).toBe(true);

    component.studentForm.controls.age.setValue(25);
    expect(component.studentForm.controls.age.valid).toBe(true);
  });

  it('should validate CGPA range', () => {
    component.studentForm.controls.cgpa.setValue(-1);
    expect(component.studentForm.controls.cgpa.invalid).toBe(true);

    component.studentForm.controls.cgpa.setValue(11);
    expect(component.studentForm.controls.cgpa.invalid).toBe(true);

    component.studentForm.controls.cgpa.setValue(8);
    expect(component.studentForm.controls.cgpa.valid).toBe(true);
  });

  it('should not update student when form is invalid', () => {
    component.editingStudentId = 1;

    component.updateStudent();

    expect(studentService.updateStudent).not.toHaveBeenCalled();
  });

  it('should not update student when editing ID is null', () => {
    component.studentForm.setValue({
      name: 'Nabiha',
      email: 'nabiha@example.com',
      department: 'CSE',
      age: 21,
      cgpa: 8
    });

    component.editingStudentId = null;

    component.updateStudent();

    expect(studentService.updateStudent).not.toHaveBeenCalled();
  });

  it('should update student successfully', () => {
    component.editingStudentId = 1;

    component.studentForm.setValue({
      name: 'Nabiha Updated',
      email: 'updated@example.com',
      department: 'CSE',
      age: 22,
      cgpa: 9
    });

    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    component.updateStudent();

    expect(studentService.updateStudent).toHaveBeenCalledWith(
      1,
      {
        name: 'Nabiha Updated',
        email: 'updated@example.com',
        department: 'CSE',
        age: 22,
        cgpa: 9
      }
    );

    expect(component.isEditModalOpen).toBe(false);
    expect(component.editingStudentId).toBeNull();
    expect(consoleSpy).toHaveBeenCalled();
  });

  it('should handle student update errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.updateStudent.mockReturnValue(
      throwError(() => new Error('Update failed'))
    );

    component.editingStudentId = 1;

    component.studentForm.setValue({
      name: 'Nabiha',
      email: 'nabiha@example.com',
      department: 'CSE',
      age: 21,
      cgpa: 8
    });

    component.updateStudent();

    expect(console.error).toHaveBeenCalled();
  });

  // DELETE STUDENT

  it('should delete student when confirmation is accepted', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    component.deleteStudent(1);

    expect(studentService.deleteStudent).toHaveBeenCalledWith(1);
  });

  it('should not delete student when confirmation is cancelled', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    component.deleteStudent(1);

    expect(studentService.deleteStudent).not.toHaveBeenCalled();
  });

  it('should handle student deletion errors', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.deleteStudent.mockReturnValue(
      throwError(() => new Error('Delete failed'))
    );

    component.deleteStudent(1);

    expect(console.error).toHaveBeenCalled();
  });

  // TEMPLATE

  it('should render student management heading', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Student Management');
  });

  it('should render student records in the table', () => {
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Nabiha Aasmi');
    expect(text).toContain('nabiha@example.com');
    expect(text).toContain('CSE');
    expect(text).toContain('Pending');
  });

  it('should display approved status', () => {
    studentService.getStudents.mockReturnValue(
      of({
        ...mockStudentsResponse,
        items: [{ ...mockStudent, status: 1 }]
      })
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Approved');
  });

  it('should display rejected status', () => {
    studentService.getStudents.mockReturnValue(
      of({
        ...mockStudentsResponse,
        items: [{ ...mockStudent, status: 2 }]
      })
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Rejected');
  });

  it('should display unknown status for an unsupported status value', () => {
    studentService.getStudents.mockReturnValue(
      of({
        ...mockStudentsResponse,
        items: [{ ...mockStudent, status: 5 }]
      })
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Unknown');
  });

  it('should display empty state when there are no students', () => {
    studentService.getStudents.mockReturnValue(
      of({
        items: [],
        totalRecords: 0,
        totalPages: 0,
        pageNumber: 1,
        pageSize: 5
      })
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('No students found');
  });

  it('should display loading state in template', () => {
    const response = new Subject<any>();
    studentService.getStudents.mockReturnValue(response.asObservable());

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Loading students');

    response.next(mockStudentsResponse);
    response.complete();

    fixture.detectChanges();
  });

  it('should display error state and retry button', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    studentService.getStudents.mockReturnValue(
      throwError(() => new Error('API failed'))
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Unable to load students');
  });

  it('should display student profile modal', () => {
    component.selectedStudent = mockStudent;

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Student Profile');

    expect(fixture.nativeElement.textContent)
      .toContain('Nabiha Aasmi');
  });

  it('should display not reviewed when reviewedAt is null', () => {
    component.selectedStudent = mockStudent;

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Not reviewed');
  });

  it('should display reviewed date when available', () => {
    component.selectedStudent = {
      ...mockStudent,
      reviewedAt: '2026-02-10T00:00:00'
    };

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('10 Feb 2026');
  });

  it('should display edit student modal', () => {
    component.isEditModalOpen = true;

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Edit Student');
  });

  it('should display enrollment history modal', () => {
    component.isHistoryModalOpen = true;
    component.selectedHistoryStudent = mockStudent;

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Enrollment History');
  });

  it('should display enrollment records and counts', () => {
    component.isHistoryModalOpen = true;
    component.selectedHistoryStudent = mockStudent;
    component.enrollmentHistory = [
      mockEnrollment,
      {
        ...mockEnrollment,
        enrollmentId: 2,
        status: 1,
        courseName: 'Python Programming'
      }
    ] as any;
    component.historyTotalRecords = 2;
    component.historyTotalPages = 1;

    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;

    expect(text).toContain('Java Programming');
    expect(text).toContain('Python Programming');
    expect(text).toContain('Active');
    expect(text).toContain('Cancelled');
  });

  it('should display empty enrollment history', () => {
    component.isHistoryModalOpen = true;
    component.selectedHistoryStudent = mockStudent;
    component.enrollmentHistory = [];

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('No enrollment records');
  });
});
