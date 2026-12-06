import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CarService } from '../../services/car.service';
import { Severity } from '../../models/car.model';

export const MAX_ATTACHMENT_SIZE_BYTES = 25 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_CAR = 20;

const allowedExtensions = new Set(['jpg', 'jpeg', 'png', 'heic', 'pdf', 'docx', 'xlsx', 'pptx', 'txt', 'csv']);
const officeEntries: Record<string, string> = {
  docx: 'word/document.xml',
  xlsx: 'xl/workbook.xml',
  pptx: 'ppt/presentation.xml'
};

function bytesStartWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

function zipEntries(bytes: Uint8Array): Set<string> | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const earliestEndRecord = Math.max(0, bytes.length - 65_557);
  let endRecord = -1;

  for (let offset = bytes.length - 22; offset >= earliestEndRecord; offset--) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      endRecord = offset;
      break;
    }
  }
  if (endRecord < 0) return null;

  const entryCount = view.getUint16(endRecord + 10, true);
  let offset = view.getUint32(endRecord + 16, true);
  const entries = new Set<string>();

  for (let index = 0; index < entryCount; index++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) return null;
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const nameStart = offset + 46;
    const nameEnd = nameStart + nameLength;
    if (nameEnd > bytes.length) return null;

    entries.add(new TextDecoder().decode(bytes.subarray(nameStart, nameEnd)).toLowerCase());
    offset = nameEnd + extraLength + commentLength;
  }

  return entries;
}

function isTextFile(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) return false;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return !/[\u0001-\u0008\u000b\u000c\u000e-\u001f]/.test(text);
  } catch {
    return false;
  }
}

function contentMatches(extension: string, bytes: Uint8Array): boolean {
  if (extension === 'jpg' || extension === 'jpeg') {
    return bytesStartWith(bytes, [0xff, 0xd8, 0xff]);
  }
  if (extension === 'png') {
    return bytesStartWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  }
  if (extension === 'heic') {
    const brand = String.fromCharCode(...bytes.subarray(8, 12)).toLowerCase();
    return bytes.length >= 12
      && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp'
      && ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis', 'hevm', 'hevs'].includes(brand);
  }
  if (extension === 'pdf') {
    return bytesStartWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]);
  }
  if (officeEntries[extension]) {
    const entries = zipEntries(bytes);
    return bytesStartWith(bytes, [0x50, 0x4b, 0x03, 0x04])
      && Boolean(entries?.has('[content_types].xml') && entries.has(officeEntries[extension]));
  }
  if (extension === 'txt' || extension === 'csv') {
    return isTextFile(bytes);
  }
  return false;
}

export async function validateAttachmentFile(file: File): Promise<string | null> {
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) return 'File exceeds the 25 MB per-file limit.';
  if (file.size === 0) return 'Empty files are not allowed.';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex > 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!allowedExtensions.has(extension)) {
    return 'Unsupported file type. Allowed types: JPG, PNG, HEIC, PDF, DOCX, XLSX, PPTX, TXT, CSV.';
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!contentMatches(extension, bytes)) {
    return 'File content does not match its extension. Renamed or invalid files are rejected.';
  }
  return null;
}

@Component({
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './create-car.component.html',
  styleUrl: './create-car.component.css'
})
export class CreateCarComponent {
  private readonly service = inject(CarService);
  private readonly router = inject(Router);
  step = signal(1);
  error = signal('');
  attachments = signal<File[]>([]);
  attachmentErrors = signal<string[]>([]);
  validatingAttachments = signal(false);
  form = {
    title: '',
    description: '',
    plant: '',
    line: '',
    severity: 'Medium' as Severity,
    owner: '',
    approver: '',
    dueDate: ''
  };

  get reviewItems() {
    return [
      { label: 'Title', value: this.form.title },
      { label: 'Plant / Line', value: `${this.form.plant} / ${this.form.line}` },
      { label: 'Severity', value: this.form.severity },
      { label: 'Owner', value: this.form.owner },
      { label: 'Approver', value: this.form.approver },
      { label: 'Due date', value: this.form.dueDate },
      { label: 'Files staged', value: `${this.attachments().length}` }
    ];
  }

  next() {
    this.error.set('');
    if (this.step() === 1 && (!this.form.title.trim() || !this.form.description.trim())) {
      this.error.set('Enter a title and problem description to continue.');
      return;
    }
    if (this.step() === 2 && (!this.form.plant || !this.form.line.trim() || !this.form.dueDate)) {
      this.error.set('Complete the plant, production line and due date.');
      return;
    }
    if (this.step() === 3 && (!this.form.owner || !this.form.approver)) {
      this.error.set('Select an owner and approver.');
      return;
    }
    this.step.update(value => Math.min(4, value + 1));
  }

  back() {
    this.error.set('');
    this.step.update(value => Math.max(1, value - 1));
  }

  async addAttachments(files: File[]) {
    this.attachmentErrors.set([]);
    if (!files.length) return;

    const availableSlots = Math.max(0, MAX_ATTACHMENTS_PER_CAR - this.attachments().length);
    const errors: string[] = [];
    if (files.length > availableSlots) {
      errors.push(`A CAR can have up to ${MAX_ATTACHMENTS_PER_CAR} files. Only ${availableSlots} additional file(s) can be selected.`);
    }

    const accepted: File[] = [];
    this.validatingAttachments.set(true);
    try {
      for (const file of files.slice(0, availableSlots)) {
        try {
          const validationError = await validateAttachmentFile(file);
          if (validationError) errors.push(`${file.name}: ${validationError}`);
          else accepted.push(file);
        } catch {
          errors.push(`${file.name}: The file could not be read for validation.`);
        }
      }

      if (accepted.length) this.attachments.update(existing => [...existing, ...accepted]);
      this.attachmentErrors.set(errors);
    } finally {
      this.validatingAttachments.set(false);
    }
  }

  onFilesSelected(event: Event) {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    void this.addAttachments(Array.from(input.files ?? []));
    input.value = '';
  }

  removeAttachment(index: number) {
    this.attachments.update(files => files.filter((_, fileIndex) => fileIndex !== index));
  }

  formatFileSize(size: number): string {
    return size < 1024 * 1024
      ? `${Math.max(1, Math.round(size / 1024))} KB`
      : `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  submit() {
    const record = this.service.create(this.form);
    this.router.navigate(['/cars', record.id]);
  }
}
