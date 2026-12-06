import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DemoSessionService } from '../../services/demo-session.service';
import { DashboardComponent } from './dashboard.component';

const sessionStorageKey = 'carflow-password-session-v1';
const credentialsStorageKey = 'carflow-demo-credentials-v1';
const invitedUsersStorageKey = 'carflow-invited-users-v1';

describe('DashboardComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(credentialsStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
  });

  afterEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(credentialsStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
  });

  it('renders the dashboard heading', async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const session = TestBed.inject(DemoSessionService);
    await session.register({
      name: 'Dashboard Test User',
      email: 'dashboard-test@example.com',
      role: 'Car.Initiator',
      password: 'dashboard-test-password'
    });

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Good morning, Dashboard');
    expect(fixture.nativeElement.textContent).toContain('CAR status overview');
  });
});
