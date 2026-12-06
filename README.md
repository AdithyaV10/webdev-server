# Kambaz Quizzes server

Express and MongoDB API for the five-member Kambaz Quizzes project. Account access uses salted passwords and MongoDB-backed sessions. Quiz questions are embedded in the quiz, while student attempts preserve the quiz version and submitted grade separately.

**Course section** CS5610 21441 Web Development SEC 09 Fall 2026

- Adithya Varadarajan
- Jefferson David Kingston
- Santhosh Velayutham Venugopal
- Seshadri Veeraraghavan Vidyalakshmi
- Shawn Godfrey Thomas Sahaya Cruz

Install with `npm ci`, configure the variables in `.env.example` for an isolated MongoDB instance, then run `npm run seed` and `npm start`. Use `npm run build` for a no-emit TypeScript check. The insert-only seed keeps legacy fixtures and fictional passwords on loopback development databases. Production omits the legacy fixtures, including ADMIN, and requires a private `KAMBAZ_DEMO_PASSWORD` of at least 16 characters before connecting. Supply that value through the private environment for the seed command only.

The application requires the `kambaz_final` database. Tests may use `kambaz_final_test` with `SERVER_ENV=test` and a dedicated loopback instance. Supply a separate session secret through your environment. With the frontend same-origin API rewrite in production, set `KAMBAZ_SAME_ORIGIN` to `true` and configure `CLIENT_URL` with the public frontend origin.
