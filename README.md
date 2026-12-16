# Seguimiento de Préstamo — Plataforma Fintech Auditable

Aplicación web *Mobile-First* para el seguimiento, auditoría matemática y registro de pagos de un préstamo bajo el **método francés de cuota fija con interés sobre saldo deudor**, con sincronización en tiempo real entre el prestamista (Administrador) y el deudor (Vista de Solo Lectura).

---

## Características Principales

- **Lógica Matemática Verificada (19 Cuotas Exactas):**
  - **Capital Inicial:** `6,000.00`
  - **Tasa por Cuota:** `5%` (`0.05`) sobre el saldo inicial de cada periodo
  - **Cuota Fija Pactada:** `500.00` (cuotas 1 a 18) + **Cuota de Ajuste Final (Cuota 19):** `392.19` (`373.51` capital + `18.68` interés)
  - **Totales Exactos:** Capital `6,000.00` · Interés Total `3,392.19` · Retorno Total `9,392.19`
- **Dos Modos de Acceso:**
  - **Vista Pública / Deudor (`/`):** Solo lectura, protegida opcionalmente con PIN numérico de 4 dígitos (por defecto `1234`, configurable o desactivable desde Admin).
  - **Modo Administrador (`/admin`):** Inicio de sesión con correo y contraseña para registrar pagos, adjuntar comprobantes, editar/revertir pagos, configurar el PIN y restablecer el cronograma.
- **Módulos Incluidos:**
  - **Resumen Ejecutivo:** 4 KPIs dinámicos, barra de progreso de recuperación de capital y gráfico apilado interactivo (`Chart.js`) de Capital vs. Interés.
  - **Tabla de Amortización Auditable:** Transición de tabla en escritorio a tarjetas compactas en móvil, con popovers matemáticos al tocar cualquier celda de `Interés (5%)` o `Capital (K)`.
  - **Simulador de Abono Extra a Capital:** Herramienta informativa (no persistente) para proyectar cuántas cuotas e intereses se ahorran al adelantar capital.
  - **Galería y Modal de Comprobantes:** Visualización con zoom, descarga de imagen, fecha exacta y código de operación.
  - **Exportación y WhatsApp:** Generación de PDF formal (`jspdf` + `jspdf-autotable`), Excel numérico (`xlsx`) y copia rápida de enlace + PIN para WhatsApp.

---

## Instalación y Uso Local (Modo Demo)

Sin configurar variables de entorno, la aplicación arranca en **Modo Demo Local** (`localStorage` + sincronización entre pestañas con `BroadcastChannel`), cargando automáticamente las 19 cuotas iniciales.

```bash
npm install
npm run dev
```

### Credenciales por defecto en Modo Demo
- **Vista Pública (`/`):** PIN por defecto `1234`
- **Acceso Admin (`/admin`):**
  - **Correo:** `admin@prestamo.demo`
  - **Contraseña:** `Admin1234!`

---

## Conexión a la Nube con Supabase (PostgreSQL + Auth + Storage + Realtime)

Para habilitar sincronización en tiempo real entre el celular del deudor y el panel del prestamista:

1. Crea un proyecto gratuito en [Supabase](https://supabase.com/).
2. Abre el **SQL Editor** de tu proyecto y ejecuta todo el contenido de [`supabase/schema.sql`](./supabase/schema.sql).
   - Esto crea las tablas `loan_config` e `installments`, habilita **Row Level Security (RLS)** (lectura pública para `/`, escritura solo para usuarios autenticados), crea el bucket de Storage `receipts`, activa **Realtime** y siembra las 19 cuotas exactas si la base está vacía.
3. En **Authentication → Users**, crea el usuario administrador (correo y contraseña) con el que ingresarás a `/admin`.
4. Copia `.env.example` a `.env` en la raíz del proyecto y completa tus credenciales:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
```

5. Reinicia el servidor de desarrollo (`npm run dev`) o compila para producción (`npm run build`).

> **Nota de seguridad:** El archivo `.env` está incluido en `.gitignore` para evitar exponer credenciales en tu repositorio.

---

## Comandos Disponibles

```bash
npm run dev      # Servidor de desarrollo local
npm test         # Ejecuta pruebas unitarias del motor matemático (Vitest)
npm run lint     # Verificación estática con oxlint
npm run build    # Compilación TypeScript + bundle de producción (Vite)
```
