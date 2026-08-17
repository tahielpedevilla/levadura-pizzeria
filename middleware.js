export const config = {
  matcher: "/(.*)",
};

const RUTAS_PUBLICAS = ["/login.html", "/api/login", "/manifest.webmanifest"];

async function firmar(payload, secreto) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const firma = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(firma)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function leerCookie(request, nombre) {
  const cookies = request.headers.get("cookie") || "";
  const match = cookies.match(new RegExp(`(?:^|; )${nombre}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

// La cookie de sesión es "expiración.firma". La firma es un HMAC de la
// expiración con la clave del sitio como secreto: si alguien rota la clave,
// las sesiones viejas quedan inválidas solas, sin tener que revocar nada.
async function sesionValida(request) {
  const secreto = process.env.SITE_PASSWORD;
  if (!secreto) return false;

  const cookie = leerCookie(request, "sesion");
  if (!cookie) return false;

  const [exp, firma] = cookie.split(".");
  if (!exp || !firma || Number(exp) < Date.now()) return false;

  const firmaEsperada = await firmar(exp, secreto);
  return firma === firmaEsperada;
}

export default async function middleware(request) {
  const url = new URL(request.url);

  if (RUTAS_PUBLICAS.includes(url.pathname) || url.pathname.startsWith("/icons/")) {
    return;
  }

  if (await sesionValida(request)) {
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    return new Response(JSON.stringify({ error: "No autenticado" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const loginUrl = new URL("/login.html", request.url);
  loginUrl.searchParams.set("volver", url.pathname + url.search);
  return Response.redirect(loginUrl, 302);
}
