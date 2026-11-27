import jwt from 'jsonwebtoken';

// authentication middleware for jwt
export const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    const token = authHeader && authHeader.split(' ')[1];

    if(!token){
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
        if(err){
            return res.status(403).json({ message: 'Invalid or expired token.'});
        }

        req.user = user;
        next();
    });
}

export const verifyResetToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];

    const resetToken = authHeader && authHeader.split(' ')[1];

    if(!resetToken){
        return res.status(401).json({ message: 'Reset token required'});
    }

    jwt.verify(resetToken, process.env.RESET_TOKEN_SECRET, (err, user) => {
        if(err){
            return res.status(403).json({ message: 'Invalid or expired token'});
        }

        if(user.purpose !== 'password-reset'){
            return res.status(403).json({ message: 'Invalid reset token'});
        }

        req.user = user;
        next();
    })
}