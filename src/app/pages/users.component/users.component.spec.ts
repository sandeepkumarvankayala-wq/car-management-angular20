import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { UsersComponent } from './users.component';

describe('UsersComponent', () => {
  it('renders the users and roles heading', async () => {
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Users & roles');
  });

  it('opens the invite form when the invite button is selected', async () => {
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.page-heading button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Add user');
    expect(fixture.nativeElement.textContent).toContain('Create CAR');

    fixture.componentInstance.inviteForm.role = 'Car.Approver';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Reassign the CAR Owner');
  });
});
