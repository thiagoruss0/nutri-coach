import { forwardRef } from 'react';
import { MonthlyReport, AIHighlight } from '@/hooks/useMonthlyReports';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PDFLineChart, PDFMacroDistribution, PDFCalorieTrend } from './PDFCharts';

interface MonthlyReportPDFProps {
  report: MonthlyReport;
}

const pdfStyles = {
  container: {
    width: '190mm',
    padding: '10mm',
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: '11px',
    color: '#1a1a1a',
    backgroundColor: '#ffffff',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '3px solid #3b82f6',
    paddingBottom: '12px',
    marginBottom: '20px',
  } as React.CSSProperties,
  headerLeft: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
  },
  title: {
    fontSize: '22px',
    fontWeight: 'bold',
    color: '#1e40af',
    margin: 0,
    textTransform: 'capitalize' as const,
  },
  subtitle: {
    fontSize: '12px',
    color: '#6b7280',
    margin: 0,
  },
  badge: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    padding: '4px 12px',
    borderRadius: '16px',
    fontSize: '11px',
    fontWeight: 'bold',
  },
  section: {
    marginBottom: '16px',
    pageBreakInside: 'avoid' as const,
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#374151',
    borderLeft: '4px solid #3b82f6',
    paddingLeft: '10px',
    marginBottom: '10px',
    marginTop: 0,
  },
  summaryBox: {
    padding: '12px 16px',
    backgroundColor: '#f0f9ff',
    borderRadius: '8px',
    border: '1px solid #bae6fd',
    lineHeight: '1.6',
    fontStyle: 'italic',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
  } as React.CSSProperties,
  grid4: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '10px',
  } as React.CSSProperties,
  grid5: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '10px',
  } as React.CSSProperties,
  statCard: {
    padding: '12px',
    backgroundColor: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    textAlign: 'center' as const,
  },
  statLabel: {
    fontSize: '10px',
    color: '#6b7280',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    marginBottom: '4px',
  },
  statValue: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#111827',
  },
  statValuePositive: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#16a34a',
  },
  statValueNegative: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#dc2626',
  },
  highlightPositive: {
    backgroundColor: '#dcfce7',
    borderLeft: '4px solid #22c55e',
    padding: '10px 12px',
    marginBottom: '8px',
    borderRadius: '0 6px 6px 0',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  } as React.CSSProperties,
  highlightWarning: {
    backgroundColor: '#fef3c7',
    borderLeft: '4px solid #f59e0b',
    padding: '10px 12px',
    marginBottom: '8px',
    borderRadius: '0 6px 6px 0',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  } as React.CSSProperties,
  highlightNeutral: {
    backgroundColor: '#dbeafe',
    borderLeft: '4px solid #3b82f6',
    padding: '10px 12px',
    marginBottom: '8px',
    borderRadius: '0 6px 6px 0',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  } as React.CSSProperties,
  recommendationList: {
    padding: 0,
    margin: 0,
    listStyle: 'none',
  },
  recommendationItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '10px 12px',
    backgroundColor: '#f9fafb',
    borderRadius: '6px',
    marginBottom: '8px',
    border: '1px solid #e5e7eb',
  } as React.CSSProperties,
  recommendationNumber: {
    backgroundColor: '#3b82f6',
    color: 'white',
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
    flexShrink: 0,
  } as React.CSSProperties,
  progressContainer: {
    marginTop: '12px',
  },
  progressLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '6px',
    fontSize: '12px',
  } as React.CSSProperties,
  progressBar: {
    width: '100%',
    height: '12px',
    backgroundColor: '#e5e7eb',
    borderRadius: '6px',
    overflow: 'hidden',
  },
  progressFill: (value: number) => ({
    width: `${Math.min(100, value)}%`,
    height: '100%',
    backgroundColor: value >= 100 ? '#22c55e' : '#3b82f6',
    borderRadius: '6px',
  }),
  checkinBadges: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap' as const,
  },
  checkinBadge: (color: string) => ({
    padding: '6px 12px',
    borderRadius: '16px',
    fontSize: '11px',
    fontWeight: 'bold',
    backgroundColor: color === 'green' ? '#dcfce7' : color === 'yellow' ? '#fef3c7' : '#dbeafe',
    color: color === 'green' ? '#166534' : color === 'yellow' ? '#854d0e' : '#1e40af',
    border: `1px solid ${color === 'green' ? '#86efac' : color === 'yellow' ? '#fcd34d' : '#93c5fd'}`,
  }),
  adjustmentBadge: {
    padding: '4px 10px',
    backgroundColor: '#f3f4f6',
    borderRadius: '12px',
    fontSize: '10px',
    color: '#4b5563',
    border: '1px solid #d1d5db',
  },
  footer: {
    marginTop: '24px',
    paddingTop: '12px',
    borderTop: '1px solid #e5e7eb',
    fontSize: '10px',
    color: '#9ca3af',
    textAlign: 'center' as const,
  },
  divider: {
    height: '1px',
    backgroundColor: '#e5e7eb',
    margin: '16px 0',
  },
};

