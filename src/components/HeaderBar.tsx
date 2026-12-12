import React from 'react';
import { THEMES, type ThemeId } from '../types/study';
import { BoltIcon, DownloadIcon, SparkIcon } from './Icons';

export type AppView = 'landing' | 'workbench';

interface HeaderBarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  theme: ThemeId;
  onThemeChange: (theme: ThemeId) => void;
  lowRam: boolean;
  onToggleLowRam: () => void;
  onOpenAi: () => void;
  onOpenExport: () => void;
  hasAiKey: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  view,
  onNavigate,
  theme,
  onThemeChange,
  lowRam,
  onToggleLowRam,
  onOpenAi,
  onOpenExport,
  hasAiKey,
}) => {
  const handleNavClick = (target: AppView) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onNavigate(target);
  };

  return (
    <header className="top-bar">
      <div className="brand-group">
        <a
          href="?gorunum=tanitim"
          className="brand-mark"
          aria-label="BozkırEdu Not ana sayfası"
          onClick={handleNavClick('landing')}
        >
          <img
            src="/bozkiredu-wordmark.png"
            alt="BozkırEdu"
            width={114}
            height={20}
            className="brand-wordmark"
          />
          <span className="brand-not-pill" translate="no">
            Not
          </span>
        </a>

        <nav className="view-switcher" aria-label="Ana görünüm">
          <a
            href="?gorunum=tanitim"
            className="view-switch-link"
            aria-current={view === 'landing' ? 'page' : undefined}
            onClick={handleNavClick('landing')}
          >
            Tanıtım
          </a>
          <a
            href="?gorunum=calisma"
            className="view-switch-link"
            aria-current={view === 'workbench' ? 'page' : undefined}
            onClick={handleNavClick('workbench')}
          >
            Çalışma masası
          </a>
        </nav>
      </div>

      <div className="top-controls" role="toolbar" aria-label="Görünüm ve araç ayarları">
        <label htmlFor="theme-select" className="sr-only">
          Tema seçimi
        </label>
        <select
          id="theme-select"
          name="theme"
          className="select-control select-inline"
          value={theme}
          onChange={(e) => onThemeChange(e.target.value as ThemeId)}
          aria-label="Tema seçimi"
        >
          {THEMES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`btn btn-sm btn-icon-lead ${lowRam ? 'btn-active' : ''}`}
          aria-pressed={lowRam}
          onClick={onToggleLowRam}
          title="Animasyonları ve 3D çevirmeyi kapatarak düşük RAM tüketimi sağlar"
        >
          <BoltIcon size={14} />
          <span>{lowRam ? 'Düşük RAM: Açık' : 'Düşük RAM'}</span>
        </button>

        {view === 'workbench' && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-icon-lead"
              onClick={onOpenAi}
            >
              <SparkIcon size={14} />
              <span>{hasAiKey ? 'AI (Hazır)' : 'AI / İstem'}</span>
            </button>

            <button
              type="button"
              className="btn btn-sm btn-icon-lead"
              onClick={onOpenExport}
            >
              <DownloadIcon size={14} />
              <span>Yedek / Aktar</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
};
