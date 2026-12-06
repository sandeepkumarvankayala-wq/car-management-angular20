import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RegisterComponent } from './register.component';

const sessionStorageKey = 'carflow-password-session-v1';

describe('RegisterComponent', () => {
  beforeEach(() => localStorage.removeItem(sessionStorageKey));
  afterEach(() => localStorage.removeItem(sessionStorageKey));

  it('renders registration fields for a local demo account', async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#register-name')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#register-email')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#register-password')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#register-confirm-password')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('#register-role option')).toHaveLength(3);
    expect(fixture.nativeElement.textContent).toContain('Already registered?');
  });
});
