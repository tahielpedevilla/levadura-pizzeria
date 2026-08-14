export const config = {
  matcher: "/(.*)",
};

export default function middleware(request) {
  const auth = request.headers.get("authorization");

  if (auth && auth.startsWith("Basic ")) {
    const [usuario, clave] = atob(auth.slice(6)).split(":");
    const usuarioOk = usuario === (process.env.SITE_USER || "delia");
    const claveOk = clave && clave === process.env.SITE_PASSWORD;
    if (usuarioOk && claveOk) {
      return; // credenciales correctas, dejamos pasar el pedido
    }
  }

  return new Response("Autenticación requerida", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Levadura Diaria"' },
  });
}
