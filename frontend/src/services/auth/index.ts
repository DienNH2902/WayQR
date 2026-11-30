import { publicEnv } from '@/lib/env';
import { ApiAuthService } from '@/services/auth/api-auth.service';
import type { AuthService } from '@/services/auth/auth.service';
import { MockAuthService } from '@/services/auth/mock-auth.service';

export const authService: AuthService = publicEnv.dataSource === 'api' ? new ApiAuthService() : new MockAuthService();
