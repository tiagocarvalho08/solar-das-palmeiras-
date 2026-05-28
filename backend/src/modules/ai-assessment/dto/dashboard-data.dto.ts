import { IsArray, IsBoolean, IsNumber, IsObject, IsString } from 'class-validator';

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
}
