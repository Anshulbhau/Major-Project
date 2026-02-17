const { jwtVerify, createRemoteJWKSet } = require("jose");

const jwksUrl = new URL(
  (process.env.SUPABASE_URL || "").replace(/\/$/, "") +
    "/auth/v1/.well-known/jwks.json"
);

// Remote JWKS set
const remoteJWKSet = createRemoteJWKSet(jwksUrl);

async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, remoteJWKSet, {
      issuer:
        (process.env.SUPABASE_URL || "").replace(/\/$/, "") + "/auth/v1",
    });
    return payload;
  } catch (err) {
    console.error("JWT verify failed:", err);
    return null;
  }
}

exports.requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

    if (!token) return res.status(401).json({ error: "Missing token" });

    const payload = await verifyToken(token);

    if (!payload) return res.status(401).json({ error: "Invalid token" });

    req.user = {
      id: payload.sub,
      email: payload.email,
    };

    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Auth middleware error" });
  }
};
