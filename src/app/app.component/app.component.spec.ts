import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DemoSessionService } from '../services/demo-session.service';
import { SupportAssistantComponent } from '../components/support-assistant.component/support-assistant.component';
import { AppComponent } from './app.component';

const sessionStorageKey = 'carflow-password-session-v1';
const credentialsStorageKey = 'carflow-demo-credentials-v1';
const invitedUsersStorageKey = 'carflow-invited-users-v1';
const carStorageKey = 'carflow-records-v1';
const sequenceStorageKey = `${carStorageKey}-next-id`;

describe('AppComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(credentialsStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
    localStorage.removeItem(carStorageKey);
    localStorage.removeItem(sequenceStorageKey);
  });

  afterEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(credentialsStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
    localStorage.removeItem(carStorageKey);
    localStorage.removeItem(sequenceStorageKey);
  });

  it('creates the application shell', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const session = TestBed.inject(DemoSessionService);
    await session.register({
      name: 'App Test User',
      email: 'app-test@example.com',
      role: 'Car.Initiator',
      password: 'app-test-password'
    });

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('App Test User');

    const search = fixture.nativeElement.querySelector('.global-search input') as HTMLInputElement;
    search.value = 'CAR-2026-001';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.global-search-results').textContent).toContain('CAR-2026-001');

    search.value = 'App Test User';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.global-search-results').textContent).toContain('app-test@example.com');

    (fixture.nativeElement.querySelector('.help-assistant-launch') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#assistant-title').textContent).toContain('CARFlow Help Assistant');

    const assistant = fixture.debugElement.query(By.directive(SupportAssistantComponent))
      .componentInstance as SupportAssistantComponent;
    assistant.question = 'Who should I contact about account access?';
    assistant.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.assistant-messages').textContent).toContain('workspace administrator');
  });

  it('keeps the profile clip paused until its player controls are used', async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    await TestBed.inject(DemoSessionService).register({
      name: 'Profile Test User',
      email: 'profile-test@example.com',
      role: 'Car.Initiator',
      password: 'profile-test-password'
    });

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.top-profile') as HTMLButtonElement).click();
    fixture.detectChanges();
    const editButton = [...fixture.nativeElement.querySelectorAll('button')]
      .find((button: HTMLButtonElement) => (button.textContent ?? '').includes('Edit profile media')) as HTMLButtonElement;
    editButton.click();
    fixture.detectChanges();

    const imageInput = fixture.nativeElement.querySelector('input[accept="image/*"]') as HTMLInputElement;
    Object.defineProperty(imageInput, 'files', {
      configurable: true,
      value: [new File(['not an image'], 'notes.txt', { type: 'text/plain' })]
    });
    imageInput.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Choose a valid image file.');

    fixture.componentInstance.profileVideoUrl.set('blob:profile-clip');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.top-profile') as HTMLButtonElement).click();
    fixture.detectChanges();
    const video = fixture.nativeElement.querySelector('.profile-menu-video video') as HTMLVideoElement;
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.paused).toBe(true);

    let paused = false;
    video.pause = () => {
      paused = true;
    };
    (fixture.nativeElement.querySelector('.top-profile') as HTMLButtonElement).click();
    expect(paused).toBe(true);
  });
});
