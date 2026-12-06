import { Injectable, computed, inject, signal } from '@angular/core';
import { CarService, TeamRole } from './car.service';

const SESSION_STORAGE_KEY = 'carflow-password-session-v1';
const LEGACY_SESSION_STORAGE_KEY = 'carflow-demo-session-v1';
const CREDENTIALS_STORAGE_KEY = 'carflow-demo-credentials-v1';
const PBKDF2_ITERATIONS = 310_000;
const PASSWORD_LENGTH_MINIMUM = 8;

interface StoredCredential {
  email: string;
  accountId: string;
  salt: string;
  passwordHash: string;
  iterations: number;
}

export type RegistrationResult = 'registered' | 'already-registered' | 'account-name-mismatch' | 'invalid-password';

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
}

@Injectable({ providedIn: 'root' })
export class DemoSessionService {
  private readonly carService = inject(CarService);
  private readonly activeAccountId = signal(localStorage.getItem(SESSION_STORAGE_KEY) ?? '');

  readonly accounts = computed<DemoAccount[]>(() => {
    const accounts = this.carService.people().map(person => ({
      id: person.name.trim().toLocaleLowerCase(),
      name: person.name,
      email: person.email || `${person.name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '')}@carflow.demo`,
      role: person.role,
      initials: person.initials
    }));

    return accounts.length ? accounts : [{
      id: 'sandeep vankayala',
      name: 'Sandeep Vankayala',
      email: 'sandeep@carflow.demo',
      role: 'Car.Initiator',
      initials: 'SV'
    }];
  });

  readonly currentUser = computed(() =>
    this.accounts().find(account => account.id === this.activeAccountId()) ?? null
  );

  async login(email: string, password: string): Promise<boolean> {
    const normalizedEmail = email.trim().toLocaleLowerCase();
    const credential = this.loadCredentials().find(user => user.email === normalizedEmail);
    const account = this.accounts().find(user => user.email.toLocaleLowerCase() === normalizedEmail);
    if (!credential || !account || credential.accountId !== account.id) return false;

    const passwordHash = await this.derivePasswordHash(password, credential.salt);
    if (!this.passwordHashesMatch(passwordHash, credential.passwordHash)) return false;

    localStorage.setItem(SESSION_STORAGE_KEY, account.id);
    this.activeAccountId.set(account.id);
    return true;
  }

  async register(input: { name: string; email: string; role: TeamRole; password: string }): Promise<RegistrationResult> {
    if (input.password.length < PASSWORD_LENGTH_MINIMUM) return 'invalid-password';
    const email = input.email.trim().toLocaleLowerCase();
    const name = input.name.trim();
    const credentials = this.loadCredentials();
    if (credentials.some(user => user.email === email)) return 'already-registered';

    let account = this.accounts().find(user => user.email.toLocaleLowerCase() === email);
    if (account && account.name.toLocaleLowerCase() !== name.toLocaleLowerCase()) return 'account-name-mismatch';

    const saltBytes = new Uint8Array(16);
    if (!globalThis.crypto?.subtle || !globalThis.crypto.getRandomValues) {
      throw new Error('Password protection is unavailable in this browser. Use a secure browser context and retry.');
    }
    globalThis.crypto.getRandomValues(saltBytes);
    const salt = this.bytesToHex(saltBytes);
    const passwordHash = await this.derivePasswordHash(input.password, salt);

    if (!account) {
      if (!this.carService.inviteUser({ name, email, role: input.role })) return 'already-registered';
      account = this.accounts().find(user => user.email.toLocaleLowerCase() === email);
    }
    if (!account) throw new Error('The registered demo account could not be loaded.');

    const storedCredentials = [...credentials, {
      email,
      accountId: account.id,
      salt,
      passwordHash,
      iterations: PBKDF2_ITERATIONS
    }];
    localStorage.setItem(CREDENTIALS_STORAGE_KEY, JSON.stringify(storedCredentials));
    localStorage.setItem(SESSION_STORAGE_KEY, account.id);
    this.activeAccountId.set(account.id);
    return 'registered';
  }

  logout() {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    this.activeAccountId.set('');
  }

  private loadCredentials(): StoredCredential[] {
    const saved = localStorage.getItem(CREDENTIALS_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Stored demo credentials are invalid.');
    return parsed.filter((value): value is StoredCredential => {
      if (typeof value !== 'object' || value === null) return false;
      const credential = value as Record<string, unknown>;
      return typeof credential['email'] === 'string'
        && typeof credential['accountId'] === 'string'
        && typeof credential['salt'] === 'string'
        && /^[a-f0-9]{32}$/i.test(credential['salt'])
        && typeof credential['passwordHash'] === 'string'
        && /^[a-f0-9]{64}$/i.test(credential['passwordHash'])
        && credential['iterations'] === PBKDF2_ITERATIONS;
    });
  }

  private async derivePasswordHash(password: string, salt: string): Promise<string> {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) throw new Error('Password protection is unavailable in this browser.');

    const keyMaterial = await subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await subtle.deriveBits({
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: this.hexToBytes(salt),
      iterations: PBKDF2_ITERATIONS
    }, keyMaterial, 256);
    return this.bytesToHex(new Uint8Array(derivedBits));
  }

  private passwordHashesMatch(actual: string, expected: string): boolean {
    if (actual.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < actual.length; index++) {
      difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
    }
    return difference === 0;
  }

  private bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  private hexToBytes(hex: string): Uint8Array {
    return new Uint8Array(hex.match(/.{2}/g)?.map(byte => parseInt(byte, 16)) ?? []);
  }
}
