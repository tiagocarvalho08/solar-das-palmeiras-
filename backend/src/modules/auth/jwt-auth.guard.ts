import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;

        if (!authHeader) {
            throw new UnauthorizedException('No token provided');
        }

        const token = authHeader.split(' ')[1];
        if (!token) {
            throw new UnauthorizedException('Invalid token format');
        }

        try {
            const secret = process.env.JWT_SECRET || 'super-secret-key';
            const decoded = jwt.verify(token, secret) as any;

            // Map 'sub' to 'id' for compatibility with various controllers expecting req.user.id
            request.user = {
                id: decoded.sub,
                username: decoded.username,
                ...decoded
            };

            return true;
        } catch (err) {
            console.error('JWT Verification Error:', err.message);
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}
