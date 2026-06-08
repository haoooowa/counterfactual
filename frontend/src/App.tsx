import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ScenarioListPage from './pages/ScenarioListPage';
import ScenarioPage from './pages/ScenarioPage';
import { Compass } from '@phosphor-icons/react';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center">
      <div className="text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-raised)] border border-[var(--color-border)] flex items-center justify-center mx-auto mb-6">
          <Compass size={28} weight="duotone" className="text-[var(--color-text-muted)]" />
        </div>
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
          页面不存在
        </h2>
        <p className="text-sm text-[var(--color-text-muted)] mb-6 max-w-[260px] mx-auto leading-relaxed">
          这个可能世界尚未被创造
        </p>
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] transition-colors"
        >
          返回首页
        </a>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ScenarioListPage />} />
        <Route path="/scenario/:id" element={<ScenarioPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
