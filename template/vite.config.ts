import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import reviews from "./scripts/reviews-plugin.mjs";

export default defineConfig({ plugins: [react(), reviews()] });
