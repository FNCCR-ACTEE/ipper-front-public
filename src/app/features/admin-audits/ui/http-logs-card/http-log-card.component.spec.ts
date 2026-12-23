import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpLog } from '@domains/admin/http-logs/http-logs.models';
import { HttpLogCardComponent } from './http-log-card.component';

const LOG: HttpLog = {
  id: 'b0e8b596-3272-433e-a6f4-4cf1449e4da1',
  userId: 'u1',
  userName: 'Jean Dupont',
  method: 'POST',
  path: '/api/v1/user-roles',
  queryParams: 'userId=u1',
  statusCode: 201,
  durationMs: 42,
  ipAddress: '10.0.0.1',
  userAgent: 'Mozilla/5.0',
  requestBody: { role: 'editor' },
  responseBody: null,
  createdAt: new Date().toISOString(),
};

describe('HttpLogCardComponent', () => {
  let fixture: ComponentFixture<HttpLogCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpLogCardComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(HttpLogCardComponent);
  });

  async function render(log: HttpLog): Promise<HTMLElement> {
    fixture.componentRef.setInput('log', log);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the camelCase fields of the API response', async () => {
    // GIVEN a log as serialised by the API (camelCase)
    // WHEN the card is rendered
    const element = await render(LOG);

    // THEN method, status, duration, user, request id and relative date are shown
    const text = element.textContent ?? '';
    expect(text).toContain('POST');
    expect(text).toContain('201');
    expect(text).toContain('42ms');
    expect(text).toContain('/api/v1/user-roles');
    expect(text).toContain('Jean Dupont');
    expect(text).toContain(LOG.id);
    expect(text).toContain('10.0.0.1');
    expect(element.querySelector('.time-ago')?.textContent).toContain('il y a');
  });

  it('keeps rendering when the date is missing', async () => {
    // GIVEN a log without a usable date
    // WHEN the card is rendered
    const element = await render({ ...LOG, createdAt: '' });

    // THEN the relative date is empty and the rest of the card is intact
    expect(element.querySelector('.time-ago')?.textContent?.trim()).toBe('');
    expect(element.textContent).toContain('/api/v1/user-roles');
  });
});
