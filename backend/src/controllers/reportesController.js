const PDFDocument = require('pdfkit');
const Alumno = require('../models/alumno');
const Asistencia = require('../models/asistencia');

const obtenerDatosAsistenciaReal = async (filtro = {}, fechaManual = null) => {
    try {
        const alumnos = await Alumno.find(filtro).sort({ nombre: 1 });
        
        const [year, month, day] = (fechaManual || new Date().toISOString().split('T')[0]).split('-').map(Number);
        const inicioDia = new Date(year, month - 1, day, 0, 0, 0);
        const finDia = new Date(year, month - 1, day, 23, 59, 59, 999);

        const asistencias = await Asistencia.find({
            fecha: { $gte: inicioDia, $lte: finDia }
        });

        return alumnos.map(al => {
            const registro = asistencias.find(asist => 
                asist.alumnoId.toString() === al._id.toString()
            );
            return {
                ...al._doc,
                asistenciaHoy: registro && registro.estatus ? registro.estatus.toUpperCase() : 'PENDIENTE'
            };
        });
    } catch (error) {
        return [];
    }
};

exports.obtenerDatosPreview = async (req, res) => {
    try {
        const { tipo, grado, fecha } = req.query;
        const alumnosConEstado = await obtenerDatosAsistenciaReal(grado ? { grado } : {}, fecha);
        
        if (tipo === 'global') {
            const gradosList = ["1er Nivel", "2do Nivel", "3er Nivel", "1er Grado", "2do Grado", "3er Grado", "4to Grado", "5to Grado", "6to Grado"];
            
            const resumen = gradosList.map(g => {
                const lista = alumnosConEstado.filter(a => a.grado === g);
                if (lista.length === 0) return null;

                return {
                    grado: g,
                    total: lista.length,
                    varones: lista.filter(a => a.genero === 'M').length,
                    hembras: lista.filter(a => a.genero === 'F').length,
                    presentes: lista.filter(a => a.asistenciaHoy === 'PRESENTE').length,
                    ausentes: lista.filter(a => a.asistenciaHoy === 'AUSENTE').length
                };
            }).filter(item => item !== null);

            return res.json(resumen);
        }

        res.json(alumnosConEstado);

    } catch (e) {
        res.status(500).json({ message: "Error al obtener preview" });
    }
};

exports.reporteGrado = async (req, res) => {
    try {
        const { grado } = req.params;
        const { fecha } = req.query;
        const alumnosConEstado = await obtenerDatosAsistenciaReal({ grado }, fecha);
        
        const doc = new PDFDocument({ margin: 40, size: 'A4' });
        res.setHeader('Content-Type', 'application/pdf');
        doc.pipe(res);

        doc.fillColor('#6200ee').fontSize(22).text('COLEGIO LUIS VARIARA', { align: 'center' });
        doc.fillColor('#718096').fontSize(10).text(`LISTADO DE ASISTENCIA - FECHA: ${fecha || 'HOY'}`, { align: 'center' });
        doc.fontSize(12).fillColor('#6200ee').text(`GRADO: ${grado.toUpperCase()}`, { align: 'center' });
        doc.moveDown(2);

        const tableTop = 160;
        doc.fontSize(10).fillColor('#a0aec0');
        doc.text('NOMBRE COMPLETO', 50, tableTop);
        doc.text('CÉDULA ESCOLAR', 300, tableTop);
        doc.text('ASISTENCIA', 450, tableTop);
        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke('#edf2f7');

        let y = tableTop + 30;
        let asistentes = 0; let ausentes = 0;

        alumnosConEstado.forEach((al) => {
            const estado = al.asistenciaHoy;
            if (estado === 'PRESENTE') asistentes++;
            if (estado === 'AUSENTE') ausentes++;

            doc.fillColor('#2d3748').fontSize(9).text((al.nombre || 'SIN NOMBRE').toUpperCase(), 50, y, { width: 240 });
            doc.text(al.cedula || 'N/A', 300, y);
            
            let colorEstado = estado === 'PRESENTE' ? '#2d6a4f' : (estado === 'AUSENTE' ? '#c53030' : '#718096');
            doc.fillColor(colorEstado).font('Helvetica-Bold').text(estado, 450, y).font('Helvetica');
            y += 25;
            if (y > 700) { doc.addPage(); y = 50; }
        });

        doc.moveTo(50, doc.y + 10).lineTo(550, doc.y + 10).stroke('#6200ee');
        doc.moveDown();
        doc.fontSize(11).fillColor('#2d3748').font('Helvetica-Bold');
        doc.text(`Total: ${alumnosConEstado.length} | Pres: ${asistentes} | Aus: ${ausentes}`, 50);

        doc.end();
    } catch (e) { res.status(500).send("Error al generar PDF"); }
};

