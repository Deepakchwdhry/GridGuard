"""
GridGuard Notification Service
Supports:
  - SMS via Fast2SMS (India, free tier)
  - SMS via Twilio
  - WhatsApp via Twilio WhatsApp API
  - WhatsApp via Meta Cloud API (free 1000 msgs/month)
"""
import logging
import httpx
from typing import Optional
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


# ─────────────────────────────────────────────
#  FAST2SMS  (Indian SMS – easiest for India)
# ─────────────────────────────────────────────
async def send_sms_fast2sms(phone: str, message: str) -> bool:
    """
    Send SMS via Fast2SMS Quick SMS API.
    Sign up free: https://www.fast2sms.com/
    Free credits on signup (~500 msgs).
    """
    api_key = settings.fast2sms_api_key
    if not api_key:
        logger.warning("FAST2SMS_API_KEY not configured")
        return False

    # Remove +91 or 0 prefix if present
    phone = phone.replace("+91", "").replace(" ", "").strip()
    if phone.startswith("0"):
        phone = phone[1:]

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                "https://www.fast2sms.com/dev/bulkV2",
                headers={"authorization": api_key},
                data={
                    "route": "q",          # Quick SMS route
                    "message": message,
                    "language": "english",
                    "flash": 0,
                    "numbers": phone,
                },
            )
            data = resp.json()
            if data.get("return"):
                logger.info(f"✅ Fast2SMS sent to {phone}")
                return True
            else:
                logger.error(f"Fast2SMS error: {data}")
                return False
    except Exception as e:
        logger.error(f"Fast2SMS exception: {e}")
        return False


# ─────────────────────────────────────────────
#  TWILIO  (SMS + WhatsApp)
# ─────────────────────────────────────────────
async def send_sms_twilio(phone: str, message: str) -> bool:
    """
    Send SMS via Twilio.
    Sign up: https://www.twilio.com (free $15 trial credit)
    """
    account_sid = settings.twilio_account_sid
    auth_token  = settings.twilio_auth_token
    from_number = settings.twilio_from_number

    if not all([account_sid, auth_token, from_number]):
        logger.warning("Twilio credentials not configured")
        return False

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json",
                auth=(account_sid, auth_token),
                data={
                    "From": from_number,
                    "To": phone,
                    "Body": message,
                },
            )
            if resp.status_code == 201:
                logger.info(f"✅ Twilio SMS sent to {phone}")
                return True
            else:
                logger.error(f"Twilio SMS error {resp.status_code}: {resp.text}")
                return False
    except Exception as e:
        logger.error(f"Twilio SMS exception: {e}")
        return False


async def send_whatsapp_twilio(phone: str, message: str) -> bool:
    """
    Send WhatsApp message via Twilio WhatsApp API.
    Uses Twilio sandbox (free for testing):
      1. Go to https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn
      2. Send 'join <sandbox-word>' to +1 415 523 8886 from your WhatsApp
      3. Set TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
    """
    account_sid = settings.twilio_account_sid
    auth_token  = settings.twilio_auth_token
    from_wa     = settings.twilio_whatsapp_from  # e.g. whatsapp:+14155238886

    if not all([account_sid, auth_token, from_wa]):
        logger.warning("Twilio WhatsApp credentials not configured")
        return False

    # Ensure number has whatsapp: prefix
    to_wa = f"whatsapp:{phone}" if not phone.startswith("whatsapp:") else phone

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Messages.json",
                auth=(account_sid, auth_token),
                data={
                    "From": from_wa,
                    "To": to_wa,
                    "Body": message,
                },
            )
            if resp.status_code == 201:
                logger.info(f"✅ Twilio WhatsApp sent to {phone}")
                return True
            else:
                logger.error(f"Twilio WhatsApp error {resp.status_code}: {resp.text}")
                return False
    except Exception as e:
        logger.error(f"Twilio WhatsApp exception: {e}")
        return False


# ─────────────────────────────────────────────
#  META WHATSAPP CLOUD API  (free 1000 msgs/mo)
# ─────────────────────────────────────────────
async def send_whatsapp_meta(phone: str, message: str) -> bool:
    """
    Send WhatsApp via Meta Cloud API (free 1000 conversations/month).
    Setup: https://developers.facebook.com/docs/whatsapp/cloud-api/get-started
    Set META_WA_TOKEN and META_WA_PHONE_ID in .env
    """
    token    = settings.meta_wa_token
    phone_id = settings.meta_wa_phone_id

    if not all([token, phone_id]):
        logger.warning("Meta WhatsApp credentials not configured")
        return False

    # Remove + if present
    to_number = phone.replace("+", "").replace(" ", "")

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"https://graph.facebook.com/v18.0/{phone_id}/messages",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                },
                json={
                    "messaging_product": "whatsapp",
                    "to": to_number,
                    "type": "text",
                    "text": {"body": message},
                },
            )
            if resp.status_code == 200:
                logger.info(f"✅ Meta WhatsApp sent to {phone}")
                return True
            else:
                logger.error(f"Meta WhatsApp error {resp.status_code}: {resp.text}")
                return False
    except Exception as e:
        logger.error(f"Meta WhatsApp exception: {e}")
        return False



