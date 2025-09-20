import { NextResponse } from 'next/server';

export function middleware(request) {
  const { pathname } = request.nextUrl;
  
  // Verificar si la ruta requiere autenticación
  if (pathname.startsWith('/dashboard')) {
    // En una implementación real, aquí verificarías la autenticación
    // Por ahora, permitimos el acceso ya que la verificación se hace en el cliente
    return NextResponse.next();
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