exports.reporteGlobalDiario = async (req, res) => {
    try {
        const { fecha } = req.query;
        const alumnosConEstado = await obtenerDatosAsistenciaReal({}, fecha);
        const gradosList = ["1er Nivel", "2do Nivel", "3er Nivel", "1er Grado", "2do Grado", "3er Grado", "4to Grado", "5to Grado", "6to Grado"];
        
        const doc = new PDFDocument({ margin: 40 });
        res.setHeader('Content-Type', 'application/pdf');
        doc.pipe(res);

        doc.fillColor('#6200ee').fontSize(22).text('COLEGIO LUIS VARIARA', { align: 'center' });
        doc.fillColor('#718096').fontSize(10).text(`RESUMEN ESTADÍSTICO GLOBAL - ${fecha || 'HOY'}`, { align: 'center' });
        doc.moveDown(2);

        const tableTop = 150;
        doc.fontSize(9).fillColor('#718096');
        doc.text('GRADO', 50, tableTop);
        doc.text('TOTAL', 150, tableTop);
        doc.text('PRES.', 360, tableTop);
        doc.text('AUS.', 460, tableTop);
        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke('#6200ee');

        let y = tableTop + 30;
        let gT = 0, gP = 0, gA = 0;

        gradosList.forEach(g => {
            const lista = alumnosConEstado.filter(a => a.grado === g);
            if (lista.length > 0) {
                const pres = lista.filter(a => a.asistenciaHoy === 'PRESENTE').length;
                const aus = lista.filter(a => a.asistenciaHoy === 'AUSENTE').length;

                doc.fillColor('#2d3748').text(g, 50, y);
                doc.text(lista.length.toString(), 150, y);
                doc.fillColor('#2d6a4f').text(pres.toString(), 360, y);
                doc.fillColor('#c53030').text(aus.toString(), 460, y);

                gT += lista.length; gP += pres; gA += aus;
                y += 25;
            }
        });

        doc.end();
    } catch (e) { res.status(500).send("Error al generar reporte global"); }
};

exports.reporteAusentesGrado = async (req, res) => {
    try {
        const { grado } = req.params;
        const { fecha } = req.query;
        const alumnosConEstado = await obtenerDatosAsistenciaReal({ grado }, fecha);
        const ausentesLista = alumnosConEstado.filter(a => a.asistenciaHoy === 'AUSENTE');
        
        const doc = new PDFDocument({ margin: 40 });
        res.setHeader('Content-Type', 'application/pdf');
        doc.pipe(res);

        doc.fillColor('#6200ee').fontSize(22).text('COLEGIO LUIS VARIARA', { align: 'center' });
        doc.fillColor('#c53030').fontSize(10).text(`REPORTE DE AUSENCIAS - ${fecha || 'HOY'}`, { align: 'center' });
        doc.fontSize(12).fillColor('#6200ee').text(`GRADO: ${grado.toUpperCase()}`, { align: 'center' });
        doc.moveDown();

        let y = 180;
        doc.fillColor('#a0aec0').text('NOMBRE DEL ESTUDIANTE', 50, y);
        doc.moveTo(50, y + 15).lineTo(550, y + 15).stroke('#c53030');
        y += 30;

        ausentesLista.forEach(al => {
            doc.fillColor('#2d3748').text((al.nombre || '').toUpperCase(), 50, y);
            y += 25;
        });

        doc.end();
    } catch (e) { res.status(500).send("Error"); }
};

exports.historialAlumno = async (req, res) => {
    try {
        const { id } = req.params;
        const historial = await Asistencia.find({ alumnoId: id }).sort({ fecha: -1 });
        res.json(historial);
    } catch (e) { res.status(500).json({ message: "Error" }); }
};

exports.pdfHistorialAlumno = async (req, res) => {
    try {
        const { id } = req.params;
        const alumno = await Alumno.findById(id);
        const historial = await Asistencia.find({ alumnoId: id }).sort({ fecha: -1 });

        const doc = new PDFDocument({ margin: 40 });
        res.setHeader('Content-Type', 'application/pdf');
        doc.pipe(res);
        doc.text(`HISTORIAL: ${alumno.nombre.toUpperCase()}`, { align: 'center' });
        historial.forEach(h => {
            doc.text(`${new Date(h.fecha).toLocaleDateString()} - ${h.estatus.toUpperCase()}`);
        });
        doc.end();
    } catch (e) { res.status(500).send("Error"); }
};

exports.reporteMensual = async (req, res) => {
    try {
        const { grado, mes, año } = req.query;
        const inicioMes = new Date(año, mes, 1, 0, 0, 0);
        const finMes = new Date(año, parseInt(mes) + 1, 0, 23, 59, 59);

        const alumnos = await Alumno.find({ grado }).sort({ nombre: 1 });
        const asistenciasMes = await Asistencia.find({
            grado,
            fecha: { $gte: inicioMes, $lte: finMes }
        });

        const diasConClase = [...new Set(asistenciasMes.map(a => 
            new Date(a.fecha).toISOString().split('T')[0]
        ))].length;

        const consolidado = alumnos.map(al => {
            const registrosAl = asistenciasMes.filter(asist => 
                asist.alumnoId.toString() === al._id.toString()
            );
            const presentes = registrosAl.filter(r => r.estatus === 'presente').length;
            const porcentaje = diasConClase > 0 ? ((presentes / diasConClase) * 100).toFixed(0) : 0;

            return {
                nombre: al.nombre.toUpperCase(),
                cedula: al.cedula,
                presentes,
                ausentes: diasConClase - presentes,
                porcentaje: porcentaje + "%",
                alerta: porcentaje < 75
            };
        });

        res.json({ diasHabiles: diasConClase, datos: consolidado });
    } catch (e) {
        res.status(500).json({ message: "Error en reporte mensual" });
    }
};