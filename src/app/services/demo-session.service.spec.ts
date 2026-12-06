import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CarService } from './car.service';
import { DemoSessionService } from './demo-session.service';

const sessionStorageKey = 'carflow-password-session-v1';
const invitedUsersStorageKey = 'carflow-invited-users-v1';
const credentialsStorageKey = 'carflow-demo-credentials-v1';

describe('DemoSessionService', () => {
  let session: DemoSessionService;

  beforeEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
    localStorage.removeItem(credentialsStorageKey);
    TestBed.configureTestingModule({});
    session = TestBed.inject(DemoSessionService);
  });

  afterEach(() => {
    localStorage.removeItem(sessionStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
    localStorage.removeItem(credentialsStorageKey);
  });

  it('activates invited accounts with a password and verifies credentials on login', async () => {
    const cars = TestBed.inject(CarService);
    cars.inviteUser({ name: 'New Demo User', email: 'new.demo@example.com', role: 'Car.Owner' });

    expect(session.accounts().some(account => account.email === 'new.demo@example.com')).toBe(true);
    expect(await session.login('new.demo@example.com', 'wrong-pass')).toBe(false);
    expect(await session.register({
      name: 'New Demo User',
      email: 'new.demo@example.com',
      role: 'Car.Initiator',
      password: 'correct-pass'
    })).toBe('registered');
    expect(session.currentUser()?.name).toBe('New Demo User');
    expect(session.currentUser()?.role).toBe('Car.Owner');
    expect(localStorage.getItem(sessionStorageKey)).toBe('new demo user');

    session.logout();

    expect(session.currentUser()).toBeNull();
    expect(localStorage.getItem(sessionStorageKey)).toBeNull();
    expect(await session.login('NEW.DEMO@example.com', 'wrong-pass')).toBe(false);
    expect(await session.login('NEW.DEMO@example.com', 'correct-pass')).toBe(true);
  }, 20000);

  it('registers a local account and stores only a password hash', async () => {
    expect(await session.register({
      name: 'Registered User',
      email: 'registered@example.com',
      role: 'Car.Owner',
      password: 'strong-pass-123'
    })).toBe('registered');

    expect(session.currentUser()).toEqual(expect.objectContaining({
      name: 'Registered User',
      email: 'registered@example.com',
      role: 'Car.Owner'
    }));
    expect(localStorage.getItem(sessionStorageKey)).toBe('registered user');
    const savedCredentials = localStorage.getItem(credentialsStorageKey) ?? '';
    expect(savedCredentials).not.toContain('strong-pass-123');
    expect(JSON.parse(savedCredentials)[0]).toHaveProperty('passwordHash');
  });
});
