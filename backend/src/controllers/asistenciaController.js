exports.registrarAsistencia = async (req, res) => {
    try {
        // Extraemos los datos que enviamos desde el nuevo asistenciaService.ts
        const { alumnoId, nombreAlumno, grado, estatus, docenteId } = req.body;
        
        if (!alumnoId || !estatus) {
            return res.status(400).json({ error: "Faltan datos esenciales" });
        }

        const hoy = new Date();
        const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0);
        const fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59, 999);

        // Buscamos si ya existe asistencia hoy para este alumno, si no, la creamos
        await Asistencia.findOneAndUpdate(
            { alumnoId, fecha: { $gte: inicio, $lte: fin } },
            { 
                alumnoId, 
                nombreAlumno: nombreAlumno || "Estudiante", 
                grado: grado || "S/G", 
                estatus: estatus.toLowerCase(), 
                docenteId, 
                fecha: new Date() 
            },
            { upsert: true, new: true }
        );

        res.status(201).json({ mensaje: "Asistencia registrada con éxito" });
    } catch (e) { 
        res.status(500).json({ error: e.message }); 
    }
};

exports.getStats = async (req, res) => {
    try {
        // Por ahora enviamos una respuesta de prueba
        res.status(200).json({ 
            mensaje: "Cargando estadísticas del Colegio Luis Variara...",
            presentes: 0,
            ausentes: 0 
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};