const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');

const alumnoRoutes = require('./src/routes/alumnoRoutes');
const authRoutes = require('./src/routes/authRoutes');
const asistenciaRoutes = require('./src/routes/asistenciaRoutes');
const reportesRoutes = require('./src/routes/reportesRoutes'); 

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.set('socketio', io);

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log(` Petición entrante: ${req.method} ${req.url}`);
    const rol = req.headers.rol || req.query.rol;
    console.log("Rol detectado:", rol);
    next();
});

app.use('/alumnos', alumnoRoutes);
app.use('/auth', authRoutes);
app.use('/asistencia', asistenciaRoutes);
app.use('/reportes', reportesRoutes);

const mongoURI = 'mongodb://127.0.0.1:27017/Luis_Variara';
mongoose.connect(mongoURI)
    .then(() => console.log(' Conectado a Luis_Variara'))
    .catch(err => console.error(' Error MongoDB:', err));

io.on('connection', (socket) => {
    console.log(' Usuario conectado al socket:', socket.id);
    socket.on('disconnect', () => {
        console.log(' Usuario desconectado del socket');
    });
});

const PORT = 3000;

server.listen(PORT, () => {
    console.log(` Servidor en tiempo real corriendo en http://localhost:${PORT}`);
});