export const MonthlyReportPDF = forwardRef<HTMLDivElement, MonthlyReportPDFProps>(
  ({ report }, ref) => {
    const reportDate = new Date(report.report_month);
    const monthLabel = format(reportDate, "MMMM 'de' yyyy", { locale: ptBR });

    const getHighlightStyle = (type: AIHighlight['type']) => {
      switch (type) {
        case 'positive':
          return pdfStyles.highlightPositive;
        case 'warning':
          return pdfStyles.highlightWarning;
        default:
          return pdfStyles.highlightNeutral;
      }
    };

    const getHighlightIcon = (type: AIHighlight['type']) => {
      switch (type) {
        case 'positive':
          return '✓';
        case 'warning':
          return '⚠';
        default:
          return 'ℹ';
      }
    };

    const weightChangeIsPositive = report.weight_change !== null && report.weight_change < 0;

    return (
      <div ref={ref} style={pdfStyles.container}>
        {/* Header */}
        <div style={pdfStyles.header}>
          <div style={pdfStyles.headerLeft}>
            <h1 style={pdfStyles.title}>Relatório Mensal - {monthLabel}</h1>
            <p style={pdfStyles.subtitle}>
              Seu Progresso Personalizado • Gerado em {format(new Date(report.generated_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </p>
          </div>
          {report.pace_status && (
            <span style={pdfStyles.badge}>{report.pace_status}</span>
          )}
        </div>

        {/* AI Summary */}
        {report.ai_summary && (
          <div style={pdfStyles.section}>
            <h3 style={pdfStyles.sectionTitle}>📊 Resumo do Mês</h3>
            <div style={pdfStyles.summaryBox}>
              "{report.ai_summary}"
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div style={pdfStyles.section}>
          <h3 style={pdfStyles.sectionTitle}>📈 Visão Geral</h3>
          <div style={pdfStyles.grid4}>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Variação de Peso</div>
              <div style={weightChangeIsPositive ? pdfStyles.statValuePositive : pdfStyles.statValueNegative}>
                {report.weight_change !== null ? `${report.weight_change > 0 ? '+' : ''}${report.weight_change.toFixed(1)} kg` : '-'}
              </div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Check-ins no Ritmo</div>
              <div style={pdfStyles.statValue}>
                {report.checkins_on_track}/{report.total_checkins}
              </div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Dias Registrados</div>
              <div style={pdfStyles.statValue}>{report.days_logged}</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Ajustes no Déficit</div>
              <div style={pdfStyles.statValue}>{report.total_adjustments}</div>
            </div>
          </div>
        </div>

        <div style={pdfStyles.divider} />

        {/* Weight Evolution */}
        <div style={pdfStyles.section}>
          <h3 style={pdfStyles.sectionTitle}>⚖️ Evolução de Peso</h3>
          <div style={pdfStyles.grid5}>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Inicial</div>
              <div style={pdfStyles.statValue}>{report.start_weight?.toFixed(1) || '-'} kg</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Final</div>
              <div style={pdfStyles.statValue}>{report.end_weight?.toFixed(1) || '-'} kg</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Menor</div>
              <div style={pdfStyles.statValue}>{report.lowest_weight?.toFixed(1) || '-'} kg</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Maior</div>
              <div style={pdfStyles.statValue}>{report.highest_weight?.toFixed(1) || '-'} kg</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Média</div>
              <div style={pdfStyles.statValue}>{report.avg_weight?.toFixed(1) || '-'} kg</div>
            </div>
          </div>

          {/* Body Fat if available */}
          {report.start_body_fat && (
            <div style={{ ...pdfStyles.grid5, marginTop: '10px', gridTemplateColumns: 'repeat(3, 1fr)' } as React.CSSProperties}>
              <div style={pdfStyles.statCard}>
                <div style={pdfStyles.statLabel}>% Gordura Inicial</div>
                <div style={pdfStyles.statValue}>{report.start_body_fat.toFixed(1)}%</div>
              </div>
              <div style={pdfStyles.statCard}>
                <div style={pdfStyles.statLabel}>% Gordura Final</div>
                <div style={pdfStyles.statValue}>{report.end_body_fat?.toFixed(1) || '-'}%</div>
              </div>
              <div style={pdfStyles.statCard}>
                <div style={pdfStyles.statLabel}>Variação</div>
                <div style={report.body_fat_change && report.body_fat_change < 0 ? pdfStyles.statValuePositive : pdfStyles.statValue}>
                  {report.body_fat_change ? `${report.body_fat_change > 0 ? '+' : ''}${report.body_fat_change.toFixed(1)}%` : '-'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Weight Chart */}
        {report.daily_weight_data && report.daily_weight_data.length >= 2 && (
          <>
            <div style={pdfStyles.divider} />
            <div style={pdfStyles.section}>
              <h3 style={pdfStyles.sectionTitle}>📉 Evolução de Peso no Mês</h3>
              <PDFLineChart
                data={report.daily_weight_data.map(d => ({
                  date: format(new Date(d.date), 'dd/MM'),
                  value: d.weight
                }))}
                color="#3b82f6"
                height={140}
                width={520}
                unit=" kg"
              />
            </div>
          </>
        )}

        <div style={pdfStyles.divider} />

        {/* Check-ins */}
        <div style={pdfStyles.section}>
          <h3 style={pdfStyles.sectionTitle}>✅ Check-ins Semanais</h3>
          <div style={pdfStyles.checkinBadges}>
            <span style={pdfStyles.checkinBadge('green')}>
              {report.checkins_on_track} no ritmo
            </span>
            <span style={pdfStyles.checkinBadge('yellow')}>
              {report.checkins_behind} atrás
            </span>
            <span style={pdfStyles.checkinBadge('blue')}>
              {report.checkins_ahead} à frente
            </span>
          </div>

          {report.deficit_adjustments.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              <span style={{ fontSize: '11px', color: '#6b7280' }}>Ajustes aplicados:</span>
              <div style={{ ...pdfStyles.checkinBadges, marginTop: '6px' }}>
                {report.deficit_adjustments.map((adj, index) => (
                  <span key={index} style={pdfStyles.adjustmentBadge}>
                    {format(new Date(adj.date), 'dd/MM')}: {adj.from.toFixed(0)}% → {adj.to.toFixed(0)}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={pdfStyles.divider} />

        {/* Nutrition */}
        <div style={pdfStyles.section}>
          <h3 style={pdfStyles.sectionTitle}>🍽️ Nutrição (Médias Diárias)</h3>
          <div style={pdfStyles.grid4}>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Calorias</div>
              <div style={pdfStyles.statValue}>{report.avg_daily_calories?.toFixed(0) || '-'} kcal</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Proteína</div>
              <div style={pdfStyles.statValue}>{report.avg_daily_protein?.toFixed(0) || '-'}g</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Carboidratos</div>
              <div style={pdfStyles.statValue}>{report.avg_daily_carbs?.toFixed(0) || '-'}g</div>
            </div>
            <div style={pdfStyles.statCard}>
              <div style={pdfStyles.statLabel}>Gordura</div>
              <div style={pdfStyles.statValue}>{report.avg_daily_fat?.toFixed(0) || '-'}g</div>
            </div>
          </div>

          {/* Macro Distribution Chart */}
          {(report.avg_daily_protein || report.avg_daily_carbs || report.avg_daily_fat) && (
            <PDFMacroDistribution
              protein={report.avg_daily_protein || 0}
              carbs={report.avg_daily_carbs || 0}
              fat={report.avg_daily_fat || 0}
            />
          )}
        </div>

        {/* Calorie Trend Chart */}
        {report.daily_nutrition_data && report.daily_nutrition_data.length >= 3 && (
          <>
            <div style={pdfStyles.divider} />
            <div style={pdfStyles.section}>
              <h3 style={pdfStyles.sectionTitle}>📊 Evolução de Calorias no Mês</h3>
              <PDFCalorieTrend
                data={report.daily_nutrition_data.map(d => ({
                  date: format(new Date(d.date), 'dd/MM'),
                  calories: d.calories
                }))}
                width={520}
                height={100}
              />
              <div style={{ fontSize: '10px', color: '#6b7280', marginTop: '4px' }}>
                Dias registrados: {report.days_logged}
              </div>
            </div>
          </>
        )}

        {/* AI Highlights */}
        {report.ai_highlights.length > 0 && (
          <>
            <div style={pdfStyles.divider} />
            <div style={pdfStyles.section}>
              <h3 style={pdfStyles.sectionTitle}>⭐ Destaques</h3>
              {report.ai_highlights.map((highlight, index) => (
                <div key={index} style={getHighlightStyle(highlight.type)}>
                  <span style={{ fontSize: '14px' }}>{getHighlightIcon(highlight.type)}</span>
                  <span style={{ flex: 1 }}>{highlight.text}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* AI Recommendations */}
        {report.ai_recommendations.length > 0 && (
          <>
            <div style={pdfStyles.divider} />
            <div style={pdfStyles.section}>
              <h3 style={pdfStyles.sectionTitle}>🎯 Recomendações para o Próximo Mês</h3>
              <ul style={pdfStyles.recommendationList}>
                {report.ai_recommendations.map((rec, index) => (
                  <li key={index} style={pdfStyles.recommendationItem}>
                    <span style={pdfStyles.recommendationNumber}>{index + 1}</span>
                    <span style={{ flex: 1 }}>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {/* Goal Progress */}
        {report.goal_progress_percentage !== null && (
          <>
            <div style={pdfStyles.divider} />
            <div style={pdfStyles.section}>
              <h3 style={pdfStyles.sectionTitle}>🏆 Progresso da Meta</h3>
              <div style={pdfStyles.progressContainer}>
                <div style={pdfStyles.progressLabel}>
                  <span style={{ fontWeight: 'bold' }}>Progresso Geral</span>
                  <span style={{ color: '#3b82f6', fontWeight: 'bold' }}>
                    {report.goal_progress_percentage.toFixed(1)}%
                  </span>
                </div>
                <div style={pdfStyles.progressBar}>
                  <div style={pdfStyles.progressFill(report.goal_progress_percentage)} />
                </div>
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div style={pdfStyles.footer}>
          <p style={{ margin: 0 }}>
            Relatório gerado automaticamente • {format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
          </p>
        </div>
      </div>
    );
  }
);

MonthlyReportPDF.displayName = 'MonthlyReportPDF';
