import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type {
  DataBackendMode,
  Installment,
  InstallmentStatus,
  LoanConfig,
  PaymentPayload,
} from '../types/loan';
import {
  DEFAULT_LOAN_CONFIG,
  generateAmortizationSchedule,
  recalculateInstallmentStatuses,
} from '../lib/amortization';
import { fileToCompressedDataUrl, validateReceiptFile } from '../lib/imageUtils';

const STORAGE_KEYS = {
  config: 'seguimiento_prestamo_config_v1',
  installments: 'seguimiento_prestamo_installments_v1',
  demoSession: 'seguimiento_prestamo_demo_admin_session_v1',
} as const;

const SYNC_CHANNEL_NAME = 'seguimiento_prestamo_realtime_v1';

export const DEMO_ADMIN_CREDENTIALS = {
  email: 'admin@prestamo.demo',
  password: 'Admin1234!',
} as const;

const RAW_SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const SUPABASE_URL = RAW_SUPABASE_URL.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const IS_VITEST = import.meta.env.MODE === 'test';

export const BACKEND_MODE: DataBackendMode =
  !IS_VITEST && SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0
    ? 'supabase'
    : 'demo';

let supabaseClient: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error('Supabase no está configurado en el archivo .env');
    }
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

interface LoanConfigRow {
  id: string;
  principal: number | string;
  interest_rate: number | string;
  fixed_installment: number | string;
  pin_enabled: boolean;
  access_pin: string;
  borrower_name: string;
}

interface InstallmentRow {
  number: number;
  initial_debt: number | string;
  interest: number | string;
  capital: number | string;
  total_installment: number | string;
  status: InstallmentStatus;
  paid_date: string | null;
  operation_code: string | null;
  receipt_url: string | null;
  paid_amount: number | string | null;
}

function mapConfigRow(row: LoanConfigRow): LoanConfig {
  return {
    principal: Number(row.principal),
    interestRate: Number(row.interest_rate),
    fixedInstallment: Number(row.fixed_installment),
    pinEnabled: Boolean(row.pin_enabled),
    accessPin: row.access_pin || '1234',
    borrowerName: row.borrower_name || DEFAULT_LOAN_CONFIG.borrowerName,
  };
}

function mapConfigToRow(config: LoanConfig): LoanConfigRow {
  return {
    id: 'default',
    principal: config.principal,
    interest_rate: config.interestRate,
    fixed_installment: config.fixedInstallment,
    pin_enabled: config.pinEnabled,
    access_pin: config.accessPin,
    borrower_name: config.borrowerName,
  };
}

function mapInstallmentRow(row: InstallmentRow): Installment {
  return {
    number: Number(row.number),
    initialDebt: Number(row.initial_debt),
    interest: Number(row.interest),
    capital: Number(row.capital),
    totalInstallment: Number(row.total_installment),
    status: row.status,
    paidDate: row.paid_date,
    operationCode: row.operation_code,
    receiptUrl: row.receipt_url,
    paidAmount: row.paid_amount !== null && row.paid_amount !== undefined ? Number(row.paid_amount) : null,
  };
}

function mapInstallmentToRow(item: Installment): InstallmentRow {
  return {
    number: item.number,
    initial_debt: item.initialDebt,
    interest: item.interest,
    capital: item.capital,
    total_installment: item.totalInstallment,
    status: item.status,
    paid_date: item.paidDate,
    operation_code: item.operationCode,
    receipt_url: item.receiptUrl,
    paid_amount: item.paidAmount ?? null,
  };
}

function broadcastDemoSync(): void {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage({ type: 'LOAN_UPDATED', timestamp: Date.now() });
    channel.close();
  }
}

function readDemoStore(): { config: LoanConfig; installments: Installment[] } {
  const rawConfig = localStorage.getItem(STORAGE_KEYS.config);
  const rawInstallments = localStorage.getItem(STORAGE_KEYS.installments);

  let config: LoanConfig;
  let installments: Installment[];

  if (!rawConfig) {
    config = { ...DEFAULT_LOAN_CONFIG };
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
  } else {
    config = { ...DEFAULT_LOAN_CONFIG, ...(JSON.parse(rawConfig) as Partial<LoanConfig>) };
  }

  if (!rawInstallments) {
    installments = generateAmortizationSchedule(
      config.principal,
      config.interestRate,
      config.fixedInstallment,
    );
    localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(installments));
  } else {
    const parsed = JSON.parse(rawInstallments) as Installment[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      installments = generateAmortizationSchedule(
        config.principal,
        config.interestRate,
        config.fixedInstallment,
      );
      localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(installments));
    } else {
      installments = recalculateInstallmentStatuses(parsed);
    }
  }

  return { config, installments };
}

export interface LoanStateSnapshot {
  config: LoanConfig;
  installments: Installment[];
  needsCloudSeed: boolean;
}

