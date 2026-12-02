import { describe, it, expect } from 'vitest';
import { formatApprovalMessage } from './format-approval-message';

describe('formatApprovalMessage', () => {
  it('replaces RaffleDraw with Draw', () => {
    const input = 'Created RaffleDraw NW-202612-0013';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Created Draw NW-202612-0013');
  });

  it('removes id=<uuid> tokens', () => {
    const input = 'Created Draw NW-202612-0013 id=1c0d920f-a3b2-4567-89ab-cdef01234567';
    const output = formatApprovalMessage(input);
    expect(output).not.toContain('id=');
    expect(output).toBe('Created Draw NW-202612-0013');
  });

  it('removes standalone UUIDs', () => {
    const input = 'Created Draw 1c0d920f-a3b2-4567-89ab-cdef01234567';
    const output = formatApprovalMessage(input);
    expect(output).not.toContain('1c0d920f');
    expect(output).toBe('Created Draw');
  });

  it('humanizes "1 winner(s)" to "1 winner"', () => {
    const input = 'Draw with 1 winner(s) selected';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Draw with 1 winner selected');
  });

  it('humanizes "N winner(s)" to "N winners"', () => {
    const input = 'Draw with 5 winner(s) selected';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Draw with 5 winners selected');
  });

  it('formats ISO dates as "3 Dec 2026"', () => {
    const input = 'Draw date 2026-12-03';
    const output = formatApprovalMessage(input);
    expect(output).toContain('Dec 2026');
    expect(output).not.toContain('2026-12-03');
  });

  it('handles complete example from requirements', () => {
    const input = 'Created RaffleDraw NW-202612-0013 id=1c0d920f-a3b2-4567-89ab-cdef01234567: Games Test1, 1 winner(s), draw date 2026-12-03';
    const output = formatApprovalMessage(input);
    
    // Should not contain "RaffleDraw"
    expect(output).not.toContain('RaffleDraw');
    
    // Should contain "Draw"
    expect(output).toContain('Draw');
    
    // Should not contain id=
    expect(output).not.toContain('id=');
    expect(output).not.toContain('1c0d920f');
    
    // Should have "1 winner" not "1 winner(s)"
    expect(output).toContain('1 winner');
    expect(output).not.toContain('winner(s)');
    
    // Should format date
    expect(output).toContain('Dec 2026');
    expect(output).not.toContain('2026-12-03');
    
    // Complete expected output
    expect(output).toBe('Created Draw NW-202612-0013: Games Test1, 1 winner, draw date 3 Dec 2026');
  });

  it('replaces RaffleWinner with Draw winner', () => {
    const input = 'Updated RaffleWinner record';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Updated Draw winner record');
  });

  it('replaces SubscriptionPackage with Package', () => {
    const input = 'Created SubscriptionPackage Premium';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Created Package Premium');
  });

  it('replaces TriviaQuestion with Question', () => {
    const input = 'Bulk upload TriviaQuestion set';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Bulk upload Question set');
  });

  it('handles multiple dates in one message', () => {
    const input = 'Draw from 2026-01-01 to 2026-01-31';
    const output = formatApprovalMessage(input);
    expect(output).toContain('Jan 2026');
    expect(output).not.toContain('2026-01-01');
    expect(output).not.toContain('2026-01-31');
  });

  it('handles empty or null input gracefully', () => {
    expect(formatApprovalMessage('')).toBe('');
    expect(formatApprovalMessage(null as unknown as string)).toBe(null as unknown as string);
  });

  it('removes extra whitespace', () => {
    const input = 'Created   Draw    NW-123';
    const output = formatApprovalMessage(input);
    expect(output).toBe('Created Draw NW-123');
  });

  it('replaces parentheses with colon for readability', () => {
    const input = 'Created Draw (details here)';
    const output = formatApprovalMessage(input);
    expect(output).toContain(': details here');
    expect(output).not.toContain('(');
  });
});
