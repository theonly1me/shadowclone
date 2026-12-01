export const config = { matcher: "/:path*" };

function expectedHeader() {
  const user = process.env.PROTOTYPE_USER;
  const password = process.env.PROTOTYPE_PASSWORD;
  if (!user || !password) return null;
  return `Basic ${btoa(`${user}:${password}`)}`;
}

export default function middleware(request) {
  const expected = expectedHeader();
  if (expected && request.headers.get("authorization") === expected) return undefined;
  return new Response("Sign in to see the shadowclone prototype.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="shadowclone prototype"' },
  });
}
