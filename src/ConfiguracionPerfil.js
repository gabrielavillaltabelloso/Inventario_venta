import React, { useState } from 'react';

export default function ConfiguracionPerfil({ isOpen, onClose, userName, setUserName, mostrarToast }) {
  const [nuevoNombre, setNuevoNombre] = useState(userName);
  const [nuevaPassword, setNuevaPassword] = useState('');

  if (!isOpen) return null;

  const handleActualizarPerfil = async (e) => {
    e.preventDefault();
    if (!nuevoNombre.trim()) {
      mostrarToast("El nombre no puede estar vacío", "error");
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/usuarios/mi-perfil', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: userName, // Nombre actual para el WHERE
          nuevoNombre: nuevoNombre.trim(),
          nuevaPassword: nuevaPassword
        })
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('username', nuevoNombre.trim());
        setUserName(nuevoNombre.trim());
        mostrarToast("Perfil actualizado. Si cambiaste la contraseña, se aplicará en tu próximo login.", "success");
        onClose();
      } else {
        mostrarToast(data.mensaje || "Error al actualizar", "error");
      }
    } catch (err) {
      mostrarToast("Error de conexión con el servidor", "error");
    }
  };

  const modalStyles = {
    overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000 },
    content: { background: 'white', padding: '30px', borderRadius: '20px', width: '100%', maxWidth: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' },
    title: { margin: '0 0 20px 0', color: '#764ba2', fontSize: '22px' },
    input: { width: '100%', padding: '12px', marginBottom: '15px', border: '2px solid #e0e7ff', borderRadius: '10px', boxSizing: 'border-box' },
    btnFlex: { display: 'flex', gap: '10px', marginTop: '10px' },
    btnSave: { flex: 1, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', padding: '12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' },
    btnCancel: { flex: 1, background: '#f7fafc', color: '#4a5568', border: '1px solid #cbd5e0', padding: '12px', borderRadius: '10px', fontWeight: 'bold', cursor: 'pointer' }
  };

  return (
    <div style={modalStyles.overlay}>
      <div style={modalStyles.content}>
        <h3 style={modalStyles.title}>⚙️ Configuración de Perfil</h3>
        <form onSubmit={handleActualizarPerfil}>
          <label style={{ fontSize: '13px', color: '#4a5568', fontWeight: 'bold' }}>Nombre de Usuario:</label>
          <input style={modalStyles.input} value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} required />

          <label style={{ fontSize: '13px', color: '#4a5568', fontWeight: 'bold' }}>Nueva Contraseña (dejar vacío para no cambiar):</label>
          <input type="password" style={modalStyles.input} placeholder="••••••••" value={nuevaPassword} onChange={e => setNuevaPassword(e.target.value)} />

          <div style={modalStyles.btnFlex}>
            <button type="submit" style={modalStyles.btnSave}>Actualizar</button>
            <button type="button" onClick={onClose} style={modalStyles.btnCancel}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}