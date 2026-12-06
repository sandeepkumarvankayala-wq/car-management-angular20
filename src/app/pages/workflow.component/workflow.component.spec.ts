import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WorkflowComponent } from './workflow.component';

const storageKey = 'carflow-records-v1';
const sequenceStorageKey = `${storageKey}-next-id`;

describe('WorkflowComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(sequenceStorageKey);
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(sequenceStorageKey);
  });

  it('renders the CAR workflow stages', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkflowComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkflowComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('CAR workflow');
  });

  it('advances the selected CAR and updates its live workflow stage', async () => {
    await TestBed.configureTestingModule({
      imports: [WorkflowComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkflowComponent);
    const component = fixture.componentInstance;
    const car = component.service.create({
      title: 'Workflow test',
      description: 'Test workflow advancement',
      plant: 'Chennai Plant',
      line: 'Assembly Line A',
      severity: 'Low',
      owner: 'Nina Owner',
      approver: 'Omar Approver',
      dueDate: '2027-01-01'
    });
    component.selectCar(car.id);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.current-stage').textContent).toContain('Submitted');
    component.advance();
    fixture.detectChanges();

    expect(component.service.getById(car.id)?.status).toBe('Assigned');
    expect(fixture.nativeElement.querySelector('.current-stage').textContent).toContain('Assigned');
  });
});
