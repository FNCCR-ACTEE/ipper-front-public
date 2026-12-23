import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { OpStore } from '@domains/op/op.store';
import { PdlSignalFormService } from '@domains/pdls/form/pdl-form.service';
import { PdlIdentifierCheckFormService } from './pdl-identifier-check-form.service';

describe('PdlIdentifierCheckFormService', () => {
  let service: PdlIdentifierCheckFormService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        PdlIdentifierCheckFormService,
        { provide: OpStore, useValue: { selectedOpId: signal(null) } },
        {
          provide: PdlSignalFormService,
          useValue: { model: signal({ typeEnergie: '' }) },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(PdlIdentifierCheckFormService);
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize model with empty pdlIdentifier', () => {
    expect(service.model()).toEqual({ pdlIdentifier: '' });
  });

  describe('validation', () => {
    it('should be invalid when empty (required)', () => {
      expect(service.form.pdlIdentifier().invalid()).toBe(true);
    });

    it('should be invalid when length < 5 (ER_006)', () => {
      service.model.set({ pdlIdentifier: 'AB12' });
      expect(service.form.pdlIdentifier().invalid()).toBe(true);
      expect(
        service.form
          .pdlIdentifier()
          .errors()
          .map((e) => e.kind),
      ).toContain('minLength');
    });

    it('should not raise a length error when length is 5', () => {
      service.model.set({ pdlIdentifier: 'AB123' });
      const errorKinds = service.form
        .pdlIdentifier()
        .errors()
        .map((e) => e.kind);
      expect(errorKinds).not.toContain('minLength');
      expect(errorKinds).not.toContain('maxLength');
    });

    it('should accept alphanumeric identifiers with hyphens', () => {
      service.model.set({ pdlIdentifier: 'PDL-ABC-123' });
      const errorKinds = service.form
        .pdlIdentifier()
        .errors()
        .map((e) => e.kind);
      expect(errorKinds).not.toContain('invalidPdlIdentifierFormat');
      expect(errorKinds).not.toContain('minLength');
      expect(errorKinds).not.toContain('maxLength');
    });

    it('should not raise a length error when length is 30', () => {
      service.model.set({ pdlIdentifier: 'A'.repeat(30) });
      const errorKinds = service.form
        .pdlIdentifier()
        .errors()
        .map((e) => e.kind);
      expect(errorKinds).not.toContain('minLength');
      expect(errorKinds).not.toContain('maxLength');
    });

    it('should be invalid when length > 30 (ER_007)', () => {
      service.model.set({ pdlIdentifier: 'A'.repeat(31) });
      expect(service.form.pdlIdentifier().invalid()).toBe(true);
      expect(
        service.form
          .pdlIdentifier()
          .errors()
          .map((e) => e.kind),
      ).toContain('maxLength');
    });

    it('should be invalid when contains spaces or other special chars', () => {
      service.model.set({ pdlIdentifier: 'PDL 12345' });
      expect(service.form.pdlIdentifier().invalid()).toBe(true);
      expect(
        service.form
          .pdlIdentifier()
          .errors()
          .map((e) => e.kind),
      ).toContain('invalidPdlIdentifierFormat');
    });

    it('should be invalid when contains forbidden punctuation', () => {
      service.model.set({ pdlIdentifier: '12345@67890' });
      expect(service.form.pdlIdentifier().invalid()).toBe(true);
    });
  });

  describe('isCheckingIdentifier', () => {
    it('should expose the pending state of the pdlIdentifier field', () => {
      expect(service.isCheckingIdentifier()).toBe(service.form.pdlIdentifier().pending());
    });
  });

  describe('reset', () => {
    it('should clear the model', () => {
      service.model.set({ pdlIdentifier: '12345678901' });
      service.reset();
      expect(service.model()).toEqual({ pdlIdentifier: '' });
    });
  });
});
