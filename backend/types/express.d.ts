import type { AutheticatedUser, ResetTokenUser } from './user.js';

declare global{
    namespace Express{
        interface Request{
            user?: AuthenticatedUser | ResetTokenUser;
        }
    }
}

export {};