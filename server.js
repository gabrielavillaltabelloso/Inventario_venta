const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs'); 

const app = express();

app.use(cors());
app.use(express.json());

// CONEXIÓN MYSQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '2008', 
  database: 'fastech_db'
});

db.connect((err) => {
  if (err) {
    console.log('Error conectando a MySQL:', err);
  } else {
    console.log('Conectado a MySQL');
  }
});

// ==========================================
//         RUTAS DE AUTENTICACIÓN
// ==========================================

// OBTENER LISTA DE USUARIOS (🔒 Protegido: Solo para Admin)
app.get('/usuarios', (req, res) => {
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo administradores pueden ver el personal." });
  }

  const sql = 'SELECT id, username, rol FROM usuarios';
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ mensaje: "Error en la base de datos", error: err.message });
    res.json(results);
  });
});

// REGISTRAR UN NUEVO USUARIO (🔒 Protegido: Solo el Admin crea personal)
app.post('/register', async (req, res) => {
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';
  const { username, password, rol } = req.body; 

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo los administradores pueden registrar personal." });
  }

  if (!username || !password) {
    return res.status(400).json({ mensaje: "Usuario y contraseña requeridos" });
  }

  const rolAsignado = (rol === 'admin' || rol === 'empleado') ? rol : 'empleado';

  try {
    const salt = await bcrypt.genSalt(10);
    const passwordEncriptada = await bcrypt.hash(password, salt);

    const sql = 'INSERT INTO usuarios (username, password, rol) VALUES (?, ?, ?)';
    db.query(sql, [username.trim(), passwordEncriptada, rolAsignado], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ mensaje: "El nombre de usuario ya está registrado." });
        }
        return res.status(500).json({ mensaje: "Error al registrar el usuario", error: err.message });
      }
      res.json({ mensaje: `Usuario creado exitosamente con el rol: ${rolAsignado}` });
    });
  } catch (error) {
    res.status(500).json({ mensaje: "Error en el servidor al procesar el registro" });
  }
});

// ELIMINAR UN USUARIO/EMPLEADO (🔒 Protegido: Solo Admin)
app.delete('/usuarios/:id', (req, res) => {
  const id = Number(req.params.id);
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo administradores pueden eliminar personal." });
  }

  const sql = 'DELETE FROM usuarios WHERE id = ?';
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ mensaje: "Error interno al eliminar usuario" });
    if (result.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Usuario no encontrado" });
    }
    res.json({ mensaje: 'Usuario eliminado correctamente' });
  });
});

// INICIAR SESIÓN (Devuelve el Rol)
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ mensaje: "Usuario y contraseña requeridos" });
  }

  const sql = 'SELECT * FROM usuarios WHERE username = ?';
  db.query(sql, [username.trim()], async (err, results) => {
    if (err) return res.status(500).json({ mensaje: "Error en the servidor", error: err.message });

    if (results.length === 0) {
      return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos" });
    }

    const usuario = results[0];
    const passwordCorrecta = await bcrypt.compare(password, usuario.password);

    if (!passwordCorrecta) {
      return res.status(401).json({ mensaje: "Usuario o contraseña incorrectos" });
    }

    res.json({ 
      mensaje: "Inicio de sesión exitoso", 
      token: "token_ficticio_sesion_fastech",
      username: usuario.username,
      rol: usuario.rol 
    });
  });
});

// ==========================================
//      ✨ RUTAS: SEGURIDAD Y PERFILES
// ==========================================

app.put('/usuarios/reset-password', async (req, res) => {
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';
  const { idUsuario, nuevaPassword } = req.body;

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Privilegios insuficientes." });
  }

  if (!idUsuario || !nuevaPassword || nuevaPassword.trim() === '') {
    return res.status(400).json({ mensaje: "Datos incompletos para procesar la solicitud." });
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const passwordEncriptada = await bcrypt.hash(nuevaPassword.trim(), salt);

    const query = 'UPDATE usuarios SET password = ? WHERE id = ?';
    db.query(query, [passwordEncriptada, idUsuario], (err, result) => {
      if (err) return res.status(500).json({ mensaje: "Error en la base de datos", error: err.message });
      if (result.affectedRows === 0) return res.status(404).json({ mensaje: "Usuario no encontrado." });
      
      res.json({ mensaje: "Contraseña modificada con éxito por el Administrador." });
    });
  } catch (error) {
    res.status(500).json({ mensaje: "Error interno al encriptar la nueva clave." });
  }
});

app.put('/usuarios/mi-perfil', async (req, res) => {
  const { username, nuevoNombre, nuevaPassword } = req.body;

  if (!username || !nuevoNombre || nuevoNombre.trim() === '') {
    return res.status(400).json({ mensaje: "El nombre de usuario es obligatorio." });
  }

  try {
    let query = 'UPDATE usuarios SET username = ?';
    let params = [nuevoNombre.trim()];

    if (nuevaPassword && nuevaPassword.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      const passwordEncriptada = await bcrypt.hash(nuevaPassword.trim(), salt);
      query += ', password = ?';
      params.push(passwordEncriptada);
    }

    query += ' WHERE username = ?';
    params.push(username.trim());

    db.query(query, params, (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ mensaje: "Ese nombre de usuario ya se encuentra en uso." });
        }
        return res.status(500).json({ mensaje: "Error interno al actualizar tus datos." });
      }
      res.json({ mensaje: "Perfil actualizado correctamente en el sistema." });
    });
  } catch (error) {
    res.status(500).json({ mensaje: "Error en el servidor al gestionar tus datos." });
  }
});

