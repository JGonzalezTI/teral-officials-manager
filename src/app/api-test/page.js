'use client';
import { useState } from 'react';
import { getYoyoToken, getStopToken } from '../../services/authService';
import { findYoyoUser, findStopUser } from '../../services/userService';
import axios from 'axios';

export default function ApiTest() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [idNumber, setIdNumber] = useState('');

  const testYoyoToken = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getYoyoToken();
      setResult({ type: 'YOYO Token', data: token });
    } catch (err) {
      console.error('Error obteniendo token YOYO:', err);
      setError(`Error: ${err.message || JSON.stringify(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const testStopToken = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getStopToken();
      setResult({ type: 'STOP Token', data: token });
    } catch (err) {
      console.error('Error obteniendo token STOP:', err);
      setError(`Error: ${err.message || JSON.stringify(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const searchYoyoUser = async () => {
    if (!idNumber) {
      setError('Por favor, ingrese un número de cédula');
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const user = await findYoyoUser(idNumber);
      setResult({ 
        type: 'YOYO User Search', 
        data: user || { message: 'Usuario no encontrado' }
      });
    } catch (err) {
      console.error('Error buscando usuario YOYO:', err);
      let errorMessage = `Error: ${err.message || JSON.stringify(err)}`;
      
      // Mostrar más detalles si es un error de Axios
      if (err.response) {
        errorMessage += `\nStatus: ${err.response.status}`;
        errorMessage += `\nData: ${JSON.stringify(err.response.data, null, 2)}`;
        errorMessage += `\nHeaders: ${JSON.stringify(err.response.headers, null, 2)}`;
      } else if (err.request) {
        errorMessage += `\nRequest: ${JSON.stringify(err.request, null, 2)}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const searchStopUser = async () => {
    if (!idNumber) {
      setError('Por favor, ingrese un número de cédula');
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const user = await findStopUser(idNumber);
      setResult({ 
        type: 'STOP User Search', 
        data: user || { message: 'Usuario no encontrado' }
      });
    } catch (err) {
      console.error('Error buscando usuario STOP:', err);
      let errorMessage = `Error: ${err.message || JSON.stringify(err)}`;
      
      // Mostrar más detalles si es un error de Axios
      if (err.response) {
        errorMessage += `\nStatus: ${err.response.status}`;
        errorMessage += `\nData: ${JSON.stringify(err.response.data, null, 2)}`;
        errorMessage += `\nHeaders: ${JSON.stringify(err.response.headers, null, 2)}`;
      } else if (err.request) {
        errorMessage += `\nRequest: ${JSON.stringify(err.request, null, 2)}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const testPostgresConnection = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/postgres/test');
      setResult({ 
        type: 'PostgreSQL Connection Test', 
        data: response.data 
      });
    } catch (err) {
      console.error('Error probando conexión PostgreSQL:', err);
      let errorMessage = `Error: ${err.message || JSON.stringify(err)}`;
      
      if (err.response) {
        errorMessage += `\nStatus: ${err.response.status}`;
        errorMessage += `\nData: ${JSON.stringify(err.response.data, null, 2)}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getPostgresInfo = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/postgres/test');
      setResult({ 
        type: 'PostgreSQL Database Info', 
        data: response.data 
      });
    } catch (err) {
      console.error('Error obteniendo información PostgreSQL:', err);
      let errorMessage = `Error: ${err.message || JSON.stringify(err)}`;
      
      if (err.response) {
        errorMessage += `\nStatus: ${err.response.status}`;
        errorMessage += `\nData: ${JSON.stringify(err.response.data, null, 2)}`;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Prueba de conexión API</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>1. Prueba de tokens</h2>
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button 
            onClick={testYoyoToken} 
            disabled={loading}
            style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Obtener Token YOYO
          </button>
          <button 
            onClick={testStopToken} 
            disabled={loading}
            style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Obtener Token STOP
          </button>
        </div>
      </div>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>2. Prueba de PostgreSQL</h2>
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button 
            onClick={testPostgresConnection} 
            disabled={loading}
            style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Probar Conexión PostgreSQL
          </button>
          <button 
            onClick={getPostgresInfo} 
            disabled={loading}
            style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            Información de PostgreSQL
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>3. Búsqueda de usuario</h2>
        <div style={{ marginTop: '10px' }}>
          <input
            type="text"
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
            placeholder="Ingrese cédula"
            style={{ padding: '8px', marginRight: '10px', width: '200px' }}
          />
          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button 
              onClick={searchYoyoUser} 
              disabled={loading}
              style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              Buscar en YOYO
            </button>
            <button 
              onClick={searchStopUser} 
              disabled={loading}
              style={{ padding: '8px 16px', cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              Buscar en STOP
            </button>
          </div>
        </div>
      </div>

      {loading && <p>Cargando...</p>}
      
      {error && (
        <div style={{ 
          backgroundColor: '#ffebee', 
          padding: '15px', 
          borderRadius: '5px',
          marginBottom: '20px',
          color: '#d32f2f'
        }}>
          <h3>Error</h3>
          <pre style={{ whiteSpace: 'pre-wrap', overflowX: 'auto' }}>{error}</pre>
        </div>
      )}

      {result && (
        <div style={{ 
          backgroundColor: '#e8f5e9', 
          padding: '15px', 
          borderRadius: '5px',
          marginBottom: '20px'
        }}>
          <h3>Resultado ({result.type})</h3>
          <pre style={{ 
            whiteSpace: 'pre-wrap', 
            overflowX: 'auto',
            maxHeight: '200px',
            backgroundColor: '#f5f5f5',
            padding: '10px',
            borderRadius: '4px'
          }}>
            {typeof result.data === 'string' ? result.data : JSON.stringify(result.data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
} 