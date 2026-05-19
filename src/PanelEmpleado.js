import React, { useState, useEffect } from 'react';

export default function PanelEmpleado({ productos, loading, busqueda, setBusqueda, userName, cargarProductosDesdeServidor, mostrarToast }) {
  // LÓGICA DEL CARRITO Y VENTAS RETENIDAS
  const [carrito, setCarrito] = useState([]);
  const [ventasRetenidas, setVentasRetenidas] = useState([]);
  
  // PAGOS Y DESCUENTOS
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [descuento, setDescuento] = useState(0); 
  
  // SIMULACIÓN DE TRANSACCIONES ELECTRÓNICAS
  const [referenciaPago, setReferenciaPago] = useState('');
  const [bancoEmisor, setBancoEmisor] = useState('Banco Agrícola');
  
  // DATOS DEL CLIENTE Y VALIDACIÓN
  const [datosCliente, setDatosCliente] = useState({ nombre: '', documento: '', telefono: '' });
  const [erroresCliente, setErroresCliente] = useState({});

  // HISTORIAL DE VENTAS DEL TURNO (Arqueo)
  const [ventasDelTurno, setVentasDelTurno] = useState([]);
  const [mostrarArqueo, setMostrarArqueo] = useState(false);

  // ESTADO LOCAL DE PRODUCTOS PARA ACTUALIZAR STOCK EN TIEMPO REAL
  const [productosLocales, setProductosLocales] = useState([]);

  // Sincronizar productosLocales cuando cambian los productos del padre
  useEffect(() => {
    setProductosLocales(productos);
  }, [productos]);

  // Filtrar catálogo por búsqueda usando el estado local
  const productosFiltrados = productosLocales.filter(p => 
    p.nombre?.toLowerCase().includes(busqueda.toLowerCase())
  );

  // --- CÁLCULOS EN TIEMPO REAL (SIEMPRE VISIBLES) ---
  const subtotal = carrito.reduce((acc, item) => {
    const precioItem = Number(item.precio) || 0;
    const cantidadItem = Number(item.cantidadEnCarrito) || 0;
    return acc + (precioItem * cantidadItem);
  }, 0);

  const porcentajeDescuento = isNaN(Number(descuento)) ? 0 : Math.max(0, Math.min(100, Number(descuento)));
  const montoDescuento = subtotal * (porcentajeDescuento / 100);
  const subtotalConDescuento = subtotal - montoDescuento;
  const impuestoIVA = subtotalConDescuento * 0.13; 
  const totalPagar = subtotalConDescuento + impuestoIVA;

  // --- ACCIONES DEL CARRITO ---
  const agregarAlCarrito = (producto) => {
    // Usar el stock del estado local para tener datos actualizados
    const productoLocal = productosLocales.find(p => p.id === producto.id);
    const stockReal = Number(productoLocal?.stock ?? productoLocal?.existencias ?? 0);
    
    const rawPrecio = producto.precio ?? producto.Precio ?? producto.precio_venta ?? 0;
    const precioLimpio = typeof rawPrecio === 'string' ? parseFloat(rawPrecio.replace(/[^0-9.]/g, '')) : rawPrecio;
    const precioFinal = Number(precioLimpio) || 0;

    const itemExistente = carrito.find(item => item.id === producto.id);
    const cantidadActual = itemExistente ? itemExistente.cantidadEnCarrito : 0;

    if (cantidadActual >= stockReal) {
      if (mostrarToast) mostrarToast(`🚫 Inventario insuficiente. Solo quedan ${stockReal} unidades.`, 'error');
      return;
    }

    if (itemExistente) {
      setCarrito(carrito.map(item => 
        item.id === producto.id 
          ? { ...item, cantidadEnCarrito: item.cantidadEnCarrito + 1, precio: precioFinal } 
          : item
      ));
      // Actualizar stock local
      setProductosLocales(productosLocales.map(p => 
        p.id === producto.id ? { ...p, stock: p.stock - 1 } : p
      ));
    } else {
      setCarrito([...carrito, {
        id: producto.id,
        nombre: producto.nombre,
        precio: precioFinal,
        stock: stockReal,
        cantidadEnCarrito: 1
      }]);
      // Actualizar stock local
      setProductosLocales(productosLocales.map(p => 
        p.id === producto.id ? { ...p, stock: p.stock - 1 } : p
      ));
    }
  };

  const actualizarCantidadCarrito = (id, nuevaCantidad, stockMaximo) => {
    const cantidad = parseInt(nuevaCantidad);
    const itemEnCarrito = carrito.find(item => item.id === id);
    const cantidadAnterior = itemEnCarrito ? itemEnCarrito.cantidadEnCarrito : 0;
    
    if (isNaN(cantidad) || cantidad <= 0) {
      eliminarDelCarrito(id);
      return;
    }
    
    // Verificar stock disponible
    const productoEnBD = productos.find(p => p.id === id);
    const stockRealBD = Number(productoEnBD?.stock ?? productoEnBD?.existencias ?? 0);
    const stockDisponible = stockRealBD + cantidadAnterior;
    
    if (cantidad > stockDisponible) {
      if (mostrarToast) mostrarToast(`⚠️ Stock máximo disponible: ${stockRealBD} unidades.`, 'error');
      return;
    }
    
    // Actualizar carrito
    setCarrito(carrito.map(item => 
      item.id === id ? { ...item, cantidadEnCarrito: cantidad } : item
    ));
    
    // Actualizar stock local
    const diferencia = cantidad - cantidadAnterior;
    setProductosLocales(productosLocales.map(p => 
      p.id === id ? { ...p, stock: p.stock - diferencia } : p
    ));
  };

  const eliminarDelCarrito = (id) => {
    const itemEliminado = carrito.find(item => item.id === id);
    if (itemEliminado) {
      // Devolver el stock al estado local
      setProductosLocales(productosLocales.map(p => 
        p.id === id ? { ...p, stock: p.stock + itemEliminado.cantidadEnCarrito } : p
      ));
    }
    setCarrito(carrito.filter(item => item.id !== id));
  };

  const limpiarCamposVenta = () => {
    setCarrito([]);
    setDatosCliente({ nombre: '', documento: '', telefono: '' });
    setDescuento(0);
    setErroresCliente({});
  };

  // --- ARQUEO ---
  const totalesPorMetodo = ventasDelTurno.reduce((acc, v) => {
    acc[v.metodo] = (acc[v.metodo] || 0) + v.total;
    acc.granTotal += v.total;
    return acc;
  }, { efectivo: 0, tarjeta: 0, transferencia: 0, granTotal: 0 });

  // --- VALIDACIONES ---
  const validarFormularioCliente = () => {
    let errores = {};
    if (!datosCliente.nombre.trim()) errores.nombre = "Nombre o razón social requerida.";
    if (!datosCliente.documento.trim()) errores.documento = "Identificación/Documento obligatorio.";
    setErroresCliente(errores);
    return Object.keys(errores).length === 0;
  };

  // --- 🖨️ GENERADOR DE TICKET ---
  const generarTicketNativo = (ventaId, payload) => {
    const ventanaImpresion = window.open('', '_blank', 'width=400,height=600');
    const contenidoTicket = `
      <html>
        <head>
          <title>Ticket #${ventaId}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; font-size: 13px; padding: 4mm; width: 72mm; color: #000; margin: 0; }
            .text-center { text-align: center; }
            .tabla { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
            .linea { border-top: 1px dashed #000; margin: 8px 0; }
            .total-bold { font-weight: bold; font-size: 14px; }
            th { border-bottom: 1px dashed #000; padding-bottom: 4px; }
            td { padding: 3px 0; }
          </style>
        </head>
        <body>
          <div class="text-center">
            <strong>FASTECH S.A. DE C.V.</strong><br>
            TECNOLOGÍA A TU ALCANCE<br>
          </div>
          <div class="linea"></div>
          <div>
            <strong>TICKET NRO:</strong> #${ventaId}<br>
            <strong>FECHA:</strong> ${new Date().toLocaleString()}<br>
            <strong>CLIENTE:</strong> ${payload.cliente.nombre.toUpperCase()}<br>
            ${payload.cliente.telefono ? `<strong>TELÉFONO:</strong> ${payload.cliente.telefono}<br>` : ''}
          </div>
          <div class="linea"></div>
          <table class="tabla">
            <thead>
              <tr>
                <th align="left">CANT</th>
                <th align="left">DESCRIPCIÓN</th>
                <th align="right">TOTAL</th>
              </tr>
            </thead>
            <tbody>
              ${payload.carrito.map(item => `
                <tr>
                  <td>${item.cantidadEnCarrito}</td>
                  <td>${item.nombre.substring(0, 18)}</td>
                  <td align="right">$${(Number(item.precio) * item.cantidadEnCarrito).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="linea"></div>
          <table style="width: 100%; font-size: 13px;">
            <tr><td>SUBTOTAL BRUTO:</td><td align="right">$${subtotal.toFixed(2)}</td></tr>
            ${porcentajeDescuento > 0 ? `<tr><td>DESCUENTO (${porcentajeDescuento}%):</td><td align="right">-$${montoDescuento.toFixed(2)}</td></tr>` : ''}
            <tr><td>IVA (13%):</td><td align="right">$${impuestoIVA.toFixed(2)}</td></tr>
            <tr class="total-bold"><td style="padding-top:6px;">TOTAL NETO:</td><td align="right" style="padding-top:6px;">$${totalPagar.toFixed(2)}</td></tr>
          </table>
          <div class="linea"></div>
          <div class="text-center" style="margin-top: 15px; font-size: 11px;">
            <strong>*** GRACIAS POR SU COMPRA ***</strong>
          </div>
          <script>
            window.onload = function() { window.print(); setTimeout(function() { window.close(); }, 500); }
          </script>
        </body>
      </html>
    `;
    ventanaImpresion.document.write(contenidoTicket);
    ventanaImpresion.document.close();
  };

  const procesarVenta = async (e) => {
    e.preventDefault();
    if (carrito.length === 0) {
      if (mostrarToast) mostrarToast("⚠️ El carrito de compras se encuentra vacío.", 'error');
      return;
    }
    if (!validarFormularioCliente()) return;

    const payloadVenta = {
      cliente: datosCliente,
      total: parseFloat(totalPagar.toFixed(2)),
      metodoPago: metodoPago,
      vendedor: userName || 'Cajero de Turno',
      carrito: carrito
    };

    try {
      const respuesta = await fetch('http://localhost:5000/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadVenta)
      });
      const resultado = await respuesta.json();
      if (respuesta.ok && resultado.success) {
        setVentasDelTurno([...ventasDelTurno, { 
          id: resultado.ventaId, 
          cliente: datosCliente.nombre, 
          total: totalPagar, 
          metodo: metodoPago 
        }]);
        generarTicketNativo(resultado.ventaId, payloadVenta);
        limpiarCamposVenta();
        if (mostrarToast) mostrarToast("✅ Venta registrada con éxito. Stock actualizado.", 'success');
        if (cargarProductosDesdeServidor) cargarProductosDesdeServidor();
      } else {
        alert(`❌ Error: ${resultado.mensaje}`);
        if (cargarProductosDesdeServidor) cargarProductosDesdeServidor();
      }
    } catch (error) {
      alert("❌ Error de comunicación con la API.");
      if (cargarProductosDesdeServidor) cargarProductosDesdeServidor();
    }
  };

  const styles = {
    layoutPOS: { 
      display: 'grid', 
      gridTemplateColumns: '1fr 440px', 
      gap: '24px', 
      fontFamily: 'system-ui, sans-serif',
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f0f9ff 0%, #e0e7ff 100%)',
      padding: '20px'
    },
    cardGrid: { 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', 
      gap: '16px' 
    },
    prodCard: { 
      background: '#ffffff', 
      borderRadius: '16px', 
      border: '2px solid #e2e8f0', 
      padding: '14px', 
      display: 'flex', 
      flexDirection: 'column', 
      justifyContent: 'space-between',
      transition: 'all 0.3s ease',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    sidebar: { 
      background: '#ffffff', 
      borderRadius: '20px', 
      border: '2px solid #e0e7ff', 
      padding: '20px', 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '14px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      height: 'fit-content',
      position: 'sticky',
      top: '20px'
    },
    inputPOS: { 
      width: '100%', 
      padding: '10px 14px', 
      borderRadius: '10px', 
      border: '2px solid #cbd5e1', 
      boxSizing: 'border-box', 
      fontSize: '14px', 
      outline: 'none', 
      background: '#f8fafc',
      transition: 'border-color 0.3s ease'
    },
    badgeStock: (s) => ({ 
      fontSize: '11px', 
      fontWeight: '700', 
      color: s > 0 ? '#065f46' : '#991b1b', 
      background: s > 0 ? '#d1fae5' : '#fee2e2', 
      padding: '3px 8px', 
      borderRadius: '10px',
      display: 'inline-block'
    }),
    errorText: { 
      color: '#dc2626', 
      fontSize: '12px', 
      marginTop: '2px', 
      display: 'block' 
    },
    btnAction: { 
      padding: '10px 20px', 
      border: 'none', 
      borderRadius: '10px', 
      fontWeight: 'bold', 
      cursor: 'pointer', 
      fontSize: '14px',
      transition: 'all 0.3s ease'
    }
  };

  return (
    <div style={styles.layoutPOS}>
      
      {/* ================= SECCIÓN IZQUIERDA: CATÁLOGO ================= */}
      <div>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '20px',
          background: '#ffffff',
          padding: '15px',
          borderRadius: '16px',
          border: '2px solid #e2e8f0',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <button 
            type="button" 
            onClick={() => setMostrarArqueo(!mostrarArqueo)} 
            style={{ 
              ...styles.btnAction, 
              background: 'linear-gradient(135deg, #4b5563 0%, #374151 100%)', 
              color: 'white',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}
          >
            📊 {mostrarArqueo ? "Ver Catálogo" : "Ver Cierre de Caja del Turno"}
          </button>
          <div style={{ 
            color: '#475569', 
            fontSize: '14px',
            background: '#f1f5f9',
            padding: '8px 16px',
            borderRadius: '20px',
            display: 'flex',
            gap: '16px'
          }}>
            <span>👤 Operador: <strong style={{ color: '#4f46e5' }}>{userName || 'Empleado'}</strong></span>
            <span>|</span>
            <span>🛒 Items: <strong style={{ color: '#059669' }}>{carrito.length}</strong></span>
          </div>
        </div>

        {mostrarArqueo ? (
          <div style={{ 
            background: '#ffffff', 
            padding: '24px', 
            borderRadius: '20px', 
            border: '2px solid #e2e8f0',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ color: '#1e293b', marginBottom: '16px' }}>📈 Control de Caja (Turno Actual)</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '12px 0' }}>💵 Cobros en Efectivo:</td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#059669' }}>${totalesPorMetodo.efectivo.toFixed(2)}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '12px 0' }}>💳 Cobros con Tarjeta:</td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#4f46e5' }}>${totalesPorMetodo.tarjeta.toFixed(2)}</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '12px 0' }}>🏦 Transferencias:</td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#7c3aed' }}>${totalesPorMetodo.transferencia.toFixed(2)}</td>
                </tr>
                <tr style={{ fontSize: '18px', fontWeight: 'bold', background: '#f0fdf4' }}>
                  <td style={{ padding: '16px 0' }}>💰 Total en Caja:</td>
                  <td style={{ textAlign: 'right', color: '#16a34a', fontSize: '20px' }}>${totalesPorMetodo.granTotal.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative', marginBottom: '20px' }}>
              <input 
                style={{ 
                  ...styles.inputPOS, 
                  padding: '14px 20px 14px 45px', 
                  borderRadius: '30px',
                  border: '2px solid #6366f1',
                  boxShadow: '0 2px 4px rgba(99, 102, 241, 0.2)',
                  fontSize: '16px'
                }} 
                placeholder="Buscar productos..." 
                value={busqueda} 
                onChange={e => setBusqueda(e.target.value)} 
              />
              <span style={{ 
                position: 'absolute', 
                left: '16px', 
                top: '50%', 
                transform: 'translateY(-50%)',
                fontSize: '20px'
              }}>🔍</span>
            </div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                <div style={{ fontSize: '24px', marginBottom: '12px' }}>⏳</div>
                <p>Actualizando inventario...</p>
              </div>
            ) : (
              <div style={styles.cardGrid}>
                {productosFiltrados.map(p => {
                  const pPrecio = p.precio ?? p.Precio ?? p.precio_venta ?? 0;
                  const pStock = p.stock !== undefined ? p.stock : (p.existencias !== undefined ? p.existencias : 0);
                  return (
                    <div 
                      key={p.id} 
                      style={{
                        ...styles.prodCard,
                        cursor: pStock > 0 ? 'pointer' : 'not-allowed',
                        opacity: pStock > 0 ? 1 : 0.7,
                        border: pStock > 0 ? '2px solid #e2e8f0' : '2px solid #fee2e2'
                      }}
                      onMouseEnter={(e) => {
                        if (pStock > 0) {
                          e.currentTarget.style.transform = 'translateY(-4px)';
                          e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.2)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
                      }}
                    >
                      <img 
                        src={p.imagen && p.imagen.trim() !== '' ? p.imagen : 'https://placehold.co/150x150?text=Producto'} 
                        alt={p.nombre} 
                        style={{ 
                          width: '100%', 
                          height: '110px', 
                          objectFit: 'cover', 
                          borderRadius: '10px',
                          background: '#f8fafc'
                        }}
                      />
                      <div style={{ marginTop: '8px' }}>
                        <span style={styles.badgeStock(pStock)}>
                          {pStock > 0 ? `${pStock} Disp.` : 'Sin Stock'}
                        </span>
                        <h4 style={{ 
                          margin: '4px 0', 
                          fontSize: '14px',
                          color: '#1e293b',
                          fontWeight: '600'
                        }}>
                          {p.nombre}
                        </h4>
                        <p style={{ 
                          margin: 0, 
                          fontWeight: 'bold', 
                          color: '#059669',
                          fontSize: '16px'
                        }}>
                          ${Number(pPrecio).toFixed(2)}
                        </p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => agregarAlCarrito(p)} 
                        disabled={pStock <= 0} 
                        style={{ 
                          marginTop: '10px', 
                          width: '100%', 
                          padding: '8px', 
                          background: pStock > 0 ? 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)' : '#94a3b8', 
                          color: 'white', 
                          border: 'none', 
                          borderRadius: '8px', 
                          fontWeight: 'bold',
                          cursor: pStock > 0 ? 'pointer' : 'not-allowed',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        {pStock > 0 ? '➕ Añadir al Carrito' : '🚫 Agotado'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* ================= SECCIÓN DERECHA: FACTURACIÓN & TOTALES ================= */}
      <div style={styles.sidebar}>
        <h3 style={{ 
          margin: 0, 
          color: '#1e293b',
          borderBottom: '2px solid #6366f1',
          paddingBottom: '12px'
        }}>
          🛒 Orden Actual
        </h3>
        
        {/* CARRITO DE COMPRAS */}
        <div style={{ 
          maxHeight: '200px', 
          overflowY: 'auto',
          padding: '8px',
          background: '#f8fafc',
          borderRadius: '8px',
          minHeight: '60px'
        }}>
          {carrito.length === 0 ? (
            <p style={{ 
              textAlign: 'center', 
              color: '#64748b', 
              fontSize: '13px',
              padding: '20px 0'
            }}>
              📦 Seleccione productos del inventario.
            </p>
          ) : (
            carrito.map(item => (
              <div 
                key={item.id} 
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  marginBottom: '8px',
                  padding: '8px',
                  background: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  transition: 'all 0.2s ease'
                }}
              >
                <div style={{ flex: 1 }}>
                  <p style={{ 
                    margin: 0, 
                    fontSize: '13px', 
                    fontWeight: '600',
                    color: '#1e293b'
                  }}>
                    {item.nombre}
                  </p>
                  <p style={{ 
                    margin: '2px 0 0 0', 
                    fontSize: '12px', 
                    color: '#64748b'
                  }}>
                    ${Number(item.precio).toFixed(2)} c/u
                  </p>
                  <p style={{ 
                    margin: '2px 0 0 0', 
                    fontSize: '13px', 
                    fontWeight: 'bold',
                    color: '#059669'
                  }}>
                    Total: ${(Number(item.precio) * item.cantidadEnCarrito).toFixed(2)}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="number" 
                    value={item.cantidadEnCarrito} 
                    style={{ 
                      width: '55px', 
                      padding: '4px', 
                      textAlign: 'center',
                      border: '2px solid #6366f1',
                      borderRadius: '6px',
                      fontSize: '14px',
                      fontWeight: 'bold',
                      color: '#4f46e5'
                    }} 
                    onChange={(e) => actualizarCantidadCarrito(item.id, e.target.value, item.stock)}
                    min="1"
                  />
                  <button 
                    type="button" 
                    onClick={() => eliminarDelCarrito(item.id)} 
                    style={{ 
                      background: '#fee2e2', 
                      border: 'none', 
                      color: '#dc2626',
                      cursor: 'pointer',
                      borderRadius: '6px',
                      padding: '4px 8px',
                      fontSize: '16px',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#fecaca'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#fee2e2'}
                  >
                    ❌
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 🔥 PANEL DE TOTALES EN TIEMPO REAL - SIEMPRE VISIBLE */}
        <div style={{ 
          background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)', 
          padding: '16px', 
          borderRadius: '12px', 
          border: '2px solid #6366f1',
          boxShadow: '0 4px 6px rgba(99, 102, 241, 0.2)',
          transition: 'all 0.3s ease'
        }}>
          <h4 style={{ 
            margin: '0 0 12px 0',
            color: '#4f46e5',
            fontSize: '16px',
            textAlign: 'center',
            borderBottom: '2px solid #e0e7ff',
            paddingBottom: '8px'
          }}>
            💰 Resumen de Compra
          </h4>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            fontSize: '15px',
            color: '#475569',
            marginBottom: '8px',
            padding: '4px 0'
          }}>
            <span>Subtotal Bruto:</span>
            <strong style={{ 
              color: '#1e293b',
              fontSize: '15px',
              transition: 'all 0.3s ease'
            }}>
              ${subtotal.toFixed(2)}
            </strong>
          </div>
          
          {porcentajeDescuento > 0 && (
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              fontSize: '14px', 
              color: '#b45309',
              marginBottom: '8px',
              background: '#fef3c7',
              padding: '4px 8px',
              borderRadius: '6px',
              animation: 'slideIn 0.3s ease'
            }}>
              <span>Descuento ({porcentajeDescuento}%):</span>
              <strong>-${montoDescuento.toFixed(2)}</strong>
            </div>
          )}
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            fontSize: '14px', 
            color: '#64748b',
            marginBottom: '8px',
            padding: '4px 0'
          }}>
            <span>Impuesto IVA (13%):</span>
            <strong>${impuestoIVA.toFixed(2)}</strong>
          </div>
          
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            fontSize: '22px', 
            fontWeight: 'bold', 
            borderTop: '2px solid #6366f1', 
            marginTop: '8px', 
            paddingTop: '12px',
            background: carrito.length > 0 ? '#f0fdf4' : 'transparent',
            padding: '12px',
            borderRadius: '8px',
            transition: 'all 0.3s ease'
          }}>
            <span style={{ color: carrito.length > 0 ? '#065f46' : '#64748b' }}>
              TOTAL NETO:
            </span>
            <span style={{ 
              color: carrito.length > 0 ? '#059669' : '#64748b',
              fontSize: carrito.length > 0 ? '24px' : '22px',
              transition: 'all 0.3s ease'
            }}>
              ${totalPagar.toFixed(2)}
            </span>
          </div>
          
          {/* Indicador visual de carrito vacío */}
          {carrito.length === 0 && (
            <div style={{
              textAlign: 'center',
              marginTop: '8px',
              color: '#94a3b8',
              fontSize: '12px',
              fontStyle: 'italic'
            }}>
              Agregue productos para ver los totales
            </div>
          )}
        </div>

        {/* FORMULARIO DE CLIENTE Y PAGO */}
        <form onSubmit={procesarVenta} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ 
            margin: '8px 0 4px 0',
            color: '#4f46e5',
            fontSize: '14px'
          }}>
            📋 Datos del Cliente
          </h4>
          <input 
            style={styles.inputPOS} 
            placeholder="Razón Social / Nombre *" 
            value={datosCliente.nombre} 
            onChange={e => setDatosCliente({ ...datosCliente, nombre: e.target.value })} 
          />
          {erroresCliente.nombre && <span style={styles.errorText}>{erroresCliente.nombre}</span>}
          
          <input 
            style={{ ...styles.inputPOS, marginTop: '5px' }} 
            placeholder="Documento Identidad / NIT *" 
            value={datosCliente.documento} 
            onChange={e => setDatosCliente({ ...datosCliente, documento: e.target.value })} 
          />
          {erroresCliente.documento && <span style={styles.errorText}>{erroresCliente.documento}</span>}
          
          <input 
            style={{ ...styles.inputPOS, marginTop: '5px' }} 
            placeholder="Teléfono (Opcional)" 
            value={datosCliente.telefono || ''} 
            onChange={e => setDatosCliente({ ...datosCliente, telefono: e.target.value })} 
          />

          <h4 style={{ 
            margin: '10px 0 4px 0', 
            fontSize: '14px', 
            color: '#334155'
          }}>
            🛠️ Descuento Manual (%)
          </h4>
          <input 
            type="number" 
            min="0" 
            max="100"
            step="any"
            style={styles.inputPOS} 
            placeholder="Ej: 10% descuento" 
            value={descuento === 0 ? '' : descuento} 
            onChange={e => {
              const val = e.target.value;
              setDescuento(val === '' ? 0 : Number(val));
            }} 
          />

          <h4 style={{ 
            margin: '10px 0 4px 0',
            color: '#4f46e5',
            fontSize: '14px'
          }}>
            💳 Forma de Pago
          </h4>
          <select 
            style={{
              ...styles.inputPOS,
              cursor: 'pointer',
              appearance: 'none',
              backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%234f46e5%27 stroke-width=%272%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3e%3cpolyline points=%276 9 12 15 18 9%27%3e%3c/polyline%3e%3c/svg%3e")',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 10px center',
              backgroundSize: '16px'
            }} 
            value={metodoPago} 
            onChange={e => setMetodoPago(e.target.value)}
          >
            <option value="efectivo">💵 Efectivo M.N.</option>
            <option value="tarjeta">💳 Tarjeta (POS)</option>
            <option value="transferencia">🏦 Transferencia</option>
          </select>

          <button 
            type="submit" 
            disabled={carrito.length === 0}
            style={{ 
              width: '100%', 
              padding: '14px', 
              background: carrito.length > 0 
                ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' 
                : '#94a3b8', 
              color: 'white', 
              border: 'none', 
              borderRadius: '12px', 
              fontSize: '16px', 
              fontWeight: 'bold', 
              marginTop: '10px', 
              cursor: carrito.length > 0 ? 'pointer' : 'not-allowed',
              boxShadow: carrito.length > 0 
                ? '0 4px 6px rgba(5, 150, 105, 0.3)' 
                : 'none',
              transition: 'all 0.3s ease',
              letterSpacing: '0.5px',
              opacity: carrito.length > 0 ? 1 : 0.7
            }}
            onMouseEnter={(e) => {
              if (carrito.length > 0) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 12px rgba(5, 150, 105, 0.4)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = carrito.length > 0 
                ? '0 4px 6px rgba(5, 150, 105, 0.3)' 
                : 'none';
            }}
          >
            🖨️ Procesar Venta e Imprimir Comprobante
          </button>
        </form>
      </div>

      {/* Estilos de animación */}
      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}