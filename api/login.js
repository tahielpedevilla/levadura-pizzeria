const crypto = require("crypto");

const DURACION_MS = 1000 * 60 * 60 * 24 * 90; // 90 días

function firmar(payload, secreto) {
  return crypto.createHmac("sha256", secreto).update(payload).digest("hex");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const esperada = process.env.SITE_PASSWORD;
  const clave = req.body?.clave;

  if (!esperada || !clave || clave !== esperada) {
    res.status(401).json({ error: "Clave incorrecta" });
    return;
  }

  const exp = Date.now() + DURACION_MS;
  const firma = firmar(String(exp), esperada);

  res.setHeader(
    "Set-Cookie",
    `sesion=${exp}.${firma}; Path=/; Max-Age=${Math.floor(DURACION_MS / 1000)}; HttpOnly; Secure; SameSite=Lax`
  );
  res.status(200).json({ ok: true });
};
