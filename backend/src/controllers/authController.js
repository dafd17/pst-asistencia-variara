const bcrypt = require('bcrypt');
const Usuario = require('../models/usuario');

// --- REGISTRAR NUEVO DOCENTE ---
exports.registrarDocente = async (req, res) => {
    const { nombre, password, gradoAsignado } = req.body; 

    try {
        const nombreMinus = nombre.trim().toLowerCase();
        const existe = await Usuario.findOne({ nombre: nombreMinus });
        if (existe) return res.status(400).json({ message: "El docente ya existe" });

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const nuevoDocente = new Usuario({
            nombre: nombreMinus,
            password: passwordHash,
            rol: 'docente',
            gradoAsignado: gradoAsignado
        });

        await nuevoDocente.save();
        console.log(`✅ Docente ${nombreMinus} creado con grado: ${gradoAsignado}`);
        res.status(201).json({ message: "Docente registrado con éxito" });
    } catch (error) {
        console.error("Error al registrar:", error);
        res.status(500).json({ message: "Error al crear docente" });
    }
};

// --- LOGIN DE USUARIOS ---
exports.login = async (req, res) => {
    const { nombre, password } = req.body;

    try {
        const nombreRecibido = nombre.trim().toLowerCase();
        console.log(`\n--- Intento de Login: "${nombreRecibido}" ---`);

        const user = await Usuario.findOne({ nombre: nombreRecibido }).lean();

        if (!user) {
            console.log("❌ Error: Usuario no encontrado en la base de datos");
            return res.status(401).json({ message: 'Usuario o contraseña incorrectos' });
        }

        const passwordCorrecto = await bcrypt.compare(password.toString(), user.password);

        if (!passwordCorrecto) {
            console.log("❌ Error: La contraseña no coincide con el hash");
            return res.status(401).json({ message: 'Usuario o contraseña incorrectos' });
        }

        console.log("✅ ¡LOGIN EXITOSO!");
        res.json({
            id: user._id,
            nombre: user.nombre,
            rol: user.rol,
            gradoAsignado: user.gradoAsignado || ''
        });

    } catch (error) {
        console.error("🔥 Error en el proceso de login:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
};

// --- OBTENER LISTA DE DOCENTES ---
exports.getDocentes = async (req, res) => {
    try {
        const docentes = await Usuario.find({ rol: 'docente' }).select('-password'); 
        console.log(`👨‍🏫 Docentes encontrados en la BD: ${docentes.length}`);
        res.json(docentes);
    } catch (error) {
        console.error("Error al obtener docentes:", error);
        res.status(500).json({ message: "Error al obtener docentes" });
    }
};

// --- ACTUALIZAR DATOS DE DOCENTE (Nombre, Grado, Clave) ---
exports.actualizarDocente = async (req, res) => {
  try {
    const { nombre, gradoAsignado, password } = req.body;
    const { id } = req.params;

    let datosAActualizar = { nombre, gradoAsignado };

    if (password && password.trim() !== "") {
      const salt = await bcrypt.genSalt(10);
      datosAActualizar.password = await bcrypt.hash(password, salt);
    }

    const usuarioActualizado = await Usuario.findByIdAndUpdate(
      id, 
      datosAActualizar, 
      { new: true } 
    );

    res.json({ mensaje: "Docente actualizado con éxito", usuario: usuarioActualizado });
  } catch (error) {
    res.status(500).json({ mensaje: "Error al actualizar los datos" });
  }
};

// --- 🗑️ ELIMINAR DOCENTE (LA FUNCIÓN QUE FALTA) ---
exports.eliminarDocente = async (req, res) => {
    try {
        const { id } = req.params;
        const docenteEliminado = await Usuario.findByIdAndDelete(id);

        if (!docenteEliminado) {
            return res.status(404).json({ message: "Docente no encontrado" });
        }

        console.log(`🗑️ Docente eliminado ID: ${id}`);
        res.json({ message: "Docente eliminado correctamente" });
    } catch (error) {
        console.error("Error al eliminar docente:", error);
        res.status(500).json({ message: "Error interno al intentar eliminar" });
    }
};

// --- FUNCIONES EXTRA (OPCIONALES SEGÚN TU USO) ---
exports.asignarGrado = async (req, res) => {
    const { docenteId, gradoAsignado } = req.body;
    try {
        await Usuario.findByIdAndUpdate(docenteId, { gradoAsignado });
        res.json({ message: `Grado ${gradoAsignado} asignado correctamente` });
    } catch (error) {
        res.status(500).json({ message: "Error al asignar grado" });
    }
};

exports.resetPassword = async (req, res) => {
    const { docenteId, nuevaPassword } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(nuevaPassword, salt);
        await Usuario.findByIdAndUpdate(docenteId, { password: passwordHash });
        res.json({ message: "Contraseña actualizada correctamente" });
    } catch (error) {
        res.status(500).json({ message: "Error al cambiar contraseña" });
    }
};