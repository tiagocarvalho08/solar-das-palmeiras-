export interface DashboardKpisDto {
  totalInterviews: number;
  totalCompletedInterviews: number;
  totalStartedInterviews: number;
  totalAreas: number;
  totalPains: number;
  totalOpportunities: number;
  quickWins: number;
  averageMaturity: number;
  averageFriction: number;
  estimatedTotalROI: number;
  estimatedHoursSaved: number;
  maturityStage: string;
}

export interface OpportunityMatrixItemDto {
  id: string;
  title: string;
  area: string;
  potentialReturn: number;
  complexity: number;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  quadrant: string;
  isConsolidated?: boolean;
}

export interface AreaFrictionDto {
  sourceArea: string;
  targetArea: string;
  intensity: number;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description?: string;
}

export interface MaturityDimensionDto {
  dimension: string;
  score: number;
  weight: number;
}

export interface OperationalJourneyStepDto {
  stepName: string;
  description: string;
  painPoints: string[];
  hasAiPotential: boolean;
  aiBenefit?: string;
}

export interface DashboardDataDto {
  kpis: DashboardKpisDto;
  matrix: OpportunityMatrixItemDto[];
  friction: AreaFrictionDto[];
  maturity: MaturityDimensionDto[];
  journeys: {
    processName: string;
    steps: OperationalJourneyStepDto[];
  }[];
  showMaturity?: boolean;
  showJourneys?: boolean;
  showKpiInterviews?: boolean;
  showKpiAreas?: boolean;
  showKpiPains?: boolean;
  showKpiOpportunities?: boolean;
  showKpiQuickWins?: boolean;
  showKpiRoi?: boolean;
  showKpiHoursSaved?: boolean;
  showFinancialNumbers?: boolean;
}
