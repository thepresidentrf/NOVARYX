const ALLOWED_SUBJECTS = new Set([
  "Demande générale",
  "Partenariat",
  "Question sur une branche",
  "Proposition de projet",
  "Autre"
]);
const recentRequests = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

function send(res, status, body) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  return res.status(status).json(body);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Méthode non autorisée." });
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return send(res, 403, { error: "Origine de la requête refusée." });
  try {
    if (new URL(origin).host !== host) return send(res, 403, { error: "Origine de la requête refusée." });
  } catch {
    return send(res, 403, { error: "Origine de la requête refusée." });
  }

  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return send(res, 415, { error: "Format de requête non pris en charge." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { return send(res, 400, { error: "Requête invalide." }); }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return send(res, 400, { error: "Requête invalide." });
  }

  // Honeypot: silently accept automated submissions without forwarding them.
  if (typeof body.company === "string" && body.company.trim()) return send(res, 200, { ok: true });

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (body.consent !== true || name.length < 2 || name.length > 100 ||
      email.length > 254 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ||
      !ALLOWED_SUBJECTS.has(subject) || message.length < 10 || message.length > 5000) {
    return send(res, 400, { error: "Vérifiez les champs du formulaire et votre consentement." });
  }

  const { RESEND_API_KEY, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    return send(res, 503, { error: "Le service de contact est momentanément indisponible. Réessayez ultérieurement." });
  }

  // Only well-formed, consented submissions consume the rate limit.
  const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
  const now = Date.now();
  const record = recentRequests.get(ip);
  if (record && now - record.start < WINDOW_MS && record.count >= MAX_REQUESTS) {
    return send(res, 429, { error: "Limite temporaire atteinte. Merci de réessayer dans quelques minutes." });
  }
  if (!record || now - record.start >= WINDOW_MS) recentRequests.set(ip, { start: now, count: 1 });
  else record.count += 1;

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\\r?\\n/g, "<br>");
  const textBody = "Nouveau message depuis le formulaire Novaryx\\n\\nNom : " + name +
    "\\nE-mail : " + email + "\\nSujet : " + subject + "\\n\\nMessage :\\n" + message;

  try {
    const upstream = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: CONTACT_FROM_EMAIL,
        to: [CONTACT_TO_EMAIL],
        reply_to: email,
        subject: "[Novaryx] " + subject,
        text: textBody,
        html: "<h2>Nouveau message — Novaryx</h2><p><strong>Nom :</strong> " + safeName +
          "</p><p><strong>E-mail :</strong> " + safeEmail + "</p><p><strong>Sujet :</strong> " +
          escapeHtml(subject) + "</p><p><strong>Message :</strong><br>" + safeMessage + "</p>"
      })
    });
    if (!upstream.ok) {
      // Do not expose provider diagnostics or secrets to the browser.
      return send(res, 502, { error: "Le service d’envoi n’a pas accepté le message. Réessayez plus tard." });
    }
    return send(res, 200, { ok: true });
  } catch {
    return send(res, 502, { error: "Impossible de joindre le service d’envoi pour le moment." });
  }
}