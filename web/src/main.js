/**
 * main
 * Entry point of the configuration SPA: mounts the app into index.html.
 *
 * @author   Franz Kugler / franz _AT_ franz _MINUS_ kugler _DOT_ de
 * @version  2.0
 * @created  15.8.2026
 * @updated  15.8.2026
 */
import './app.css';
// First, so <html> carries the chosen theme before anything is drawn.
import './lib/theme.svelte.js';
import { mount } from 'svelte';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app') });
