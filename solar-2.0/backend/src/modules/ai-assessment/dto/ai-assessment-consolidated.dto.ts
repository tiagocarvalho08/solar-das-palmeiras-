import { IsString, IsNumber, IsBoolean, IsArray, ValidateNested, IsOptional, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

export class ConsolidatedPainDto {
    @IsString()
    id: string;

    @IsString()
    title: string;

    @IsString()
    category: string;

    @IsString()
    business_impact: string;

    @IsString()
    predominant_emotion: string;

    @IsString()
    consolidated_root_cause: string;

    @IsArray()
    @IsString({ each: true })
    systems_involved: string[];
}

export class ConsolidatedOpportunityDto {
    @IsString()
    id: string;

    @IsString()
    title: string;

    @IsString()
    short_description: string;

    @IsString()
    ai_type: string;

    @IsArray()
    @IsString({ each: true })
    pains_addressed: string[];

    @IsArray()
    @IsString({ each: true })
    benefited_areas: string[];

    @IsString()
    impact_level: string;

    @IsNumber()
    impact_score: number;

    @IsNumber()
    complexity_score: number;

    @IsNumber()
    viability_score: number;

    @IsString()
    matrix_quadrant: string;

    @IsNumber()
    priority_order: number;

    @IsNumber()
    monthly_hours_saving: number;

    @IsNumber()
    annual_financial_gain_brl: number;

    @IsArray()
    @IsString({ each: true })
    dependencies: string[];

    @IsNumber()
    avg_ai_confidence: number;
}

export class ConsolidatedFrictionDto {
    @IsString()
    id: string;

    @IsString()
    origin_area: string;

    @IsString()
    destination_area: string;

    @IsString()
    description: string;

    @IsNumber()
    avg_operational_impact: number;

    @IsBoolean()
    generates_queue: boolean;

    @IsBoolean()
    generates_rework: boolean;

    @IsString()
    root_cause: string;

    @IsArray()
    @IsString({ each: true })
    related_opportunities: string[];
}

export class ProblematicSystemDto {
    @IsString()
    system: string;

    @IsArray()
    @IsString({ each: true })
    cited_by: string[];

    @IsArray()
    @IsString({ each: true })
    recurring_problems: string[];

    @IsNumber()
    avg_perceived_quality: number;

    @IsBoolean()
    requires_manual_copy: boolean;
}

export class RoadmapHorizonsDto {
    @IsArray()
    @IsString({ each: true })
    h1_0_12_months: string[];

    @IsArray()
    @IsString({ each: true })
    h2_12_24_months: string[];

    @IsArray()
    @IsString({ each: true })
    h3_24_plus_months: string[];
}

export class ExecutiveSummaryDto {
    @IsString()
    central_problem: string;

    @IsNumber()
    value_at_risk_inaction_year_brl: number;

    @IsArray()
    @IsString({ each: true })
    top3_immediate_actions: string[];

    @IsString()
    biggest_risk_of_inaction: string;

    @IsObject()
    @ValidateNested()
    @Type(() => RoadmapHorizonsDto)
    roadmap_horizons: RoadmapHorizonsDto;
}

export class ConsolidatedInsightDto {
    @IsString()
    insight_type: string;

    @IsString()
    description: string;

    @IsNumber()
    criticality: number;

    @IsArray()
    @IsString({ each: true })
    areas_involved: string[];

    @IsOptional()
    @IsString()
    related_opportunity: string | null;
}

export class AiAssessmentConsolidatedResponseDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ConsolidatedPainDto)
    consolidated_pains: ConsolidatedPainDto[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ConsolidatedOpportunityDto)
    consolidated_opportunities: ConsolidatedOpportunityDto[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ConsolidatedFrictionDto)
    consolidated_frictions: ConsolidatedFrictionDto[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ProblematicSystemDto)
    problematic_systems: ProblematicSystemDto[];

    @IsObject()
    @ValidateNested()
    @Type(() => ExecutiveSummaryDto)
    executive_summary: ExecutiveSummaryDto;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ConsolidatedInsightDto)
    consolidated_insights: ConsolidatedInsightDto[];
}
