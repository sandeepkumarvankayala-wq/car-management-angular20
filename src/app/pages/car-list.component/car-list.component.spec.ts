import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { CarListComponent } from './car-list.component';

describe('CarListComponent', () => {
  it('renders the corrective actions list', async () => {
    await TestBed.configureTestingModule({
      imports: [CarListComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(CarListComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Corrective actions');
  });
});