// ==========================================
//        HISTORIAL (AUDITORÍA)
// ==========================================

app.get('/historial', (req, res) => {
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo administradores pueden ver la auditoría." });
  }

  const sql = 'SELECT * FROM historial_cambios ORDER BY fecha DESC';
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ mensaje: "Error al obtener el historial", error: err.message });
    res.json(results);
  });
});

// ==========================================
//              RUTAS DE PRODUCTOS
// ==========================================

app.get('/productos', (req, res) => {
  db.query('SELECT * FROM productos', (err, results) => {
    if (err) return res.status(500).json({ mensaje: "Error al obtener productos", error: err.message });
    res.json(results);
  });
});

app.post('/productos', (req, res) => {
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';
  const usuarioActivo = req.headers['user-name'] ? String(req.headers['user-name']).trim() : 'Administrador';
  const { nombre, precio, stock, imagen } = req.body; 

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo los administradores pueden agregar productos." });
  }

  const precioNum = parseFloat(precio);
  const stockNum = parseInt(stock);

  if (!nombre || isNaN(precioNum) || precioNum <= 0 || isNaN(stockNum) || stockNum < 0) {
    return res.status(400).json({ mensaje: "Datos incorrectos. Verifica precios y stock." });
  }

  const sql = 'INSERT INTO productos (nombre, precio, stock, imagen) VALUES (?, ?, ?, ?)';
  
  db.query(sql, [nombre, precioNum, stockNum, imagen ? imagen.trim() : null], (err, result) => {
    if (err) return res.status(500).json({ mensaje: "Error al guardar en la base de datos", error: err.message });
    
    const sqlHistorial = 'INSERT INTO historial_cambios (usuario, accion, producto, detalles) VALUES (?, ?, ?, ?)';
    const detalles = `Se dio de alta el producto con un precio inicial de $${precioNum} y ${stockNum} unidades en almacén.`;
    
    db.query(sqlHistorial, [usuarioActivo, 'CREAR', nombre, detalles], (historialErr) => {
      if (historialErr) console.error("Error al escribir historial de creación:", historialErr.message);
    });

    res.json({ id: result.insertId, nombre, precio: precioNum, stock: stockNum, imagen });
  });
});

app.put('/productos/:id', (req, res) => {
  const id = Number(req.params.id);
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';
  const usuarioActivo = req.headers['user-name'] ? String(req.headers['user-name']).trim() : 'Administrador';
  const { nombre, precio, stock, imagen } = req.body; 

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo los administradores pueden editar productos." });
  }

  const precioNum = parseFloat(precio);
  const stockNum = parseInt(stock);

  if (isNaN(id) || !nombre || isNaN(precioNum) || precioNum <= 0 || isNaN(stockNum) || stockNum < 0) {
    return res.status(400).json({ mensaje: "Datos inválidos para actualizar." });
  }

  db.query('SELECT * FROM productos WHERE id = ?', [id], (selectErr, rows) => {
    if (selectErr || rows.length === 0) {
      return res.status(404).json({ mensaje: "El producto no existe o no se puede auditar." });
    }

    const prodAnterior = rows[0];

    const sqlUpdate = 'UPDATE productos SET nombre = ?, precio = ?, stock = ?, imagen = ? WHERE id = ?';
    db.query(sqlUpdate, [nombre, precioNum, stockNum, imagen ? imagen.trim() : null, id], (err, result) => {
      if (err) {
        console.error("Error en consulta SQL:", err);
        return res.status(500).json({ mensaje: "Error al actualizar en la base de datos" });
      }

      let cambios = [];
      if (prodAnterior.nombre !== nombre) cambios.push(`Nombre: "${prodAnterior.nombre}" ➔ "${nombre}"`);
      if (Number(prodAnterior.precio) !== precioNum) cambios.push(`Precio: $${prodAnterior.precio} ➔ $${precioNum}`);
      if (Number(prodAnterior.stock) !== stockNum) cambios.push(`Stock: ${prodAnterior.stock} ➔ ${stockNum} u.`);
      
      const detalles = cambios.length > 0 ? `Modificó: ${cambios.join(', ')}` : 'Se guardó sin hacer cambios en los valores principales.';

      const sqlHistorial = 'INSERT INTO historial_cambios (usuario, accion, producto, detalles) VALUES (?, ?, ?, ?)';
      db.query(sqlHistorial, [usuarioActivo, 'EDITAR', nombre, detalles], (historialErr) => {
        if (historialErr) console.error("Error al escribir historial de edición:", historialErr.message);
      });

      res.json({ id, nombre, precio: precioNum, stock: stockNum, imagen });
    });
  });
});

