import { useState } from 'react';
import { useScenarioList } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { X, Sparkle } from '@phosphor-icons/react';

interface Props {
  onClose: () => void;
}

export default function ScenarioCreator({ onClose }: Props) {
  const [title, setTitle] = useState('');
  const [premise, setPremise] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const createScenario = useScenarioList((s) => s.createScenario);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !premise.trim()) {
      setError('请填写标题和前提描述');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const detail = await createScenario(title.trim(), premise.trim());
      navigate(`/scenario/${detail.id}`);
    } catch (err: any) {
      setError(err.message || '创建失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[var(--color-surface-overlay)] border border-[var(--color-border)] rounded-2xl p-6 w-full max-w-[480px] shadow-2xl shadow-black/30">
        {/* Header */}
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-xl bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/20 flex items-center justify-center shrink-0">
            <Sparkle size={16} weight="duotone" className="text-[var(--color-accent)]" />
          </div>
          <div className="flex-1">
            <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)] leading-snug">
              新建反事实场景
            </h2>
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
              定义一个可能世界的起点
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors"
            title="关闭"
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="scenario-title" className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">
              场景标题
            </label>
            <input
              id="scenario-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="如果罗马帝国从未灭亡..."
              className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-lg px-3 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)]/20 transition-all"
              maxLength={200}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="scenario-premise" className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1.5">
              前提描述
            </label>
            <textarea
              id="scenario-premise"
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              placeholder="详细描述反事实前提：什么事件没有发生（或不同地发生），以及当时的背景条件..."
              rows={5}
              className="w-full bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-lg px-3 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)]/20 transition-all resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 bg-red-950/30 border border-red-900/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex gap-2.5 justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] transition-colors rounded-lg hover:bg-[var(--color-surface-raised)]"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-5 py-2 text-sm font-medium rounded-lg transition-all duration-200 active:scale-[0.98] ${
                loading
                  ? 'bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] cursor-wait'
                  : 'bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white'
              }`}
            >
              {loading ? '创建中...' : '创建场景'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
