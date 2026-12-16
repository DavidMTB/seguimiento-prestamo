import { useEffect, useRef, useState } from 'react';
import { Delete, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface PinLockScreenProps {
  expectedPin: string;
  borrowerName: string;
  onUnlock: () => void;
}

export function PinLockScreen({
  expectedPin,
  borrowerName,
  onUnlock,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const hiddenInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    hiddenInputRef.current?.focus();
  }, []);

  const verifyPin = (candidate: string) => {
    if (candidate.length < 4) return;
    if (candidate === expectedPin) {
      setError(null);
      onUnlock();
    } else {
      setError('PIN incorrecto. Verifica los 4 dígitos.');
      setShaking(true);
      setTimeout(() => {
        setShaking(false);
        setDigits('');
      }, 380);
    }
  };

  const handleDigitAppend = (num: string) => {
    if (digits.length >= 4) return;
    const next = digits + num;
    setDigits(next);
    setError(null);
    if (next.length === 4) {
      verifyPin(next);
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setError(null);
  };

  const handleKeyboardInput = (value: string) => {
    const numeric = value.replace(/\D/g, '').slice(0, 4);
    setDigits(numeric);
    setError(null);
    if (numeric.length === 4) {
      verifyPin(numeric);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm bg-white border border-[#E2E8F0] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1E3A8A] tracking-tight">
            Seguimiento de Préstamo
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {borrowerName} · Vista de Solo Lectura
          </p>
          <p className="text-xs text-slate-500 mt-3">
            Ingresa el PIN numérico de 4 dígitos para consultar el estado de tu deuda y comprobantes.
          </p>
        </div>

        {/* Hidden native input for seamless hardware/mobile keyboard entry */}
        <input
          ref={hiddenInputRef}
          type="password"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={4}
          value={digits}
          onChange={(e) => handleKeyboardInput(e.target.value)}
          aria-label="PIN de 4 dígitos"
          className="sr-only"
        />

        {/* 4 PIN Indicators */}
        <div
          onClick={() => hiddenInputRef.current?.focus()}
          className={`flex items-center justify-center gap-3 mb-4 cursor-text ${
            shaking ? 'animate-shake' : ''
          }`}
        >
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < digits.length;
            return (
              <div
                key={slot}
                className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-xl font-bold transition-all ${
                  error
                    ? 'border-rose-400 bg-rose-50 text-rose-600'
                    : filled
                      ? 'border-[#10B981] bg-emerald-50/60 text-[#1E3A8A]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-slate-400'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        <div className="min-h-[20px] text-center mb-4">
          {error ? (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          ) : (
            <p className="text-xs text-slate-400 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
              Acceso privado protegido
            </p>
          )}
        </div>

        {/* Touch Keypad */}
        <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigitAppend(num)}
              className="h-12 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 active:bg-slate-200 border border-[#E2E8F0] text-lg font-semibold text-slate-800 transition-colors cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setDigits('');
              setError(null);
            }}
            className="h-12 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] text-xs font-medium text-slate-500 transition-colors cursor-pointer"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={() => handleDigitAppend('0')}
            className="h-12 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 active:bg-slate-200 border border-[#E2E8F0] text-lg font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar último dígito"
            className="h-12 rounded-xl bg-white hover:bg-slate-50 border border-[#E2E8F0] flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-[#E2E8F0] text-center">
          <Link
            to="/admin"
            className="text-xs font-medium text-slate-400 hover:text-[#1E3A8A] transition-colors"
          >
            Acceso Administrador
          </Link>
        </div>
      </div>
    </div>
  );
}
