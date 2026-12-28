import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi gangguan yang tidak terduga.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Tidak dapat memuat data saat ini. Silakan muat ulang halaman.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Batas kuota harian penyimpanan cloud telah tercapai. Silakan coba lagi besok.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'Sesi akses cloud tidak mencukupi. Silakan keluar lalu masuk kembali dengan akun Google Anda.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0A] px-6 py-12">
          <div className="max-w-sm w-full text-center space-y-5">
            <h1 className="font-display text-2xl font-normal text-[#0F0F0F] dark:text-[#F5F5F5]">
              Ada sedikit kendala
            </h1>
            <p className="text-sm text-[#737373] dark:text-[#8A8A8A] leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-xs font-medium rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-[#FAFAFA] dark:text-[#0A0A0A] hover:opacity-85 transition-opacity whitespace-nowrap"
            >
              Muat ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
