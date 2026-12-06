import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LoginComponent } from './login.component';

const sessionStorageKey = 'carflow-password-session-v1';

describe('LoginComponent', () => {
  beforeEach(() => localStorage.removeItem(sessionStorageKey));
  afterEach(() => localStorage.removeItem(sessionStorageKey));

  it('renders email and password fields for signing in', async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#login-email')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#login-password')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#login-password').getAttribute('autocomplete')).toBe('current-password');
    expect(fixture.nativeElement.textContent).toContain('Demo sign-in only');
  });
});