export async function fetchLoanData(): Promise<LoanStateSnapshot> {
  if (BACKEND_MODE === 'demo') {
    const store = readDemoStore();
    return {
      ...store,
      needsCloudSeed: false,
    };
  }

  const supabase = getSupabase();
  const [configRes, installmentsRes] = await Promise.all([
    supabase.from('loan_config').select('*').eq('id', 'default').maybeSingle<LoanConfigRow>(),
    supabase.from('installments').select('*').order('number', { ascending: true }),
  ]);

  if (configRes.error) {
    throw new Error(`Error al cargar configuración: ${configRes.error.message}`);
  }
  if (installmentsRes.error) {
    throw new Error(`Error al cargar cuotas: ${installmentsRes.error.message}`);
  }

  const rawRows = (installmentsRes.data ?? []) as InstallmentRow[];
  const hasConfig = Boolean(configRes.data);
  const hasInstallments = rawRows.length > 0;

  if (!hasConfig || !hasInstallments) {
    // Check if an authenticated admin is logged in so we can auto-seed cleanly
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) {
      await seedSupabaseIfEmpty();
      const [seededConfig, seededInstallments] = await Promise.all([
        supabase.from('loan_config').select('*').eq('id', 'default').single<LoanConfigRow>(),
        supabase.from('installments').select('*').order('number', { ascending: true }),
      ]);
      if (seededConfig.error) throw new Error(seededConfig.error.message);
      if (seededInstallments.error) throw new Error(seededInstallments.error.message);

      return {
        config: mapConfigRow(seededConfig.data),
        installments: recalculateInstallmentStatuses(
          ((seededInstallments.data ?? []) as InstallmentRow[]).map(mapInstallmentRow),
        ),
        needsCloudSeed: false,
      };
    }

    return {
      config: hasConfig ? mapConfigRow(configRes.data!) : { ...DEFAULT_LOAN_CONFIG },
      installments: hasInstallments
        ? recalculateInstallmentStatuses(rawRows.map(mapInstallmentRow))
        : [],
      needsCloudSeed: true,
    };
  }

  return {
    config: mapConfigRow(configRes.data!),
    installments: recalculateInstallmentStatuses(rawRows.map(mapInstallmentRow)),
    needsCloudSeed: false,
  };
}

export async function seedSupabaseIfEmpty(): Promise<void> {
  if (BACKEND_MODE === 'demo') {
    const config = { ...DEFAULT_LOAN_CONFIG };
    const schedule = generateAmortizationSchedule();
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
    localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(schedule));
    broadcastDemoSync();
    return;
  }

  const supabase = getSupabase();
  const { data: existingConfig } = await supabase
    .from('loan_config')
    .select('id')
    .eq('id', 'default')
    .maybeSingle();

  if (!existingConfig) {
    const { error } = await supabase
      .from('loan_config')
      .insert(mapConfigToRow(DEFAULT_LOAN_CONFIG));
    if (error) {
      throw new Error(`No se pudo inicializar loan_config: ${error.message}`);
    }
  }

  const { count } = await supabase
    .from('installments')
    .select('number', { count: 'exact', head: true });

  if (!count || count === 0) {
    const schedule = generateAmortizationSchedule().map(mapInstallmentToRow);
    const { error } = await supabase.from('installments').insert(schedule);
    if (error) {
      throw new Error(`No se pudieron inicializar las 19 cuotas: ${error.message}`);
    }
  }
}

export function subscribeToLoanData(onUpdate: () => void): () => void {
  if (BACKEND_MODE === 'demo') {
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === STORAGE_KEYS.config ||
        event.key === STORAGE_KEYS.installments
      ) {
        onUpdate();
      }
    };
    window.addEventListener('storage', handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => onUpdate();
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  }

  const supabase = getSupabase();
  const channel = supabase
    .channel('loan-realtime-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'installments' },
      () => onUpdate(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'loan_config' },
      () => onUpdate(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export interface AdminUserSession {
  email: string;
  mode: DataBackendMode;
}

export async function getAdminSession(): Promise<AdminUserSession | null> {
  if (BACKEND_MODE === 'demo') {
    const raw = localStorage.getItem(STORAGE_KEYS.demoSession);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { email?: string };
      return parsed.email ? { email: parsed.email, mode: 'demo' } : null;
    } catch {
      return null;
    }
  }

  const supabase = getSupabase();
  const { data } = await supabase.auth.getSession();
  const session: Session | null = data.session;
  if (!session?.user?.email) return null;
  return { email: session.user.email, mode: 'supabase' };
}

export function subscribeToAuthChanges(
  callback: (session: AdminUserSession | null) => void,
): () => void {
  if (BACKEND_MODE === 'demo') {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.demoSession) {
        void getAdminSession().then(callback);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }

  const supabase = getSupabase();
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user?.email) {
      callback({ email: session.user.email, mode: 'supabase' });
    } else {
      callback(null);
    }
  });
  return () => data.subscription.unsubscribe();
}

