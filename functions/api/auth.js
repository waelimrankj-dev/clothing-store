// تسجيل الدخول للوحة التحكم — الخطوة 1: تحويل المستخدم لصفحة موافقة GitHub
// يحتاج متغير البيئة GITHUB_CLIENT_ID في إعدادات Cloudflare Pages

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID غير مضبوط في إعدادات Cloudflare", { status: 500 });
  }

  const url = new URL(request.url);
  const state = crypto.randomUUID();

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${url.origin}/api/callback`);
  // المستودع عام، فتكفي صلاحية المستودعات العامة. إذا جعلته خاصاً غيّرها إلى "repo"
  authorize.searchParams.set("scope", env.GITHUB_SCOPE || "public_repo");
  authorize.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "Set-Cookie": `oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
