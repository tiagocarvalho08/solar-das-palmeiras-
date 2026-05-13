import React, { useState, useEffect, useMemo } from 'react';
import { LEARNING_DATA, BADGE_DEFS } from '../constants/learningData';
import '../styles/Learning.css';

const LearningPage: React.FC = () => {
  // Estado inicial recuperado do localStorage
  const [done, setDone] = useState<boolean[]>(() => {
    const saved = localStorage.getItem('learning_done');
    return saved ? JSON.parse(saved) : new Array(14).fill(false);
  });

  const [stars, setStars] = useState<number[]>(() => {
    const saved = localStorage.getItem('learning_stars');
    return saved ? JSON.parse(saved) : new Array(14).fill(0);
  });

  const [toast, setToast] = useState<{ show: boolean, icon: string, msg: string }>({
    show: false,
    icon: '',
    msg: ''
  });

  // Persistência
  useEffect(() => {
    localStorage.setItem('learning_done', JSON.stringify(done));
  }, [done]);

  useEffect(() => {
    localStorage.setItem('learning_stars', JSON.stringify(stars));
  }, [stars]);

  // Lógica de Toast
  const showToast = (icon: string, msg: string) => {
    setToast({ show: true, icon, msg });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3200);
  };

  // Metricas computadas
  const doneCount = useMemo(() => done.filter(d => d).length, [done]);
  const progressPct = useMemo(() => Math.round((doneCount / 14) * 100), [doneCount]);
  const ratedCount = useMemo(() => stars.filter(s => s > 0).length, [stars]);
  const averageStars = useMemo(() => {
    const rated = stars.filter(s => s > 0);
    return rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(1) : '—';
  }, [stars]);

  // Lógica de Badges (com monitoramento de mudanças para toast)
  const [prevEarned, setPrevEarned] = useState<Record<string, boolean>>({});

  const earnedBadges = useMemo(() => {
    const current: Record<string, boolean> = {};
    BADGE_DEFS.forEach(b => {
      current[b.id] = b.check({ done, stars });
    });
    return current;
  }, [done, stars]);

  useEffect(() => {
    BADGE_DEFS.forEach(b => {
      if (earnedBadges[b.id] && !prevEarned[b.id]) {
        showToast(b.icon, b.msg);
      }
    });
    setPrevEarned(earnedBadges);
  }, [earnedBadges]);

  const earnedCount = Object.values(earnedBadges).filter(v => v).length;

  // Handlers
  const toggleDone = (idx: number) => {
    const newDone = [...done];
    newDone[idx] = !newDone[idx];
    setDone(newDone);
    if (newDone[idx]) {
      showToast('🎬', `Vídeo ${idx + 1} concluído!`);
    }
  };

  const handleStarClick = (vIdx: number, sIdx: number) => {
    const newStars = [...stars];
    newStars[vIdx] = sIdx;
    setStars(newStars);
  };

  return (
    <div className="learning-page">
      {/* GOOGLE FONTS INJECTION */}
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap" rel="stylesheet" />

      <nav className="learning-nav">
        <div className="nav-logo">
          <img src="https://contabilidade.mitfokus.com.br/wp-content/uploads/2023/10/mitfokus_logo_atualizado_branco.png" alt="MitFokus" />
        </div>
        <div className="nav-right">
          <div className="progress-pill">
            <span>Progresso</span>
            <div className="fill">
              <div className="fill-inner" style={{ width: `${progressPct}%` }}></div>
            </div>
            <span className="progress-text">{progressPct}%</span>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <div className="learning-hero">
        <div className="hero-bg"></div>
        <div className="hero-grid"></div>
        <div className="hero-glow"></div>
        <div className="hero-glow2"></div>
        <div className="hero-content">
          <div className="hero-eyebrow">🎓 Trilha oficial · Atualizada 2025-2026</div>
          <div className="hero-title">GEMINI<br />PRODUTIVIDADE</div>
          <div className="hero-sub">Do básico à automação completa: atas de reunião, criação de eventos, cobranças automáticas, Gems e fluxos inteligentes.</div>
          <div className="hero-meta">
            <div className="hero-stat"><strong>14</strong> vídeos</div>
            <div className="hero-dot"></div>
            <div className="hero-stat"><strong>5</strong> módulos</div>
            <div className="hero-dot"></div>
            <div className="hero-stat"><strong>PT-BR</strong></div>
            <div className="hero-dot"></div>
            <div className="hero-stat"><strong>Iniciante → Avançado</strong></div>
          </div>
        </div>
      </div>

      {/* DASHBOARD */}
      <div className="learning-dashboard">
        <div className="dash-grid">
          <div className="dash-card">
            <div className="dash-label">Vídeos concluídos</div>
            <div className="dash-value">{doneCount}</div>
            <div className="dash-sub">de 14 no total</div>
          </div>
          <div className="dash-card">
            <div className="dash-label">Avaliações dadas</div>
            <div className="dash-value">{ratedCount}</div>
            <div className="dash-sub">de 14 possíveis</div>
          </div>
          <div className="dash-card">
            <div className="dash-label">Média das notas</div>
            <div className="dash-value">{averageStars}</div>
            <div className="dash-sub">estrelas ⭐</div>
          </div>
          <div className="dash-card">
            <div className="dash-label">Badges conquistados</div>
            <div className="dash-value">{earnedCount}</div>
            <div className="dash-sub">de 7 disponíveis</div>
          </div>
        </div>

        {/* BADGES */}
        <div className="section-title">CONQUISTAS <span>desbloqueie completando a trilha</span></div>
        <div className="badges-row">
          {BADGE_DEFS.map((b) => (
            <div key={b.id} className={`badge ${earnedBadges[b.id] ? `earned ${b.color}` : ''}`}>
              <div className="badge-icon">{b.icon}</div>
              <div className="badge-info">
                <div className="badge-name">{b.name}</div>
                <div className="badge-desc">{b.description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODULES */}
      <div className="modules-section">
        {LEARNING_DATA.map((mod) => {
          const modDone = mod.videos.filter(v => done[v.id]).length;
          const modPct = (modDone / mod.videos.length) * 100;
          return (
            <div key={mod.id} className="module-block">
              <div className="module-label">
                <span className={`module-tag m${mod.id}`}>{mod.tag}</span>
                <span className="module-name">{mod.title}</span>
                <span className="module-desc-small">{modDone} / {mod.videos.length} concluídos</span>
              </div>
              <div className="module-progress-bar">
                <div className="module-progress-fill" style={{ width: `${modPct}%` }}></div>
              </div>
              <div className="cards-row">
                {mod.videos.map((v) => (
                  <div key={v.id} className={`vcard ${done[v.id] ? 'done' : ''}`}>
                    <div className="vcard-thumb">
                      <img 
                        src={`https://img.youtube.com/vi/${v.youtubeId}/maxresdefault.jpg`} 
                        alt={v.title}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`;
                        }}
                      />
                      <div className="done-overlay">✓</div>
                      <div className="vcard-num">{(v.id + 1).toString().padStart(2, '0')}</div>
                      <div className="vcard-badge-pos">
                        <span className={`level-pill ${v.level === 'Iniciante' ? 'lv-ini' : v.level === 'Intermediário' ? 'lv-mid' : 'lv-adv'}`}>
                          {v.level}
                        </span>
                      </div>
                    </div>
                    <div className="vcard-body">
                      <div className="stars-row">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span 
                            key={s} 
                            className={`star ${stars[v.id] >= s ? 'lit' : ''}`}
                            onClick={() => handleStarClick(v.id, s)}
                            style={{ 
                              filter: stars[v.id] >= s ? 'none' : 'grayscale(1) brightness(0.5)'
                            }}
                          >
                            ⭐
                          </span>
                        ))}
                        <span className="stars-label">{stars[v.id] > 0 ? `${stars[v.id]} estrela${stars[v.id] > 1 ? 's' : ''}` : 'Avalie'}</span>
                      </div>
                      <div className="vcard-title">{v.title}</div>
                      <div className="vcard-desc">{v.description}</div>
                      <div className="vcard-footer">
                        <button 
                          className={`btn-done ${done[v.id] ? 'active' : ''}`} 
                          onClick={() => toggleDone(v.id)}
                        >
                          {done[v.id] ? '✓ Concluído!' : '✓ Marcar feito'}
                        </button>
                        <a className="btn-watch" href={`https://www.youtube.com/watch?v=${v.youtubeId}`} target="_blank" rel="noreferrer">
                          ▶ Assistir
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {mod.description && (
                <div className="note-card">
                  <strong>Fluxo deste módulo:</strong> {mod.description}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* TOAST */}
      <div className={`toast-container ${toast.show ? 'show' : ''}`}>
        <span className="toast-icon">{toast.icon}</span>
        <span className="toast-msg">{toast.msg}</span>
      </div>
    </div>
  );
};

export default LearningPage;
