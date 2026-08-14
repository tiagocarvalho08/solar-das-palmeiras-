import { IsArray, IsBoolean, IsNumber, IsObject, IsString, IsOptional } from 'class-validator';

export class DashboardKpisDto {
  @IsNumber()
  totalInterviews: number;

  @IsNumber()
  totalCompletedInterviews: number;

  @IsNumber()
  totalStartedInterviews: number;

  @IsNumber()
  totalAreas: number;

  @IsNumber()
  totalPains: number;

  @IsNumber()
  totalOpportunities: number;

  @IsNumber()
  quickWins: number;

  @IsNumber()
  averageMaturity: number;

  @IsNumber()
  averageFriction: number;

  @IsNumber()
  estimatedTotalROI: number;

  @IsNumber()
  estimatedHoursSaved: number;

  @IsString()
  maturityStage: string;
}

export class OpportunityDetailDto {
  @IsString()
  problem_solved?: string;

  @IsString()
  how_it_works?: string;

  @IsString()
  core_value?: string;

  @IsString()
  mvp_description?: string;

  @IsArray()
  solution_flow?: any;

  @IsArray()
  modules?: any;

  @IsArray()
  prerequisites?: any;

  @IsArray()
  risks?: any;

  @IsNumber()
  estimate_mvp_weeks?: number;

  @IsNumber()
  estimate_total_weeks?: number;

  @IsArray()
  required_profiles?: any;

  @IsArray()
  development_cost_range?: any;

  @IsNumber()
  roi_12_months_percent?: number;

  @IsNumber()
  payback_months?: number;

  @IsString()
  estimate_technical_complexity?: string;

  @IsString()
  estimate_justification?: string;

  @IsArray()
  stage_gate?: any;

  @IsArray()
  next_steps?: any;
}

export class OpportunityMatrixItemDto {
  @IsString()
  id: string;

  @IsString()
  title: string;

  @IsString()
  area: string;

  @IsNumber()
  potentialReturn: number;

  @IsNumber()
  complexity: number;

  @IsString()
  impact: string;

  @IsString()
  quadrant: string;

  @IsObject()
  details?: OpportunityDetailDto;
}

export class AreaFrictionDto {
  @IsString()
  sourceArea: string;

  @IsString()
  targetArea: string;

  @IsNumber()
  intensity: number;

  @IsString()
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

  @IsString()
  description?: string;
}

export class MaturityDimensionDto {
  @IsString()
  dimension: string;

  @IsNumber()
  score: number;

  @IsNumber()
  weight: number;
}

export class OperationalJourneyStepDto {
  @IsString()
  stepName: string;

  @IsString()
  description: string;

  @IsString()
  painPoints: string[];

  @IsBoolean()
  hasAiPotential: boolean;

  @IsString()
  aiBenefit?: string;
}

export class DashboardDataDto {
  @IsObject()
  kpis: DashboardKpisDto;

  @IsArray()
  matrix: OpportunityMatrixItemDto[];

  @IsArray()
  friction: AreaFrictionDto[];

  @IsArray()
  maturity: MaturityDimensionDto[];

  @IsArray()
  journeys: {
    processName: string;
    steps: OperationalJourneyStepDto[];
  }[];

  @IsOptional()
  showMaturity?: boolean;

  @IsOptional()
  @IsBoolean()
  showJourneys?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiInterviews?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiAreas?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiPains?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiOpportunities?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiQuickWins?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiRoi?: boolean;

  @IsOptional()
  @IsBoolean()
  showKpiHoursSaved?: boolean;

  @IsOptional()
  @IsBoolean()
  showFinancialNumbers?: boolean;
}
