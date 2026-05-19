import React, { useState, useEffect } from 'react';
import Login from './Login'; 
import GestionUsuarios from './GestionUsuarios'; 
import HistorialCambios from './HistorialCambios'; 
import ConfiguracionPerfil from './ConfiguracionPerfil'; 
import PanelEmpleado from './PanelEmpleado'; 

export default function App() {
  const [productos, setProductos] = useState([]);
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('');
  const [imagen, setImagen] = useState(''); 
  
  const [editandoId, setEditandoId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  // AUTENTICACIÓN Y ROLES
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRol, setUserRol] = useState(null); 
  const [userName, setUserName] = useState(''); 

  // Control de modal de perfil propio
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);

  // Controla si el Admin ve los Productos, la pestaña de Personal o el Historial
  const [vistaActiva, setVistaActiva] = useState('productos'); 

  const API_URL = 'http://localhost:5000/productos';

  const mostrarToast = (mensaje, tipo = 'success') => {
    if (tipo === 'success') {
      setSuccessMsg(mensaje);
      setErrorMsg('');
    } else {
      setErrorMsg(mensaje);
      setSuccessMsg('');
    }
    
    setTimeout(() => {
      setSuccessMsg('');
      setErrorMsg('');
    }, 4000);
  };

  const cargarProductosDesdeServidor = (rolVigente = userRol) => {
    setLoading(true);
    fetch(API_URL)
      .then(res => {
        if (!res.ok) throw new Error("Error en el servidor");
        return res.json();
      })
      .then(data => {
        setProductos(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        mostrarToast("No se pudieron cargar los productos.", 'error');
        setLoading(false);
      });
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const rol = localStorage.getItem('rol'); 
    const usuarioGuardado = localStorage.getItem('username'); 
    
    if (token && rol) {
      const rolLimpio = String(rol).trim().toLowerCase();
      setIsAuthenticated(true);
      setUserRol(rolLimpio); 
      setUserName(usuarioGuardado || 'Administrador');
      cargarProductosDesdeServidor(rolLimpio);
    }
  }, []);

  const handleLoginSuccess = (rol) => {
    const rolLimpio = String(rol).trim().toLowerCase();
    const usuarioGuardado = localStorage.getItem('username'); 
    
    setIsAuthenticated(true);
    setUserRol(rolLimpio); 
    setUserName(usuarioGuardado || 'Administrador');
    cargarProductosDesdeServidor(rolLimpio);
  };

  const handleLogout = () => {
    localStorage.clear();
    setIsAuthenticated(false);
    setUserRol(null); 
    setUserName('');
    setProductos([]);
    setVistaActiva('productos'); 
    mostrarToast("Sesión cerrada correctamente", 'success');
  };

  // ==========================================
  //      📥 FUNCIONES DE EXPORTACIÓN (ADMIN)
  // ==========================================
  
  const exportarExcel = () => {
    if (productos.length === 0) {
      mostrarToast("No hay productos para exportar", "error");
      return;
    }

    let contenidoCSV = "ID;Producto;Precio;Stock;Inversión Total\n";

    productos.forEach(p => {
      const pStock = p.stock !== undefined ? p.stock : (p.existencias !== undefined ? p.existencias : 0);
      const pPrecio = p.precio ?? p.Precio ?? p.precio_venta ?? 0;
      const inversionProducto = Number(pPrecio) * Number(pStock);
      contenidoCSV += `${p.id};${p.nombre};${Number(pPrecio).toFixed(2)};${pStock};${inversionProducto.toFixed(2)}\n`;
    });

    const totalStock = productos.reduce((acc, p) => acc + Number(p.stock !== undefined ? p.stock : (p.existencias || 0)), 0);
    const totalValor = productos.reduce((acc, p) => {
      const pStock = p.stock !== undefined ? p.stock : (p.existencias || 0);
      const pPrecio = p.precio ?? p.Precio ?? p.precio_venta ?? 0;
      return acc + (Number(pPrecio) * Number(pStock));
    }, 0);
    
    contenidoCSV += `;;TOTALES;${totalStock};${totalValor.toFixed(2)}\n`;

    const blob = new Blob(["\ufeff" + contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    link.setAttribute("href", url);
    link.setAttribute("download", `Reporte_Inventario_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    mostrarToast("Reporte de Excel generado con éxito", "success");
  };

  const exportarPDF = () => {
    if (productos.length === 0) {
      mostrarToast("No hay productos para imprimir", "error");
      return;
    }
    window.print();
  };

  const guardarProducto = async (e) => {
    e.preventDefault();
    const precioFlotante = parseFloat(String(precio).replace(',', '.'));

    if (!nombre.trim() || isNaN(precioFlotante) || precioFlotante <= 0 || parseInt(stock) < 0) {
      mostrarToast("Verifica que los campos sean correctos", 'error');
      return;
    }

    const datosProducto = { 
      nombre: nombre.trim(), 
      precio: precioFlotante, 
      stock: parseInt(stock),
      imagen: imagen.trim(), 
      userRol: userRol 
    };

    try {
      if (editandoId) {
        const res = await fetch(`${API_URL}/${editandoId}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'user-rol': userRol,
            'user-name': userName 
          },
          body: JSON.stringify(datosProducto)
        });
        const data = await res.json();
        if (res.ok) {
          cargarProductosDesdeServidor();
          setEditandoId(null);
          setNombre(''); setPrecio(''); setStock(''); setImagen('');
          mostrarToast(`Producto actualizado con éxito`, 'success');
        } else {
          mostrarToast(data.mensaje || "Error al actualizar", 'error');
        }
      } else {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'user-rol': userRol,
            'user-name': userName 
          },
          body: JSON.stringify(datosProducto)
        });
        const data = await res.json();
        if (res.ok) {
          cargarProductosDesdeServidor();
          setNombre(''); setPrecio(''); setStock(''); setImagen('');
          mostrarToast(`Producto creado con éxito`, 'success');
        } else {
          mostrarToast(data.mensaje || "Error al crear", 'error');
        }
      }
    } catch (err) {
      mostrarToast("Error de conexión con el servidor", 'error');
    }
  };

  const eliminarProducto = async (id) => {
    if (!window.confirm("¿Estás seguro de eliminar este producto?")) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { 
        method: 'DELETE',
        headers: { 
          'user-rol': userRol,
          'user-name': userName 
        }
      });
      if (res.ok) {
        cargarProductosDesdeServidor();
        mostrarToast("Producto eliminado", 'success');
      } else {
        const data = await res.json();
        mostrarToast(data.mensaje || "Error al eliminar", 'error');
      }
    } catch (err) {
      mostrarToast("Error de red al intentar eliminar el producto", 'error');
    }
  };

  const prepararEdicion = (producto) => {
    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setPrecio(String(producto.precio ?? producto.Precio ?? producto.precio_venta ?? 0));
    setStock(producto.stock !== undefined ? producto.stock : producto.existencias);
    setImagen(producto.imagen || ''); 
  };

  const productosFiltrados = productos.filter(p => 
    p.nombre?.toLowerCase().includes(busqueda.toLowerCase())
  );

  const styles = {
    container: { minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '32px 24px', fontFamily: "sans-serif" },
    mainCard: { maxWidth: '1200px', margin: '0 auto', background: '#ffffff', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.15)', overflow: 'hidden' },
    header: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '28px 36px', color: '#ffffff' },
    headerTitle: { margin: 0, fontSize: '28px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px' },
    headerSubtitle: { margin: '6px 0 0 0', fontSize: '15px', color: '#e0e7ff' },
    statsRow: { display: 'flex', gap: '16px', marginTop: '20px', flexWrap: 'wrap' },
    statCard: { background: 'rgba(255, 255, 255, 0.2)', borderRadius: '16px', padding: '16px 24px', flex: 1, minWidth: '130px' },
    statLabel: { fontSize: '12px', color: '#e0e7ff', marginBottom: '4px' },
    statValue: { fontSize: '26px', fontWeight: '700' },
    content: { padding: '28px 36px', background: '#f8f7ff' },
    searchInput: { width: '100%', padding: '14px 20px', fontSize: '15px', border: '2px solid #e0e7ff', borderRadius: '24px', boxSizing: 'border-box' },
    toastSuccess: { position: 'fixed', top: '20px', right: '20px', background: '#48bb78', color: 'white', padding: '14px 24px', borderRadius: '12px', zIndex: 1000, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
    toastError: { position: 'fixed', top: '20px', right: '20px', background: '#f56565', color: 'white', padding: '14px 24px', borderRadius: '12px', zIndex: 1000, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' },
    formCard: { background: '#ffffff', padding: '24px', borderRadius: '16px', marginBottom: '28px', border: '2px solid #e0e7ff' },
    inputGroup: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '18px' }, 
    input: { padding: '12px 16px', fontSize: '14px', border: '2px solid #e0e7ff', borderRadius: '12px', background: '#f8f7ff', color: '#4a5568' },
    buttonPrimary: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' },
    buttonSecondary: { background: '#ffffff', color: '#667eea', border: '2px solid #667eea', padding: '12px 28px', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer' },
    tableContainer: { background: '#ffffff', borderRadius: '16px', overflow: 'hidden', border: '2px solid #e0e7ff' },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: '14px 18px', textAlign: 'left', fontSize: '13px' },
    td: { padding: '16px 18px', fontSize: '14px', borderBottom: '1px solid #e0e7ff', color: '#4a5568', verticalAlign: 'middle' },
    roleBadge: { background: 'rgba(255, 255, 255, 0.25)', color: '#ffffff', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: 'bold', marginLeft: '10px' },
    stockBadge: (s) => ({ padding: '4px 12px', borderRadius: '20px', fontWeight: 'bold', fontSize: '12px', background: s > 5 ? '#d1fae5' : '#fee2e2', color: s > 5 ? '#065f46' : '#991b1b' }),
    imgPreview: { width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e0e7ff', background: '#f8f7ff' },
    navBar: { display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' },
    navButton: (active) => ({ padding: '10px 20px', borderRadius: '10px', border: 'none', fontWeight: 'bold', cursor: 'pointer', background: active ? '#764ba2' : '#e0e7ff', color: active ? 'white' : '#4338ca' })
  };

  return (
    <div style={styles.container}>
      {successMsg && <div style={styles.toastSuccess}>✅ {successMsg}</div>}
      {errorMsg && <div style={styles.toastError}>⚠️ {errorMsg}</div>}

      {!isAuthenticated ? (
        <Login onLoginSuccess={handleLoginSuccess} mostrarToast={mostrarToast} />
      ) : (
        <div style={styles.mainCard}>
          <div style={styles.header}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h1 style={styles.headerTitle}>
                  📦 Inventario 
                  <span style={styles.roleBadge}>
                    {userRol === 'admin' ? '👑 Administrador' : '💼 Empleado'}
                  </span>
                </h1>
                <p style style={styles.headerSubtitle}>
                  Bienvenido,{' '}
                  <strong 
                    style={{ cursor: 'pointer', textDecoration: 'underline' }} 
                    onClick={() => setModalPerfilAbierto(true)} 
                    title="⚙️ Haz clic aquí para configurar tu nombre o contraseña"
                  >
                    {userName}
                  </strong>{' '}
                  | Gestión de Productos con MySQL
                </p>
              </div>
              <button onClick={handleLogout} style={{ ...styles.buttonSecondary, background: 'transparent', color: 'white', borderColor: 'white' }}>🚪 Cerrar Sesión</button>
            </div>
            <div style={styles.statsRow}>
              <div style={styles.statCard}><div style={styles.statLabel}>📦 Productos</div><div style={styles.statValue}>{productos.length}</div></div>
              <div style={styles.statCard}><div style={styles.statLabel}>📊 Total Stock</div><div style={styles.statValue}>{productos.reduce((acc, p) => acc + Number(p.stock !== undefined ? p.stock : (p.existencias || 0)), 0)}</div></div>
              <div style={styles.statCard}><div style={styles.statLabel}>💰 Valor Total</div><div style={styles.statValue}>${productos.reduce((acc, p) => {
                const pStock = p.stock !== undefined ? p.stock : (p.existencias || 0);
                const pPrecio = p.precio ?? p.Precio ?? p.precio_venta ?? 0;
                return acc + (Number(pPrecio) * Number(pStock));
              }, 0).toFixed(2)}</div></div>
            </div>
          </div>

          <div style={styles.content}>
            
            {userRol === 'admin' && (
              <div style={styles.navBar}>
                <button style={styles.navButton(vistaActiva === 'productos')} onClick={() => setVistaActiva('productos')}>📦 Inventario de Productos</button>
                <button style={styles.navButton(vistaActiva === 'usuarios')} onClick={() => setVistaActiva('usuarios')}>👥 Gestión de Personal</button>
                <button style={styles.navButton(vistaActiva === 'historial')} onClick={() => setVistaActiva('historial')}>📋 Historial de Cambios</button>
              </div>
            )}

            {vistaActiva === 'usuarios' && userRol === 'admin' ? (
              <GestionUsuarios userRol={userRol} mostrarToast={mostrarToast} />
            ) : vistaActiva === 'historial' && userRol === 'admin' ? (
              <HistorialCambios userRol={userRol} mostrarToast={mostrarToast} />
            ) : (
              <>
                {userRol === 'admin' ? (
                  <>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <input 
                        style={{ ...styles.searchInput, flex: 1, minWidth: '250px' }} 
                        placeholder="🔍 Buscar producto por nombre..." 
                        value={busqueda} 
                        onChange={e => setBusqueda(e.target.value)} 
                      />
                      
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={exportarExcel} style={{ ...styles.buttonPrimary, background: '#107c41', display: 'flex', alignItems: 'center', gap: '6px', padding: '12px 20px', borderRadius: '12px' }}>📥 Excel</button>
                        <button onClick={exportarPDF} style={{ ...styles.buttonPrimary, background: '#e53e3e', display: 'flex', alignItems: 'center', gap: '6px', padding: '12px 20px', borderRadius: '12px' }}>📄 PDF</button>
                      </div>
                    </div>

                    <form onSubmit={guardarProducto} style={styles.formCard}>
                      <h3 style={{ margin: '0 0 15px 0', color: '#667eea' }}>{editandoId ? '✏️ Editar Producto' : '✨ Nuevo Producto'}</h3>
                      <div style={styles.inputGroup}>
                        <input style={styles.input} placeholder="Nombre" value={nombre} onChange={e => setNombre(e.target.value)} required />
                        <input style={styles.input} placeholder="Precio" value={precio} onChange={e => setPrecio(e.target.value)} required />
                        <input style={styles.input} placeholder="Stock" type="number" value={stock} onChange={e => setStock(e.target.value)} required />
                        <input style={styles.input} placeholder="URL de la Imagen" value={imagen} onChange={e => setImagen(e.target.value)} />
                      </div>
                      <div style={styles.buttonGroup}>
                        <button type="submit" style={styles.buttonPrimary}>{editandoId ? 'Actualizar' : 'Guardar'}</button>
                        {editandoId && <button type="button" onClick={() => { setEditandoId(null); setNombre(''); setPrecio(''); setStock(''); setImagen(''); }} style={styles.buttonSecondary}>Cancelar</button>}
                      </div>
                    </form>

                    <div style={styles.tableContainer}>
                      <table style={styles.table}>
                        <thead>
                          <tr>
                            <th style={{ ...styles.th, width: '70px' }}>Imagen</th>
                            <th style={styles.th}>Producto</th>
                            <th style={styles.th}>Precio</th>
                            <th style={styles.th}>Stock</th>
                            <th style={styles.th}>Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {productosFiltrados.map(p => {
                            const currentStock = p.stock !== undefined ? p.stock : (p.existencias || 0);
                            const currentPrecio = p.precio ?? p.Precio ?? p.precio_venta ?? 0;
                            return (
                              <tr key={p.id}>
                                <td style={styles.td}>
                                  <img 
                                    src={p.imagen && p.imagen.trim() !== '' ? p.imagen : 'https://placehold.co/100x100?text=Sin+Foto'} 
                                    alt={p.nombre} 
                                    style={styles.imgPreview}
                                    onError={(e) => { e.target.src = 'https://placehold.co/100x100?text=Error+Img'; }} 
                                  />
                                </td>
                                <td style={styles.td}><strong>{p.nombre}</strong></td>
                                <td style={{ ...styles.td, color: '#059669', fontWeight: 'bold' }}>${Number(currentPrecio).toFixed(2)}</td>
                                <td style={styles.td}>
                                  <span style={styles.stockBadge(currentStock)}>
                                    {currentStock} unidades
                                  </span>
                                </td>
                                <td style={styles.td}>
                                  <button onClick={() => prepararEdicion(p)} style={{ padding: '6px 12px', background: '#f6ad55', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', marginRight: '5px' }}>✏️</button>
                                  <button onClick={() => eliminarProducto(p.id)} style={{ padding: '6px 12px', background: '#f56565', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>🗑️</button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <PanelEmpleado 
                    productos={productos} 
                    loading={loading} 
                    busqueda={busqueda} 
                    setBusqueda={setBusqueda} 
                    userName={userName}
                    cargarProductosDesdeServidor={cargarProductosDesdeServidor}
                    mostrarToast={mostrarToast}
                  />
                )}
              </>
            )}

          </div>
        </div>
      )}

      <ConfiguracionPerfil 
        isOpen={modalPerfilAbierto} 
        onClose={() => setModalPerfilAbierto(false)} 
        userName={userName}
        setUserName={setUserName}
        mostrarToast={mostrarToast}
      />
    </div>
  );
}