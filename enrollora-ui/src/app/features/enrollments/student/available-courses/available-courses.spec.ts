
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AvailableCourses } from './available-courses';
import { CourseService } from '../../../admin/courses/course.service';
import { EnrollmentService } from '../../enrollment.service';

describe('AvailableCourses', () => {
  let component: AvailableCourses;
  let fixture: ComponentFixture<AvailableCourses>;

  let courseServiceMock: {
    getCourses: ReturnType<typeof vi.fn>;
    getCourseById: ReturnType<typeof vi.fn>;
  };

  let enrollmentServiceMock: {
    createEnrollment: ReturnType<typeof vi.fn>;
  };

  const createCourse = (overrides: any = {}) => ({
    courseId: 1,
    courseName: 'Angular Development',
    description: 'Learn Angular development',
    isActive: true,
    availableSeats: 10,
    ...overrides
  });

  const createCourseResponse = (items: any[] = [createCourse()]) => ({
    items,
    totalRecords: items.length,
    totalPages: 2
  });

  beforeEach(async () => {
    courseServiceMock = {
      getCourses: vi.fn().mockReturnValue(
        of(createCourseResponse())
      ),
      getCourseById: vi.fn().mockReturnValue(
        of(createCourse())
      )
    };

    enrollmentServiceMock = {
      createEnrollment: vi.fn().mockReturnValue(of({}))
    };

    await TestBed.configureTestingModule({
      imports: [AvailableCourses],
      providers: [
        {
          provide: CourseService,
          useValue: courseServiceMock
        },
        {
          provide: EnrollmentService,
          useValue: enrollmentServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AvailableCourses);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  // Component creation
  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  // Course loading
  it('should load courses during initialization', () => {
    expect(courseServiceMock.getCourses).toHaveBeenCalledWith(
      1,
      9,
      { isActive: true }
    );
  });

  it('should load only active courses with available seats', () => {
    const courses = [
      createCourse({ courseId: 1, isActive: true, availableSeats: 5 }),
      createCourse({ courseId: 2, isActive: false, availableSeats: 5 }),
      createCourse({ courseId: 3, isActive: true, availableSeats: 0 })
    ];

    courseServiceMock.getCourses.mockReturnValue(
      of(createCourseResponse(courses))
    );

    component.loadCourses();

    expect(component.courses()).toHaveLength(1);
    expect(component.courses()[0].courseId).toBe(1);
  });

  it('should update pagination information after loading courses', () => {
    courseServiceMock.getCourses.mockReturnValue(
      of({
        items: [createCourse()],
        totalRecords: 20,
        totalPages: 3
      })
    );

    component.loadCourses();

    expect(component.totalRecords()).toBe(20);
    expect(component.totalPages()).toBe(3);
    expect(component.isLoading()).toBe(false);
  });

  it('should handle course loading errors', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: 'Server unavailable'
      }))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Server unavailable');
    expect(component.isLoading()).toBe(false);
  });

  it('should use fallback message when course loading fails without a message', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: null
      }))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Unable to load courses.');
  });

  // Course details
  it('should load course details by course ID', () => {
    const course = createCourse({ courseId: 5 });

    courseServiceMock.getCourseById.mockReturnValue(of(course));

    component.viewCourse(5);

    expect(courseServiceMock.getCourseById).toHaveBeenCalledWith(5);
    expect(component.selectedCourse()).toEqual(course);
    expect(component.isDetailsLoading()).toBe(false);
  });

  it('should handle course details loading errors', () => {
    courseServiceMock.getCourseById.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: { message: 'Course not found' }
      }))
    );

    component.viewCourse(100);

    expect(component.detailsError()).toBe('Course not found');
    expect(component.isDetailsLoading()).toBe(false);
  });

  it('should close course details', () => {
    component.selectedCourse.set(createCourse());
    component.detailsError.set('Some error');
    component.isDetailsLoading.set(true);

    component.closeCourseDetails();

    expect(component.selectedCourse()).toBeNull();
    expect(component.detailsError()).toBe('');
    expect(component.isDetailsLoading()).toBe(false);
  });

  // Enrollment
  it('should enroll in a course successfully', () => {
    const course = createCourse();

    component.enroll(course);

    expect(enrollmentServiceMock.createEnrollment)
      .toHaveBeenCalledWith({ courseId: course.courseId });

    expect(component.successMessage())
      .toBe('You have successfully enrolled in Angular Development.');

    expect(component.processingCourseId()).toBeNull();
  });

  it('should handle enrollment errors', () => {
    enrollmentServiceMock.createEnrollment.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: { message: 'Already enrolled' }
      }))
    );

    component.enroll(createCourse());

    expect(component.enrollmentError()).toBe('Already enrolled');
    expect(component.processingCourseId()).toBeNull();
  });

  it('should not enroll when another enrollment is processing', () => {
    component.processingCourseId.set(10);

    component.enroll(createCourse());

    expect(enrollmentServiceMock.createEnrollment).not.toHaveBeenCalled();
  });

  it('should not enroll when no seats are available', () => {
    component.enroll(createCourse({ availableSeats: 0 }));

    expect(enrollmentServiceMock.createEnrollment).not.toHaveBeenCalled();
  });

  // Pagination
  it('should move to the previous page', () => {
    component.pageNumber.set(2);

    component.previousPage();

    expect(component.pageNumber()).toBe(1);
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      1,
      9,
      { isActive: true }
    );
  });

  it('should not move to the previous page when already on the first page', () => {
    component.pageNumber.set(1);

    const callsBefore = courseServiceMock.getCourses.mock.calls.length;

    component.previousPage();

    expect(component.pageNumber()).toBe(1);
    expect(courseServiceMock.getCourses).toHaveBeenCalledTimes(callsBefore);
  });

  it('should move to the next page', () => {
    component.pageNumber.set(1);
    component.totalPages.set(3);

    component.nextPage();

    expect(component.pageNumber()).toBe(2);
    expect(courseServiceMock.getCourses).toHaveBeenLastCalledWith(
      2,
      9,
      { isActive: true }
    );
  });

  it('should not move beyond the last page', () => {
    component.pageNumber.set(2);
    component.totalPages.set(2);

    const callsBefore = courseServiceMock.getCourses.mock.calls.length;

    component.nextPage();

    expect(component.pageNumber()).toBe(2);
    expect(courseServiceMock.getCourses).toHaveBeenCalledTimes(callsBefore);
  });

  // Error message handling
  it('should return detail from API error response', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: { detail: 'Detailed API error' }
      }))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Detailed API error');
  });

  it('should return title from API error response', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: { title: 'Invalid request' }
      }))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe('Invalid request');
  });

  it('should return validation errors from API response', () => {
    courseServiceMock.getCourses.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        error: {
          errors: {
            CourseName: ['Course name is required'],
            Description: ['Description is required']
          }
        }
      }))
    );

    component.loadCourses();

    expect(component.errorMessage()).toBe(
      'Course name is required Description is required'
    );
  });
});
