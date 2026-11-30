// Vercel serverless function: receives a consultation request from the site
// and forwards it to the owner's Telegram via their bot.
// Required environment variables (Vercel → Project → Settings → Environment Variables):
//   TELEGRAM_BOT_TOKEN — token from @BotFather
//   TELEGRAM_CHAT_ID   — your numeric Telegram ID (from @userinfobot)

const esc = (s, max = 1000) =>
  String(s ?? "").slice(0, max).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const { name = "", phone = "", type = "", msg = "", lang = "", _honey = "" } = body;

  // Spam bots fill the hidden field — pretend success and drop it.
  if (_honey) return res.status(200).json({ ok: true });

  if (!String(name).trim() || String(phone).replace(/\D/g, "").length < 6) {
    return res.status(400).json({ ok: false, error: "invalid_input" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({ ok: false, error: "not_configured" });
  }

  const text = [
    "🔔 <b>Новая заявка с сайта BROK Studio</b>",
    "",
    `👤 <b>Имя:</b> ${esc(name, 100)}`,
    `📞 <b>Телефон:</b> ${esc(phone, 40)}`,
    `🧩 <b>Услуга:</b> ${esc(type, 60) || "—"}`,
    `📝 <b>Задача:</b> ${esc(msg, 1500) || "—"}`,
    `🌐 <b>Язык сайта:</b> ${esc(lang, 5).toUpperCase() || "—"}`,
  ].join("\n");

  try {
    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
    });
    const data = await tg.json().catch(() => ({}));
    if (!tg.ok || !data.ok) {
      console.error("Telegram error", tg.status, data.description);
      return res.status(502).json({ ok: false, error: "telegram_failed" });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Telegram request failed", err);
    return res.status(502).json({ ok: false, error: "telegram_unreachable" });
  }
};
