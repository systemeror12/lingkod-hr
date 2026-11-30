import { expect, it } from 'vitest';
import {
  cancellationFailureNotice,
  correctionDisplay,
  payrollRefusalKind,
  payrollRefusalMessage,
  postedInputDisplay,
  type PayrollInputHandoff,
} from './payroll-handoff';

const handoff = (overrides: Partial<PayrollInputHandoff>): PayrollInputHandoff => ({
  payrollInputId: 'input-1',
  sourceKey: 'leave-posting:v:l:payroll',
  status: 'PENDING',
  blockedPayrollPeriods: [],
  payrollAdjustment: null,
  ...overrides,
});

it('reads a posted input as Payroll reports it, and never as done while pending', () => {
  expect(postedInputDisplay({ status: 'PENDING' })).toMatchObject({
    label: 'Pending',
    tone: 'warning',
  });
  expect(postedInputDisplay({ status: 'CONSUMED' })).toMatchObject({ label: 'Consumed' });
  expect(postedInputDisplay({ status: 'CANCELLED' })).toMatchObject({ label: 'Cancelled' });
  expect(postedInputDisplay(null)).toMatchObject({ label: 'Status unavailable', tone: 'warning' });
});

it('keeps a deferred correction pending until its Payroll Adjustment posts', () => {
  const deferred = (status: 'OPEN' | 'POSTED' | 'CANCELLED') =>
    correctionDisplay(
      handoff({ status: 'CONSUMED', payrollAdjustment: { id: 'adjustment-1', status } }),
    );
  expect(deferred('OPEN')).toEqual({
    label: 'Pending',
    tone: 'warning',
    detail:
      'A finalized payroll used the input, so the withdrawal waits in Payroll Adjustment adjustment-1 until a payroll posts it.',
    pending: true,
  });
  expect(deferred('POSTED')).toMatchObject({
    label: 'Adjustment posted',
    tone: 'success',
    pending: false,
  });
  expect(deferred('CANCELLED')).toMatchObject({ label: 'Adjustment cancelled', tone: 'neutral' });
});

it('keeps a withdrawn correction pending while a payroll is still blocked on the input', () => {
  const blocked = [{ id: 'period-1', code: 'PP-2026-11', status: 'FOR_REVIEW' }];
  expect(
    correctionDisplay(handoff({ status: 'CANCELLED', blockedPayrollPeriods: blocked })),
  ).toEqual({
    label: 'Pending',
    tone: 'warning',
    detail:
      'Payroll cancelled the input, but Payroll Period PP-2026-11 used it and stays blocked until recalculated.',
    pending: true,
  });
  expect(
    correctionDisplay(
      handoff({
        status: 'CANCELLED',
        blockedPayrollPeriods: [...blocked, { id: 'period-2', code: 'PP-S-1', status: 'DRAFT' }],
      }),
    ).detail,
  ).toContain('Payroll Periods PP-2026-11, PP-S-1 used it and stay blocked');
  expect(correctionDisplay(handoff({ status: 'CANCELLED' }))).toMatchObject({
    label: 'Withdrawn',
    tone: 'success',
    pending: false,
  });
});

it('never reads a correction as done when Payroll has not finished it or reports nothing', () => {
  expect(correctionDisplay(handoff({ status: 'PENDING' }))).toMatchObject({ pending: true });
  expect(correctionDisplay(handoff({ status: 'CONSUMED' }))).toMatchObject({ pending: true });
  expect(correctionDisplay(null)).toMatchObject({ label: 'Status unavailable', pending: true });
});

it('says whether a Payroll refusal is retryable or blocking', () => {
  expect(payrollRefusalKind('LEAVE_POSTING_PAYROLL_RETRYABLE')).toBe('RETRYABLE');
  expect(payrollRefusalKind('LEAVE_CANCELLATION_PAYROLL_REJECTED')).toBe('BLOCKING');
  expect(payrollRefusalKind('OVERTIME_SERVICE_PAYROLL_INPUT_REJECTED')).toBe('BLOCKING');
  expect(payrollRefusalKind('LEAVE_APPLICATION_RECERTIFICATION_REQUIRED')).toBeNull();
  expect(payrollRefusalKind(null)).toBeNull();
  expect(payrollRefusalMessage('OVERTIME_SERVICE_PAYROLL_INPUT_RETRYABLE', 'Try later.')).toBe(
    'Payroll refused, retryable: Try later.',
  );
  expect(payrollRefusalMessage('LEAVE_POSTING_PAYROLL_REJECTED', 'No.')).toBe(
    'Payroll refused, blocking: No.',
  );
  expect(payrollRefusalMessage('SOMETHING_ELSE', 'Other.')).toBe('Other.');
});

it('explains a recorded cancellation failure by its code and kind', () => {
  expect(cancellationFailureNotice('LEAVE_CANCELLATION_PAYROLL_RETRYABLE', 'RETRYABLE')).toMatch(
    /^Payroll refused the correction, retryable:/,
  );
  expect(cancellationFailureNotice('LEAVE_CANCELLATION_PAYROLL_REJECTED', 'BLOCKING')).toMatch(
    /^Payroll refused the correction, blocking:/,
  );
  expect(cancellationFailureNotice('LEAVE_CANCELLATION_APPLY_RETRYABLE', 'RETRYABLE')).toBe(
    'The apply attempt failed. Retry the cancellation.',
  );
  expect(cancellationFailureNotice('ATTENDANCE_LOCKED', 'BLOCKING')).toBe(
    'The apply attempt is blocked. Resolve the recorded failure before retrying.',
  );
});
