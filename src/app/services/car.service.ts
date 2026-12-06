import { Injectable, computed, signal } from '@angular/core';
import seedCars from '../data/cars.data.json';
import { CarRecord, CarStatus, Severity } from '../models/car.model';

const STORAGE_KEY = 'carflow-records-v1';
const SEQUENCE_STORAGE_KEY = `${STORAGE_KEY}-next-id`;
const INVITED_USERS_STORAGE_KEY = 'carflow-invited-users-v1';
const workflow: CarStatus[] = ['Draft','Submitted','Assigned','Containment','Root Cause','Corrective Action','Verification','Closed'];
export type TeamRole = 'Car.Initiator' | 'Car.Owner' | 'Car.Approver';

interface InvitedUser {
  name: string;
  email: string;
  role: TeamRole;
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Injectable({ providedIn: 'root' })
export class CarService {
  private readonly records = signal<CarRecord[]>(this.load());
  private readonly invitedUsers = signal<InvitedUser[]>(this.loadInvitedUsers());
  private nextSequence = this.loadNextSequence();
  readonly cars = this.records.asReadonly();
  readonly total = computed(() => this.records().length);
  readonly open = computed(() => this.records().filter(c => c.status !== 'Closed').length);
  readonly closed = computed(() => this.records().filter(c => c.status === 'Closed').length);
  readonly overdue = computed(() => this.records().filter(c => c.status !== 'Closed' && new Date(c.dueDate + 'T23:59:59') < new Date()).length);
  readonly recent = computed(() => [...this.records()].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0,5));
  readonly monthlyCreated = computed(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
      return {
        key,
        label: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(month),
        count: this.records().filter(car => car.createdAt.startsWith(key)).length
      };
    });
  });
  readonly createdThisMonth = computed(() => this.monthlyCreated().at(-1)?.count ?? 0);
  readonly closedThisMonth = computed(() => {
    const monthKey = dateKey(new Date()).slice(0, 7);
    return this.records().filter(car =>
      car.history.some(event => event.label === 'Closed' && event.date.startsWith(monthKey))
    ).length;
  });
  readonly people = computed(() => {
    const records = this.records();
    const rolesByName = new Map<string, Set<TeamRole>>();

    for (const car of records) {
      for (const [name, role] of [[car.owner, 'Car.Owner'], [car.approver, 'Car.Approver']] as const) {
        const normalizedName = name.trim();
        if (!normalizedName) continue;
        const roles = rolesByName.get(normalizedName) ?? new Set<TeamRole>();
        roles.add(role);
        rolesByName.set(normalizedName, roles);
      }
    }

    const people = [...rolesByName].map(([name, roles]) => {
      const assignedCars = records.filter(car => car.owner.trim() === name || car.approver.trim() === name);
      return {
        name,
        email: '',
        initials: name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(),
        role: (['Car.Initiator', 'Car.Owner', 'Car.Approver'] as const).filter(role => roles.has(role)).join(' / '),
        totalCars: assignedCars.length,
        openCars: assignedCars.filter(car => car.status !== 'Closed').length
      };
    });

    for (const invitedUser of this.invitedUsers()) {
      const existing = people.find(person =>
        person.name.toLocaleLowerCase() === invitedUser.name.toLocaleLowerCase() && !person.email
      );
      if (existing) {
        existing.email = invitedUser.email;
        const roles = new Set(existing.role.split(' / '));
        roles.add(invitedUser.role);
        existing.role = (['Car.Initiator', 'Car.Owner', 'Car.Approver'] as const)
          .filter(role => roles.has(role)).join(' / ');
      } else {
        people.push({
          name: invitedUser.name,
          email: invitedUser.email,
          initials: invitedUser.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(),
          role: invitedUser.role,
          totalCars: 0,
          openCars: 0
        });
      }
    }

    return people.sort((a, b) => a.name.localeCompare(b.name));
  });

  private load(): CarRecord[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) as CarRecord[] : seedCars as CarRecord[];
    } catch { return seedCars as CarRecord[]; }
  }
  private loadInvitedUsers(): InvitedUser[] {
    try {
      const saved = localStorage.getItem(INVITED_USERS_STORAGE_KEY);
      if (!saved) return [];

      const roleAliases: Record<string, TeamRole> = {
        'Car.Initiator': 'Car.Initiator',
        'Car.Owner': 'Car.Owner',
        'Car.Approver': 'Car.Approver',
        'CAR Owner': 'Car.Owner',
        Approver: 'Car.Approver'
      };
      const users = JSON.parse(saved) as Array<{ name?: unknown; email?: unknown; role?: unknown }>;
      return users.flatMap(user => {
        if (typeof user.name !== 'string' || typeof user.email !== 'string' || typeof user.role !== 'string') return [];
        const role = roleAliases[user.role];
        return role ? [{ name: user.name, email: user.email, role }] : [];
      });
    } catch { return []; }
  }
  private loadNextSequence(): number {
    const lastUsed = this.records().reduce((max, car) => {
      const sequence = Number(car.id.match(/-(\d+)$/)?.[1] ?? 0);
      return Math.max(max, sequence);
    }, 0);
    const storedNext = Number(localStorage.getItem(SEQUENCE_STORAGE_KEY));
    return Number.isSafeInteger(storedNext) && storedNext > lastUsed ? storedNext : lastUsed + 1;
  }
  private persist(value: CarRecord[]) {
    this.records.set(value);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  }
  getById(id: string) { return this.records().find(c => c.id === id); }
  create(input: Pick<CarRecord,'title'|'description'|'plant'|'line'|'severity'|'owner'|'approver'|'dueDate'>) {
    const now = dateKey(new Date());
    const next = this.nextSequence++;
    localStorage.setItem(SEQUENCE_STORAGE_KEY, String(this.nextSequence));
    const record: CarRecord = {
      ...input, id: `CAR-2026-${String(next).padStart(3,'0')}`, status: 'Submitted',
      createdAt: now, updatedAt: now, attachments: [],
      history: [{label:'Created',date:now,detail:'CAR created and submitted'}]
    };
    this.persist([record, ...this.records()]);
    return record;
  }
  updateStatus(id: string, status: CarStatus) {
    const now = dateKey(new Date());
    this.persist(this.records().map(c => c.id === id ? {
      ...c, status, updatedAt: now,
      history: [...c.history, {label:status,date:now,detail:`Status updated to ${status}`}]
    } : c));
  }
  delete(id: string) { this.persist(this.records().filter(c => c.id !== id)); }
  inviteUser(input: InvitedUser): boolean {
    const email = input.email.trim().toLocaleLowerCase();
    if (this.invitedUsers().some(user => user.email.toLocaleLowerCase() === email)) return false;

    const invitedUsers = [...this.invitedUsers(), {
      name: input.name.trim(),
      email,
      role: input.role
    }];
    localStorage.setItem(INVITED_USERS_STORAGE_KEY, JSON.stringify(invitedUsers));
    this.invitedUsers.set(invitedUsers);
    return true;
  }
  readonly statuses = workflow;
  readonly severities: Severity[] = ['Low','Medium','High','Critical'];
}
