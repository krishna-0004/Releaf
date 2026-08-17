// utils/passport.mjs
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
const requiredEnv = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_CALLBACK_URL",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`${key} is not configured`);
  }
}

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      passReqToCallback: false,
    },

    async (
      _accessToken,
      _refreshToken,
      profile,
      done,
    ) => {
      try {
        const email = profile.emails?.[0]?.value?.trim().toLowerCase();

        if (!email) {
          return done(
            new Error("Google account does not provide an email"),
          );
        }

        const emailVerified = profile._json?.email_verified === true;

        if (!emailVerified) {
          return done(
            new Error("Google email is not verified"),
          );
        }

        return done(null, {
          provider: "google",
          providerId: profile.id,
          email,
          name: profile.displayName?.trim() || "",
          emailVerified: true,
        });
      } catch (err) {
        return done(err);
      }
    },
  ),
);

export default passport;