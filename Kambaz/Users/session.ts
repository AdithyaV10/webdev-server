export const sessionCookieName = "kambaz_final.sid";

export function sessionCookie(production: boolean, sameOrigin: boolean) {
  return {
    httpOnly: true,
    sameSite: production && !sameOrigin ? "none" as const : "lax" as const,
    secure: production,
  };
}
