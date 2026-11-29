import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { passTicketState } from '@porteria/shared';

const base = {
  type: 'entry_exit' as const,
  status: 'active' as const,
  presenceState: 'outside' as const,
  recurrence: 'once' as const,
  maxUses: 1,
  exitCount: 0,
  validUntil: new Date(Date.now() + 3_600_000).toISOString(),
};

describe('passTicketState paused', () => {
  it('shows the paused state in red when the guard denied the entry', () => {
    const ticket = passTicketState({ ...base, qrPausedAt: new Date().toISOString() });
    assert.equal(ticket.kind, 'paused');
    assert.equal(ticket.tone, 'danger');
    assert.equal(ticket.label, 'Pausado');
  });

  it('keeps the pending state when there is no pause', () => {
    const ticket = passTicketState({ ...base, qrPausedAt: null });
    assert.equal(ticket.kind, 'pending');
  });

  it('lets a revoked pass win over the pause', () => {
    const ticket = passTicketState({
      ...base,
      status: 'revoked',
      qrPausedAt: new Date().toISOString(),
    });
    assert.equal(ticket.kind, 'revoked');
  });

  it('lets an expired pass win over the pause', () => {
    const ticket = passTicketState({
      ...base,
      validUntil: new Date(Date.now() - 60_000).toISOString(),
      qrPausedAt: new Date().toISOString(),
    });
    assert.equal(ticket.kind, 'expired');
  });
});
