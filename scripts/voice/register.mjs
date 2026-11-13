// Lets Node import the app's Vite-style modules (extensionless relative imports).
import { register } from 'node:module';
register('./hooks.mjs', import.meta.url);
