import React, { useState, useEffect } from 'react';

export default function HistorialCambios({ userRol, mostrarToast }) {
  const [historial, setHistorial] = useState([]);
  const [loading, setLoading] = useState(false);

  const cargarHistorial = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/historial', {
        method: 'GET',
        headers: { 'user-rol': userRol }
      });
      const data = await res.json();
      if (res.ok) {
        setHistorial(data);
      } else {
        mostrarToast(data.mensaje || "Error al cargar el historial", 'error');
      }
    } catch (err) {
      mostrarToast("Error de conexión al obtener historial", 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userRol === 'admin') cargarHistorial();
  }, [userRol]);

  const styles = {
    tableContainer: { background: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '2px solid #e0e7ff', marginTop: '20px' },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: '14px 18px', textAlign: 'left', fontSize: '13px' },
    td: { padding: '16px 18px', fontSize: '14px', borderBottom: '1px solid #e0e7ff', color: '#4a5568' },
    badgeAccion: (accion) => {
      let bg = '#edf2f7'; let color = '#4a5568';
      if (accion === 'CREAR') { bg = '#d1fae5'; color = '#065f46'; }
      if (accion === 'EDITAR') { bg = '#fef3c7'; color = '#92400e'; }
      if (accion === 'ELIMINAR') { bg = '#fee2e2'; color = '#991b1b'; }
      return { padding: '4px 10px', borderRadius: '12px', fontWeight: 'bold', fontSize: '12px', background: bg, color: color };
    }
  };

  return (
    <div style={styles.tableContainer}>
      <h3 style={{ padding: '18px 18px 0 18px', margin: '0 0 10px 0', color: '#4a5568' }}>📋 Historial de Auditoría Interna</h3>
      {loading ? <p style={{ padding: '18px' }}>Cargando historial...</p> : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Fecha / Hora</th>
              <th style={styles.th}>Usuario</th>
              <th style={styles.th}>Acción</th>
              <th style={styles.th}>Producto</th>
              <th style={styles.th}>Detalles</th>
            </tr>
          </thead>
          <tbody>
            {historial.length === 0 ? (
              <tr><td colSpan="5" style={{...styles.td, textAlign: 'center'}}>No hay movimientos registrados aún.</td></tr>
            ) : (
              historial.map(h => (
                <tr key={h.id}>
                  <td style={styles.td}>{new Date(h.fecha).toLocaleString()}</td>
                  <td style={styles.td}><strong>@{h.usuario}</strong></td>
                  <td style={styles.td}><span style={styles.badgeAccion(h.accion)}>{h.accion}</span></td>
                  <td style={styles.td}>{h.producto}</td>
                  <td style={styles.td} style={{...styles.td, color: '#718096', fontSize: '13px'}}>{h.detalles}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}