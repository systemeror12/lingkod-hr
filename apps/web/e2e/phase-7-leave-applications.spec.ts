import { PrismaClient } from '@prisma/client';
import { getConfig } from '@lingkod-hr/config';
import { expect, test, type APIResponse, type Browser, type Page } from '@playwright/test';
import { activateInvitation, MARISOL_EMAIL, signIn } from './sign-in';

const nationalRuleDocumentId = '77777777-7777-4777-8777-777777777777';
const leaveRouteCode = 'LEAVE-SPECIAL-PRIVILEGE-ROUTE';
const reviewRouteCode = 'LEAVE-REVIEW-ROUTE';

interface MailpitMessagesResponse {
  messages: Array<{ ID: string; Subject: string; To: Array<{ Address: string }> }>;
}

async function apiBody<T>(response: APIResponse): Promise<T> {
  const text = await response.text();
  expect(response.ok(), text).toBe(true);
  return JSON.parse(text) as T;
}

async function readMailpitMessage(recipient: string, subject: string): Promise<string> {
  let messageId: string | null = null;
  await expect
    .poll(
      async () => {
        const response = await fetch('http://localhost:8025/api/v1/messages');
        if (!response.ok) throw new Error('Mailpit message listing failed.');
        const payload = (await response.json()) as MailpitMessagesResponse;
        const summary = payload.messages.find(
          (message) =>
            message.Subject === subject && message.To.some(({ Address }) => Address === recipient),
        );
        messageId = summary?.ID ?? null;
        return messageId !== null;
      },
      { intervals: [100], timeout: 2_000 },
    )
    .toBe(true);
  if (!messageId) throw new Error('The invitation message did not arrive in Mailpit.');
  const detailResponse = await fetch(`http://localhost:8025/api/v1/message/${messageId}`);
  if (!detailResponse.ok) throw new Error('Mailpit message lookup failed.');
  return ((await detailResponse.json()) as { Text: string }).Text;
}

// Invitation role grants take effect at the activation instant, while Approval
// Route assignment resolution evaluates roles at 12:00 UTC of the submission
// date. Backdate the fixture grants so a same-day review flow resolves.
async function backdateReviewerRoleGrants(membershipId: string): Promise<void> {
  await withAdmin((admin) =>
    admin.membershipRole.updateMany({
      where: { membershipId, effectiveTo: null },
      data: { effectiveFrom: new Date('2026-01-01T00:00:00+08:00') },
    }),
  );
}

async function withAdmin<T>(work: (admin: PrismaClient) => Promise<T>): Promise<T> {
  getConfig();
  const adminUrl = process.env.DATABASE_E2E_ADMIN_URL ?? process.env.DATABASE_MIGRATION_OWNER_URL;
  if (!adminUrl) throw new Error('A worktree database owner URL is required for the fixture.');
  const admin = new PrismaClient({ datasources: { db: { url: adminUrl } } });
  try {
    return await work(admin);
  } finally {
    await admin.$disconnect();
  }
}

