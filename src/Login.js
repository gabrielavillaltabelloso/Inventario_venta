import React, { useState } from 'react';

export default function Login({ onLoginSuccess, mostrarToast }) {
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // FUNCIÓN DE LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(false);
    
    try {
      const res = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();

      if (res.ok) {
        // Guardamos de manera persistente los datos de la sesión
        localStorage.setItem('token', data.token || 'sesion_activa'); 
        localStorage.setItem('rol', data.rol); 
        localStorage.setItem('username', data.username);

        mostrarToast(`👋 ¡Bienvenido de nuevo, ${data.username} (${data.rol})!`, 'success');
        
        // Notificamos a App.js para renderizar el inventario
        onLoginSuccess(data.rol); 
      } else {
        mostrarToast(data.mensaje || "Usuario o contraseña incorrectos", 'error');
      }
    } catch (err) {
      mostrarToast("Error de conexión con el servidor", 'error');
    }
  };

  // Estilos locales aislados para el Login
  const loginStyles = {
    card: {
      maxWidth: '430px',
      margin: '15vh auto 0 auto',
      background: '#ffffff',
      borderRadius: '24px',
      boxShadow: '0 20px 60px rgba(102, 126, 234, 0.25)',
      padding: '40px 32px',
      border: 'none',
    },
    title: {
      margin: '0 0 24px 0',
      fontSize: '24px',
      fontWeight: '600',
      color: '#667eea',
      textAlign: 'center',
    },
    input: {
      width: '100%',
      padding: '14px 16px',
      fontSize: '14px',
      border: '2px solid #e0e7ff',
      borderRadius: '12px',
      background: '#f8f7ff',
      color: '#4a5568',
      outline: 'none',
      boxSizing: 'border-box',
      marginBottom: '16px',
      fontFamily: 'inherit'
    },
    button: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: '#ffffff',
      border: 'none',
      padding: '14px',
      borderRadius: '12px',
      fontWeight: '600',
      cursor: 'pointer',
      fontSize: '15px',
      width: '100%',
      boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
      marginTop: '8px'
    }
  };

  return (
    <div style={loginStyles.card}>
      <h2 style={loginStyles.title}>🔐 Iniciar Sesión</h2>
      <form onSubmit={handleLogin}>
        <input 
          style={loginStyles.input}
          type="text"
          placeholder="Nombre de usuario"
          value={loginUsername}
          onChange={e => setLoginUsername(e.target.value)}
          required
        />
        <input 
          style={loginStyles.input}
          type="password"
          placeholder="Contraseña"
          value={loginPassword}
          onChange={e => setLoginPassword(e.target.value)}
          required
        />

        <button type="submit" style={loginStyles.button}>
          Ingresar al Sistema
        </button>
      </form>
    </div>
  );
}