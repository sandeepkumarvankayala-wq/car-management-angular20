import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import {
  CreateCarComponent,
  MAX_ATTACHMENT_SIZE_BYTES,
  MAX_ATTACHMENTS_PER_CAR,
  validateAttachmentFile
} from './create-car.component';

describe('CreateCarComponent', () => {
  it('renders the first step of the CAR form', async () => {
    await TestBed.configureTestingModule({
      imports: [CreateCarComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreateCarComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Basic information');
  });

  it('accepts allow-listed text files and rejects unsupported or renamed content', async () => {
    const textFile = new File(['comma,separated,values'], 'report.csv', { type: 'text/csv' });
    const renamedFile = new File(['not a PNG image'], 'renamed.png', { type: 'image/png' });
    const unsupportedFile = new File(['binary'], 'program.exe');

    expect(await validateAttachmentFile(textFile)).toBeNull();
    expect(await validateAttachmentFile(renamedFile)).toContain('does not match its extension');
    expect(await validateAttachmentFile(unsupportedFile)).toContain('Unsupported file type');
  });

  it('enforces the per-file size and per-CAR file-count limits', async () => {
    const oversizedFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'large.png');
    Object.defineProperty(oversizedFile, 'size', { value: MAX_ATTACHMENT_SIZE_BYTES + 1 });
    expect(await validateAttachmentFile(oversizedFile)).toContain('25 MB');

    await TestBed.configureTestingModule({
      imports: [CreateCarComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    const fixture = TestBed.createComponent(CreateCarComponent);
    const component = fixture.componentInstance;
    const pngSignature = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const files = Array.from({ length: MAX_ATTACHMENTS_PER_CAR }, (_, index) =>
      new File([pngSignature], `image-${index}.png`, { type: 'image/png' })
    );

    await component.addAttachments(files);
    await component.addAttachments([new File([pngSignature], 'extra.png', { type: 'image/png' })]);

    expect(component.attachments()).toHaveLength(MAX_ATTACHMENTS_PER_CAR);
    expect(component.attachmentErrors().join(' ')).toContain('up to 20 files');
  });
});
