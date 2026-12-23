/**
 * Anti-FOUC (Flash of Unstyled Content) script injected as an inline <script>
 * in app/layout.tsx before React hydration.
 *
 * Reads the Zustand store from localStorage and applies the `dark` class to
 * <html> immediately, preventing a flash of the light theme for users who have
 * manually selected dark mode via ThemeToggle.
 *
 * Handles three theme values:
 *  - "dark"   → always apply dark class
 *  - "light"  → never apply dark class
 *  - "system" → apply dark class only when prefers-color-scheme: dark is active
 *
 * It needs no hash in the CSP. See lib/csp.ts.
 */
export const ANTI_FOUC_SCRIPT = `try{var s=localStorage.getItem('app-store');var t=s&&JSON.parse(s).state?.theme;if(t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}else if(t==='light'){document.documentElement.classList.add('light')}}catch(e){}`;
