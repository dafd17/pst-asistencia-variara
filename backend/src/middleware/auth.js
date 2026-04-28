const esAdmin = (req, res, next) => {
    const rol = req.headers['rol'] || req.query.rol;
    
    console.log("Guardia (Solo Admin) revisando rol:", rol);

    if (rol === 'admin') {
        next();
    } else {
        console.log("Acceso denegado: No es admin");
        res.status(403).json({ message: "No tienes permisos de administrador" });
    }
};

const verificarUsuario = (req, res, next) => {
    const rol = req.headers['rol'] || req.query.rol;
    
    console.log("Guardia (General) revisando rol:", rol);

    if (rol === 'admin' || rol === 'docente') {
        next();
    } else {
        console.log("Acceso denegado: Rol no autorizado");
        res.status(403).json({ message: "No tienes permisos para realizar esta acción" });
    }
};

module.exports = { esAdmin, verificarUsuario };