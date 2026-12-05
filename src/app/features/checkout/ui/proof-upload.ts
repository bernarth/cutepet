import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { PROOF_ACCEPT, canPreviewProof, planProofUpload } from '../models/payment-proof';

/**
 * @description The customer sees the chosen file first, only "Enviar comprobante" uploads it
 */
@Component({
  selector: 'cp-proof-upload',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './proof-upload.html',
  styles: `
    :host,
    .review {
      display: flex;
      flex-direction: column;
      gap: var(--cp-space-xs);
    }
    p {
      margin: 0;
      font: var(--mat-sys-body-medium);
    }
    .check {
      font: var(--mat-sys-title-small);
    }
    .preview {
      width: 100%;
      max-height: 70vh;
      object-fit: contain;
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      background: var(--mat-sys-surface-container-lowest);
    }
    .file-name {
      display: flex;
      align-items: center;
      gap: var(--cp-space-xs);
      padding: var(--cp-space-sm);
      border: var(--cp-border-soft);
      border-radius: var(--cp-radius);
      overflow-wrap: anywhere;
    }
    .hint {
      color: var(--mat-sys-on-surface-variant);
    }
    .error {
      color: var(--mat-sys-error);
    }
  `,
})
export class ProofUpload {
  readonly uploading = input.required<boolean>();
  readonly error = input.required<string | null>();
  readonly file = output<File>();

  protected readonly accept = PROOF_ACCEPT;
  protected readonly chosen = signal<File | null>(null);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly pickError = signal<string | null>(null);

  private readonly injector = inject(Injector);
  private readonly sendButton = viewChild<string, ElementRef<HTMLButtonElement>>('send', {
    read: ElementRef,
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.showPreview(null));
  }

  /** The picker is cleared so choosing the same file again still triggers a change */
  protected pick(picker: HTMLInputElement): void {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) {
      return;
    }
    const plan = planProofUpload(file);
    this.pickError.set(plan.kind === 'reject' ? plan.message : null);
    this.chosen.set(plan.kind === 'reject' ? null : file);
    this.showPreview(plan.kind !== 'reject' && canPreviewProof(file.type) ? file : null);
    afterNextRender(() => this.sendButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected submit(): void {
    const file = this.chosen();
    if (file) {
      this.file.emit(file);
    }
  }

  private showPreview(file: File | null): void {
    const previous = this.previewUrl();
    if (previous) {
      URL.revokeObjectURL(previous);
    }
    this.previewUrl.set(file ? URL.createObjectURL(file) : null);
  }
}