# ─────────────────────────────────────────────
#  TWILIO VOICE  (automated phone call)
# ─────────────────────────────────────────────
async def send_voice_call_twilio(phone: str, message: str) -> bool:
    """
    Place an automated phone call that reads `message` aloud (text-to-speech).
    Uses Twilio Programmable Voice with inline TwiML – no public webhook needed.
    Trial accounts can only call verified numbers.
    """
    from xml.sax.saxutils import escape

    account_sid = settings.twilio_account_sid
    auth_token  = settings.twilio_auth_token
    from_number = settings.twilio_voice_from or settings.twilio_from_number

    if not all([account_sid, auth_token, from_number]):
        logger.warning("Twilio voice credentials not configured")
        return False

    # Say the message twice so the person doesn't miss it
    text = escape(message)
    twiml = (
        "<Response>"
        f'<Say voice="alice" language="en-IN">{text}</Say>'
        '<Pause length="1"/>'
        f'<Say voice="alice" language="en-IN">I repeat. {text}</Say>'
        "</Response>"
    )

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(
                f"https://api.twilio.com/2010-04-01/Accounts/{account_sid}/Calls.json",
                auth=(account_sid, auth_token),
                data={"From": from_number, "To": phone, "Twiml": twiml},
            )
            if resp.status_code == 201:
                logger.info(f"📞 Twilio call placed to {phone}")
                return True
            logger.error(f"Twilio call error {resp.status_code}: {resp.text}")
            return False
    except Exception as e:
        logger.error(f"Twilio call exception: {e}")
        return False


# ─────────────────────────────────────────────
#  TELEGRAM  (FREE message) + CALLMEBOT (FREE voice call)
# ─────────────────────────────────────────────
async def send_telegram(chat_id: str, message: str) -> bool:
    """Free. Create bot with @BotFather, set TELEGRAM_BOT_TOKEN, then send /start to the bot."""
    token = settings.telegram_bot_token
    if not token or not chat_id:
        logger.warning("Telegram not configured")
        return False
    # Telegram plain text: strip WhatsApp-style *bold* markers
    text = message.replace("*", "").replace("_", "")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": chat_id, "text": text},
            )
            if resp.status_code == 200:
                logger.info(f"✅ Telegram sent to {chat_id}")
                return True
            logger.error(f"Telegram error {resp.status_code}: {resp.text}")
            return False
    except Exception as e:
        logger.error(f"Telegram exception: {e}")
        return False


async def send_voice_call_callmebot(username: str, message: str) -> bool:
    """
    Free Telegram voice call (text-to-speech) via CallMeBot.
    One-time setup: https://www.callmebot.com/blog/telegram-phone-call-api/
    (the user must allow the CallMeBot account to call them first).
    """
    if not username:
        return False
    if not username.startswith("@"):
        username = "@" + username
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(
                "https://api.callmebot.com/start.php",
                params={"user": username, "text": message, "lang": "en-IN-Standard-B", "rpt": 2},
            )
            # Response is an HTML page with a log; failures contain "Error:"/"ERROR:"
            import re
            body = re.sub(r"<script.*?</script>", "", resp.text, flags=re.S)
            body = re.sub(r"<[^>]+>", "\n", body)
            m = re.search(r"(?i)error:[^\n]*\n?[^\n]*", body)
            ok = resp.status_code == 200 and m is None and "Starting Telegram Audio Call" in body
            (logger.info if ok else logger.error)(
                f"CallMeBot call {username}: " + ("ok" if ok else " ".join(m.group(0).split()) if m else "unknown response")
            )
            return ok
    except Exception as e:
        logger.error(f"CallMeBot exception: {e}")
        return False

