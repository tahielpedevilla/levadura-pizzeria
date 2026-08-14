const RUTAS_PERMITIDAS = ["recomendar-levadura", "recomendar-levadura-ml", "feedback", "historial"];

module.exports = async function handler(req, res) {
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
