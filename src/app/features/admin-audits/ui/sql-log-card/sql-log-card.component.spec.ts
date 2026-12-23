import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SqlLog, SqlOperation } from '@domains/admin/sql-logs/sql-logs.models';
import { SqlLogCardComponent } from './sql-log-card.component';

const LOG: SqlLog = {
  id: 'sql-1',
  requestId: 'b0e8b596-3272-433e-a6f4-4cf1449e4da1',
  userId: 'u1',
  userName: 'Jean Dupont',
  operation: 'INSERT',
  tableName: 'user_op_role',
  statement: 'INSERT INTO user_op_role (user_id, op_id, role) VALUES ($1, $2, $3)',
  parameters: null,
  rowsAffected: 1,
  durationMs: 3,
  connectionInfo: null,
  createdAt: new Date().toISOString(),
};

describe('SqlLogCardComponent', () => {
  let fixture: ComponentFixture<SqlLogCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SqlLogCardComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(SqlLogCardComponent);
  });

  async function render(log: SqlLog): Promise<HTMLElement> {
    fixture.componentRef.setInput('log', log);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the camelCase fields of the API response', async () => {
    // GIVEN a log as serialised by the API (camelCase)
    // WHEN the card is rendered
    const element = await render(LOG);

    // THEN operation, table, duration, rows, user, request ids and relative date are shown
    const text = element.textContent ?? '';
    expect(text).toContain('INSERT');
    expect(text).toContain('user_op_role');
    expect(text).toContain('3ms');
    expect(text).toContain('Lignes affectées');
    expect(text).toContain('Jean Dupont');
    expect(text).toContain(LOG.requestId as string);
    expect(element.querySelector('.time-ago')?.textContent).toContain('il y a');
  });

  it('keeps rendering with an unknown operation and no date', async () => {
    // GIVEN a log whose operation is not one of the configured ones and whose date is missing
    const log: SqlLog = { ...LOG, operation: 'BEGIN' as SqlOperation, createdAt: '' };

    // WHEN the card is rendered
    const element = await render(log);

    // THEN the operation is still shown and the relative date is empty
    expect(element.textContent).toContain('BEGIN');
    expect(element.querySelector('.time-ago')?.textContent?.trim()).toBe('');
  });
});
