import React, { useState, useEffect } from 'react';

export default function GestionUsuarios({ userRol, mostrarToast }) {
  const [usuarios, setUsuarios] = useState([]);
  const [nuevoUsuario, setNuevoUsuario] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [nuevoRol, setNuevoRol] = useState('empleado');
  const [loading, setLoading] = useState(false);

  const API_URL = 'http://localhost:5000/usuarios';
  const REGISTER_URL = 'http://localhost:5000/register';
  const RESET_PASSWORD_URL = 'http://localhost:5000/usuarios/reset-password';

  const cargarUsuarios = async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: 'GET',
        headers: { 'user-rol': userRol }
      });
      const data = await res.json();
      if (res.ok) {
        setUsuarios(data);
      } else {
        mostrarToast(data.mensaje || "Error al cargar usuarios", 'error');
      }
    } catch (err) {
      mostrarToast("Error de conexión al obtener usuarios", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userRol === 'admin') {
      cargarUsuarios();
    }
  }, [userRol]);

  const registrarPersonal = async (e) => {
    e.preventDefault();
    if (!nuevoUsuario.trim() || !nuevaPassword.trim()) {
      mostrarToast("Completa todos los campos obligatorios", 'error');
      return;
    }

    try {
      const res = await fetch(REGISTER_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'user-rol': userRol 
        },
        body: JSON.stringify({ 
          username: nuevoUsuario.trim(), 
          password: nuevaPassword, 
          rol: nuevoRol 
        })
      });
      const data = await res.json();

      if (res.ok) {
        mostrarToast(data.mensaje || "Usuario registrado con éxito", 'success');
        setNuevoUsuario('');
        setNuevaPassword('');
        setNuevoRol('empleado');
        cargarUsuarios(); 
      } else {
        mostrarToast(data.mensaje || "Error al registrar", 'error');
      }
    } catch (err) {
      mostrarToast("Error al conectar con el servidor", 'error');
    }
  };

  // ✨ NUEVA FUNCIÓN: Restablecer contraseña de empleados desde el panel Admin
  const resetearPasswordEmpleado = async (idUsuario, nombreUsuario) => {
    const nuevaClave = window.prompt(`Introduce la nueva contraseña para el usuario: ${nombreUsuario}`);
    
    if (nuevaClave === null) return; // Si el Admin presiona cancelar
    if (nuevaClave.trim().length < 4) {
      mostrarToast("La contraseña debe tener al menos 4 caracteres", "error");
      return;
    }

    try {
      const res = await fetch(RESET_PASSWORD_URL, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'user-rol': userRol 
        },
        body: JSON.stringify({ idUsuario, nuevaPassword: nuevaClave.trim() })
      });

      const data = await res.json();

      if (res.ok) {
        mostrarToast(`Contraseña de ${nombreUsuario} cambiada con éxito`, "success");
      } else {
        mostrarToast(data.mensaje || "No se pudo cambiar la contraseña", "error");
      }
    } catch (err) {
      mostrarToast("Error de conexión al restablecer clave", "error");
    }
  };

  const eliminarUsuario = async (id, username) => {
    if (!window.confirm(`¿Estás seguro de eliminar al usuario "${username}"?`)) return;

    try {
      const res = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: { 'user-rol': userRol }
      });
      const data = await res.json();

      if (res.ok) {
        mostrarToast("Usuario eliminado correctamente", 'success');
        cargarUsuarios();
      } else {
        mostrarToast(data.mensaje || "No se pudo eliminar", 'error');
      }
    } catch (err) {
      mostrarToast("Error en la solicitud de eliminación", 'error');
    }
  };

  const styles = {
    formCard: { background: '#ffffff', padding: '24px', borderRadius: '16px', marginBottom: '28px', border: '2px solid #e0e7ff' },
    inputGroup: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '18px' }, 
    input: { padding: '12px 16px', fontSize: '14px', border: '2px solid #e0e7ff', borderRadius: '12px', background: '#f8f7ff', color: '#4a5568' },
    buttonPrimary: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' },
    tableContainer: { background: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '2px solid #e0e7ff' },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: '14px 18px', textAlign: 'left', fontSize: '13px' },
    td: { padding: '16px 18px', fontSize: '14px', borderBottom: '1px solid #e0e7ff', color: '#4a5568', verticalAlign: 'middle' },
    badge: (rol) => ({ padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '12px', background: rol === 'admin' ? '#fee2e2' : '#e0e7ff', color: rol === 'admin' ? '#991b1b' : '#4338ca' })
  };

  return (
    <div>
      {/* Formulario de registro */}
      <form onSubmit={registrarPersonal} style={styles.formCard}>
        <h3 style={{ margin: '0 0 15px 0', color: '#764ba2' }}>👥 Registrar Nuevo Personal</h3>
        <div style={styles.inputGroup}>
          <input style={styles.input} placeholder="Nombre de Usuario" value={nuevoUsuario} onChange={e => setNuevoUsuario(e.target.value)} required />
          <input style={styles.input} type="password" placeholder="Contraseña" value={nuevaPassword} onChange={e => setNuevaPassword(e.target.value)} required />
          <select style={styles.input} value={nuevoRol} onChange={e => setNuevoRol(e.target.value)}>
            <option value="empleado">💼 Empleado</option>
            <option value="admin">👑 Administrador</option>
          </select>
        </div>
        <button type="submit" style={styles.buttonPrimary}>+ Crear Cuenta de Personal</button>
      </form>

      {/* Tabla de personal registrado en MySQL */}
      <div style={styles.tableContainer}>
        <h3 style={{ padding: '18px 18px 0 18px', margin: '0 0 10px 0', color: '#4a5568' }}>Lista de Personal Activo</h3>
        {loading ? <p style={{ padding: '18px' }}>Cargando personal...</p> : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>ID</th>
                <th style={styles.th}>Usuario</th>
                <th style={styles.th}>Rol asignado</th>
                <th style={styles.th}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map(u => (
                <tr key={u.id}>
                  <td style={styles.td}>#{u.id}</td>
                  <td style={styles.td}><strong>{u.username}</strong></td>
                  <td style={styles.td}>
                    <span style={styles.badge(u.rol)}>
                      {u.rol === 'admin' ? '👑 Admin' : '💼 Empleado'}
                    </span>
                  </td>
                  <td style={styles.td}>
                    {/* ✨ NUEVO: Botón para resetear contraseña con estilo azul integrado */}
                    <button 
                      onClick={() => resetearPasswordEmpleado(u.id, u.username)} 
                      style={{ padding: '6px 12px', background: '#3182ce', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', marginRight: '6px', fontWeight: '500' }}
                      title="Asignar nueva contraseña de forma segura"
                    >
                      🔑 Clave
                    </button>
                    
                    <button 
                      onClick={() => eliminarUsuario(u.id, u.username)} 
                      style={{ padding: '6px 12px', background: '#f56565', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                    >
                      🗑️ Dar de Baja
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}