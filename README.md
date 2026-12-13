# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Deployment configuration

Build the frontend with `npm run build`. Set `VITE_API_URL` in the frontend build environment to the backend origin, such as `https://api.example.com`. If it is unset in development, the frontend uses `http://localhost:5000`.

Run the backend from the `server` directory with `npm start`. Configure `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, and `FRONTEND_URLS` in the hosting provider. `FRONTEND_URLS` is a comma-separated list of allowed frontend origins and is required in production. `PORT` is optional and defaults to `5000`.

For local setup, copy `server/.env.example` to `server/.env` and replace its placeholders. To create an initial admin, explicitly set `SEED_ADMIN=true`, provide `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters, and optionally set `ADMIN_NAME` and `ADMIN_PHONE`. Seeding skips an existing account without changing it. Turn `SEED_ADMIN` off after the initial account is created. Do not commit environment files.
