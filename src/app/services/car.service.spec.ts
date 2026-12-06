import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Severity } from '../models/car.model';
import { CarService } from './car.service';

const storageKey = 'carflow-records-v1';
const sequenceStorageKey = `${storageKey}-next-id`;
const invitedUsersStorageKey = 'carflow-invited-users-v1';

describe('CarService', () => {
  let service: CarService;

  beforeEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(sequenceStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
    TestBed.configureTestingModule({});
    service = TestBed.inject(CarService);
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(sequenceStorageKey);
    localStorage.removeItem(invitedUsersStorageKey);
  });

  it('persists new CARs and status changes and updates its live metrics', () => {
    const previousMonthlyCount = service.createdThisMonth();
    const previousClosedThisMonth = service.closedThisMonth();
    const record = service.create(createInput('Nina Owner', 'Omar Approver'));

    expect(service.createdThisMonth()).toBe(previousMonthlyCount + 1);
    expect(service.people().some(person => person.name === 'Nina Owner')).toBe(true);

    service.updateStatus(record.id, 'Closed');

    const savedRecords = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    expect(savedRecords.find((saved: { id: string }) => saved.id === record.id).status).toBe('Closed');
    expect(service.getById(record.id)?.status).toBe('Closed');
    expect(service.closedThisMonth()).toBe(previousClosedThisMonth + 1);
  });

  it('does not reuse a CAR id after deleting the highest-numbered record', () => {
    service.delete('CAR-2026-005');

    const record = service.create(createInput('Nina Owner', 'Omar Approver'));

    expect(record.id).toBe('CAR-2026-006');
  });

  it('adds invited users to the live member list and persists them', () => {
    const invitedUser = { name: 'Alex Morgan', email: 'Alex@company.com', role: 'Car.Approver' as const };

    expect(service.inviteUser(invitedUser)).toBe(true);

    expect(service.people()).toContainEqual(expect.objectContaining({
      name: 'Alex Morgan',
      email: 'alex@company.com',
      role: 'Car.Approver',
      openCars: 0,
      totalCars: 0
    }));
    expect(JSON.parse(localStorage.getItem(invitedUsersStorageKey) ?? '[]')).toContainEqual({
      name: 'Alex Morgan',
      email: 'alex@company.com',
      role: 'Car.Approver'
    });
  });

  it('rejects duplicate invitation emails regardless of letter case', () => {
    expect(service.inviteUser({ name: 'Alex Morgan', email: 'alex@company.com', role: 'Car.Owner' })).toBe(true);
    expect(service.inviteUser({ name: 'Alex M.', email: 'ALEX@company.com', role: 'Car.Approver' })).toBe(false);
    expect(service.people().filter(person => person.email === 'alex@company.com')).toHaveLength(1);
  });
});

function createInput(owner: string, approver: string) {
  return {
    title: 'Test corrective action',
    description: 'Test description',
    plant: 'Chennai Plant',
    line: 'Assembly Line A',
    severity: 'Medium' as Severity,
    owner,
    approver,
    dueDate: '2027-01-01'
  };
}
