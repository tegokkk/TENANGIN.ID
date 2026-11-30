import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from './components/ui/Modal';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { HomePage } from './pages/public/HomePage';
import { RegisterPage } from './pages/public/RegisterPage';

// Stub global fetch so AuthProvider mounts cleanly in jsdom
vi.stubGlobal(
  'fetch',
  vi.fn(() =>
    Promise.resolve({
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not logged in' } }),
    })
  )
);

function ToastTrigger() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success('Berhasil Disimpan', 'Data tersimpan aman')}>
      Tampilkan Toast
    </button>
  );
}

describe('MULAI Frontend UI & Component Tests', () => {
  it('renders HomePage with 5 stages of MULAI and frosted glass navbar', async () => {
    const { container } = render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <HomePage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/5 Tahapan Program MULAI/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Mengenali')).toBeInTheDocument();
    expect(screen.getByText('Istiqomah')).toBeInTheDocument();
    expect(screen.getAllByAltText(/Logo MULAI/i)[0]).toHaveAttribute('src', '/logo-mulai.jpg');

    const nav = container.querySelector('nav');
    expect(nav?.className).toContain('backdrop-blur-md');
    expect(nav?.className).toContain('bg-white/40');
  });

  it('renders RegisterPage with student/counselor choices and parental consent, without admin option', async () => {
    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <RegisterPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Formulir Pendaftaran MULAI/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Peserta Didik \(SMP\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Guru BK/i })).toBeInTheDocument();
    expect(screen.getByText(/izin orang tua\/wali/i)).toBeInTheDocument();
    expect(screen.queryByText(/Daftar Administrator/i)).not.toBeInTheDocument();
  });

  it('displays custom Toast UI notification without native alert()', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByText('Tampilkan Toast'));
    expect(screen.getByText('Berhasil Disimpan')).toBeInTheDocument();
    expect(screen.getByText('Data tersimpan aman')).toBeInTheDocument();
  });

  it('renders ConfirmModal and invokes confirm handler', () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmModal
        open={true}
        onClose={onClose}
        onConfirm={onConfirm}
        title="Konfirmasi Tindakan"
        message="Apakah Anda yakin?"
      />
    );

    fireEvent.click(screen.getByText('Ya, Lanjutkan'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
