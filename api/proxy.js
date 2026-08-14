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

  const resp = await fetch(url, {
    method: req.method,
    headers: {
      "X-API-Key": process.env.FERMENTACION_API_KEY,
      "Content-Type": "application/json"
    },
    body: req.method === "POST" ? JSON.stringify(req.body) : undefined
  });

  const data = await resp.json();
  res.status(resp.status).json(data);
};
