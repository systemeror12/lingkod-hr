import type { StatusDisplay } from '../components/ui/status-tag';
import type { PayrollInputStatus } from './payroll-inputs';

/**
 * What Payroll reports now about a Payroll Input a Leave effect names, as the Leave detail returns
 * it. A withdrawn input is done in Payroll only once no period is blocked on it; a deferred one
 * only once its Payroll Adjustment is no longer open.
 */
export interface PayrollInputHandoff {
  payrollInputId: string;
  sourceKey: string;
  status: PayrollInputStatus;
  blockedPayrollPeriods: { id: string; code: string; status: string }[];
  payrollAdjustment: { id: string; status: 'OPEN' | 'POSTED' | 'CANCELLED' } | null;
}

/** A status tag with the sentence that says what it rests on, and whether Payroll is not done. */
export interface PayrollHandoffDisplay extends StatusDisplay {
  detail: string;
  pending: boolean;
}

const unavailable: PayrollHandoffDisplay = {
  label: 'Status unavailable',
  tone: 'warning',
  detail: 'Payroll reported no status for this input.',
  pending: true,
};

/** A Payroll Input a source posted, as Payroll reports it now. Pending never reads as done. */
export function postedInputDisplay(
  handoff: { status: PayrollInputStatus } | null,
): PayrollHandoffDisplay {
  switch (handoff?.status) {
    case 'PENDING':
      return {
        label: 'Pending',
        tone: 'warning',
        detail: 'Payroll accepted it; no payroll has used it yet.',
        pending: true,
      };
    case 'CONSUMED':
      return { label: 'Consumed', tone: 'info', detail: 'A payroll has used it.', pending: false };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        tone: 'neutral',
        detail: 'Payroll no longer uses it.',
        pending: false,
      };
    default:
      return unavailable;
  }
}

/**
 * A Payroll correction Leave asked for on cancellation, read from Payroll's live status. It is
 * complete only when Payroll has finished it: the input is cancelled and no payroll is still
 * blocked on it, or the Payroll Adjustment holding it was posted.
 */
export function correctionDisplay(handoff: PayrollInputHandoff | null): PayrollHandoffDisplay {
  if (!handoff) return unavailable;
  const adjustment = handoff.payrollAdjustment;
  if (adjustment) {
    switch (adjustment.status) {
      case 'OPEN':
        return {
          label: 'Pending',
          tone: 'warning',
          detail: `A finalized payroll used the input, so the withdrawal waits in Payroll Adjustment ${adjustment.id} until a payroll posts it.`,
          pending: true,
        };
      case 'POSTED':
        return {
          label: 'Adjustment posted',
          tone: 'success',
          detail: `A payroll posted Payroll Adjustment ${adjustment.id}, which withdrew the input.`,
          pending: false,
        };
      case 'CANCELLED':
        return {
          label: 'Adjustment cancelled',
          tone: 'neutral',
          detail: `Payroll cancelled Payroll Adjustment ${adjustment.id}; the input is ${handoff.status.toLowerCase()}.`,
          pending: false,
        };
    }
  }
  if (handoff.status !== 'CANCELLED') {
    return {
      label: 'Pending',
      tone: 'warning',
      detail: `Payroll still reports the input ${handoff.status.toLowerCase()}.`,
      pending: true,
    };
  }
  const blocked = handoff.blockedPayrollPeriods;
  if (blocked.length > 0) {
    const codes = blocked.map(({ code }) => code).join(', ');
    return {
      label: 'Pending',
      tone: 'warning',
      detail: `Payroll cancelled the input, but ${blocked.length === 1 ? `Payroll Period ${codes} used it and stays` : `Payroll Periods ${codes} used it and stay`} blocked until recalculated.`,
      pending: true,
    };
  }
  return {
    label: 'Withdrawn',
    tone: 'success',
    detail: 'Payroll cancelled the input, and no payroll uses it.',
    pending: false,
  };
}

export type PayrollRefusalKind = 'RETRYABLE' | 'BLOCKING';

/**
 * The typed errors a source module answers with when Payroll refuses its input or correction: a
 * retryable answer may succeed later, a blocking one will not change on retry.
 */
const PAYROLL_REFUSALS: Record<string, PayrollRefusalKind> = {
  LEAVE_POSTING_PAYROLL_RETRYABLE: 'RETRYABLE',
  LEAVE_POSTING_PAYROLL_REJECTED: 'BLOCKING',
  LEAVE_CANCELLATION_PAYROLL_RETRYABLE: 'RETRYABLE',
  LEAVE_CANCELLATION_PAYROLL_REJECTED: 'BLOCKING',
  OVERTIME_SERVICE_PAYROLL_INPUT_RETRYABLE: 'RETRYABLE',
  OVERTIME_SERVICE_PAYROLL_INPUT_REJECTED: 'BLOCKING',
};

export function payrollRefusalKind(code: string | null | undefined): PayrollRefusalKind | null {
  return code ? (PAYROLL_REFUSALS[code] ?? null) : null;
}

/** An API refusal's message, led by whether Payroll's refusal is retryable or blocking. */
export function payrollRefusalMessage(code: string | null | undefined, message: string): string {
  switch (payrollRefusalKind(code)) {
    case 'RETRYABLE':
      return `Payroll refused, retryable: ${message}`;
    case 'BLOCKING':
      return `Payroll refused, blocking: ${message}`;
    default:
      return message;
  }
}

/**
 * What a cancellation's recorded apply failure tells the reader, from the code and kind the API
 * keeps. A Payroll refusal says so; any other failure keeps the generic retry or resolve advice.
 */
export function cancellationFailureNotice(code: string, kind: string | null): string {
  if (payrollRefusalKind(code)) {
    return kind === 'RETRYABLE'
      ? 'Payroll refused the correction, retryable: Payroll cannot correct its input yet. The posting stays in force; apply the cancellation again later.'
      : 'Payroll refused the correction, blocking: a retry gets the same answer. The posting stays in force.';
  }
  return kind === 'RETRYABLE'
    ? 'The apply attempt failed. Retry the cancellation.'
    : 'The apply attempt is blocked. Resolve the recorded failure before retrying.';
}
