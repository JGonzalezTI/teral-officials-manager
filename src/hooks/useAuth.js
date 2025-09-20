import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Hook personalizado para manejar la autenticación del administrador
 */
export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const router = useRouter();

  // Configuración de la sesión
  const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 horas en milisegundos
  const AUTH_KEY = 'adminAuthenticated';
  const LOGIN_TIME_KEY = 'loginTime';
  const USER_DATA_KEY = 'adminUserData';

  /**
   * Verifica si hay una sesión válida
   */
  const checkSession = useCallback(() => {
    try {
      const authStatus = localStorage.getItem(AUTH_KEY);
      const loginTime = localStorage.getItem(LOGIN_TIME_KEY);
      const userData = localStorage.getItem(USER_DATA_KEY);

      if (!authStatus || !loginTime) {
        return { isValid: false, reason: 'no-session' };
      }

      // Verificar si la sesión ha expirado
      const sessionAge = Date.now() - new Date(loginTime).getTime();
      if (sessionAge >= SESSION_DURATION) {
        // Limpiar sesión expirada
        clearSession();
        return { isValid: false, reason: 'expired' };
      }

      // Sesión válida
      return { 
        isValid: true, 
        userData: userData ? JSON.parse(userData) : null 
      };
    } catch (error) {
      console.error('Error verificando sesión:', error);
      clearSession();
      return { isValid: false, reason: 'error' };
    }
  }, []);

  /**
   * Limpia la sesión del usuario
   */
  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(LOGIN_TIME_KEY);
    localStorage.removeItem(USER_DATA_KEY);
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  /**
   * Inicia sesión del usuario
   */
  const login = useCallback((password) => {
    // Array de contraseñas válidas (en producción esto debería venir de un servicio seguro)
    const validPasswords = [
      'Lc@2t5', '7Kp#9q', 'E3$m5Z', 'Vx8&7J', 'T4!p9D',
      'Q2w#E4', 'Z7@x9R', 'M3$n8P', 'B5^k2S', 'H7*d3A',
      'J9!f5N', 'G4@v6Y', 'P2#c7U', 'F6$r3W', 'X5%b8K',
      'D3&z9L', 'S8*m4C', '2Tr!p5', 'N7@j3V', 'W4#g6Y'
    ];

    if (!validPasswords.includes(password)) {
      return { success: false, message: 'Contraseña incorrecta' };
    }

    try {
      const now = new Date().toISOString();
      const userData = {
        loginTime: now,
        sessionId: `admin_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`,
        permissions: ['read', 'create', 'update', 'delete']
      };

      // Guardar en localStorage
      localStorage.setItem(AUTH_KEY, 'true');
      localStorage.setItem(LOGIN_TIME_KEY, now);
      localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));

      setIsAuthenticated(true);
      setUser(userData);

      return { success: true, message: 'Login exitoso' };
    } catch (error) {
      console.error('Error durante el login:', error);
      return { success: false, message: 'Error interno del sistema' };
    }
  }, []);

  /**
   * Cierra sesión del usuario
   */
  const logout = useCallback(() => {
    clearSession();
    router.push('/');
  }, [clearSession, router]);

  /**
   * Extiende la sesión actual
   */
  const extendSession = useCallback(() => {
    try {
      const now = new Date().toISOString();
      localStorage.setItem(LOGIN_TIME_KEY, now);
      
      if (user) {
        const updatedUser = { ...user, loginTime: now };
        localStorage.setItem(USER_DATA_KEY, JSON.stringify(updatedUser));
        setUser(updatedUser);
      }
    } catch (error) {
      console.error('Error extendiendo sesión:', error);
    }
  }, [user]);

  /**
   * Verifica si el usuario tiene un permiso específico
   */
  const hasPermission = useCallback((permission) => {
    if (!user || !user.permissions) return false;
    return user.permissions.includes(permission);
  }, [user]);

  /**
   * Obtiene el tiempo restante de la sesión en minutos
   */
  const getSessionTimeRemaining = useCallback(() => {
    try {
      const loginTime = localStorage.getItem(LOGIN_TIME_KEY);
      if (!loginTime) return 0;

      const sessionAge = Date.now() - new Date(loginTime).getTime();
      const remainingTime = SESSION_DURATION - sessionAge;
      
      return Math.max(0, Math.floor(remainingTime / (60 * 1000))); // En minutos
    } catch (error) {
      console.error('Error calculando tiempo de sesión:', error);
      return 0;
    }
  }, []);

  /**
   * Verifica la autenticación al cargar el hook
   */
  useEffect(() => {
    const sessionCheck = checkSession();
    
    if (sessionCheck.isValid) {
      setIsAuthenticated(true);
      setUser(sessionCheck.userData);
    } else {
      setIsAuthenticated(false);
      setUser(null);
    }
    
    setIsLoading(false);
  }, [checkSession]);

  /**
   * Configurar eventos para detectar inactividad
   */
  useEffect(() => {
    if (!isAuthenticated) return;

    let inactivityTimer;
    const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutos

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        console.log('Sesión expirada por inactividad');
        logout();
      }, INACTIVITY_TIMEOUT);
    };

    // Eventos que indican actividad del usuario
    const activityEvents = [
      'mousedown',
      'mousemove', 
      'keypress',
      'scroll',
      'touchstart',
      'click',
      'keydown'
    ];

    // Agregar listeners
    activityEvents.forEach(eventName => {
      document.addEventListener(eventName, resetTimer, true);
    });

    // Iniciar el timer
    resetTimer();

    // Limpiar al desmontar
    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach(eventName => {
        document.removeEventListener(eventName, resetTimer, true);
      });
    };
  }, [isAuthenticated, logout]);

  /**
   * Verificar sesión periódicamente
   */
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      const sessionCheck = checkSession();
      if (!sessionCheck.isValid) {
        setIsAuthenticated(false);
        setUser(null);
        router.push('/');
      }
    }, 60000); // Verificar cada minuto

    return () => clearInterval(interval);
  }, [isAuthenticated, checkSession, router]);

  return {
    // Estados
    isAuthenticated,
    isLoading,
    user,
    
    // Acciones
    login,
    logout,
    extendSession,
    
    // Utilidades
    hasPermission,
    getSessionTimeRemaining,
    checkSession
  };
};
