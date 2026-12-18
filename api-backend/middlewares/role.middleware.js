export const requireRole = (...rolesPermitidos) => {

    return (req, res, next) => {

        // Comprobar autenticacion

        if (!req.user) {
            return res.status(401).json({
                error: "Usuario no autenticado"
            });
        }

        // Permisos del usuario

        if (!rolesPermitidos.includes(req.user.role)) {
            return res.status(403).json({
                error: "No tienes permisos para realizar esta acción"
            });
        }

        next();
    };
};
