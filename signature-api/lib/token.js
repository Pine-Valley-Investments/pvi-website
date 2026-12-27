// Checks a Microsoft sign-in token: right signature, right tenant, right app, right permission.
const jwt = require("jsonwebtoken");
const jwksClient = require("jwks-rsa");

const REQUIRED_SCOPE = "access_as_user";

function microsoftKeys(tenantId) {
  const client = jwksClient({
    jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
    cache: true,
    cacheMaxAge: 24 * 60 * 60 * 1000,
    rateLimit: true,
    timeout: 5000,
  });
  return (header, done) =>
    client.getSigningKey(header.kid, (err, key) => (err ? done(err) : done(null, key.getPublicKey())));
}

// Resolves to the signed-in person's email. Rejects for anything else.
function createEmailReader({ tenantId, clientId, getKey = microsoftKeys(tenantId) }) {
  return (token) =>
    new Promise((resolve, reject) => {
      jwt.verify(
        token,
        getKey,
        {
          algorithms: ["RS256"],
          issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
          audience: clientId,
        },
        (err, claims) => {
          if (err) return reject(err);
          if (claims.tid !== tenantId) return reject(new Error("wrong tenant"));
          if (!String(claims.scp || "").split(" ").includes(REQUIRED_SCOPE)) {
            return reject(new Error("missing permission"));
          }
          const email = String(claims.preferred_username || "").trim().toLowerCase();
          if (!email) return reject(new Error("no email in token"));
          resolve(email);
        }
      );
    });
}

module.exports = { createEmailReader };
