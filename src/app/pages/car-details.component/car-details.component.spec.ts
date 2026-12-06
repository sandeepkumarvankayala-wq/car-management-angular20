import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { CarDetailsComponent } from './car-details.component';

describe('CarDetailsComponent', () => {
  it('renders the missing-record state when there is no CAR id', async () => {
    await TestBed.configureTestingModule({
      imports: [CarDetailsComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(CarDetailsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('CAR record not found.');
  });
});
