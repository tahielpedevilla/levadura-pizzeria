const RUTAS_PERMITIDAS = ["recomendar-levadura", "recomendar-levadura-ml", "feedback", "historial"];

// Filtro liviano: si el pedido trae Origin/Referer y no coincide con este dominio, lo bloqueamos.
// No es una autenticación real (un cliente sin navegador puede omitir esos headers), pero frena
// que otros sitios embeban este proxy y consuman la cuota de la API con nuestra key.
function origenValido(req) {
  const origen = req.headers.origin || req.headers.referer;
  if (!origen) return true;
  try {
    return new URL(origen).host === req.headers.host;
  } catch {
    return false;
  }
}

module.exports = async function handler(req, res) {
  if (!origenValido(req)) {
    res.status(403).json({ error: "Origen no permitido" });
    return;
  }

  const { ruta, ...params } = req.query;

  if (!RUTAS_PERMITIDAS.includes(ruta)) {
    res.status(400).json({ error: "Ruta no permitida" });
    return;
  }

  const qs = new URLSearchParams(params).toString();
  const url = `https://fermentacion-api.onrender.com/${ruta}${qs ? `?${qs}` : ""}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const resp = await fetch(url, {
      method: req.method,
      headers: {
        "X-API-Key": process.env.FERMENTACION_API_KEY,
        "Content-Type": "application/json"
      },
      body: req.method === "POST" ? JSON.stringify(req.body) : undefined,
      signal: controller.signal
    });

    // La API de fermentación a veces no devuelve JSON (ej. errores 502 de Render);
    // parseamos a mano para nunca reventar la función con un throw sin manejar.
    const texto = await resp.text();
    let data;
    try {
      data = texto ? JSON.parse(texto) : {};
    } catch {
      data = { error: "Respuesta inválida de la API de fermentación", detalle: texto.slice(0, 300) };
    }

    res.status(resp.status).json(data);
  } catch (err) {
    const esTimeout = err.name === "AbortError";
    res.status(esTimeout ? 504 : 502).json({
      error: esTimeout
        ? "La API de fermentación tardó demasiado en responder (puede estar 'despertando' tras estar inactiva). Probá de nuevo en unos segundos."
        : "No se pudo conectar con la API de fermentación."
    });
  } finally {
    clearTimeout(timeoutId);
  }
};
