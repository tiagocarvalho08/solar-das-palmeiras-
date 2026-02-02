import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';
import { CommentType } from '../entities/card-comment.entity';

export class CreateCardCommentDto {
    @IsString()
    @IsNotEmpty()
    content: string;

    @IsEnum(CommentType)
    @IsOptional()
    type?: CommentType;
}