export async function signInAdmin(
  email: string,
  password: string,
): Promise<AdminUserSession> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Ingresa correo electrónico y contraseña.');
  }

  if (BACKEND_MODE === 'demo') {
    if (
      cleanEmail !== DEMO_ADMIN_CREDENTIALS.email ||
      password !== DEMO_ADMIN_CREDENTIALS.password
    ) {
      throw new Error(
        `Credenciales de demostración incorrectas. Usa ${DEMO_ADMIN_CREDENTIALS.email} / ${DEMO_ADMIN_CREDENTIALS.password}.`,
      );
    }
    const session: AdminUserSession = { email: cleanEmail, mode: 'demo' };
    localStorage.setItem(STORAGE_KEYS.demoSession, JSON.stringify(session));
    return session;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
  await seedSupabaseIfEmpty();
  return {
    email: data.user?.email ?? cleanEmail,
    mode: 'supabase',
  };
}

export async function signOutAdmin(): Promise<void> {
  if (BACKEND_MODE === 'demo') {
    localStorage.removeItem(STORAGE_KEYS.demoSession);
    return;
  }
  const supabase = getSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

async function uploadReceiptImage(
  installmentNumber: number,
  file: File,
): Promise<string> {
  const validationError = validateReceiptFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  if (BACKEND_MODE === 'demo') {
    return fileToCompressedDataUrl(file);
  }

  const supabase = getSupabase();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `cuota-${installmentNumber}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('receipts')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`Error al subir comprobante: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('receipts').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function saveInstallmentPayment(
  payload: PaymentPayload,
  currentInstallments: Installment[],
): Promise<Installment[]> {
  let receiptUrl = payload.receiptUrl;
  if (payload.receiptFile) {
    receiptUrl = await uploadReceiptImage(payload.installmentNumber, payload.receiptFile);
  }

  const updatedList = recalculateInstallmentStatuses(
    currentInstallments.map((item) =>
      item.number === payload.installmentNumber
        ? {
            ...item,
            status: 'PAID',
            paidDate: payload.paidDate,
            paidAmount: payload.paidAmount,
            operationCode: payload.operationCode?.trim() || null,
            receiptUrl: receiptUrl ?? null,
          }
        : item,
    ),
  );

  if (BACKEND_MODE === 'demo') {
    localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(updatedList));
    broadcastDemoSync();
    return updatedList;
  }

  const supabase = getSupabase();
  const rows = updatedList.map(mapInstallmentToRow);
  const { error } = await supabase
    .from('installments')
    .upsert(rows, { onConflict: 'number' });

  if (error) {
    throw new Error(`No se pudo guardar el pago en Supabase: ${error.message}`);
  }

  return updatedList;
}

export async function revertInstallmentPayment(
  installmentNumber: number,
  currentInstallments: Installment[],
): Promise<Installment[]> {
  const updatedList = recalculateInstallmentStatuses(
    currentInstallments.map((item) =>
      item.number === installmentNumber
        ? {
            ...item,
            status: 'PENDING',
            paidDate: null,
            paidAmount: null,
            operationCode: null,
            receiptUrl: null,
          }
        : item,
    ),
  );

  if (BACKEND_MODE === 'demo') {
    localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(updatedList));
    broadcastDemoSync();
    return updatedList;
  }

  const supabase = getSupabase();
  const rows = updatedList.map(mapInstallmentToRow);
  const { error } = await supabase
    .from('installments')
    .upsert(rows, { onConflict: 'number' });

  if (error) {
    throw new Error(`No se pudo revertir el pago en Supabase: ${error.message}`);
  }

  return updatedList;
}

export async function updateLoanConfig(nextConfig: LoanConfig): Promise<LoanConfig> {
  if (nextConfig.pinEnabled && !/^\d{4}$/.test(nextConfig.accessPin)) {
    throw new Error('El PIN de acceso debe tener exactamente 4 dígitos numéricos.');
  }

  const normalized: LoanConfig = {
    ...nextConfig,
    borrowerName: nextConfig.borrowerName.trim() || DEFAULT_LOAN_CONFIG.borrowerName,
  };

  if (BACKEND_MODE === 'demo') {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(normalized));
    broadcastDemoSync();
    return normalized;
  }

  const supabase = getSupabase();
  const { error } = await supabase
    .from('loan_config')
    .upsert(mapConfigToRow(normalized), { onConflict: 'id' });

  if (error) {
    throw new Error(`No se pudo actualizar la configuración: ${error.message}`);
  }

  return normalized;
}

export async function resetAllPayments(config: LoanConfig): Promise<Installment[]> {
  const freshSchedule = generateAmortizationSchedule(
    config.principal,
    config.interestRate,
    config.fixedInstallment,
  );

  if (BACKEND_MODE === 'demo') {
    localStorage.setItem(STORAGE_KEYS.installments, JSON.stringify(freshSchedule));
    broadcastDemoSync();
    return freshSchedule;
  }

  const supabase = getSupabase();
  const rows = freshSchedule.map(mapInstallmentToRow);
  const { error } = await supabase
    .from('installments')
    .upsert(rows, { onConflict: 'number' });

  if (error) {
    throw new Error(`No se pudo restablecer el cronograma: ${error.message}`);
  }

  return freshSchedule;
}