# ─────────────────────────────────────────────
#  UNIFIED DISPATCHER
# ─────────────────────────────────────────────
async def send_notification(
    phone: str,
    message: str,
    channel: str = "auto",   # "sms" | "whatsapp" | "both" | "auto"
) -> dict:
    """
    Send notification via best available channel(s).
    'auto' tries: WhatsApp (Twilio) → WhatsApp (Meta) → SMS (Fast2SMS) → SMS (Twilio)
    'both' sends via both enabled channels (SMS and WhatsApp) if configured.
    """
    results = {}

    # Helper to attempt a send and record result
    async def try_send(func, key: str):
        try:
            ok = await func(phone, message)
            results[key] = ok
            return ok
        except Exception as e:
            logger.error(f"{key} exception: {e}")
            results[key] = False
            return False

    # WhatsApp paths
    if channel in ("whatsapp", "both", "auto"):
        # Twilio WhatsApp first
        if settings.twilio_whatsapp_from:
            ok = await try_send(lambda p, m: send_whatsapp_twilio(p, m), "twilio_whatsapp")
            if ok and channel != "both":
                return results
        # Meta WhatsApp second
        if settings.meta_wa_token:
            ok = await try_send(lambda p, m: send_whatsapp_meta(p, m), "meta_whatsapp")
            if ok and channel != "both":
                return results
        # If 'both', continue to SMS after WhatsApp attempts

    # SMS paths
    if channel in ("sms", "both", "auto"):
        # Fast2SMS first
        if settings.fast2sms_api_key:
            ok = await try_send(lambda p, m: send_sms_fast2sms(p, m), "fast2sms")
            if ok and channel != "both":
                return results
        # Twilio SMS fallback
        if settings.twilio_account_sid:
            await try_send(lambda p, m: send_sms_twilio(p, m), "twilio_sms")

    return results



# ─────────────────────────────────────────────
#  MESSAGE TEMPLATES
# ─────────────────────────────────────────────
def build_spike_message(
    user_name: str,
    watts: float,
    kwh_today: float,
    cost_today: float,
    device_name: str,
    threshold_watts: float,
) -> str:
    return (
        f"⚡ *GridGuard Alert* — Power Spike Detected!\n\n"
        f"Hello {user_name},\n\n"
        f"🚨 *Unusual power consumption* detected on your device *{device_name}*:\n"
        f"   • Current load : *{watts:.0f} W* (threshold: {threshold_watts:.0f} W)\n"
        f"   • Today's usage: *{kwh_today:.3f} kWh*\n"
        f"   • Today's cost : *₹{cost_today:.2f}*\n\n"
        f"Check your GridGuard dashboard for details.\n"
        f"🔗 http://localhost:5173/alerts\n\n"
        f"_GridGuard – Monitor. Analyse. Save._"
    )


def build_daily_summary_message(
    user_name: str,
    kwh: float,
    cost: float,
    anomalies: int,
    vs_avg_pct: float,
) -> str:
    trend = "📈 higher" if vs_avg_pct > 0 else "📉 lower"
    emoji = "🚨" if anomalies > 0 else "✅"
    return (
        f"📊 *GridGuard Daily Summary*\n\n"
        f"Hello {user_name}, here's your energy report:\n\n"
        f"   • Total consumption : *{kwh:.3f} kWh*\n"
        f"   • Total cost        : *₹{cost:.2f}*\n"
        f"   • vs 7-day average  : *{abs(vs_avg_pct):.1f}% {trend}*\n"
        f"   {emoji} Anomalies detected : *{anomalies}*\n\n"
        f"_GridGuard – Monitor. Analyse. Save._"
    )


def build_high_usage_message(
    user_name: str,
    kwh_today: float,
    avg_kwh: float,
    pct_above: float,
    cost_today: float,
) -> str:
    return (
        f"📈 *GridGuard Alert* — High Usage Day\n\n"
        f"Hello {user_name},\n\n"
        f"Today's electricity use is *{pct_above:.0f}% higher* than your recent days "
        f"(same time of day):\n"
        f"   • Today so far : *{kwh_today:.2f} kWh* (₹{cost_today:.2f})\n"
        f"   • Usual        : *{avg_kwh:.2f} kWh*\n\n"
        f"Check for appliances left on. http://localhost:5173/alerts"
    )


def build_unoccupied_message(
    user_name: str,
    location: str,
    appliance: str,
    watts: float,
    minutes: int,
) -> str:
    return (
        f"🚨 *GridGuard Alert* — Room Empty, Appliance ON\n\n"
        f"Hello {user_name},\n\n"
        f"*{location}* has had nobody inside for *{minutes}+ min*, but *{appliance}* "
        f"is still running (*{watts:.0f} W*).\n\n"
        f"Please switch it off to avoid wasting electricity."
    )


def build_unoccupied_voice_script(location: str, appliance: str, minutes: int) -> str:
    return (
        f"Hello. This is GridGuard energy alert. "
        f"{location} has been empty for {minutes} minutes, "
        f"but {appliance} is still switched on. "
        f"Please turn it off."
    )
