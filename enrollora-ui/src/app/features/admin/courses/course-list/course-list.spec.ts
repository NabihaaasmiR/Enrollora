
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';

import { CourseListComponent } from './course-list';
import { CourseService } from '../course.service';
import { EnrollmentService } from '../../../enrollments/enrollment.service';
import { CourseResponse, SaveCourseRequest } from '../course.models';
import { EnrollmentResponse } from '../../../enrollments/enrollment.models';

describe('CourseListComponent', () => {
  let component: CourseListComponent;
  let fixture: ComponentFixture<CourseListComponent>;

  let courseService: {
    getCourses: ReturnType<typeof vi.fn>;
    createCourse: ReturnType<typeof vi.fn>;
    updateCourse: ReturnType<typeof vi.fn>;
    deactivateCourse: ReturnType<typeof vi.fn>;
  };

  let enrollmentService: {
    getEnrollmentsByCourse: ReturnType<typeof vi.fn>;
  };

  const mockCourse: CourseResponse = {
    courseId: 1,
    courseName: 'Angular Development',
    duration: '3 Months',
    fees: 15000,
    capacity: 30,
    enrolledCount: 10,
    availableSeats: 20,
    isActive: true,
  };

  const mockInactiveCourse: CourseResponse = {
    ...mockCourse,
    courseId: 2,
    courseName: 'Java Development',
    isActive: false,
  };

  const mockRequest: SaveCourseRequest = {
    courseName: 'React Development',
    duration: '4 Months',
    fees: 20000,
    capacity: 40,
    isActive: true,
  };

  const mockCourseResponse = {
    items: [mockCourse],
    pageNumber: 1,
    pageSize: 10,
    totalRecords: 25,
    totalPages: 3,
  };

  const mockEnrollment = {
    enrollmentId: 1,
    studentId: 101,
    studentName: 'Student One',
    studentEmail: 'student@example.com',
    enrolledAt: '2026-11-30T10:00:00',
    status: 1,
  } as unknown as EnrollmentResponse;

  const mockEnrollmentResponse = {
    items: [mockEnrollment],
    pageNumber: 1,
    pageSize: 8,
    totalRecords: 12,
    totalPages: 2,
  };

  const click = (selector: string): void => {
    const element = fixture.nativeElement.querySelector(
      selector
    ) as HTMLElement;

    if (!element) {
      throw new Error(`Element not found: ${selector}`);
    }

    element.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    courseService = {
      getCourses: vi.fn().mockReturnValue(of(mockCourseResponse)),
      createCourse: vi.fn().mockReturnValue(of(mockCourse)),
      updateCourse: vi.fn().mockReturnValue(of(mockCourse)),
      deactivateCourse: vi.fn().mockReturnValue(of({ message: 'Success' })),
    };

    enrollmentService = {
      getEnrollmentsByCourse: vi.fn().mockReturnValue(of(mockEnrollmentResponse)),
    };

    await TestBed.configureTestingModule({
      imports: [CourseListComponent],
      providers: [
        { provide: CourseService, useValue: courseService },
        { provide: EnrollmentService, useValue: enrollmentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CourseListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // --------------------------------------------------
  // Component initialization
  // --------------------------------------------------

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize default values', () => {
    expect(component.courses()).toEqual([mockCourse]);
    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(component.pageNumber()).toBe(1);
    expect(component.pageSize()).toBe(10);
    expect(component.totalRecords()).toBe(25);
    expect(component.totalPages()).toBe(3);
    expect(component.isModalOpen()).toBe(false);
    expect(component.isEnrollmentModalOpen()).toBe(false);
  });

  it('should load courses during initialization', () => {
    expect(courseService.getCourses).toHaveBeenCalledWith(
      1,
      10,
      component.filters
    );
  });

  // --------------------------------------------------
  // Course loading
  // --------------------------------------------------

  it('should load courses successfully', () => {
    component.loadCourses();

    expect(component.isLoading()).toBe(false);
    expect(component.courses()).toEqual([mockCourse]);
    expect(component.totalRecords()).toBe(25);
    expect(component.totalPages()).toBe(3);
  });

  it('should clear previous error before loading courses', () => {
    component.errorMessage.set('Previous error');

    component.loadCourses();

    expect(component.errorMessage()).toBe('');
  });

  it('should handle course loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    courseService.getCourses.mockReturnValue(
      throwError(() => new Error('Server error'))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Unable to load courses.');
    expect(component.isLoading()).toBe(false);
  });

  it('should display loading state', () => {
    component.isLoading.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Loading courses...'
    );
  });

  it('should display course error state', () => {
    component.errorMessage.set('Unable to load courses.');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Unable to load courses.'
    );
  });

  it('should retry loading courses from error state', () => {
    component.errorMessage.set('Unable to load courses.');
    fixture.detectChanges();

    const previousCalls = courseService.getCourses.mock.calls.length;

    click('.btn-retry');

    expect(courseService.getCourses).toHaveBeenCalledTimes(
      previousCalls + 1
    );
  });

  it('should display empty state when no courses exist', () => {
    component.courses.set([]);
    component.totalRecords.set(0);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No courses found'
    );
  });

  it('should clear filters from the empty state', () => {
    component.courses.set([]);
    component.filters.search = 'Unknown';
    fixture.detectChanges();

    const previousCalls = courseService.getCourses.mock.calls.length;

    click('.empty-state .btn-retry');

    expect(component.filters.search).toBe('');
    expect(courseService.getCourses).toHaveBeenCalledTimes(
      previousCalls + 1
    );
  });

  // --------------------------------------------------
  // Filters
  // --------------------------------------------------

  it('should apply filters and reset page number', () => {
    component.pageNumber.set(3);
    component.filters.search = 'Angular';

    component.applyFilters();

    expect(component.pageNumber()).toBe(1);
    expect(courseService.getCourses).toHaveBeenLastCalledWith(
      1,
      10,
      component.filters
    );
  });

  it('should reset filters to default values', () => {
    component.pageNumber.set(3);
    component.filters.search = 'Java';
    component.filters.isActive = false;
    component.filters.minFees = 1000;

    component.resetFilters();

    expect(component.pageNumber()).toBe(1);
    expect(component.filters.search).toBe('');
    expect(component.filters.isActive).toBeNull();
    expect(component.filters.availability).toBe('');
    expect(component.filters.minFees).toBeNull();
    expect(component.filters.maxFees).toBeNull();
    expect(component.filters.minCapacity).toBeNull();
    expect(component.filters.maxCapacity).toBeNull();
    expect(component.filters.sortBy).toBe('name');
    expect(component.filters.sortOrder).toBe('asc');
  });

  it('should update search filter through the template', async () => {
    const input = fixture.nativeElement.querySelector(
      '#courseSearch'
    ) as HTMLInputElement;

    input.value = 'Angular';
    input.dispatchEvent(new Event('input', { bubbles: true }));

    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.filters.search).toBe('Angular');
  });

  it('should apply filters through the template button', () => {
    component.pageNumber.set(2);
    fixture.detectChanges();

    click('.btn-apply-filter');

    expect(component.pageNumber()).toBe(1);
    expect(courseService.getCourses).toHaveBeenLastCalledWith(
      1,
      10,
      component.filters
    );
  });

  it('should reset filters through the template button', () => {
    component.filters.search = 'Java';
    component.pageNumber.set(2);
    fixture.detectChanges();

    click('.btn-reset-filter');

    expect(component.filters.search).toBe('');
    expect(component.pageNumber()).toBe(1);
  });

  it('should disable filter buttons while loading', () => {
    component.isLoading.set(true);
    fixture.detectChanges();

    const applyButton = fixture.nativeElement.querySelector(
      '.btn-apply-filter'
    ) as HTMLButtonElement;

    const resetButton = fixture.nativeElement.querySelector(
      '.btn-reset-filter'
    ) as HTMLButtonElement;

    expect(applyButton.disabled).toBe(true);
    expect(resetButton.disabled).toBe(true);
  });

  it('should update all filter controls through ngModel', async () => {
    const setInput = async (
      selector: string,
      value: string
    ): Promise<void> => {
      const element = fixture.nativeElement.querySelector(
        selector
      ) as HTMLInputElement;

      expect(element).toBeTruthy();

      element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));

      await fixture.whenStable();
      fixture.detectChanges();
    };

    const setSelect = async (
      selector: string,
      index: number
    ): Promise<void> => {
      const element = fixture.nativeElement.querySelector(
        selector
      ) as HTMLSelectElement;

      expect(element).toBeTruthy();

      element.selectedIndex = index;
      element.dispatchEvent(new Event('change', { bubbles: true }));

      await fixture.whenStable();
      fixture.detectChanges();
    };

    await setInput('#courseSearch', 'Angular');
    await setInput('#minFees', '1000');
    await setInput('#maxFees', '5000');
    await setInput('#minCapacity', '10');
    await setInput('#maxCapacity', '50');

    await setSelect('#courseStatus', 2);
    await setSelect('#availability', 1);
    await setSelect('#sortBy', 1);
    await setSelect('#sortOrder', 1);

    expect(component.filters.search).toBe('Angular');
    expect(component.filters.minFees).toBe(1000);
    expect(component.filters.maxFees).toBe(5000);
    expect(component.filters.minCapacity).toBe(10);
    expect(component.filters.maxCapacity).toBe(50);
    expect(component.filters.isActive).toBe(false);
    expect(component.filters.availability).toBe('available');
    expect(component.filters.sortBy).toBe('fees');
    expect(component.filters.sortOrder).toBe('desc');
  });

  // --------------------------------------------------
  // Add and edit modal
  // --------------------------------------------------

  it('should open add modal with an empty form', () => {
    component.formError.set('Previous error');
    component.editingCourseId.set(10);

    component.openAddModal();

    expect(component.isModalOpen()).toBe(true);
    expect(component.editingCourseId()).toBeNull();
    expect(component.formError()).toBe('');
    expect(component.formModel).toEqual({
      courseName: '',
      duration: '',
      fees: 0,
      capacity: 30,
      isActive: true,
    });
  });

  it('should open add modal through the template button', () => {
    click('.btn-add');

    expect(component.isModalOpen()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain(
      'Add New Course'
    );
  });

  it('should open edit modal with selected course details', () => {
    component.openEditModal(mockCourse);

    expect(component.isModalOpen()).toBe(true);
    expect(component.editingCourseId()).toBe(1);
    expect(component.formModel.courseName).toBe(mockCourse.courseName);
    expect(component.formModel.duration).toBe(mockCourse.duration);
    expect(component.formModel.fees).toBe(mockCourse.fees);
    expect(component.formModel.capacity).toBe(mockCourse.capacity);
    expect(component.formModel.isActive).toBe(mockCourse.isActive);
  });

  it('should open edit modal from the course table', () => {
    click('.btn-secondary');

    expect(component.isModalOpen()).toBe(true);
    expect(component.editingCourseId()).toBe(1);
  });

  it('should clear previous form errors when opening edit modal', () => {
    component.formError.set('Previous error');

    component.openEditModal(mockCourse);

    expect(component.formError()).toBe('');
  });

  it('should close modal and reset editing state', () => {
    component.isModalOpen.set(true);
    component.editingCourseId.set(1);
    component.formError.set('Some error');

    component.closeModal();

    expect(component.isModalOpen()).toBe(false);
    expect(component.editingCourseId()).toBeNull();
    expect(component.formError()).toBe('');
  });

  it('should not close modal while saving', () => {
    component.isModalOpen.set(true);
    component.isSaving.set(true);

    component.closeModal();

    expect(component.isModalOpen()).toBe(true);
  });

  it('should close modal using cancel button', () => {
    component.openAddModal();
    fixture.detectChanges();

    click('.modal-actions .btn-secondary');

    expect(component.isModalOpen()).toBe(false);
  });

  it('should close modal using close button', () => {
    component.openAddModal();
    fixture.detectChanges();

    click('.btn-close');

    expect(component.isModalOpen()).toBe(false);
  });

  it('should not close modal when clicking inside modal card', () => {
    component.openAddModal();
    fixture.detectChanges();

    click('.modal-card');

    expect(component.isModalOpen()).toBe(true);
  });

  it('should close modal when clicking backdrop', () => {
    component.openAddModal();
    fixture.detectChanges();

    click('.modal-backdrop');

    expect(component.isModalOpen()).toBe(false);
  });

  it('should update all course form controls through ngModel', async () => {
    component.openAddModal();
    fixture.detectChanges();

    await fixture.whenStable();

    const setInput = async (
      selector: string,
      value: string
    ): Promise<void> => {
      const element = fixture.nativeElement.querySelector(
        selector
      ) as HTMLInputElement;

      expect(element).toBeTruthy();

      element.value = value;
      element.dispatchEvent(new Event('input', { bubbles: true }));

      await fixture.whenStable();
      fixture.detectChanges();
    };

    await setInput('#courseName', 'Full Stack Development');
    await setInput('#duration', '6 Months');
    await setInput('#capacity', '60');
    await setInput('#fees', '25000');

    const checkbox = fixture.nativeElement.querySelector(
      'input[name="isActive"]'
    ) as HTMLInputElement;

    expect(checkbox).toBeTruthy();

    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));

    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.formModel.courseName).toBe('Full Stack Development');
    expect(component.formModel.duration).toBe('6 Months');
    expect(component.formModel.capacity).toBe(60);
    expect(component.formModel.fees).toBe(25000);
    expect(component.formModel.isActive).toBe(false);
  });

  it('should display form error inside the course modal', () => {
    component.openAddModal();
    component.formError.set('Course name is required.');
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('.form-error');

    expect(error).toBeTruthy();
    expect(error.textContent).toContain(
      'Course name is required.'
    );
  });

  it('should display saving state and disable modal buttons', () => {
    component.openAddModal();
    component.isSaving.set(true);
    fixture.detectChanges();

    const closeButton = fixture.nativeElement.querySelector(
      '.btn-close'
    ) as HTMLButtonElement;

    const cancelButton = fixture.nativeElement.querySelector(
      '.modal-actions .btn-secondary'
    ) as HTMLButtonElement;

    const saveButton = fixture.nativeElement.querySelector(
      '.modal-actions .btn-add'
    ) as HTMLButtonElement;

    expect(saveButton.textContent).toContain('Saving...');
    expect(closeButton.disabled).toBe(true);
    expect(cancelButton.disabled).toBe(true);
    expect(saveButton.disabled).toBe(true);
  });

  // --------------------------------------------------
  // Form validation
  // --------------------------------------------------

  it('should reject an empty course name', () => {
    component.formModel = { ...mockRequest, courseName: '   ' };

    component.submitCourse();

    expect(component.formError()).toBe(
      'Course name is required (max 150 characters).'
    );
    expect(courseService.createCourse).not.toHaveBeenCalled();
  });

  it('should reject a course name longer than 150 characters', () => {
    component.formModel = {
      ...mockRequest,
      courseName: 'A'.repeat(151),
    };

    component.submitCourse();

    expect(component.formError()).toBe(
      'Course name is required (max 150 characters).'
    );
  });

  it('should reject an empty duration', () => {
    component.formModel = { ...mockRequest, duration: '  ' };

    component.submitCourse();

    expect(component.formError()).toBe(
      'Duration is required (max 80 characters).'
    );
  });

  it('should reject duration longer than 80 characters', () => {
    component.formModel = {
      ...mockRequest,
      duration: 'A'.repeat(81),
    };

    component.submitCourse();

    expect(component.formError()).toBe(
      'Duration is required (max 80 characters).'
    );
  });

  it('should reject invalid fees', () => {
    const invalidFees = [NaN, -1, 1000000000];

    for (const fees of invalidFees) {
      component.formModel = { ...mockRequest, fees };
      component.submitCourse();

      expect(component.formError()).toBe(
        'Fees must be between 0 and 999,999,999.'
      );
    }

    expect(courseService.createCourse).not.toHaveBeenCalled();
  });

  it('should reject invalid capacity', () => {
    const invalidCapacities = [0, -1, 1.5, 100001];

    for (const capacity of invalidCapacities) {
      component.formModel = { ...mockRequest, capacity };
      component.submitCourse();

      expect(component.formError()).toBe(
        'Capacity must be a whole number from 1 to 100,000.'
      );
    }

    expect(courseService.createCourse).not.toHaveBeenCalled();
  });

  it('should accept zero fees', () => {
    component.formModel = { ...mockRequest, fees: 0 };

    component.submitCourse();

    expect(courseService.createCourse).toHaveBeenCalled();
  });

  // --------------------------------------------------
  // Create course
  // --------------------------------------------------

  it('should create a course successfully', () => {
    component.pageNumber.set(3);
    component.formModel = { ...mockRequest };

    component.submitCourse();

    expect(courseService.createCourse).toHaveBeenCalledWith(mockRequest);
    expect(component.isSaving()).toBe(false);
    expect(component.isModalOpen()).toBe(false);
    expect(component.editingCourseId()).toBeNull();
    expect(component.pageNumber()).toBe(1);
  });

  it('should trim course name and duration before creating', () => {
    component.formModel = {
      ...mockRequest,
      courseName: '  React Development  ',
      duration: '  4 Months  ',
    };

    component.submitCourse();

    expect(courseService.createCourse).toHaveBeenCalledWith({
      ...mockRequest,
      courseName: 'React Development',
      duration: '4 Months',
    });
  });

  it('should handle create error using detail', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.formModel = { ...mockRequest };

    courseService.createCourse.mockReturnValue(
      throwError(() => ({ error: { detail: 'Duplicate course' } }))
    );

    component.submitCourse();

    expect(component.formError()).toBe('Duplicate course');
    expect(component.isSaving()).toBe(false);
  });

  it('should handle create error using title', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.formModel = { ...mockRequest };

    courseService.createCourse.mockReturnValue(
      throwError(() => ({ error: { title: 'Invalid request' } }))
    );

    component.submitCourse();

    expect(component.formError()).toBe('Invalid request');
  });

  it('should use fallback message for create errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.formModel = { ...mockRequest };

    courseService.createCourse.mockReturnValue(
      throwError(() => ({ error: {} }))
    );

    component.submitCourse();

    expect(component.formError()).toBe('Unable to save course.');
    expect(component.isSaving()).toBe(false);
  });

  it('should submit the course form through ngSubmit', () => {
    component.openAddModal();
    component.formModel = { ...mockRequest };
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector(
      '.course-form'
    ) as HTMLFormElement;

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(courseService.createCourse).toHaveBeenCalledWith(mockRequest);
  });

  // --------------------------------------------------
  // Update course
  // --------------------------------------------------

  it('should update an existing course successfully', () => {
    component.editingCourseId.set(1);
    component.formModel = { ...mockRequest };

    component.submitCourse();

    expect(courseService.updateCourse).toHaveBeenCalledWith(1, mockRequest);
    expect(courseService.createCourse).not.toHaveBeenCalled();
    expect(component.isSaving()).toBe(false);
    expect(component.isModalOpen()).toBe(false);
    expect(component.editingCourseId()).toBeNull();
  });

  it('should handle update errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.editingCourseId.set(1);
    component.formModel = { ...mockRequest };

    courseService.updateCourse.mockReturnValue(
      throwError(() => ({ error: { detail: 'Update failed' } }))
    );

    component.submitCourse();

    expect(component.formError()).toBe('Update failed');
    expect(component.isSaving()).toBe(false);
  });

  // --------------------------------------------------
  // Deactivate course
  // --------------------------------------------------

  it('should deactivate an active course successfully', () => {
    component.deactivateCourse(mockCourse);

    expect(courseService.deactivateCourse).toHaveBeenCalledWith(1);
    expect(component.deactivatingCourseId()).toBeNull();
  });

  it('should not deactivate an inactive course', () => {
    component.deactivateCourse(mockInactiveCourse);

    expect(courseService.deactivateCourse).not.toHaveBeenCalled();
  });

  it('should not deactivate another course while deactivation is in progress', () => {
    component.deactivatingCourseId.set(99);

    component.deactivateCourse(mockCourse);

    expect(courseService.deactivateCourse).not.toHaveBeenCalled();
  });

  it('should handle deactivation errors using detail', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    courseService.deactivateCourse.mockReturnValue(
      throwError(() => ({ error: { detail: 'Cannot deactivate course' } }))
    );

    component.deactivateCourse(mockCourse);

    expect(component.errorMessage()).toBe('Cannot deactivate course');
    expect(component.deactivatingCourseId()).toBeNull();
  });

  it('should handle deactivation errors using title', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    courseService.deactivateCourse.mockReturnValue(
      throwError(() => ({ error: { title: 'Request failed' } }))
    );

    component.deactivateCourse(mockCourse);

    expect(component.errorMessage()).toBe('Request failed');
  });

  it('should use fallback message for deactivation errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    courseService.deactivateCourse.mockReturnValue(
      throwError(() => ({ error: {} }))
    );

    component.deactivateCourse(mockCourse);

    expect(component.errorMessage()).toBe('Unable to deactivate course.');
  });

  it('should deactivate course through the table action', () => {
    click('.btn-deactivate');

    expect(courseService.deactivateCourse).toHaveBeenCalledWith(1);
  });

  it('should display inactive course status', () => {
    component.courses.set([mockInactiveCourse]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Inactive');
  });

  it('should display active course status', () => {
    expect(fixture.nativeElement.textContent).toContain('Active');
  });

  it('should display course summary values', () => {
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Total Courses');
    expect(content).toContain('Courses on This Page');
    expect(content).toContain('Available Seats');
    expect(content).toContain('Active Courses');
    expect(content).toContain('25');
    expect(content).toContain('Angular Development');
  });

  it('should display low-seat styling when available seats are low', () => {
    component.courses.set([
      { ...mockCourse, availableSeats: 3 },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.seats-badge');

    expect(badge.classList.contains('low-seats')).toBe(true);
  });

  it('should display no-seat styling when course is full', () => {
    component.courses.set([
      { ...mockCourse, availableSeats: 0 },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.seats-badge');

    expect(badge.classList.contains('no-seats')).toBe(true);
  });

  it('should display deactivating state while request is pending', () => {
    const pendingRequest = new Subject<{ message: string }>();

    courseService.deactivateCourse.mockReturnValue(pendingRequest);

    component.deactivateCourse(mockCourse);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.btn-deactivate'
    ) as HTMLButtonElement;

    expect(component.deactivatingCourseId()).toBe(1);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain('Deactivating...');

    pendingRequest.next({ message: 'Success' });
    pendingRequest.complete();
    fixture.detectChanges();

    expect(component.deactivatingCourseId()).toBeNull();
  });

  it('should display inactive styling for inactive courses', () => {
    component.courses.set([mockInactiveCourse]);
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector(
      '.status-badge'
    ) as HTMLElement;

    const deactivateButton = fixture.nativeElement.querySelector(
      '.btn-deactivate'
    ) as HTMLButtonElement;

    expect(status.classList.contains('inactive')).toBe(true);
    expect(status.classList.contains('active')).toBe(false);
    expect(deactivateButton.disabled).toBe(true);
  });

  it('should display active styling for active courses', () => {
    component.courses.set([mockCourse]);
    fixture.detectChanges();

    const status = fixture.nativeElement.querySelector(
      '.status-badge'
    ) as HTMLElement;

    expect(status.classList.contains('active')).toBe(true);
    expect(status.classList.contains('inactive')).toBe(false);
  });

  it('should show zero progress width when course capacity is zero', () => {
    component.courses.set([
      {
        ...mockCourse,
        capacity: 0,
        enrolledCount: 0,
      },
    ]);

    fixture.detectChanges();

    const progress = fixture.nativeElement.querySelector(
      '.progress-fill'
    ) as HTMLElement;

    expect(progress.style.width).toBe('0%');
  });

  // --------------------------------------------------
  // Course pagination
  // --------------------------------------------------

  it('should move to the next course page', () => {
    component.pageNumber.set(1);
    component.totalPages.set(3);

    component.nextPage();

    expect(component.pageNumber()).toBe(2);
    expect(courseService.getCourses).toHaveBeenLastCalledWith(
      2,
      10,
      component.filters
    );
  });

  it('should not move beyond the last course page', () => {
    component.pageNumber.set(3);
    component.totalPages.set(3);

    const previousCalls = courseService.getCourses.mock.calls.length;

    component.nextPage();

    expect(component.pageNumber()).toBe(3);
    expect(courseService.getCourses).toHaveBeenCalledTimes(previousCalls);
  });

  it('should move to the previous course page', () => {
    component.pageNumber.set(2);

    component.previousPage();

    expect(component.pageNumber()).toBe(1);
  });

  it('should not move before the first course page', () => {
    component.pageNumber.set(1);

    const previousCalls = courseService.getCourses.mock.calls.length;

    component.previousPage();

    expect(component.pageNumber()).toBe(1);
    expect(courseService.getCourses).toHaveBeenCalledTimes(previousCalls);
  });

  it('should navigate course pages using template buttons', () => {
    component.pageNumber.set(1);
    component.totalPages.set(3);
    fixture.detectChanges();

    click('.pagination-actions .page-btn:last-child');

    expect(component.pageNumber()).toBe(2);
  });

  it('should disable previous button on first page', () => {
    component.pageNumber.set(1);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.pagination-actions .page-btn:first-child'
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
  });

  it('should disable next button on last page', () => {
    component.pageNumber.set(3);
    component.totalPages.set(3);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector(
      '.pagination-actions .page-btn:last-child'
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
  });

  it('should hide course pagination while loading', () => {
    component.isLoading.set(true);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.pagination')
    ).toBeNull();
  });

  it('should hide course pagination when an error exists', () => {
    component.errorMessage.set('Unable to load courses.');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.pagination')
    ).toBeNull();
  });

  it('should hide course pagination when there are no records', () => {
    component.totalRecords.set(0);
    component.courses.set([]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.pagination')
    ).toBeNull();
  });

  it('should show course pagination when records are available', () => {
    component.isLoading.set(false);
    component.errorMessage.set('');
    component.totalRecords.set(25);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.pagination')
    ).toBeTruthy();
  });

  // --------------------------------------------------
  // Course-wise enrollment modal
  // --------------------------------------------------

  it('should open course enrollment modal', () => {
    component.openCourseEnrollments(mockCourse);

    expect(component.selectedCourse()).toEqual(mockCourse);
    expect(component.isEnrollmentModalOpen()).toBe(true);
    expect(component.enrollmentPage()).toBe(1);

    expect(enrollmentService.getEnrollmentsByCourse).toHaveBeenCalledWith(
      1,
      1,
      8
    );
  });

  it('should open enrollment modal through table action', () => {
    click('.btn-view-enrollments');

    expect(component.isEnrollmentModalOpen()).toBe(true);
    expect(component.selectedCourse()).toEqual(mockCourse);
  });

  it('should load course enrollments successfully', () => {
    component.selectedCourse.set(mockCourse);

    component.loadCourseEnrollments();

    expect(component.courseEnrollments()).toEqual([mockEnrollment]);
    expect(component.enrollmentTotalRecords()).toBe(12);
    expect(component.enrollmentTotalPages()).toBe(2);
    expect(component.isLoadingEnrollments()).toBe(false);
  });

  it('should not load enrollments when no course is selected', () => {
    component.selectedCourse.set(null);

    component.loadCourseEnrollments();

    expect(enrollmentService.getEnrollmentsByCourse).not.toHaveBeenCalled();
  });

  it('should handle enrollment loading errors using detail', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.selectedCourse.set(mockCourse);

    enrollmentService.getEnrollmentsByCourse.mockReturnValue(
      throwError(() => ({
        error: { detail: 'Enrollment loading failed' },
      }))
    );

    component.loadCourseEnrollments();

    expect(component.enrollmentError()).toBe('Enrollment loading failed');
    expect(component.isLoadingEnrollments()).toBe(false);
  });

  it('should handle enrollment loading errors using title', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.selectedCourse.set(mockCourse);

    enrollmentService.getEnrollmentsByCourse.mockReturnValue(
      throwError(() => ({
        error: { title: 'Request failed' },
      }))
    );

    component.loadCourseEnrollments();

    expect(component.enrollmentError()).toBe('Request failed');
  });

  it('should use fallback message for enrollment loading errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    component.selectedCourse.set(mockCourse);

    enrollmentService.getEnrollmentsByCourse.mockReturnValue(
      throwError(() => ({ error: {} }))
    );

    component.loadCourseEnrollments();

    expect(component.enrollmentError()).toBe(
      'Unable to load enrollments for this course.'
    );
  });

  it('should display enrollment loading state', () => {
    component.openCourseEnrollments(mockCourse);
    component.isLoadingEnrollments.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Loading enrolled students...'
    );
  });

  it('should display enrollment error state', () => {
    component.openCourseEnrollments(mockCourse);
    component.enrollmentError.set('Unable to load enrollments.');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Unable to load enrollments.'
    );
  });

  it('should retry enrollment loading from error state', () => {
    component.openCourseEnrollments(mockCourse);
    component.enrollmentError.set('Previous error');
    fixture.detectChanges();

    const previousCalls =
      enrollmentService.getEnrollmentsByCourse.mock.calls.length;

    click('.enrollment-modal .btn-retry');

    expect(enrollmentService.getEnrollmentsByCourse).toHaveBeenCalledTimes(
      previousCalls + 1
    );
  });

  it('should display empty enrollment state', () => {
    component.openCourseEnrollments(mockCourse);
    component.courseEnrollments.set([]);
    component.isLoadingEnrollments.set(false);
    component.enrollmentError.set('');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No enrollments yet'
    );
  });

  it('should display enrolled student information', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Student One');
    expect(content).toContain('student@example.com');
    expect(content).toContain('Enrolled Students');
  });

  it('should display enrollment summary', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent;

    expect(content).toContain('Total Enrolled');
    expect(content).toContain('Course Capacity');
    expect(content).toContain('Available Seats');
    expect(content).toContain('Course Fees');
  });

  // --------------------------------------------------
  // Enrollment pagination
  // --------------------------------------------------

  it('should move to the next enrollment page', () => {
    component.selectedCourse.set(mockCourse);
    component.enrollmentPage.set(1);
    component.enrollmentTotalPages.set(2);

    component.nextEnrollmentPage();

    expect(component.enrollmentPage()).toBe(2);
    expect(enrollmentService.getEnrollmentsByCourse).toHaveBeenLastCalledWith(
      1,
      2,
      8
    );
  });

  it('should not move beyond the last enrollment page', () => {
    component.enrollmentPage.set(2);
    component.enrollmentTotalPages.set(2);

    const previousCalls =
      enrollmentService.getEnrollmentsByCourse.mock.calls.length;

    component.nextEnrollmentPage();

    expect(component.enrollmentPage()).toBe(2);
    expect(enrollmentService.getEnrollmentsByCourse).toHaveBeenCalledTimes(
      previousCalls
    );
  });

  it('should move to the previous enrollment page', () => {
    component.selectedCourse.set(mockCourse);
    component.enrollmentPage.set(2);

    component.previousEnrollmentPage();

    expect(component.enrollmentPage()).toBe(1);
  });

  it('should not move before the first enrollment page', () => {
    component.enrollmentPage.set(1);

    const previousCalls =
      enrollmentService.getEnrollmentsByCourse.mock.calls.length;

    component.previousEnrollmentPage();

    expect(component.enrollmentPage()).toBe(1);
    expect(enrollmentService.getEnrollmentsByCourse).toHaveBeenCalledTimes(
      previousCalls
    );
  });

  it('should display enrollment pagination when multiple pages exist', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.enrollment-pagination')
    ).toBeTruthy();
  });

  it('should hide enrollment pagination when only one page exists', () => {
    enrollmentService.getEnrollmentsByCourse.mockReturnValue(
      of({
        ...mockEnrollmentResponse,
        totalPages: 1,
        totalRecords: 1,
      })
    );

    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.enrollment-pagination')
    ).toBeNull();
  });

  it('should navigate enrollment pages through template buttons', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    click('.enrollment-pagination button:last-child');

    expect(component.enrollmentPage()).toBe(2);
  });

  it('should disable previous enrollment page button on first page', () => {
    component.openCourseEnrollments(mockCourse);
    component.enrollmentPage.set(1);
    component.enrollmentTotalPages.set(2);
    fixture.detectChanges();

    const previousButton = fixture.nativeElement.querySelector(
      '.enrollment-pagination button:first-child'
    ) as HTMLButtonElement;

    expect(previousButton.disabled).toBe(true);
  });

  it('should disable next enrollment page button on last page', () => {
    component.openCourseEnrollments(mockCourse);
    component.enrollmentPage.set(2);
    component.enrollmentTotalPages.set(2);
    fixture.detectChanges();

    const nextButton = fixture.nativeElement.querySelector(
      '.enrollment-pagination button:last-child'
    ) as HTMLButtonElement;

    expect(nextButton.disabled).toBe(true);
  });

  it('should close enrollment modal and reset enrollment state', () => {
    component.isEnrollmentModalOpen.set(true);
    component.selectedCourse.set(mockCourse);
    component.courseEnrollments.set([mockEnrollment]);
    component.enrollmentError.set('Some error');
    component.enrollmentPage.set(2);

    component.closeEnrollmentModal();

    expect(component.isEnrollmentModalOpen()).toBe(false);
    expect(component.selectedCourse()).toBeNull();
    expect(component.courseEnrollments()).toEqual([]);
    expect(component.enrollmentError()).toBe('');
    expect(component.enrollmentPage()).toBe(1);
  });

  it('should close enrollment modal through close button', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    click('.enrollment-close');

    expect(component.isEnrollmentModalOpen()).toBe(false);
  });

  it('should close enrollment modal through footer button', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    click('.enrollment-modal-footer button');

    expect(component.isEnrollmentModalOpen()).toBe(false);
  });

  it('should close enrollment modal when backdrop is clicked', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    const backdrops = fixture.nativeElement.querySelectorAll(
      '.modal-backdrop'
    );

    (backdrops[backdrops.length - 1] as HTMLElement).click();
    fixture.detectChanges();

    expect(component.isEnrollmentModalOpen()).toBe(false);
  });

  it('should not close enrollment modal when clicking inside its content', () => {
    component.openCourseEnrollments(mockCourse);
    fixture.detectChanges();

    click('.enrollment-modal');

    expect(component.isEnrollmentModalOpen()).toBe(true);
  });

  // --------------------------------------------------
  // Enrollment status
  // --------------------------------------------------

  it('should return enrollment status as a string', () => {
    expect(component.getEnrollmentStatus(1)).toBe('1');
    expect(component.getEnrollmentStatus(0)).toBe('0');
  });
});
