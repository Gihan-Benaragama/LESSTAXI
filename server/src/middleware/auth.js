import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
    try {
        const { id, pv } = jwt.verify(req.cookies.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        const user = await User.findById(id);
        // Reject deactivated users and tokens issued before a password change
        if (!user?.isActive || pv !== (user.passwordChangedAt?.getTime() ?? 0)) throw new Error();
        req.user = user;
    } catch {
        return res.status(401).json({ message: 'Please log in' });
    }
    next();
}

export const requireRole = (role) => (req, res, next) =>
    req.user.role === role ? next() : res.status(403).json({ message: 'Access denied' });

export function requirePasswordChanged(req, res, next) {
    if (req.user.mustChangePassword) {
        return res.status(403).json({ message: 'Change your temporary password first' });
    }
    next();
}