app.delete('/productos/:id', (req, res) => {
  const id = Number(req.params.id);
  const userRol = req.headers['user-rol'] ? String(req.headers['user-rol']).trim().toLowerCase() : '';
  const usuarioActivo = req.headers['user-name'] ? String(req.headers['user-name']).trim() : 'Administrador';

  if (userRol !== 'admin') {
    return res.status(403).json({ mensaje: "Acceso denegado. Solo los administradores pueden eliminar productos." });
  }

  db.query('SELECT nombre, stock FROM productos WHERE id = ?', [id], (err, rows) => {
    if (err || rows.length === 0) {
      return res.status(404).json({ mensaje: "Producto no encontrado en la base de datos" });
    }

    const productoEliminado = rows[0];

    const sqlDelete = 'DELETE FROM productos WHERE id = ?';
    db.query(sqlDelete, [id], (deleteErr, result) => {
      if (deleteErr) return res.status(500).json({ mensaje: "Error interno en el servidor" });

      const sqlHistorial = 'INSERT INTO historial_cambios (usuario, accion, producto, detalles) VALUES (?, ?, ?, ?)';
      const detalles = `Se eliminó permanentemente del sistema con ID #${id}. Contaba con un stock remanente de ${productoEliminado.stock} unidades.`;

      db.query(sqlHistorial, [usuarioActivo, 'ELIMINAR', productoEliminado.nombre, detalles], (historialErr) => {
        if (historialErr) console.error("Error al escribir historial de eliminación:", historialErr.message);
      });

      res.json({ mensaje: 'Producto eliminado correctamente' });
    });
  });
});


// ==========================================
//        🛒 ROUTAS DE VENTAS (SINCRO POS)
// ==========================================
app.post('/ventas', (req, res) => {
  const { cliente, total, metodoPago, vendedor, carrito } = req.body;

  if (!cliente || !cliente.nombre || !cliente.documento || !carrito || carrito.length === 0) {
    return res.status(400).json({ success: false, mensaje: "Datos de la orden incompletos o carrito vacío." });
  }

  db.beginTransaction((transactionErr) => {
    if (transactionErr) {
      console.error("Error al iniciar transacción:", transactionErr);
      return res.status(500).json({ success: false, mensaje: "Error en el motor de base de datos." });
    }

    // Adaptamos para soportar el campo de teléfono opcional de forma limpia
    const telefonoCliente = cliente.telefono || null;

    const sqlVenta = 'INSERT INTO ventas (cliente_nombre, cliente_documento, cliente_telefono, total, metodo_pago, vendedor) VALUES (?, ?, ?, ?, ?, ?)';
    const valoresVenta = [cliente.nombre, cliente.documento, telefonoCliente, total, metodoPago, vendedor || 'Empleado'];

    db.query(sqlVenta, valoresVenta, (errVenta, resultadoVenta) => {
      if (errVenta) {
        return db.rollback(() => {
          console.error("Error al insertar cabecera de venta:", errVenta);
          res.status(500).json({ success: false, mensaje: "No se pudo registrar la venta principal." });
        });
      }

      const ventaId = resultadoVenta.insertId;
      let articulosProcesados = 0;
      let huboErrorEnDetalles = false;

      carrito.forEach((item) => {
        if (huboErrorEnDetalles) return;

        // Soporte Dual: Detecta si del frontend viene como 'cantidadEnCarrito' o como 'cantidad'
        const cantidadComprada = item.cantidadEnCarrito !== undefined ? item.cantidadEnCarrito : (item.cantidad || 1);
        const precioUnitario = item.precio ?? item.Precio ?? 0;

        const sqlDetalle = 'INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)';
        const valoresDetalle = [ventaId, item.id, cantidadComprada, precioUnitario];

        db.query(sqlDetalle, valoresDetalle, (errDetalle) => {
          if (errDetalle) {
            huboErrorEnDetalles = true;
            return db.rollback(() => {
              console.error("Error en detalle_ventas:", errDetalle);
              res.status(500).json({ success: false, mensaje: "Error al estructurar el desglose de productos." });
            });
          }

          const sqlDescontarStock = 'UPDATE productos SET stock = stock - ? WHERE id = ?';
          db.query(sqlDescontarStock, [cantidadComprada, item.id], (errStock) => {
            if (errStock) {
              huboErrorEnDetalles = true;
              return db.rollback(() => {
                console.error("Error al actualizar existencias:", errStock);
                res.status(500).json({ success: false, mensaje: "Error crítico al mitigar inventario." });
              });
            }

            articulosProcesados++;

            if (articulosProcesados === carrito.length && !huboErrorEnDetalles) {
              db.commit((commitErr) => {
                if (commitErr) {
                  return db.rollback(() => {
                    console.error("Error en Commit:", commitErr);
                    res.status(500).json({ success: false, mensaje: "Error al consolidar la venta." });
                  });
                }
                
                res.json({ 
                  success: true, 
                  mensaje: "Venta procesada, stock descontado y ticket almacenado con éxito.", 
                  ventaId 
                });
              });
            }
          });
        });
      });
    });
  });
});

// INICIAR SERVIDOR
const PORT = 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor escuchando en el puerto ${PORT} y abierto a la red local`);
});