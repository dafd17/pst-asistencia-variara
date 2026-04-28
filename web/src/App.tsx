import React, { useState, useEffect, useCallback } from 'react';
import API from './api/api';
import { io } from 'socket.io-client';
import './App.css';

const socket = io("http://localhost:3000");

function App() {
  const [usuario, setUsuario] = useState<any>(null);
  const [vista, setVista] = useState('dashboard');
  const [filtroGrado, setFiltroGrado] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [alumnos, setAlumnos] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [stats, setStats] = useState({ totalAlumnos: 0, faltasHoy: 0, faltasVarones: 0, faltasHembras: 0 });
  
  const [credenciales, setCredenciales] = useState({ nombre: '', password: '' });
  const [nuevoAlumno, setNuevoAlumno] = useState({ nombre: '', cedula: '', grado: '1er Grado', genero: 'M' });
  const [nuevoDocente, setNuevoDocente] = useState({ nombre: '', password: '', gradoAsignado: '1er Grado' });

  const [modalEdicion, setModalEdicion] = useState(false);
  const [modalClave, setModalClave] = useState(false);
  const [modalAlumno, setModalAlumno] = useState(false);
  
  const [docenteSeleccionado, setDocenteSeleccionado] = useState<any>(null);
  const [alumnoSeleccionado, setAlumnoSeleccionado] = useState<any>(null);
  
  const [datosEditados, setDatosEditados] = useState({ nombre: '', gradoAsignado: '' });
  const [datosAlumnoEditado, setDatosAlumnoEditado] = useState({ nombre: '', cedula: '', grado: '' });
  const [passwordNueva, setPasswordNueva] = useState('');

  const [previewDatos, setPreviewDatos] = useState<any[]>([]);
  const [reporteSeleccionado, setReporteSeleccionado] = useState<{tipo: string, grado?: string} | null>(null);
  const [historialAlumno, setHistorialAlumno] = useState<any[]>([]);
  const [estudianteActivo, setEstudianteActivo] = useState<any>(null);
  
  const [fechaReporte, setFechaReporte] = useState(new Date().toISOString().split('T')[0]);

  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth());
  const [anioSeleccionado, setAnioSeleccionado] = useState(new Date().getFullYear());
  const [datosMensuales, setDatosMensuales] = useState<any>(null);

  const grados = ["Todos", "1er Nivel", "2do Nivel", "3er Nivel", "1er Grado", "2do Grado", "3er Grado", "4to Grado", "5to Grado", "6to Grado"];
  const gradosSinTodos = grados.filter(g => g !== 'Todos');

  const limpiarDato = (dato: any) => {
    if (dato === null || dato === undefined) return "0";
    if (typeof dato === 'object') {
        const valor = dato.$numberInt || dato.$numberDecimal || dato.$numberLong || Object.values(dato)[0];
        return String(valor || "0");
    }
    return String(dato);
  };

  const cargarDatosHoy = useCallback(() => {
    if (!usuario) return;
    const hoy = new Date().toISOString().split('T')[0];
    const config = { params: { rol: usuario.rol, fecha: hoy } };
    
    console.log("🔄 Cargando datos de hoy:", hoy);
    
    API.get('/alumnos', config)
       .then(r => setAlumnos(r.data))
       .catch(e => console.log("Error alumnos:", e));
    
    API.get('/asistencia/stats', config)
       .then(r => setStats(r.data))
       .catch(e => console.log("Error stats:", e));
    
    if (usuario.rol === 'admin' && vista === 'docentes') {
        API.get('/auth/docentes', { headers: { rol: usuario.rol } }).then(r => {
            const lista = Array.isArray(r.data) ? r.data : (r.data.usuarios || []);
            setDocentes(lista.filter((u: any) => u.rol === 'docente'));
        });
    }
  }, [usuario, vista]);

  useEffect(() => {
    socket.on('actualizar_asistencia', () => {
      console.log("⚡ Cambio detectado desde el móvil, refrescando...");
      cargarDatosHoy();
    });
    return () => { socket.off('actualizar_asistencia'); };
  }, [cargarDatosHoy]);

  useEffect(() => {
    if (usuario) cargarDatosHoy();
  }, [usuario, cargarDatosHoy]);

  const handleLogin = async (e: any) => {
    e.preventDefault();
    try {
      const res = await API.post('/auth/login', credenciales);
      setUsuario(res.data);
      setFechaReporte(new Date().toISOString().split('T')[0]);
      setVista('dashboard');
    } catch { alert("Error de acceso: Verifique sus credenciales"); }
  };

  const registrarAlumno = async (e: any) => {
    e.preventDefault();
    try {
      await API.post('/alumnos', nuevoAlumno, { headers: { rol: usuario.rol } });
      alert("Alumno registrado");
      setNuevoAlumno({ nombre: '', cedula: '', grado: '1er Grado', genero: 'M' });
      cargarDatosHoy();
      setVista('listado');
    } catch { alert("Error al registrar"); }
  };

  const registrarDocente = async (e: any) => {
    e.preventDefault();
    try {
      await API.post('/auth/registrar-docente', { ...nuevoDocente, rol: 'docente' }, { headers: { rol: usuario.rol } });
      alert("Docente creado");
      setNuevoDocente({ nombre: '', password: '', gradoAsignado: '1er Grado' });
      cargarDatosHoy();
    } catch { alert("Error al crear docente"); }
  };

  const guardarCambiosDocente = async () => {
    try {
      await API.put(`/auth/actualizar-docente/${docenteSeleccionado._id}`, datosEditados, { headers: { rol: usuario.rol } });
      alert("Docente actualizado");
      setModalEdicion(false);
      cargarDatosHoy();
    } catch { alert("Error"); }
  };

  const manejarCambioClave = async () => {
    if (!passwordNueva) return alert("Escribe la clave");
    try {
      await API.put(`/auth/actualizar-docente/${docenteSeleccionado._id}`, { password: passwordNueva }, { headers: { rol: usuario.rol } });
      alert("Contraseña actualizada");
      setModalClave(false);
      setPasswordNueva('');
    } catch { alert("Error"); }
  };

  const guardarCambiosAlumno = async () => {
    try {
      await API.put(`/alumnos/${alumnoSeleccionado._id}`, datosAlumnoEditado, { headers: { rol: usuario.rol } });
      alert("Estudiante actualizado");
      setModalAlumno(false);
      cargarDatosHoy();
    } catch { alert("Error"); }
  };

  const eliminarAlumno = async (id: string, nombre: string) => {
    if (window.confirm(`¿Borrar a ${nombre.toUpperCase()}?`)) {
      try {
        await API.delete(`/alumnos/${id}`, { headers: { rol: usuario.rol } });
        cargarDatosHoy();
      } catch { alert("Error al eliminar"); }
    }
  };

  const eliminarDocente = async (id: string, nombre: string) => {
    if (window.confirm(`¿Estás seguro de eliminar al docente ${nombre.toUpperCase()}?`)) {
      try {
        await API.delete(`/auth/docentes/${id}`, { headers: { rol: usuario.rol } });
        alert("Docente eliminado");
        cargarDatosHoy();
      } catch { alert("Error al eliminar docente"); }
    }
  };

  const cargarPreview = async (tipo: string, grado?: string) => {
    const url = `/reportes/datos-preview?tipo=${tipo}&fecha=${fechaReporte}&rol=${usuario.rol}${grado ? `&grado=${grado}` : ''}`;
    const res = await API.get(url);
    let datos = res.data;
    
    if (tipo === 'ausentes') {
      datos = res.data.filter((a: any) => a.asistenciaHoy === 'AUSENTE');
    }

    setPreviewDatos(datos);
    setReporteSeleccionado({tipo, grado});
  };

  const alumnosFiltrados = (alumnos || []).filter((al: any) => {
    const coincideGrado = filtroGrado === 'Todos' || al.grado === filtroGrado;
    const term = busqueda.toLowerCase();
    return coincideGrado && (limpiarDato(al.nombre).toLowerCase().includes(term) || limpiarDato(al.cedula).includes(term));
  });

  if (!usuario) {
    return (
      <div className="login-wrapper">
        <div className="login-card">
          <h1>LUIS VARIARA</h1>
          <p>CONTROL DE ASISTENCIA ESTUDIANTIL</p>
          <form onSubmit={handleLogin}>
            <input type="text" placeholder="Usuario" className="web-input" onChange={e => setCredenciales({...credenciales, nombre: e.target.value})} />
            <input type="password" placeholder="Contraseña" className="web-input" onChange={e => setCredenciales({...credenciales, password: e.target.value})} />
            <button type="submit">ENTRAR AL SISTEMA</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">COLEGIO LUIS VARIARA</div>
        <button className={`nav-item ${vista === 'dashboard' ? 'active' : ''}`} onClick={() => {setVista('dashboard'); setReporteSeleccionado(null);}}>🏠 Dashboard</button>
        <button className={`nav-item ${vista === 'listado' ? 'active' : ''}`} onClick={() => {setVista('listado'); setReporteSeleccionado(null);}}>📋 Listado Alumnos</button>
        <button className={`nav-item ${vista === 'nuevo_alumno' ? 'active' : ''}`} onClick={() => {setVista('nuevo_alumno'); setReporteSeleccionado(null);}}>➕ Nuevo Alumno</button>
        <button className={`nav-item ${vista === 'docentes' ? 'active' : ''}`} onClick={() => {setVista('docentes'); setReporteSeleccionado(null);}}>👨‍🏫 Gestión Docentes</button>
        <button className={`nav-item ${vista === 'reportes' ? 'active' : ''}`} onClick={() => {setVista('reportes'); setReporteSeleccionado(null);}}>📊 Reportes PDF</button>
        <button className={`nav-item ${vista === 'analisis_mensual' ? 'active' : ''}`} onClick={() => {setVista('analisis_mensual'); setReporteSeleccionado(null);}}>📈 Análisis Mensual</button>
        <button className="logout-btn" onClick={() => { setUsuario(null); setVista('dashboard'); }}>Cerrar Sesión</button>
      </aside>

      <main className="main-view">
        <header>
          <h2>{vista.replace('_', ' ').toUpperCase()}</h2>
          <p>Admin: <b>{usuario.nombre}</b></p>
        </header>

        {vista === 'dashboard' && (
          <div className="stats-grid">
            <div className="stat-card"><h4>Matrícula Total</h4><span className="val">{limpiarDato(stats.totalAlumnos)}</span></div>
            <div className="stat-card" style={{borderColor: '#ff5252'}}><h4>Inasistencias (Hoy)</h4><span className="val">{limpiarDato(stats.faltasHoy)}</span></div>
            <div className="stat-card" style={{borderColor: '#2196f3'}}><h4>Varones Ausentes</h4><span className="val">{limpiarDato(stats.faltasVarones)}</span></div>
            <div className="stat-card" style={{borderColor: '#e91e63'}}><h4>Hembras Ausentes</h4><span className="val">{limpiarDato(stats.faltasHembras)}</span></div>
          </div>
        )}

        {vista === 'listado' && (
          <div className="table-container">
            <input type="text" placeholder="Buscar alumno..." className="web-search" onChange={e => setBusqueda(e.target.value)} />
            <div className="filter-bar">
              {grados.map(g => <button key={g} className={`chip ${filtroGrado === g ? 'active' : ''}`} onClick={() => setFiltroGrado(g)}>{g}</button>)}
            </div>
            <table className="custom-table">
              <thead><tr><th>Nombre</th><th>Grado</th><th>Cédula</th><th>Estado (Hoy)</th><th>Acciones</th></tr></thead>
              <tbody>
                {alumnosFiltrados.map((al: any) => (
                  <tr key={al._id}>
                    <td><b>{limpiarDato(al.nombre).toUpperCase()}</b></td>
                    <td>{limpiarDato(al.grado)}</td>
                    <td>{limpiarDato(al.cedula)}</td>
                    <td><span className={`status-pill ${al.asistenciaHoy}`}>{al.asistenciaHoy}</span></td>
                    <td className="actions-cell">
                      <button className="btn-icon" title="Ver Historial" onClick={async () => {
                        const res = await API.get(`/reportes/historial/${al._id}?rol=${usuario.rol}`);
                        setHistorialAlumno(res.data);
                        setEstudianteActivo(al);
                        setVista('historial_estudiante');
                      }}>🕒</button>
                      <button className="btn-icon" onClick={() => {
                        setAlumnoSeleccionado(al);
                        setDatosAlumnoEditado({ nombre: al.nombre, cedula: limpiarDato(al.cedula), grado: al.grado });
                        setModalAlumno(true);
                      }}>📝</button>
                      <button className="btn-icon btn-delete" onClick={() => eliminarAlumno(al._id, al.nombre)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {vista === 'historial_estudiante' && estudianteActivo && (
          <div className="form-container" style={{maxWidth: '800px', margin: '0 auto'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <button className="btn-cancel" style={{width: 'auto', padding: '10px 20px'}} onClick={() => setVista('listado')}>← Volver</button>
              <h2 style={{margin: 0, color: 'var(--primary)'}}>{estudianteActivo.nombre.toUpperCase()}</h2>
              <button className="btn-save" style={{width: 'auto', padding: '10px 20px', background: '#4caf50'}}
                      onClick={() => window.open(`${API.defaults.baseURL}/reportes/pdf-historial/${estudianteActivo._id}?rol=${usuario.rol}`, '_blank')}>
                🖨️ PDF
              </button>
            </div>
            <table className="custom-table">
              <thead><tr><th>Fecha</th><th>Estado</th></tr></thead>
              <tbody>
                {historialAlumno.map((h, i) => (
                  <tr key={i}>
                    <td>{new Date(h.fecha).toLocaleDateString()}</td>
                    <td><span className={`status-pill ${h.estatus}`}>{h.estatus.toUpperCase()}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {vista === 'reportes' && !reporteSeleccionado && (
          <div className="reportes-container">
            <div className="date-selector-box" style={{background: '#fff', padding: '20px', borderRadius: '15px', marginBottom: '30px', border: '2px solid var(--primary)', boxShadow: '0 4px 10px rgba(0,0,0,0.05)'}}>
               <h3 style={{marginTop: 0, color: 'var(--primary)'}}>📅 Fecha del Reporte</h3>
               <input type="date" value={fechaReporte} onChange={(e) => setFechaReporte(e.target.value)} className="web-input" style={{width: '200px', fontSize: '16px', fontWeight: 'bold'}} />
            </div>

            <div className="stats-grid">
              <div className="stat-card" style={{borderColor: '#6200ee', cursor: 'pointer'}} onClick={() => cargarPreview('global')}>
                <h4>REPORTE GENERAL</h4>
                <p>Estadística Global del {fechaReporte}</p>
              </div>
            </div>
            <h3 style={{marginTop: '40px', marginBottom: '20px'}}>Listados de Grado</h3>
            <div className="table-container">
              <table className="custom-table">
                <thead><tr><th>GRADO</th><th>ACCIÓN</th></tr></thead>
                <tbody>
                  {gradosSinTodos.map(g => (
                    <tr key={g}><td><b>{g}</b></td><td><button className="chip active" onClick={() => cargarPreview('grado', g)}>👁️ Ver</button></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {vista === 'reportes' && reporteSeleccionado && (
          <div className="form-container" style={{maxWidth: '1000px', margin: '0 auto'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px'}}>
              <button className="btn-cancel" style={{width: 'auto', padding: '10px 20px'}} onClick={() => {setReporteSeleccionado(null); setPreviewDatos([]);}}>← Volver</button>
              <h2 style={{margin: 0, color: 'var(--primary)'}}>
                {reporteSeleccionado.tipo === 'global' ? `Estadística Global (${fechaReporte})` : 
                 reporteSeleccionado.tipo === 'ausentes' ? `Ausencias: ${reporteSeleccionado.grado}` : `Listado: ${reporteSeleccionado.grado}`}
              </h2>
              <button className="btn-save" style={{width: 'auto', padding: '10px 30px', background: '#4caf50'}}
                      onClick={() => {
                        const path = reporteSeleccionado.tipo === 'global' ? '/reportes/global-diario' : 
                                     reporteSeleccionado.tipo === 'ausentes' ? `/reportes/ausentes/${reporteSeleccionado.grado}` : `/reportes/grado/${reporteSeleccionado.grado}`;
                        window.open(`${API.defaults.baseURL}${path}?rol=${usuario.rol}&fecha=${fechaReporte}`, '_blank');
                      }}>🖨️ PDF</button>
            </div>
            <div className="table-container" style={{boxShadow: 'none', border: '1px solid #eee'}}>
              <table className="custom-table">
                {reporteSeleccionado.tipo === 'global' ? (
                  <>
                    <thead><tr><th>Grado</th><th>Total</th><th>Presentes</th><th>Ausentes</th></tr></thead>
                    <tbody>
                      {previewDatos.map((row: any, idx: number) => (
                        <tr key={idx}>
                          <td><b>{row.grado}</b></td><td>{row.total}</td>
                          <td style={{color: '#2d6a4f', fontWeight: 'bold'}}>{row.presentes}</td>
                          <td style={{color: row.ausentes > 0 ? '#ff5252' : '#718096', fontWeight: 'bold', cursor: row.ausentes > 0 ? 'pointer' : 'default', textDecoration: row.ausentes > 0 ? 'underline' : 'none'}}
                              onClick={() => row.ausentes > 0 && cargarPreview('ausentes', row.grado)}>
                            {row.ausentes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                ) : (
                  <>
                    <thead><tr><th>Nombre</th><th>Cédula</th><th>Estado</th></tr></thead>
                    <tbody>
                      {previewDatos.map((item: any, idx: number) => (
                        <tr key={idx}><td>{item.nombre.toUpperCase()}</td><td>{item.cedula}</td><td><span className={`status-pill ${item.asistenciaHoy}`}>{item.asistenciaHoy}</span></td></tr>
                      ))}
                    </tbody>
                  </>
                )}
              </table>
            </div>
          </div>
        )}

        {vista === 'analisis_mensual' && (
          <div className="form-container" style={{maxWidth: '1000px', margin: '0 auto'}}>
            <div style={{display: 'flex', gap: '15px', marginBottom: '25px', alignItems: 'center', flexWrap: 'wrap'}}>
              <h3>Análisis Mensual</h3>
              <select className="web-input" style={{width: 'auto'}} value={filtroGrado} onChange={(e) => setFiltroGrado(e.target.value)}>
                {gradosSinTodos.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <select className="web-input" style={{width: 'auto'}} value={mesSeleccionado} onChange={(e) => setMesSeleccionado(parseInt(e.target.value))}>
                {["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"].map((m, i) => (
                  <option key={m} value={i}>{m}</option>
                ))}
              </select>
              <button className="btn-save" style={{width: 'auto', padding: '10px 20px'}} onClick={async () => {
                const res = await API.get(`/reportes/mensual?grado=${filtroGrado}&mes=${mesSeleccionado}&año=${anioSeleccionado}&rol=${usuario.rol}`);
                setDatosMensuales(res.data);
              }}>Analizar</button>
            </div>
            {datosMensuales && (
              <div className="table-container">
                <table className="custom-table">
                  <thead><tr><th>Estudiante</th><th>%</th><th>Estado</th></tr></thead>
                  <tbody>
                    {datosMensuales.datos.map((d: any, i: number) => (
                      <tr key={i}><td>{d.nombre}</td><td>{d.porcentaje}</td><td><span className={`status-pill ${!d.alerta ? 'PRESENTE' : 'AUSENTE'}`}>{!d.alerta ? 'REGULAR' : 'RIESGO'}</span></td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {vista === 'nuevo_alumno' && (
          <div className="form-container centered-form">
            <h3>Registrar Estudiante</h3>
            <form onSubmit={registrarAlumno} className="web-form">
              <input type="text" placeholder="Nombre" className="web-input" value={nuevoAlumno.nombre} onChange={e => setNuevoAlumno({...nuevoAlumno, nombre: e.target.value})} required />
              <input type="text" placeholder="Cédula" className="web-input" value={nuevoAlumno.cedula} onChange={e => setNuevoAlumno({...nuevoAlumno, cedula: e.target.value})} required />
              <select className="web-input" value={nuevoAlumno.grado} onChange={e => setNuevoAlumno({...nuevoAlumno, grado: e.target.value})}>
                {gradosSinTodos.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <select className="web-input" value={nuevoAlumno.genero} onChange={e => setNuevoAlumno({...nuevoAlumno, genero: e.target.value})}>
                  <option value="M">Masculino</option><option value="F">Femenino</option>
              </select>
              <button type="submit" className="btn-save">Guardar</button>
            </form>
          </div>
        )}

        {vista === 'docentes' && (
          <div className="split-view">
            <div className="table-container" style={{flex: 2}}>
              <table className="custom-table">
                <thead><tr><th>Docente</th><th>Grado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {docentes.map((d: any) => (
                    <tr key={d._id}><td>{limpiarDato(d.nombre)}</td><td>{limpiarDato(d.gradoAsignado)}</td><td className="actions-cell"><button className="btn-icon" onClick={() => { setDocenteSeleccionado(d); setDatosEditados({nombre: d.nombre, gradoAsignado: d.gradoAsignado}); setModalEdicion(true); }}>📝</button><button className="btn-icon" onClick={() => { setDocenteSeleccionado(d); setModalClave(true); }}>🔑</button><button className="btn-icon" onClick={() => eliminarDocente(d._id, d.nombre)}>🗑️</button></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="form-container" style={{flex: 1}}>
              <h3>Nuevo Docente</h3>
              <form onSubmit={registrarDocente} className="web-form">
                <input type="text" placeholder="Usuario" className="web-input" value={nuevoDocente.nombre} onChange={e => setNuevoDocente({...nuevoDocente, nombre: e.target.value})} required />
                <input type="password" placeholder="Clave" className="web-input" value={nuevoDocente.password} onChange={e => setNuevoDocente({...nuevoDocente, password: e.target.value})} required />
                <select className="web-input" value={nuevoDocente.gradoAsignado} onChange={e => setNuevoDocente({...nuevoDocente, gradoAsignado: e.target.value})}>
                  {gradosSinTodos.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                <button type="submit" className="btn-save">Crear</button>
              </form>
            </div>
          </div>
        )}

        {modalEdicion && (
          <div className="modal-overlay">
            <div className="modal-card">
              <h3>Editar Docente</h3>
              <input type="text" className="web-input" value={datosEditados.nombre} onChange={e => setDatosEditados({...datosEditados, nombre: e.target.value})} />
              <select className="web-input" value={datosEditados.gradoAsignado} onChange={e => setDatosEditados({...datosEditados, gradoAsignado: e.target.value})}>
                {gradosSinTodos.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <div className="modal-footer"><button className="btn-save" onClick={guardarCambiosDocente}>Guardar</button><button className="btn-cancel" onClick={() => setModalEdicion(false)}>Cerrar</button></div>
            </div>
          </div>
        )}

        {modalAlumno && (
          <div className="modal-overlay">
            <div className="modal-card">
              <h3>Editar Estudiante</h3>
              <input type="text" className="web-input" value={datosAlumnoEditado.nombre} onChange={e => setDatosAlumnoEditado({...datosAlumnoEditado, nombre: e.target.value})} />
              <input type="text" className="web-input" value={datosAlumnoEditado.cedula} onChange={e => setDatosAlumnoEditado({...datosAlumnoEditado, cedula: e.target.value})} />
              <select className="web-input" value={datosAlumnoEditado.grado} onChange={e => setDatosAlumnoEditado({...datosAlumnoEditado, grado: e.target.value})}>
                {gradosSinTodos.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <div className="modal-footer"><button className="btn-save" onClick={guardarCambiosAlumno}>Guardar</button><button className="btn-cancel" onClick={() => setModalAlumno(false)}>Cerrar</button></div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;