// Locking an Attendance Period goes through submission, review, and lock
// approvals that this journey does not cover. Record an already-locked version
// over the calculated days so a later cancellation meets a locked Work Date.
async function lockAttendancePeriod(input: {
  agencyId: string;
  employeeId: string;
  periodCode: string;
  approvalRouteVersionId: string;
  submitterMembershipId: string;
  reviewerMembershipId: string;
}): Promise<void> {
  await withAdmin(async (admin) => {
    const period = await admin.attendancePeriod.findFirstOrThrow({
      where: { agencyId: input.agencyId, code: input.periodCode },
    });
    const days = await admin.attendanceDay.findMany({
      where: {
        agencyId: input.agencyId,
        attendancePeriodId: period.id,
        employeeId: input.employeeId,
        isCurrent: true,
      },
      select: { id: true },
    });
    const now = new Date();
    const submission = await admin.employeeAttendanceSubmission.create({
      data: {
        agencyId: input.agencyId,
        attendancePeriodId: period.id,
        employeeId: input.employeeId,
        versionNo: 1,
        status: 'APPROVED',
        submittedByMembershipId: input.submitterMembershipId,
        submittedAt: now,
        reviewedByMembershipId: input.reviewerMembershipId,
        reviewedAt: now,
        reviewReason: 'Leave cancellation journey fixture.',
      },
    });
    const version = await admin.attendancePeriodVersion.create({
      data: {
        agencyId: input.agencyId,
        attendancePeriodId: period.id,
        versionNo: 1,
        status: 'LOCKED',
        approvalRouteVersionId: input.approvalRouteVersionId,
        submittedByMembershipId: input.submitterMembershipId,
        submittedAt: now,
        reviewedByMembershipId: input.reviewerMembershipId,
        reviewedAt: now,
        reviewReason: 'Leave cancellation journey fixture.',
        lockedByMembershipId: input.submitterMembershipId,
        lockedAt: now,
        reconciliation: { source: 'E2E_LEAVE_CANCELLATION_FIXTURE' },
      },
    });
    for (const { id: attendanceDayId } of days) {
      await admin.employeeAttendanceSubmissionDay.create({
        data: {
          agencyId: input.agencyId,
          employeeAttendanceSubmissionId: submission.id,
          attendanceDayId,
        },
      });
      await admin.attendancePeriodVersionDay.create({
        data: {
          agencyId: input.agencyId,
          attendancePeriodVersionId: version.id,
          employeeAttendanceSubmissionId: submission.id,
          attendanceDayId,
        },
      });
    }
    await admin.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT set_config('app.attendance_transition', 'on', true)`;
      await transaction.attendancePeriod.update({
        where: { id: period.id },
        data: { status: 'FINALIZED' },
      });
    });
  });
}

async function inviteReviewer(
  browser: Browser,
  page: Page,
  email: string,
): Promise<{ page: Page; membershipId: string }> {
  await page.goto('/users-access');
  await page.getByRole('button', { name: 'Invite user' }).click();
  const dialog = page.getByRole('dialog', { name: 'Invite user' });
  await dialog.getByLabel('Email address').fill(email);
  await dialog.getByRole('button', { name: 'Send invitation' }).click();
  await expect(page.getByRole('status').first()).toContainText(`Invitation sent to ${email}`);
  const mailText = await readMailpitMessage(
    email,
    'LingkodHR invitation for National Archives Coordination Office',
  );
  const activationUrl = /https?:\/\/[^\s]+\/invite\/[A-Za-z0-9_-]{43}/.exec(mailText)?.[0];
  if (!activationUrl)
    throw new Error('The reviewer invitation email did not contain an activation link.');
  const context = await browser.newContext();
  const reviewerPage = await context.newPage();
  await activateInvitation(reviewerPage, activationUrl, { name: 'Leave Reviewer' });
  const session = await apiBody<{ membershipId: string }>(
    await reviewerPage.request.get('/api/v1/auth/me', {
      headers: { origin: new URL(reviewerPage.url()).origin },
    }),
  );
  await backdateReviewerRoleGrants(session.membershipId);
  return { page: reviewerPage, membershipId: session.membershipId };
}

test('submits, reviews, withdraws, and applies whole and partial cancellation from the protected Leave register', async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signIn(page, MARISOL_EMAIL, { fresh: true });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Work queue' })).toBeVisible();

  const headers = { origin: new URL(page.url()).origin };
  const session = await apiBody<{ agencyId: string; membershipId: string }>(
    await page.request.get('/api/v1/auth/me', { headers }),
  );
  const agencyBase = `/api/v1/agencies/${session.agencyId}`;
  const leaveType = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/leave-types`, {
      headers,
      data: { catalogueCode: 'SPECIAL_PRIVILEGE_LEAVE' },
    }),
  );
  const version = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/leave-types/${leaveType.id}/policy-versions`, {
      headers,
      data: {
        effectiveDate: '2026-01-01',
        approvalRouteCode: leaveRouteCode,
        applicability: { profiles: ['ORDINARY_CIVILIAN_NGA'] },
        documentRequirements: {},
        reason: 'Activating Special Privilege Leave for Leave Application coverage.',
      },
    }),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${leaveType.id}/policy-versions/${version.id}/authorities`,
      {
        headers,
        data: {
          authorityClass: 'NATIONAL_RULE',
          documentId: nationalRuleDocumentId,
          citation: 'Omnibus Rules Implementing Book V of EO 292, Rule XVI',
        },
      },
    ),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${leaveType.id}/policy-versions/${version.id}/activate`,
      { headers, data: { reason: 'National rule verified for the Agency.' } },
    ),
  );
  const route = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/approval-routes`, {
      headers,
      data: {
        routeCode: leaveRouteCode,
        domain: 'leave',
        versionNo: 1,
        effectiveFrom: '2026-01-01',
        stepDefinition: {
          steps: [
            {
              stepNo: 1,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'approvals.requests.approve',
              approvePermission: 'approvals.requests.approve',
              returnPermission: 'approvals.requests.return',
              rejectPermission: 'approvals.requests.reject',
              assignment: { kind: 'MEMBERSHIP', membershipId: session.membershipId },
              requiresSeparateReview: false,
            },
          ],
        },
      },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/approval-routes/${route.id}/activate`, {
      headers,
      data: { reason: 'Approval route verified for Leave Application coverage.' },
    }),
  );
  const employees = await apiBody<{ employees: Array<{ id: string; employeeNumber: string }> }>(
    await page.request.get(`${agencyBase}/employees`, { headers }),
  );
  const employee = employees.employees.find(({ employeeNumber }) => employeeNumber === 'E2E-0001');
  if (!employee) throw new Error('The E2E-0001 Employee fixture is missing.');
  const documentVersions = await apiBody<{
    documents: Array<{ documentId: string; version: { id: string } }>;
  }>(await page.request.get(`${agencyBase}/documents/versions`, { headers }));
  const formTemplate = documentVersions.documents.find(
    ({ documentId }) => documentId === nationalRuleDocumentId,
  );
  if (!formTemplate) throw new Error('The national rule Document Version fixture is missing.');

  await page.goto('/leave-applications');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Leave Applications', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Prepare Leave Application' }).click();
  const prepare = page.getByRole('region', { name: 'Prepare Leave Application' });
  await prepare.getByLabel('Employee').selectOption(employee.id);
  await prepare.getByLabel('Leave type').selectOption(leaveType.id);
  await prepare.getByRole('button', { name: 'Prepare Leave Application' }).click();
  const detail = page.getByRole('region', { name: 'Alex Rivera', exact: true });
  await expect(detail).toContainText('The Leave Application draft was prepared.');
  await expect(detail).toContainText('DRAFT');

  await detail.getByLabel('Reason').fill('Rest and recreation leave for the E2E fixture.');
  await detail.getByLabel('Commutation').selectOption('NOT_REQUESTED');
  await detail.getByLabel('Period start').fill('2026-06-01');
  await detail.getByLabel('Period end').fill('2026-06-03');
  await detail.getByRole('button', { name: 'Add evidence' }).click();
  await detail.getByLabel('Evidence Document ID').fill(nationalRuleDocumentId);
  await detail.getByLabel('Evidence purpose').selectOption('SIGNED_LEAVE_APPLICATION_FORM');
  await detail.getByRole('button', { name: 'Save draft' }).click();
  await expect(detail).toContainText('The Leave Application draft was saved.');

  await detail.getByRole('button', { name: 'Check eligibility' }).click();
  const eligibility = detail.getByRole('region', { name: 'Eligibility' });
  await expect(eligibility).toContainText('ELIGIBLE');
  await expect(eligibility).toContainText('3');

  await detail.getByLabel('Form template Document Version ID').fill(formTemplate.version.id);
  await detail.getByLabel('Attestation').selectOption('SIGNED_DOCUMENT');
  await detail.getByLabel('Signed document ID').fill(nationalRuleDocumentId);
  await detail.getByLabel('Received at').fill('2026-06-01T09:00');
  await detail.getByRole('button', { name: 'Submit application' }).click();
  await expect(detail).toContainText('The Leave Application was submitted.');
  await expect(detail).toContainText('SUBMITTED');
  await expect(detail).toContainText('Version 1');

  await detail
    .getByLabel('Withdrawal reason')
    .fill('Withdrawn by the recorder for the E2E fixture.');
  await detail
    .getByLabel('Withdrawal evidence Document ID (optional)')
    .fill(nationalRuleDocumentId);
  await detail.getByRole('button', { name: 'Withdraw application' }).click();
  await expect(detail).toContainText('The Leave Application was withdrawn.');
  await expect(detail).toContainText('WITHDRAWN');

  const certifier = await inviteReviewer(
    browser,
    page,
    `leave-certifier-${Date.now()}@example.test`,
  );
  const decider = await inviteReviewer(browser, page, `leave-decider-${Date.now()}@example.test`);

  const reviewVersion = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/leave-types/${leaveType.id}/policy-versions`, {
      headers,
      data: {
        effectiveDate: '2026-02-01',
        approvalRouteCode: reviewRouteCode,
        applicability: { profiles: ['ORDINARY_CIVILIAN_NGA'] },
        documentRequirements: {},
        reason: 'Adopting the three-step review route for Leave Application coverage.',
      },
    }),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${leaveType.id}/policy-versions/${reviewVersion.id}/authorities`,
      {
        headers,
        data: {
          authorityClass: 'NATIONAL_RULE',
          documentId: nationalRuleDocumentId,
          citation: 'Omnibus Rules Implementing Book V of EO 292, Rule XVI',
        },
      },
    ),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${leaveType.id}/policy-versions/${reviewVersion.id}/activate`,
      { headers, data: { reason: 'National rule verified for the Agency.' } },
    ),
  );
  const reviewRoute = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/approval-routes`, {
      headers,
      data: {
        routeCode: reviewRouteCode,
        domain: 'leave',
        versionNo: 1,
        effectiveFrom: '2026-02-01',
        stepDefinition: {
          steps: [
            {
              stepNo: 1,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'leave.credits.certify',
              assignment: { kind: 'MEMBERSHIP', membershipId: certifier.membershipId },
              requiresSeparateReview: true,
            },
            {
              stepNo: 2,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'leave.applications.recommend',
              assignment: { kind: 'MEMBERSHIP', membershipId: decider.membershipId },
              requiresSeparateReview: true,
            },
            {
              stepNo: 3,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'leave.applications.approve',
              assignment: { kind: 'MEMBERSHIP', membershipId: decider.membershipId },
              requiresSeparateReview: true,
            },
          ],
        },
      },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/approval-routes/${reviewRoute.id}/activate`, {
      headers,
      data: { reason: 'Three-step review route verified for Leave Application coverage.' },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/leave-accounts`, {
      headers,
      data: {
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        effectiveDate: '2026-02-01',
        openingQuantity: 5,
        evidenceDocumentId: nationalRuleDocumentId,
        reason: 'Opening Special Privilege Leave credits for the review flow.',
      },
    }),
  );
  const reviewApplication = await apiBody<{ application: { id: string } }>(
    await page.request.post(`${agencyBase}/leave-applications`, {
      headers,
      data: { employeeId: employee.id, leaveTypeId: leaveType.id },
    }),
  );
  const reviewApplicationId = reviewApplication.application.id;
  await apiBody(
    await page.request.patch(`${agencyBase}/leave-applications/${reviewApplicationId}`, {
      headers,
      data: {
        reason: 'Special privilege leave for the review flow.',
        commutationChoice: 'NOT_REQUESTED',
        periods: [{ dateFrom: '2026-06-01', dateTo: '2026-06-03' }],
        documents: [
          { documentId: nationalRuleDocumentId, purposeCode: 'SIGNED_LEAVE_APPLICATION_FORM' },
        ],
      },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/leave-applications/${reviewApplicationId}/submission`, {
      headers,
      data: {
        formTemplateDocumentVersionId: formTemplate.version.id,
        attestation: {
          type: 'SIGNED_DOCUMENT',
          documentId: nationalRuleDocumentId,
          receivedAt: '2026-06-01T09:00:00.000+08:00',
        },
      },
    }),
  );

  await page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const reviewDetail = page.getByRole('region', { name: 'Alex Rivera', exact: true });
  await expect(reviewDetail).toContainText('SUBMITTED');
  await reviewDetail.getByRole('button', { name: 'Send for certification' }).click();
  const routing = page.getByRole('region', { name: 'Send for credit certification' });
  await routing.getByRole('button', { name: 'Send for certification' }).click();
  await expect(reviewDetail).toContainText(
    'The Leave Application was sent for credit certification.',
  );
  await expect(reviewDetail).toContainText('FOR_CERTIFICATION');

  await certifier.page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const certifierDetail = certifier.page.getByRole('region', {
    name: 'Alex Rivera',
    exact: true,
  });
  await certifierDetail.getByRole('button', { name: 'Certify credits' }).click();
  const certification = certifier.page.getByRole('region', { name: 'Certify leave credits' });
  await certification.getByRole('button', { name: 'Certify credits' }).click();
  await expect(certifierDetail).toContainText('The leave credits were certified.');
  await expect(certifierDetail).toContainText('FOR_RECOMMENDATION');
  const certifiedRow = certifierDetail
    .getByRole('row')
    .filter({ hasText: 'SPECIAL_PRIVILEGE_LEAVE' });
  await expect(certifiedRow).toContainText('5');
  await expect(certifiedRow).toContainText('3');
  await expect(certifiedRow).toContainText('2');

  await decider.page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const deciderDetail = decider.page.getByRole('region', { name: 'Alex Rivera', exact: true });
  await deciderDetail.getByRole('button', { name: 'Recommend' }).click();
  const recommendation = decider.page.getByRole('region', {
    name: 'Recommend the Leave Application',
  });
  await recommendation.getByRole('button', { name: 'Record recommendation' }).click();
  await expect(deciderDetail).toContainText('The recommendation was recorded.');
  await expect(deciderDetail).toContainText('FOR_APPROVAL');

  await deciderDetail.getByRole('button', { name: 'Approve' }).click();
  const decision = decider.page.getByRole('region', { name: 'Record the final decision' });
  await decision.getByLabel('Approve the full requested quantity').uncheck();
  await expect(decision).toContainText('Charges certified leave credits');
  await decision.getByLabel('Approved quantity').fill('2');
  await decision.getByRole('button', { name: 'Approve application' }).click();
  await expect(deciderDetail).toContainText('The Leave Application was approved.');
  await expect(deciderDetail).toContainText('APPROVED');
  await expect(deciderDetail).toContainText('Approved allocation');
  await expect(deciderDetail).toContainText('leave account 2 working day');

  // Request and decide a Leave Cancellation over the approved allocation.
  const cancellationRoute = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/approval-routes`, {
      headers,
      data: {
        routeCode: 'LEAVE_CANCELLATION',
        domain: 'leave',
        versionNo: 1,
        effectiveFrom: '2026-01-01',
        stepDefinition: {
          steps: [
            {
              stepNo: 1,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'leave.applications.cancel',
              approvePermission: 'leave.applications.cancel',
              rejectPermission: 'leave.applications.reject_cancel',
              assignment: { kind: 'MEMBERSHIP', membershipId: decider.membershipId },
              requiresSeparateReview: true,
            },
          ],
        },
      },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/approval-routes/${cancellationRoute.id}/activate`, {
      headers,
      data: { reason: 'Leave Cancellation route verified for Leave Application coverage.' },
    }),
  );

  await page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const requesterDetail = page.getByRole('region', { name: 'Alex Rivera', exact: true });
  await requesterDetail.getByRole('button', { name: 'Request cancellation' }).click();
  const cancelRequest = page.getByRole('region', { name: 'Request cancellation', exact: true });
  await cancelRequest.getByLabel('Cancellation scope').selectOption('PARTIAL');
  await cancelRequest.getByRole('checkbox', { name: /Cancel .* leave account/ }).check();
  await cancelRequest.getByLabel('Cancelled from').fill('2026-06-03');
  await cancelRequest.getByLabel('Cancelled to').fill('2026-06-03');
  await cancelRequest.getByLabel('Cancelled quantity').fill('1');
  await cancelRequest.getByLabel('Cancellation reason').fill('Return to duty on the last day.');
  await cancelRequest
    .getByLabel('Cancellation evidence Document ID (optional)')
    .fill(nationalRuleDocumentId);
  await cancelRequest.getByRole('button', { name: 'Submit cancellation request' }).click();
  await expect(requesterDetail).toContainText('The cancellation was requested.');
  await expect(requesterDetail).toContainText('CANCEL_REQUESTED');
  const requestedCancellation = requesterDetail.getByRole('article', {
    name: /Cancellation requested/,
  });
  await expect(requestedCancellation).toContainText('partial cancellation');
  await expect(requestedCancellation).toContainText('Decision requested');
  await expect(requestedCancellation).toContainText('Effect not ready');
  await expect(requestedCancellation).toContainText('leave account 1 working day');
  await expect(requestedCancellation).toContainText('Return to duty on the last day.');

  await decider.page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const cancelDeciderDetail = decider.page.getByRole('region', {
    name: 'Alex Rivera',
    exact: true,
  });
  await cancelDeciderDetail.getByRole('button', { name: 'Reject cancellation' }).click();
  const rejectCancellation = decider.page.getByRole('region', { name: 'Decide the cancellation' });
  await rejectCancellation.getByLabel('Reason').fill('The leave remains needed for coverage.');
  await rejectCancellation.getByRole('button', { name: 'Reject cancellation' }).click();
  await expect(cancelDeciderDetail).toContainText('The cancellation was rejected.');
  const snapshot = cancelDeciderDetail.getByRole('region', { name: /^Alex Rivera · / });
  await expect(snapshot.getByText('APPROVED', { exact: true })).toBeVisible();
  await expect(
    cancelDeciderDetail.getByRole('article', { name: /Cancellation requested/ }),
  ).toContainText('Decision rejected');

  await page.goto(`/leave-applications?record=${reviewApplicationId}`);
  await requesterDetail.getByRole('button', { name: 'Request cancellation' }).click();
  const wholeRequest = page.getByRole('region', { name: 'Request cancellation', exact: true });
  await wholeRequest.getByLabel('Cancellation reason').fill('Leave no longer required.');
  await wholeRequest
    .getByLabel('Cancellation evidence Document ID (optional)')
    .fill(nationalRuleDocumentId);
  await wholeRequest.getByRole('button', { name: 'Submit cancellation request' }).click();
  await expect(requesterDetail).toContainText('The cancellation was requested.');

  await decider.page.goto(`/leave-applications?record=${reviewApplicationId}`);
  await cancelDeciderDetail.getByRole('button', { name: 'Approve cancellation' }).click();
  const approveCancellation = decider.page.getByRole('region', { name: 'Decide the cancellation' });
  await approveCancellation.getByRole('button', { name: 'Approve cancellation' }).click();
  await expect(cancelDeciderDetail).toContainText(
    'The cancellation was approved; its effects are pending.',
  );
  await expect(snapshot.getByText('CANCEL_REQUESTED', { exact: true })).toBeVisible();
  const approvedCancellation = cancelDeciderDetail
    .getByRole('article', { name: /Cancellation requested/ })
    .last();
  await expect(approvedCancellation).toContainText('whole cancellation');
  await expect(approvedCancellation).toContainText('Decision approved');
  await expect(approvedCancellation).toContainText('Effect pending');
  await expect(approvedCancellation).toContainText('no ledger, commitment, or Attendance change');
  await page.goto(`/leave-applications?record=${reviewApplicationId}`);
  const applyDetail = page.getByRole('region', { name: 'Alex Rivera', exact: true });
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(applyDetail).toContainText('The cancellation was applied.');
  await expect(applyDetail.getByText('CANCELLED', { exact: true })).toBeVisible();
  const appliedCancellation = applyDetail
    .getByRole('article', { name: /Cancellation requested/ })
    .last();
  await expect(appliedCancellation).toContainText('Effect applied');
  await expect(appliedCancellation).toContainText('Commitment released');
  await expect(appliedCancellation).not.toContainText(
    'no ledger, commitment, or Attendance change',
  );
  await page.reload();
  await expect(appliedCancellation).toContainText('Effect applied');
  await expect(
    applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }),
  ).toHaveCount(0);

  async function approveApplication(
    periods: Array<{ dateFrom: string; dateTo: string }>,
    kind = { leaveTypeId: leaveType.id, reason: 'Two days of special privilege leave.' },
  ) {
    const partialApplication = await apiBody<{ application: { id: string } }>(
      await page.request.post(`${agencyBase}/leave-applications`, {
        headers,
        data: { employeeId: employee.id, leaveTypeId: kind.leaveTypeId },
      }),
    );
    const partialBase = `${agencyBase}/leave-applications/${partialApplication.application.id}`;
    await apiBody(
      await page.request.patch(partialBase, {
        headers,
        data: {
          reason: kind.reason,
          commutationChoice: 'NOT_REQUESTED',
          periods,
          documents: [
            { documentId: nationalRuleDocumentId, purposeCode: 'SIGNED_LEAVE_APPLICATION_FORM' },
          ],
        },
      }),
    );
    await apiBody(
      await page.request.post(`${partialBase}/submission`, {
        headers,
        data: {
          formTemplateDocumentVersionId: formTemplate.version.id,
          attestation: {
            type: 'SIGNED_DOCUMENT',
            documentId: nationalRuleDocumentId,
            receivedAt: '2026-06-01T09:00:00.000+08:00',
          },
        },
      }),
    );
    await apiBody(await page.request.post(`${partialBase}/routing`, { headers }));
    await apiBody(
      await certifier.page.request.post(`${partialBase}/certification`, { headers, data: {} }),
    );
    await apiBody(
      await decider.page.request.post(`${partialBase}/recommendation`, {
        headers,
        data: { outcome: 'RECOMMEND_APPROVAL' },
      }),
    );
    const partialApproved = await apiBody<{
      versions: Array<{ id: string; approvalAllocation: { lines: Array<{ id: string }> } }>;
    }>(
      await decider.page.request.post(`${partialBase}/decision`, {
        headers,
        data: { decision: 'APPROVE' },
      }),
    );
    return {
      application: partialApplication.application,
      base: partialBase,
      approved: partialApproved,
    };
  }
  const {
    application: partialApplication,
    base: partialBase,
    approved: partialApproved,
  } = await approveApplication([{ dateFrom: '2026-06-08', dateTo: '2026-06-09' }]);
  const partialRequested = await apiBody<{ cancellations: Array<{ id: string }> }>(
    await page.request.post(`${partialBase}/cancellation-requests`, {
      headers,
      data: {
        scopeType: 'PARTIAL',
        reason: 'Return to duty early.',
        evidenceDocumentId: nationalRuleDocumentId,
        scopes: [
          {
            allocationLineId: partialApproved.versions.at(-1)!.approvalAllocation.lines[0]!.id,
            dateFrom: '2026-06-09',
            dateTo: '2026-06-09',
            quantity: '1',
          },
        ],
      },
    }),
  );
  await apiBody(
    await decider.page.request.post(`${partialBase}/cancellation-decisions`, {
      headers,
      data: { decision: 'APPROVE' },
    }),
  );
  await page.goto(`/leave-applications?record=${partialApplication.id}`);
  const partialArticle = applyDetail.getByRole('article', { name: /Cancellation requested/ });
  await expect(partialArticle).toContainText('partial cancellation');
  const attemptKeys: Array<string | null> = [];
  const applyUrl = `**/leave-applications/${partialApplication.id}/cancellations/${partialRequested.cancellations[0]!.id}/apply`;
  await page.route(applyUrl, async (route) => {
    attemptKeys.push(route.request().headers()['idempotency-key'] ?? null);
    if (attemptKeys.length === 1) {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { message: 'Temporary connection failure. Retry the cancellation.' },
        }),
      });
    } else await route.continue();
  });
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(applyDetail).toContainText('Temporary connection failure. Retry the cancellation.');
  await expect(partialArticle).toContainText('Effect pending');
  await expect(applyDetail.getByText('CANCEL_REQUESTED', { exact: true })).toBeVisible();
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(partialArticle).toContainText('Effect applied');
  await expect(partialArticle).toContainText('Commitment released');
  await expect(applyDetail.getByText('CANCELLED', { exact: true })).toBeVisible();
  expect(attemptKeys).toEqual([
    `LEAVE_CANCELLATION_APPLY:${partialRequested.cancellations[0]!.id}`,
    `LEAVE_CANCELLATION_APPLY:${partialRequested.cancellations[0]!.id}`,
  ]);
  await page.unroute(applyUrl);
  const { application: postingApplication, approved: postingApproved } = await approveApplication([
    { dateFrom: '2026-06-10', dateTo: '2026-06-11' },
  ]);
  const postingApplicationId = postingApplication.id;
  await decider.page.goto(`/leave-applications?record=${postingApplicationId}`);
  await expect(deciderDetail.getByRole('region', { name: 'Posting effects' })).toHaveCount(0);
  const approverPosting = await decider.page.request.post(
    `${agencyBase}/leave-applications/${postingApplicationId}/posting`,
    {
      headers: {
        origin: new URL(decider.page.url()).origin,
        'Idempotency-Key': 'posting-separation',
      },
      data: {},
    },
  );
  expect(approverPosting.status()).toBe(403);
  await certifier.page.goto(`/leave-applications?record=${postingApplicationId}`);
  await certifierDetail.getByRole('button', { name: 'Post leave' }).click();
  await expect(certifierDetail).toContainText('The Leave Application was posted.');
  await expect(certifierDetail).toContainText('POSTED');
  const effects = certifierDetail.getByRole('region', { name: 'Posting effects' });
  await expect(effects).toContainText('Leave Ledger Entry');
  await expect(effects).toContainText('Attendance input');
  await expect(certifierDetail.getByRole('button', { name: 'Post leave' })).toHaveCount(0);

  // Partial cancellation of posted leave reverses the entry, replaces the retained
  // day, and hands Attendance a successor input while the period is unlocked.
  const postingBase = `${agencyBase}/leave-applications/${postingApplicationId}`;
  await apiBody(
    await page.request.post(`${postingBase}/cancellation-requests`, {
      headers,
      data: {
        scopeType: 'PARTIAL',
        reason: 'Recalled to duty on the second posted day.',
        evidenceDocumentId: nationalRuleDocumentId,
        scopes: [
          {
            allocationLineId: postingApproved.versions.at(-1)!.approvalAllocation.lines[0]!.id,
            dateFrom: '2026-06-11',
            dateTo: '2026-06-11',
            quantity: '1',
          },
        ],
      },
    }),
  );
  await apiBody(
    await decider.page.request.post(`${postingBase}/cancellation-decisions`, {
      headers,
      data: { decision: 'APPROVE' },
    }),
  );
  await page.goto(`/leave-applications?record=${postingApplicationId}`);
  const postedCancellation = applyDetail.getByRole('article', { name: /Cancellation requested/ });
  await expect(postedCancellation).toContainText('Effect pending');
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(applyDetail).toContainText('The cancellation was applied.');
  await expect(applyDetail.getByText('CANCELLED', { exact: true })).toBeVisible();
  await expect(postedCancellation).toContainText('Effect applied');
  const postedEffects = postedCancellation.getByRole('list', {
    name: 'Applied cancellation effects',
  });
  await expect(postedEffects).toContainText('Leave Ledger reversal · posted');
  await expect(postedEffects).toContainText('Leave Ledger replacement · posted');
  await expect(postedEffects).toContainText('Attendance successor input · recalculated');
  await expect(applyDetail.getByRole('region', { name: 'Posting effects' })).toContainText(
    'Leave Ledger Entry',
  );

  // Cancelling posted leave inside a locked Attendance Period hands Attendance a
  // Locked Attendance adjustment that waits for a different HR Administrator.
  const postedLeaveRoute = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/approval-routes`, {
      headers,
      data: {
        routeCode: 'ATTENDANCE_CORRECTION_POSTED_LEAVE',
        domain: 'attendance',
        versionNo: 1,
        effectiveFrom: '2026-01-01',
        stepDefinition: {
          steps: [
            {
              stepNo: 1,
              stepMode: 'SEQUENTIAL',
              requiredPermission: 'attendance.corrections.authorize_locked',
              approvePermission: 'attendance.corrections.authorize_locked',
              returnPermission: 'attendance.corrections.authorize_locked',
              rejectPermission: 'attendance.corrections.authorize_locked',
              assignment: { kind: 'MEMBERSHIP', membershipId: certifier.membershipId },
              requiresSeparateReview: false,
            },
          ],
        },
      },
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/approval-routes/${postedLeaveRoute.id}/activate`, {
      headers,
      data: { reason: 'Approval route verified for locked posted-leave handoff coverage.' },
    }),
  );
  const { application: lockedApplication } = await approveApplication([
    { dateFrom: '2026-06-15', dateTo: '2026-06-16' },
  ]);
  const lockedBase = `${agencyBase}/leave-applications/${lockedApplication.id}`;
  await apiBody(
    await certifier.page.request.post(`${lockedBase}/posting`, {
      headers: {
        origin: new URL(certifier.page.url()).origin,
        'Idempotency-Key': `posting-locked:${lockedApplication.id}`,
      },
      data: {},
    }),
  );
  await apiBody(
    await page.request.post(`${agencyBase}/attendance-days/calculate`, {
      headers,
      data: {
        periodCode: 'E2E-LEAVE-LOCKED-2026-06',
        dateFrom: '2026-06-15',
        dateTo: '2026-06-19',
        employeeIds: [employee.id],
      },
    }),
  );
  await lockAttendancePeriod({
    agencyId: session.agencyId,
    employeeId: employee.id,
    periodCode: 'E2E-LEAVE-LOCKED-2026-06',
    approvalRouteVersionId: route.id,
    submitterMembershipId: session.membershipId,
    reviewerMembershipId: decider.membershipId,
  });
  await apiBody(
    await page.request.post(`${lockedBase}/cancellation-requests`, {
      headers,
      data: {
        scopeType: 'WHOLE',
        reason: 'Recalled to duty for the whole posted leave.',
        evidenceDocumentId: nationalRuleDocumentId,
      },
    }),
  );
  await apiBody(
    await decider.page.request.post(`${lockedBase}/cancellation-decisions`, {
      headers,
      data: { decision: 'APPROVE' },
    }),
  );
  await page.goto(`/leave-applications?record=${lockedApplication.id}`);
  const lockedCancellation = applyDetail.getByRole('article', { name: /Cancellation requested/ });
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(applyDetail).toContainText(
    'Attendance is not corrected until an HR Administrator authorizes the Locked Attendance adjustment.',
  );
  await expect(applyDetail).not.toContainText('The cancellation was applied.');
  const lockedEffects = lockedCancellation.getByRole('list', {
    name: 'Applied cancellation effects',
  });
  await expect(lockedEffects).toContainText(
    'Locked Attendance adjustment · awaiting HR Administrator authorization',
  );
  await expect(lockedEffects).toContainText('Leave Ledger reversal · posted');
  await page.reload();
  await expect(lockedEffects).toContainText(
    'Locked Attendance adjustment · awaiting HR Administrator authorization',
  );

  // Leave without pay reaches Payroll as a Payroll Input, and the workspace reads the status
  // Payroll reports for it, then for its cancellation (#630).
  const withoutPay = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/leave-types`, {
      headers,
      data: { catalogueCode: 'LEAVE_WITHOUT_PAY' },
    }),
  );
  const withoutPayVersion = await apiBody<{ id: string }>(
    await page.request.post(`${agencyBase}/leave-types/${withoutPay.id}/policy-versions`, {
      headers,
      data: {
        effectiveDate: '2026-02-01',
        approvalRouteCode: reviewRouteCode,
        applicability: { profiles: ['ORDINARY_CIVILIAN_NGA'] },
        documentRequirements: {},
        reason: 'Adopting leave without pay for Leave Application coverage.',
      },
    }),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${withoutPay.id}/policy-versions/${withoutPayVersion.id}/authorities`,
      {
        headers,
        data: {
          authorityClass: 'NATIONAL_RULE',
          documentId: nationalRuleDocumentId,
          citation: 'CSC MC No. 41, s. 1998, section 50',
        },
      },
    ),
  );
  await apiBody(
    await page.request.post(
      `${agencyBase}/leave-types/${withoutPay.id}/policy-versions/${withoutPayVersion.id}/activate`,
      { headers, data: { reason: 'National rule verified for the Agency.' } },
    ),
  );
  const {
    application: unpaidApplication,
    base: unpaidBase,
    approved: unpaidApproved,
  } = await approveApplication([{ dateFrom: '2026-07-06', dateTo: '2026-07-07' }], {
    leaveTypeId: withoutPay.id,
    reason: 'Two days of leave without pay.',
  });
  const unpaidVersion = unpaidApproved.versions.at(-1)!;
  const unpaidKey = `leave-posting:${unpaidVersion.id}:${unpaidVersion.approvalAllocation.lines[0]!.id}:payroll`;

  // Payroll already holds a different input under the posting's key, so it refuses for good.
  const conflicting = await withAdmin((admin) =>
    admin.$transaction(async (transaction) => {
      // A fixture row standing in for an earlier, different submission under the same key.
      await transaction.$executeRawUnsafe("SET LOCAL session_replication_role = 'replica'");
      return transaction.payrollInput.create({
        data: {
          agencyId: session.agencyId,
          employeeId: employee.id,
          sourceModule: 'LEAVE',
          inputKind: 'LEAVE_WITHOUT_PAY',
          sourceKey: unpaidKey,
          sourceType: 'LeavePosting',
          sourceId: unpaidApplication.id,
          effectiveDate: new Date('2026-07-06'),
          quantity: '1',
          status: 'PENDING',
          payloadSnapshot: { unitCode: 'WORKING_DAY' },
          payloadHash: 'e2e-conflicting-leave-without-pay',
        },
        select: { id: true },
      });
    }),
  );
  await certifier.page.goto(`/leave-applications?record=${unpaidApplication.id}`);
  await certifierDetail.getByRole('button', { name: 'Post leave' }).click();
  await expect(certifierDetail).toContainText(
    'Payroll refused, blocking: Payroll rejected leave without pay from 2026-07-06 to 2026-07-07',
  );
  await expect(certifierDetail).toContainText('The Leave Application remains approved.');
  await expect(
    certifierDetail
      .getByRole('region', { name: /^Alex Rivera · / })
      .getByText('APPROVED', { exact: true }),
  ).toBeVisible();
  await withAdmin((admin) =>
    admin.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe("SET LOCAL session_replication_role = 'replica'");
      await transaction.payrollInput.delete({ where: { id: conflicting.id } });
    }),
  );

  // Once Payroll accepts it, the posting names the input and reads it as pending, never done.
  await certifierDetail.getByRole('button', { name: 'Post leave' }).click();
  await expect(certifierDetail).toContainText('The Leave Application was posted.');
  const unpaidDetail = await apiBody<{
    versions: Array<{
      posting: {
        effects: Array<{
          effectKind: string;
          ownerRecordId: string;
          payrollHandoff: { status: string } | null;
        }>;
      } | null;
    }>;
  }>(await page.request.get(unpaidBase, { headers }));
  const unpaidInput = unpaidDetail.versions
    .at(-1)!
    .posting!.effects.find(({ effectKind }) => effectKind === 'PAYROLL_INPUT')!;
  expect(unpaidInput.payrollHandoff?.status).toBe('PENDING');
  const unpaidEffects = certifierDetail.getByRole('region', { name: 'Posting effects' });
  await expect(unpaidEffects).toContainText('Leave without pay sent to Payroll');
  await expect(unpaidEffects).toContainText('Pending');
  await expect(unpaidEffects).toContainText(`Payroll Input ${unpaidInput.ownerRecordId}`);
  await expect(unpaidEffects).toContainText('Payroll accepted it; no payroll has used it yet.');

  // A live payroll uses the input when the cancellation withdraws it, so the correction stays
  // pending until that payroll is recalculated.
  const livePeriodCode = `E2E-LWOP-LIVE-${Date.now()}`;
  const livePeriod = await withAdmin((admin) =>
    admin.$transaction(async (transaction) => {
      // A fixture period standing in for a calculation Payroll's own journey runs.
      await transaction.$executeRawUnsafe("SET LOCAL session_replication_role = 'replica'");
      return transaction.payrollPeriod.create({
        data: {
          agencyId: session.agencyId,
          code: livePeriodCode,
          runType: 'SPECIAL',
          periodFrom: new Date('2026-07-01'),
          periodTo: new Date('2026-07-15'),
          cutoffAt: new Date(),
          paymentDate: new Date('2026-07-15'),
          status: 'FOR_REVIEW',
          calculationVersion: 1,
        },
        select: { id: true },
      });
    }),
  );
  await apiBody(
    await page.request.post(`${unpaidBase}/cancellation-requests`, {
      headers,
      data: {
        scopeType: 'WHOLE',
        reason: 'Returned to duty before the unpaid leave.',
        evidenceDocumentId: nationalRuleDocumentId,
      },
    }),
  );
  await apiBody(
    await decider.page.request.post(`${unpaidBase}/cancellation-decisions`, {
      headers,
      data: { decision: 'APPROVE' },
    }),
  );
  await page.goto(`/leave-applications?record=${unpaidApplication.id}`);
  const unpaidCancellation = applyDetail.getByRole('article', { name: /Cancellation requested/ });
  await applyDetail.getByRole('button', { name: 'Apply cancellation', exact: true }).click();
  await expect(applyDetail).toContainText(
    'The Leave effects were applied. Payroll has not finished correcting its input.',
  );
  await expect(applyDetail).not.toContainText('The cancellation was applied.');
  const unpaidCorrections = unpaidCancellation.getByRole('list', {
    name: 'Applied cancellation effects',
  });
  const correction = unpaidCorrections.getByRole('listitem').filter({
    hasText: 'Payroll correction',
  });
  await expect(correction).toContainText('Pending');
  await expect(correction).toContainText(`Payroll Input ${unpaidInput.ownerRecordId}`);
  // Every live payroll uses it, the seeded review period included, and each is named.
  await expect(correction).toContainText(
    new RegExp(
      `Payroll cancelled the input, but Payroll Periods? [^.]*${livePeriodCode}[^.]* blocked until recalculated\\.`,
    ),
  );
  await expect(correction).not.toContainText('Withdrawn');
  await expect(unpaidCancellation).toContainText('Payroll has not finished correcting its input.');

  // Recalculating moves a payroll to a version without the input; once none is blocked, the
  // correction is done. The live period moves to version 2, and the seeded review period's block
  // is removed so later journeys find that fixture as seeded.
  await withAdmin((admin) =>
    admin.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe("SET LOCAL session_replication_role = 'replica'");
      await transaction.payrollPeriod.update({
        where: { id: livePeriod.id },
        data: { calculationVersion: 2 },
      });
      await transaction.payrollException.deleteMany({
        where: {
          agencyId: session.agencyId,
          exceptionType: 'PAYROLL_INPUT_WITHDRAWN',
          payrollPeriodId: { not: livePeriod.id },
          details: { path: ['payrollInputId'], equals: unpaidInput.ownerRecordId },
        },
      });
    }),
  );
  await page.reload();
  await expect(correction).toContainText('Withdrawn');
  await expect(correction).toContainText('Payroll cancelled the input, and no payroll uses it.');
  await expect(unpaidCancellation).toContainText(
    'The cancellation was applied and the application is cancelled.',
  );
  await expect(applyDetail.getByRole('region', { name: 'Posting effects' })).toContainText(
    'Cancelled',
  );
  // Leave no live payroll behind for later journeys.
  await withAdmin((admin) =>
    admin.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe("SET LOCAL session_replication_role = 'replica'");
      await transaction.payrollException.deleteMany({ where: { payrollPeriodId: livePeriod.id } });
      await transaction.payrollPeriod.delete({ where: { id: livePeriod.id } });
    }),
  );
});
