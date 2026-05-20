# 🚀 Fastech - Sistema POS e Inventario

¡Bienvenido al sistema de gestión de inventario y punto de venta (POS) de **Fastech**! Esta aplicación cuenta con un ecosistema completo que incluye autenticación de usuarios basada en roles, un catálogo de productos con auditoría de cambios y un sistema de transacciones con gestión de stock automatizada.

---

## 📺 Vista Previa del Sistema

### 👤 Panel del Empleado (Módulo de Ventas / POS)
Diseñado para una facturación ágil y rápida en el mostrador. Permite buscar productos, estructurar el carrito de compras y procesar transacciones en segundos.
* <img width="1848" height="1009" alt="image" src="https://github.com/user-attachments/assets/7f2db707-e526-4b3d-a946-cc22c9a3ba22" />
* <img width="1848" height="1009" alt="image" src="https://github.com/user-attachments/assets/4ad7d2f4-bde4-4d51-8bce-100922026d37" />

### 👑 Panel del Administrador (Control Total)
Acceso exclusivo a métricas críticas, gestión global de usuarios, edición de catálogo con logs de auditoría y reajustes de seguridad.
* <img width="1848" height="1009" alt="Captura desde 2026-05-20 08-38-25" src="https://github.com/user-attachments/assets/69629f39-f405-4757-9b70-52dbb2a5f9c0" />
* <img width="1848" height="1009" alt="Captura desde 2026-05-20 08-38-34" src="https://github.com/user-attachments/assets/314cfdb7-963b-4429-a833-688ece1829a4" />
* <img width="1848" height="1009" alt="Captura desde 2026-05-20 08-38-44" src="https://github.com/user-attachments/assets/40864b9b-96ae-45fd-8b8b-5e5fa91cf7f7" />
* <img width="1848" height="1009" alt="Captura desde 2026-05-20 08-38-50" src="https://github.com/user-attachments/assets/e7a8eb8c-7d99-417b-b127-d62aa2adb9c8" />

---

## 🔍 Recuento de Funcionalidades (¿Qué hace el sistema?)

Tu sistema **Fastech** implementa soluciones clave para el día a día de un negocio:

### 1. 🔐 Control de Acceso Seguro (RBAC)
* **Autenticación con Criptografía:** Inicio de sesión protegido mediante cifrado de contraseñas con salt de factor 10 (`bcryptjs`).
* **División por Roles:** * **Admin:** Posee control total sobre el personal, catálogo, finanzas e historial.
  * **Empleado:** Vista restringida orientada únicamente a la atención al cliente y facturación.
* **Persistencia Local:** Manejo del estado de la sesión mediante `localStorage` para optimizar la experiencia de usuario.

### 2. 🛒 Punto de Venta Inteligente (Sincro POS)
* **Carrito Dual Adaptable:** El frontend soporta lectura dinámica de variables (`cantidadEnCarrito` / `cantidad`), evitando caídas de interfaz.
* **Transacciones Atómicas:** El backend procesa las ventas usando transacciones SQL (`db.beginTransaction`). Si algo falla al registrar un producto del carrito, el sistema hace un `rollback` automático para mantener las finanzas impecables.
* **Soporte de Datos Flexibles:** Almacenamiento ágil de datos de clientes (Nombre, Documento) con campos opcionales como el teléfono.

### 3. 📦 Control de Inventario en Tiempo Real
* **Mitigación Automatizada de Stock:** Al consolidarse una venta, el backend descuenta en tiempo real la cantidad exacta comprada de la tabla de productos.
* **Gestión Multimedia:** Soporte para links de imágenes asignados a cada artículo del inventario.

### 4. 📝 Historial de Auditoría Interna
* **Caja Negra de Cambios:** Cada vez que un Administrador registra, edita o elimina un producto, el sistema genera un log automatizado en la tabla `historial_cambios`.
* **Detalle Quirúrgico:** Al modificar un producto, el sistema no solo dice que se editó, sino que almacena el rastro exacto (Ej: *Nombre: "Mouse Anterior" ➔ "Mouse Nuevo", Precio: $25 ➔ $30*).

---

## 🛠️ Arquitectura del Sistema

El proyecto está dividido en tres capas principales:
1. **Frontend:** Aplicación SPA construida con **React**.
2. **Backend:** API RESTful robusta usando **Node.js** y **Express**.
3. **Base de Datos:** Motor relacional **MariaDB / MySQL**.

---

## 📦 Requisitos Previos

Antes de iniciar, asegúrate de tener instalado en tu entorno local:
* Node.js (Versión v16 o superior recomendada)
* NPM (Administrador de paquetes de Node)
* Servidor MariaDB / MySQL corriendo localmente

---

## 🚀 Guía de Instalación y Arranque

### 1. Configuración de la Base de Datos (MariaDB)
1. Entra a tu consola de MariaDB como administrador:
   ```bash
   mysql -u root -p
