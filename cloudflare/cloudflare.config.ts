import { defineConfig } from "wrangler";

export default defineConfig({
  name: "calculator-tng-updates",
  main: "src/worker.js",
  compatibility_date: "2026-12-15",
  compatibility_flags: ["nodejs_compat"],
  routes: [],
  d1_databases: [
    {
      binding: "RELEASES_DB",
      database_name: "calculator_tng_releases",
      database_id: "2ab92d2a-9a5f-47c2-8b92-e07f28d494f9",
      migrations_dir: "migrations",
    },
  ],
});