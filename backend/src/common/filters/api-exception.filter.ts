import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';

export interface ApiErrorResponse {
    code: string;
    message: string;
    details?: any;
    timestamp: string;
    path: string;
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(ApiExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';
        let code = 'INTERNAL_SERVER_ERROR';
        let details: any = null;

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
                message = (exceptionResponse as any).message || exception.message;
                details = (exceptionResponse as any).details || (exceptionResponse as any).error || null;
                // If details is an array (class-validator errors usually), keep it
                if (Array.isArray((exceptionResponse as any).message)) {
                    details = (exceptionResponse as any).message;
                    message = 'Validation failed';
                }
            } else {
                message = exception.message;
            }

            code = HttpStatus[status] || 'UNKNOWN_ERROR';
        } else {
            // Log critical internal errors
            this.logger.error(
                `Unexpected error on ${request.method} ${request.url}`,
                exception instanceof Error ? exception.stack : String(exception)
            );
        }

        // Customize handling for specific codes if needed
        if (status === HttpStatus.BAD_REQUEST) {
            code = 'BAD_REQUEST';
        } else if (status === HttpStatus.NOT_FOUND) {
            code = 'RESOURCE_NOT_FOUND';
        } else if (status === HttpStatus.UNAUTHORIZED) {
            code = 'UNAUTHORIZED';
        } else if (status === HttpStatus.FORBIDDEN) {
            code = 'FORBIDDEN';
        } else if (status === HttpStatus.CONFLICT) {
            code = 'CONFLICT';
        }

        const errorResponse: ApiErrorResponse = {
            code,
            message,
            details,
            timestamp: new Date().toISOString(),
            path: request.url,
        };

        response.status(status).json(errorResponse);
    }
}
