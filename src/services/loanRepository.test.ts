import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_LOAN_CONFIG,
  computeLoanSummary,
} from '../lib/amortization';
import { buildWhatsAppShareMessage } from '../lib/exportUtils';
import {
  DEMO_ADMIN_CREDENTIALS,
  fetchLoanData,
  getAdminSession,
  resetAllPayments,
  revertInstallmentPayment,
  saveInstallmentPayment,
  signInAdmin,
  signOutAdmin,
  updateLoanConfig,
} from './loanRepository';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('Loan Repository (Demo Mode & Real-Time State Transitions)', () => {
  beforeEach(() => {
    const memoryStorage = createMemoryStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryStorage,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'window', {
      value: {
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      configurable: true,
    });
  });

  it('auto-seeds 19 exact installments and default PIN config when storage is empty', async () => {
    const snapshot = await fetchLoanData();
    expect(snapshot.needsCloudSeed).toBe(false);
    expect(snapshot.config).toEqual(DEFAULT_LOAN_CONFIG);
    expect(snapshot.installments).toHaveLength(19);
    expect(snapshot.installments[0].status).toBe('NEXT');
    expect(snapshot.installments[1].status).toBe('PENDING');
  });

  it('records and reverts installment payments while updating NEXT status automatically', async () => {
    const initial = await fetchLoanData();

    const afterPay1 = await saveInstallmentPayment(
      {
        installmentNumber: 1,
        paidDate: '2026-12-16',
        paidAmount: 500,
        operationCode: 'Yape - Op. 482910',
        receiptUrl: null,
      },
      initial.installments,
    );

    expect(afterPay1[0].status).toBe('PAID');
    expect(afterPay1[0].operationCode).toBe('Yape - Op. 482910');
    expect(afterPay1[1].status).toBe('NEXT');
    expect(afterPay1[2].status).toBe('PENDING');

    const summaryAfterPay1 = computeLoanSummary(afterPay1, initial.config);
    expect(summaryAfterPay1.paidInstallmentsCount).toBe(1);
    expect(summaryAfterPay1.recoveredCapital).toBe(200);
    expect(summaryAfterPay1.pendingBalance).toBe(5800);

    const afterRevert1 = await revertInstallmentPayment(1, afterPay1);
    expect(afterRevert1[0].status).toBe('NEXT');
    expect(afterRevert1[0].paidDate).toBeNull();
    expect(afterRevert1[0].operationCode).toBeNull();
    expect(afterRevert1[1].status).toBe('PENDING');
  });

  it('validates 4-digit access PIN updates and WhatsApp message formatting', async () => {
    await expect(
      updateLoanConfig({
        ...DEFAULT_LOAN_CONFIG,
        pinEnabled: true,
        accessPin: '12',
      }),
    ).rejects.toThrow();

    const updated = await updateLoanConfig({
      ...DEFAULT_LOAN_CONFIG,
      pinEnabled: true,
      accessPin: '5678',
      borrowerName: 'Carlos Mendoza',
    });

    const snapshot = await fetchLoanData();
    expect(snapshot.config.accessPin).toBe('5678');
    expect(snapshot.config.borrowerName).toBe('Carlos Mendoza');

    const summary = computeLoanSummary(snapshot.installments, updated);
    const msgWithPin = buildWhatsAppShareMessage(updated, summary, 'https://prestamo.app/');
    expect(msgWithPin).toContain('https://prestamo.app/');
    expect(msgWithPin).toContain('5678');
    expect(msgWithPin).toContain('Carlos Mendoza');

    const withoutPin = await updateLoanConfig({
      ...updated,
      pinEnabled: false,
    });
    const msgWithoutPin = buildWhatsAppShareMessage(withoutPin, summary, 'https://prestamo.app/');
    expect(msgWithoutPin).not.toContain('PIN de acceso');
  });

  it('authenticates Demo Admin credentials and resets schedule cleanly', async () => {
    await expect(signInAdmin('wrong@test.com', 'bad')).rejects.toThrow();

    const session = await signInAdmin(
      DEMO_ADMIN_CREDENTIALS.email,
      DEMO_ADMIN_CREDENTIALS.password,
    );
    expect(session.email).toBe(DEMO_ADMIN_CREDENTIALS.email);
    expect(await getAdminSession()).toEqual(session);

    const data = await fetchLoanData();
    await saveInstallmentPayment(
      {
        installmentNumber: 1,
        paidDate: '2026-12-16',
        paidAmount: 500,
        operationCode: 'Op 1',
        receiptUrl: null,
      },
      data.installments,
    );

    const reset = await resetAllPayments(data.config);
    expect(reset.every((row, idx) => row.status === (idx === 0 ? 'NEXT' : 'PENDING'))).toBe(true);

    await signOutAdmin();
    expect(await getAdminSession()).toBeNull();
  });
});
