import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ReportsComponent } from './reports.component';

describe('ReportsComponent', () => {
  it('renders the reports heading', async () => {
    await TestBed.configureTestingModule({
      imports: [ReportsComponent]
    }).compileComponents();

    const fixture = TestBed.createComponent(ReportsComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Reports & analytics');
    expect(fixture.nativeElement.textContent).toContain('CARs created over the last six months');
    expect(fixture.nativeElement.textContent).not.toContain('Illustrative trend');
  });
});
