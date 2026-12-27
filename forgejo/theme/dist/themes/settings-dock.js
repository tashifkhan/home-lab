/* Settings dock for git.taf.sh, the forge twin of the one on taf.sh: theme
   mode, the theme families and their colors, haptics and reduced motion in one
   panel, a bottom sheet on phones. It sits
   bottom-right rather than bottom-left as on taf.sh, because on the left the
   folded button covered the file icons in every repo listing.

   Guests keep every choice in localStorage. Signed-in users post the theme to
   Forgejo's own appearance setting so it follows them; haptics and motion stay
   per browser either way. header.tmpl restores all of it before first paint. */

(() => {
  const KEY = "crt-theme";
  const HAPTICS_KEY = "crt-haptics";
  const MOTION_KEY = "crt-reduce-motion";

  // Filled in by build.mjs from colors.mjs:
  // { id, label, font, colors: [{ id, name, group?, groupName?, mode?, pair?,
  //   slugs: { light, dark }, light: [paper, ink, accent], dark: [...] }] }.
  // A color with a mode exists only there and shows its pair in the other:
  // Catppuccin's Mocha is Latte by day.
  const FAMILIES = [{"id":"taf","label":"taf.sh","font":"\"Inter Tight Variable\", \"Inter Variable\", sans-serif","colors":[{"id":"teal","name":"Teal","slugs":{"light":"taf-light","dark":"taf-dark"},"light":["#f6f1e9","#171615","#0f7a6c"],"dark":["#0e0d0d","#f2f1f0","#4fd1c5"]},{"id":"amber","name":"Amber","slugs":{"light":"taf-amber-light","dark":"taf-amber-dark"},"light":["#f6f1e9","#171615","#b45309"],"dark":["#0e0d0d","#f2f1f0","#fbbf24"]},{"id":"indigo","name":"Indigo","slugs":{"light":"taf-indigo-light","dark":"taf-indigo-dark"},"light":["#f6f1e9","#171615","#4338ca"],"dark":["#0e0d0d","#f2f1f0","#a5b4fc"]},{"id":"rose","name":"Rose","slugs":{"light":"taf-rose-light","dark":"taf-rose-dark"},"light":["#f6f1e9","#171615","#be123c"],"dark":["#0e0d0d","#f2f1f0","#fda4af"]}]},{"id":"dump","label":"Dump / zine","font":"\"Anton\", \"IBM Plex Sans\", sans-serif","colors":[{"id":"ink","name":"Ink","slugs":{"light":"dump-light","dark":"dump-dark"},"light":["#f6f3ea","#191713","#f2e14c"],"dark":["#0c0e11","#f0f3f6","#f5d033"]},{"id":"pink","name":"Pink","slugs":{"light":"dump-pink-light","dark":"dump-pink-dark"},"light":["#f6f3ea","#191713","#eb5684"],"dark":["#0c0e11","#f0f3f6","#ff578f"]},{"id":"blue","name":"Blue pen","slugs":{"light":"dump-blue-light","dark":"dump-blue-dark"},"light":["#f6f3ea","#191713","#1d4ed8"],"dark":["#0c0e11","#f0f3f6","#7aa2ff"]},{"id":"moss","name":"Moss","slugs":{"light":"dump-moss-light","dark":"dump-moss-dark"},"light":["#f6f3ea","#191713","#1f7a4c"],"dark":["#0c0e11","#f0f3f6","#34d399"]},{"id":"rust","name":"Rust","slugs":{"light":"dump-rust-light","dark":"dump-rust-dark"},"light":["#f6f3ea","#191713","#c2410c"],"dark":["#0c0e11","#f0f3f6","#fb923c"]}]},{"id":"sleeck","label":"sleeck","font":"\"Space Mono\", ui-monospace, monospace","colors":[{"id":"lavender","name":"Lavender and lime","slugs":{"light":"sleeck-light","dark":"sleeck-dark"},"light":["#e0d6ff","#000000","#c4f042"],"dark":["#1a1333","#e8e0ff","#c4f042"]},{"id":"sand","name":"Sand and tangerine","slugs":{"light":"sleeck-sand-light","dark":"sleeck-sand-dark"},"light":["#efe6d5","#0a0714","#ff6a1f"],"dark":["#1c1610","#f6ecda","#ff6a1f"]},{"id":"fog","name":"Fog and coral","slugs":{"light":"sleeck-fog-light","dark":"sleeck-fog-dark"},"light":["#e2e6ea","#0a0714","#ff4f6d"],"dark":["#13171b","#e9eef3","#ff4f6d"]},{"id":"sage","name":"Sage and lemon","slugs":{"light":"sleeck-sage-light","dark":"sleeck-sage-dark"},"light":["#dfe6d6","#0a0714","#f2d93b"],"dark":["#141811","#eaf1e0","#f2d93b"]}]},{"id":"simple","label":"Simple","font":"\"Lexend Variable\", ui-sans-serif, sans-serif","colors":[{"id":"orange","name":"Orange","slugs":{"light":"simple-light","dark":"simple-dark"},"light":["#e8ebed","#3f3f3f","#c94f1f"],"dark":["#09090f","#dce1ec","#ff7a45"]},{"id":"blue","name":"Blue","slugs":{"light":"simple-blue-light","dark":"simple-blue-dark"},"light":["#e8ebed","#3f3f3f","#1d4ed8"],"dark":["#09090f","#dce1ec","#60a5fa"]},{"id":"violet","name":"Violet","slugs":{"light":"simple-violet-light","dark":"simple-violet-dark"},"light":["#e8ebed","#3f3f3f","#6d28d9"],"dark":["#09090f","#dce1ec","#a78bfa"]},{"id":"rose","name":"Rose","slugs":{"light":"simple-rose-light","dark":"simple-rose-dark"},"light":["#e8ebed","#3f3f3f","#be123c"],"dark":["#09090f","#dce1ec","#fb7185"]}]},{"id":"bubblegum","label":"Bubblegum","font":"\"Antic\", ui-sans-serif, sans-serif","colors":[{"id":"pink","name":"Pink","slugs":{"light":"bubblegum-light","dark":"bubblegum-dark"},"light":["#f6e6ee","#5b5555","#b23e73"],"dark":["#12242e","#f0e6eb","#f5d033"]},{"id":"grape","name":"Grape","slugs":{"light":"bubblegum-grape-light","dark":"bubblegum-grape-dark"},"light":["#ece6f7","#4d4747","#7447bd"],"dark":["#1b1830","#f0e6eb","#c9b3f7"]},{"id":"mint","name":"Mint","slugs":{"light":"bubblegum-mint-light","dark":"bubblegum-mint-dark"},"light":["#e0f2ea","#4d4747","#23785a"],"dark":["#0f2620","#f0e6eb","#96e6c6"]},{"id":"sherbet","name":"Sherbet","slugs":{"light":"bubblegum-sherbet-light","dark":"bubblegum-sherbet-dark"},"light":["#ffeadb","#4d4747","#b84f17"],"dark":["#2a1a18","#f0e6eb","#ffbe9d"]}]},{"id":"sketch","label":"Sketch","font":"\"Kalam\", \"Recursive Mono Casual\", cursive","colors":[{"id":"blue","name":"Blue pen","slugs":{"light":"sketch-light","dark":"sketch-dark"},"light":["#ffffff","#111111","#2447c7"],"dark":["#17181b","#ecebe7","#93a8ff"]},{"id":"red","name":"Red pen","slugs":{"light":"sketch-red-light","dark":"sketch-red-dark"},"light":["#ffffff","#111111","#c0301c"],"dark":["#17181b","#ecebe7","#ff9b85"]},{"id":"green","name":"Green pen","slugs":{"light":"sketch-green-light","dark":"sketch-green-dark"},"light":["#ffffff","#111111","#17713a"],"dark":["#17181b","#ecebe7","#7ee2a8"]},{"id":"pencil","name":"Pencil","slugs":{"light":"sketch-pencil-light","dark":"sketch-pencil-dark"},"light":["#ffffff","#111111","#3d3b38"],"dark":["#17181b","#ecebe7","#d6d3cb"]}]},{"id":"blueprint","label":"Blueprint","font":"\"Space Mono\", ui-monospace, monospace","colors":[{"id":"cyanotype","name":"Cyanotype","slugs":{"light":"blueprint-light","dark":"blueprint-dark"},"light":["#eaf0f7","#0d2340","#1d4ed8"],"dark":["#0b2545","#e6f0ff","#7cc4ff"]},{"id":"sepia","name":"Sepia print","slugs":{"light":"blueprint-sepia-light","dark":"blueprint-sepia-dark"},"light":["#f4ecdd","#3b2814","#8f4a16"],"dark":["#2a1c10","#f6e9d3","#f0b26b"]},{"id":"mat","name":"Cutting mat","slugs":{"light":"blueprint-mat-light","dark":"blueprint-mat-dark"},"light":["#e9f3ed","#0c3020","#13714a"],"dark":["#0b3323","#e5f7ed","#7fe3ae"]},{"id":"graphite","name":"Graphite","slugs":{"light":"blueprint-graphite-light","dark":"blueprint-graphite-dark"},"light":["#eeefef","#1e2124","#3a4047"],"dark":["#1b1d20","#eef0f2","#d5dae0"]}]},{"id":"terminal","label":"CodeTrace","font":"\"Space Grotesk Variable\", ui-sans-serif, system-ui, sans-serif","colors":[{"id":"indigo","name":"Indigo","slugs":{"light":"terminal-light","dark":"terminal-dark"},"light":["#f7f7f9","#0b0b0e","#4f56e8"],"dark":["#050506","#f3f4f6","#7c83ff"]},{"id":"leetcode","name":"LeetCode","slugs":{"light":"terminal-leetcode-light","dark":"terminal-leetcode-dark"},"light":["#f7f7f9","#0b0b0e","#b45309"],"dark":["#050506","#f3f4f6","#ffa116"]},{"id":"codeforces","name":"Codeforces","slugs":{"light":"terminal-codeforces-light","dark":"terminal-codeforces-dark"},"light":["#f7f7f9","#0b0b0e","#1769c0"],"dark":["#050506","#f3f4f6","#1f8ef1"]},{"id":"gfg","name":"GeeksforGeeks","slugs":{"light":"terminal-gfg-light","dark":"terminal-gfg-dark"},"light":["#f7f7f9","#0b0b0e","#15803d"],"dark":["#050506","#f3f4f6","#2db55d"]},{"id":"tuf","name":"takeUforward","slugs":{"light":"terminal-tuf-light","dark":"terminal-tuf-dark"},"light":["#f7f7f9","#0b0b0e","#c2410c"],"dark":["#050506","#f3f4f6","#ff7a3d"]},{"id":"codechef","name":"CodeChef","slugs":{"light":"terminal-codechef-light","dark":"terminal-codechef-dark"},"light":["#f7f7f9","#0b0b0e","#7a5a3f"],"dark":["#050506","#f3f4f6","#b08968"]}]},{"id":"fleet","label":"Fleet","font":"\"Inter Variable\", ui-sans-serif, system-ui, sans-serif","colors":[{"id":"blue","name":"Fleet","slugs":{"light":"fleet-light","dark":"fleet-dark"},"light":["#e9eaee","#1f2024","#2d65ca"],"dark":["#090909","#dfe0e3","#5b8be5"]},{"id":"purple","name":"Fleet Purple","slugs":{"light":"fleet-purple-light","dark":"fleet-purple-dark"},"light":["#ece7f5","#211c2e","#7e46b8"],"dark":["#13101a","#dfe0e3","#a777d2"]},{"id":"teal","name":"Teal","slugs":{"light":"fleet-teal-light","dark":"fleet-teal-dark"},"light":["#e9eaee","#1f2024","#0a756e"],"dark":["#090909","#dfe0e3","#93cfcc"]},{"id":"orchid","name":"Orchid","slugs":{"light":"fleet-orchid-light","dark":"fleet-orchid-dark"},"light":["#e9eaee","#1f2024","#a8399f"],"dark":["#090909","#dfe0e3","#d697d6"]},{"id":"sand","name":"Sand","slugs":{"light":"fleet-sand-light","dark":"fleet-sand-dark"},"light":["#e9eaee","#1f2024","#8a5a00"],"dark":["#090909","#dfe0e3","#e4c894"]}]},{"id":"zed","label":"Zed","font":"\"IBM Plex Sans\", ui-sans-serif, sans-serif","colors":[{"id":"one","name":"One","slugs":{"light":"zed-light","dark":"zed-dark"},"light":["#fafafa","#242529","#5c78e2"],"dark":["#282c33","#dce0e5","#74ade8"]},{"id":"ayu","name":"Ayu","slugs":{"light":"zed-ayu-light","dark":"zed-ayu-dark"},"light":["#fcfcfc","#5c6166","#3998dc"],"dark":["#0d1016","#bfbdb6","#5ac1fe"]},{"id":"mirage","name":"Ayu Mirage","mode":"dark","pair":"ayu","slugs":{"light":"zed-ayu-light","dark":"zed-mirage-dark"},"light":["#fcfcfc","#5c6166","#3998dc"],"dark":["#242835","#cccac2","#72cffe"]},{"id":"gruvbox","name":"Gruvbox","slugs":{"light":"zed-gruvbox-light","dark":"zed-gruvbox-dark"},"light":["#fbf1c7","#282828","#0b6678"],"dark":["#282828","#fbf1c7","#83a598"]},{"id":"gruvbox-hard","name":"Gruvbox Hard","slugs":{"light":"zed-gruvbox-hard-light","dark":"zed-gruvbox-hard-dark"},"light":["#f9f5d7","#282828","#0b6678"],"dark":["#1d2021","#fbf1c7","#83a598"]},{"id":"gruvbox-soft","name":"Gruvbox Soft","slugs":{"light":"zed-gruvbox-soft-light","dark":"zed-gruvbox-soft-dark"},"light":["#f2e5bc","#282828","#0b6678"],"dark":["#32302f","#fbf1c7","#83a598"]}]},{"id":"catppuccin","label":"Catppuccin","font":"\"Lexend Variable\", \"DM Sans\", sans-serif","colors":[{"id":"mocha-mauve","name":"Mocha mauve","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-mauve","slugs":{"light":"catppuccin-light","dark":"catppuccin-dark"},"light":["#eff1f5","#4c4f69","#8839ef"],"dark":["#1e1e2e","#cdd6f4","#cba6f7"]},{"id":"mocha-pink","name":"Mocha pink","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-pink","slugs":{"light":"catppuccin-latte-pink-light","dark":"catppuccin-mocha-pink-dark"},"light":["#eff1f5","#4c4f69","#c965af"],"dark":["#1e1e2e","#cdd6f4","#f5c2e7"]},{"id":"mocha-red","name":"Mocha red","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-red","slugs":{"light":"catppuccin-latte-red-light","dark":"catppuccin-mocha-red-dark"},"light":["#eff1f5","#4c4f69","#d20f39"],"dark":["#1e1e2e","#cdd6f4","#f38ba8"]},{"id":"mocha-peach","name":"Mocha peach","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-peach","slugs":{"light":"catppuccin-latte-peach-light","dark":"catppuccin-mocha-peach-dark"},"light":["#eff1f5","#4c4f69","#ea5c0a"],"dark":["#1e1e2e","#cdd6f4","#fab387"]},{"id":"mocha-green","name":"Mocha green","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-green","slugs":{"light":"catppuccin-latte-green-light","dark":"catppuccin-mocha-green-dark"},"light":["#eff1f5","#4c4f69","#3f9d2a"],"dark":["#1e1e2e","#cdd6f4","#a6e3a1"]},{"id":"mocha-teal","name":"Mocha teal","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-teal","slugs":{"light":"catppuccin-latte-teal-light","dark":"catppuccin-mocha-teal-dark"},"light":["#eff1f5","#4c4f69","#179299"],"dark":["#1e1e2e","#cdd6f4","#94e2d5"]},{"id":"mocha-blue","name":"Mocha blue","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-blue","slugs":{"light":"catppuccin-latte-blue-light","dark":"catppuccin-mocha-blue-dark"},"light":["#eff1f5","#4c4f69","#1e66f5"],"dark":["#1e1e2e","#cdd6f4","#89b4fa"]},{"id":"mocha-lavender","name":"Mocha lavender","group":"mocha","groupName":"Mocha","mode":"dark","pair":"latte-lavender","slugs":{"light":"catppuccin-latte-lavender-light","dark":"catppuccin-mocha-lavender-dark"},"light":["#eff1f5","#4c4f69","#6b7fee"],"dark":["#1e1e2e","#cdd6f4","#b4befe"]},{"id":"macchiato-mauve","name":"Macchiato mauve","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-mauve","slugs":{"light":"catppuccin-light","dark":"catppuccin-macchiato-mauve-dark"},"light":["#eff1f5","#4c4f69","#8839ef"],"dark":["#24273a","#cad3f5","#c6a0f6"]},{"id":"macchiato-pink","name":"Macchiato pink","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-pink","slugs":{"light":"catppuccin-latte-pink-light","dark":"catppuccin-macchiato-pink-dark"},"light":["#eff1f5","#4c4f69","#c965af"],"dark":["#24273a","#cad3f5","#f5bde6"]},{"id":"macchiato-red","name":"Macchiato red","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-red","slugs":{"light":"catppuccin-latte-red-light","dark":"catppuccin-macchiato-red-dark"},"light":["#eff1f5","#4c4f69","#d20f39"],"dark":["#24273a","#cad3f5","#ed8796"]},{"id":"macchiato-peach","name":"Macchiato peach","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-peach","slugs":{"light":"catppuccin-latte-peach-light","dark":"catppuccin-macchiato-peach-dark"},"light":["#eff1f5","#4c4f69","#ea5c0a"],"dark":["#24273a","#cad3f5","#f5a97f"]},{"id":"macchiato-green","name":"Macchiato green","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-green","slugs":{"light":"catppuccin-latte-green-light","dark":"catppuccin-macchiato-green-dark"},"light":["#eff1f5","#4c4f69","#3f9d2a"],"dark":["#24273a","#cad3f5","#a6da95"]},{"id":"macchiato-teal","name":"Macchiato teal","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-teal","slugs":{"light":"catppuccin-latte-teal-light","dark":"catppuccin-macchiato-teal-dark"},"light":["#eff1f5","#4c4f69","#179299"],"dark":["#24273a","#cad3f5","#8bd5ca"]},{"id":"macchiato-blue","name":"Macchiato blue","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-blue","slugs":{"light":"catppuccin-latte-blue-light","dark":"catppuccin-macchiato-blue-dark"},"light":["#eff1f5","#4c4f69","#1e66f5"],"dark":["#24273a","#cad3f5","#8aadf4"]},{"id":"macchiato-lavender","name":"Macchiato lavender","group":"macchiato","groupName":"Macchiato","mode":"dark","pair":"latte-lavender","slugs":{"light":"catppuccin-latte-lavender-light","dark":"catppuccin-macchiato-lavender-dark"},"light":["#eff1f5","#4c4f69","#6b7fee"],"dark":["#24273a","#cad3f5","#b7bdf8"]},{"id":"frappe-mauve","name":"Frappé mauve","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-mauve","slugs":{"light":"catppuccin-light","dark":"catppuccin-frappe-mauve-dark"},"light":["#eff1f5","#4c4f69","#8839ef"],"dark":["#303446","#c6d0f5","#ca9ee6"]},{"id":"frappe-pink","name":"Frappé pink","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-pink","slugs":{"light":"catppuccin-latte-pink-light","dark":"catppuccin-frappe-pink-dark"},"light":["#eff1f5","#4c4f69","#c965af"],"dark":["#303446","#c6d0f5","#f4b8e4"]},{"id":"frappe-red","name":"Frappé red","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-red","slugs":{"light":"catppuccin-latte-red-light","dark":"catppuccin-frappe-red-dark"},"light":["#eff1f5","#4c4f69","#d20f39"],"dark":["#303446","#c6d0f5","#e78284"]},{"id":"frappe-peach","name":"Frappé peach","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-peach","slugs":{"light":"catppuccin-latte-peach-light","dark":"catppuccin-frappe-peach-dark"},"light":["#eff1f5","#4c4f69","#ea5c0a"],"dark":["#303446","#c6d0f5","#ef9f76"]},{"id":"frappe-green","name":"Frappé green","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-green","slugs":{"light":"catppuccin-latte-green-light","dark":"catppuccin-frappe-green-dark"},"light":["#eff1f5","#4c4f69","#3f9d2a"],"dark":["#303446","#c6d0f5","#a6d189"]},{"id":"frappe-teal","name":"Frappé teal","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-teal","slugs":{"light":"catppuccin-latte-teal-light","dark":"catppuccin-frappe-teal-dark"},"light":["#eff1f5","#4c4f69","#179299"],"dark":["#303446","#c6d0f5","#81c8be"]},{"id":"frappe-blue","name":"Frappé blue","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-blue","slugs":{"light":"catppuccin-latte-blue-light","dark":"catppuccin-frappe-blue-dark"},"light":["#eff1f5","#4c4f69","#1e66f5"],"dark":["#303446","#c6d0f5","#8caaee"]},{"id":"frappe-lavender","name":"Frappé lavender","group":"frappe","groupName":"Frappé","mode":"dark","pair":"latte-lavender","slugs":{"light":"catppuccin-latte-lavender-light","dark":"catppuccin-frappe-lavender-dark"},"light":["#eff1f5","#4c4f69","#6b7fee"],"dark":["#303446","#c6d0f5","#babbf1"]},{"id":"latte-mauve","name":"Latte mauve","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-mauve","slugs":{"light":"catppuccin-light","dark":"catppuccin-dark"},"light":["#eff1f5","#4c4f69","#8839ef"],"dark":["#1e1e2e","#cdd6f4","#cba6f7"]},{"id":"latte-pink","name":"Latte pink","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-pink","slugs":{"light":"catppuccin-latte-pink-light","dark":"catppuccin-mocha-pink-dark"},"light":["#eff1f5","#4c4f69","#c965af"],"dark":["#1e1e2e","#cdd6f4","#f5c2e7"]},{"id":"latte-red","name":"Latte red","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-red","slugs":{"light":"catppuccin-latte-red-light","dark":"catppuccin-mocha-red-dark"},"light":["#eff1f5","#4c4f69","#d20f39"],"dark":["#1e1e2e","#cdd6f4","#f38ba8"]},{"id":"latte-peach","name":"Latte peach","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-peach","slugs":{"light":"catppuccin-latte-peach-light","dark":"catppuccin-mocha-peach-dark"},"light":["#eff1f5","#4c4f69","#ea5c0a"],"dark":["#1e1e2e","#cdd6f4","#fab387"]},{"id":"latte-green","name":"Latte green","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-green","slugs":{"light":"catppuccin-latte-green-light","dark":"catppuccin-mocha-green-dark"},"light":["#eff1f5","#4c4f69","#3f9d2a"],"dark":["#1e1e2e","#cdd6f4","#a6e3a1"]},{"id":"latte-teal","name":"Latte teal","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-teal","slugs":{"light":"catppuccin-latte-teal-light","dark":"catppuccin-mocha-teal-dark"},"light":["#eff1f5","#4c4f69","#179299"],"dark":["#1e1e2e","#cdd6f4","#94e2d5"]},{"id":"latte-blue","name":"Latte blue","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-blue","slugs":{"light":"catppuccin-latte-blue-light","dark":"catppuccin-mocha-blue-dark"},"light":["#eff1f5","#4c4f69","#1e66f5"],"dark":["#1e1e2e","#cdd6f4","#89b4fa"]},{"id":"latte-lavender","name":"Latte lavender","group":"latte","groupName":"Latte","mode":"light","pair":"mocha-lavender","slugs":{"light":"catppuccin-latte-lavender-light","dark":"catppuccin-mocha-lavender-dark"},"light":["#eff1f5","#4c4f69","#6b7fee"],"dark":["#1e1e2e","#cdd6f4","#b4befe"]}]},{"id":"meow","label":"Meow","font":"\"Lexend Variable\", \"DM Sans\", sans-serif","colors":[{"id":"ginger","name":"Ginger","slugs":{"light":"meow-light","dark":"meow-dark"},"light":["#fff4e8","#3a2416","#b14f0e"],"dark":["#1b1410","#f7e9dc","#ffa45c"]},{"id":"smoke","name":"Russian blue","slugs":{"light":"meow-smoke-light","dark":"meow-smoke-dark"},"light":["#edf0f4","#222a35","#48648a"],"dark":["#14181e","#e6ebf2","#9dbce6"]},{"id":"siamese","name":"Siamese","slugs":{"light":"meow-siamese-light","dark":"meow-siamese-dark"},"light":["#f7efe4","#33241b","#1f6f9c"],"dark":["#1d1612","#f4eadf","#7cc9f2"]},{"id":"tuxedo","name":"Tuxedo","slugs":{"light":"meow-tuxedo-light","dark":"meow-tuxedo-dark"},"light":["#f5f5f4","#1a1a1a","#ff8fb1"],"dark":["#0f0f10","#f4f4f2","#ff8fb1"]}]},{"id":"material","label":"Material","font":"\"Google Sans Flex Variable\", \"Google Sans Flex\", ui-sans-serif, sans-serif","colors":[{"id":"purple","name":"Purple","slugs":{"light":"material-purple-light","dark":"material-purple-dark"},"light":["#fdf7ff","#1d1b20","#6750a4"],"dark":["#141218","#e6e0e9","#cfbdfe"]},{"id":"blue","name":"Blue","slugs":{"light":"material-blue-light","dark":"material-blue-dark"},"light":["#faf8ff","#1a1b21","#0b57d0"],"dark":["#121318","#e2e2e9","#b2c5ff"]},{"id":"teal","name":"Teal","slugs":{"light":"material-teal-light","dark":"material-teal-dark"},"light":["#f4fbfa","#161d1d","#006a6a"],"dark":["#0e1514","#dde4e3","#80d5d4"]},{"id":"green","name":"Green","slugs":{"light":"material-green-light","dark":"material-green-dark"},"light":["#f8faf0","#191d16","#386a20"],"dark":["#11140f","#e1e4d9","#a9d291"]},{"id":"amber","name":"Amber","slugs":{"light":"material-amber-light","dark":"material-amber-dark"},"light":["#fff8f5","#211a14","#8b5000"],"dark":["#19120c","#efe0d5","#fdb975"]},{"id":"red","name":"Red","slugs":{"light":"material-red-light","dark":"material-red-dark"},"light":["#fff8f7","#231918","#b3261e"],"dark":["#1a1110","#f1dedc","#ffb4aa"]},{"id":"rose","name":"Rose","slugs":{"light":"material-rose-light","dark":"material-rose-dark"},"light":["#fff8f8","#22191c","#984061"],"dark":["#191113","#efdfe1","#ffb0c8"]}]}];

  // Every icon is a 16px stroked SVG so they share one line weight.
  const svg = (body, size = 16) =>
    `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICONS = {
    system: svg('<rect x="1.5" y="2.5" width="13" height="9" rx="1"/><path d="M5.5 14h5M8 11.5V14"/>', 14),
    light: svg('<circle cx="8" cy="8" r="3.1"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.1 3.1l1.1 1.1M11.8 11.8l1.1 1.1M12.9 3.1l-1.1 1.1M4.2 11.8l-1.1 1.1"/>', 14),
    dark: svg('<path d="M13.4 9.6A5.8 5.8 0 0 1 6.4 2.6a5.8 5.8 0 1 0 7 7Z"/>', 14),
    chevron: svg('<path d="m4 6 4 4 4-4"/>', 14),
    check: svg('<path d="m3.5 8.5 3 3 6-7"/>', 12),
    haptics: svg('<rect x="5" y="2" width="6" height="12" rx="1.2"/><path d="M2.5 5.5v5M13.5 5.5v5"/>', 14),
    motion: svg('<path d="M1.5 8h3l1.5-3 2 6 1.5-3h5"/>', 14),
    palette: svg('<path d="M8 1.5a6.5 6.5 0 1 0 0 13c.9 0 1.4-.6 1.4-1.3 0-.8-.6-1.1-.6-1.8 0-.7.6-1.2 1.3-1.2h1.6a2.8 2.8 0 0 0 2.8-2.8C14.5 4.1 11.6 1.5 8 1.5Z"/><circle cx="4.8" cy="7.2" r=".8" fill="currentColor" stroke="none"/><circle cx="7" cy="4.5" r=".8" fill="currentColor" stroke="none"/><circle cx="10.3" cy="4.9" r=".8" fill="currentColor" stroke="none"/>', 13),
  };
  // Half ink, half highlight: stands for the whole panel without a label.
  const MARK =
    '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="var(--highlight)"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/></svg>';

  const root = document.documentElement;
  const signedIn = window.__crtSignedIn === true;
  const prefersLight = matchMedia("(prefers-color-scheme: light)");
  const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const assetBase = document.currentScript ? new URL(".", document.currentScript.src).href : "/assets/themes/";

  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {}
    },
  };

  /* ---- state ---- */

  const familyOf = (id) => FAMILIES.find((f) => f.id === id) || FAMILIES[0];
  const colorOf = (family) => family.colors.find((c) => c.id === state.colors[family.id]) || family.colors[0];

  function parseSlug(slug) {
    const mode = /-(light|dark)$/.exec(slug || "")?.[1];
    if (!mode) return null;
    for (const family of FAMILIES) {
      const matches = family.colors.filter((c) => c.slugs[mode] === slug);
      // Latte's stylesheet is also every other flavour's light half.
      const color = matches.find((c) => c.mode === mode) || matches[0];
      if (color) return { family: family.id, colors: { [family.id]: color.id }, mode };
    }
    return null;
  }

  function readGuest() {
    try {
      const stored = JSON.parse(store.get(KEY) || "null");
      if (stored && typeof stored.family === "string") {
        // Before every family had colors, only Material did, as `seed`.
        return { family: stored.family, mode: stored.mode, colors: stored.colors || (stored.seed ? { material: stored.seed } : {}) };
      }
    } catch {}
    return null;
  }

  const initial = (!signedIn && readGuest()) || parseSlug(root.dataset.theme) || { family: "taf", colors: {}, mode: "light" };
  const state = { family: familyOf(initial.family).id, colors: initial.colors || {}, mode: initial.mode || "light" };

  const resolvedMode = () => (state.mode === "system" ? (prefersLight.matches ? "light" : "dark") : state.mode);
  const slugFor = () => colorOf(familyOf(state.family)).slugs[resolvedMode()];
  /** The color on screen, which for a one-mode color can be its pair. */
  const shownIn = (family) => {
    const color = colorOf(family);
    return color.mode && color.mode !== resolvedMode() ? family.colors.find((c) => c.id === color.pair) || color : color;
  };

  const systemReduce = () => systemMotion.matches;
  const motionReduced = () => root.hasAttribute("data-reduce-motion") || systemReduce();

  /* ---- haptics ---- */

  // web-haptics is fetched on the first touch, and only while haptics are on.
  // Starting the import on pointerdown leaves it loaded by the time the click
  // lands, which the iOS path needs: it rides on the tap's user activation.
  let engine;
  let loading;
  let lastPulse = -Infinity;
  let requests = 0;
  const loadHaptics = () =>
    (loading ??= import(new URL("web-haptics.js", assetBase).href)
      .then((mod) => (engine = new mod.WebHaptics({ debug: false, showSwitch: false })))
      .catch(() => undefined));

  function hapticsEnabled() {
    const saved = store.get(HAPTICS_KEY);
    if (saved !== null) return saved === "true";
    return !systemReduce();
  }

  function pulse(kind = "light") {
    requests++;
    if (document.visibilityState === "hidden" || !hapticsEnabled()) return;
    const now = performance.now();
    if (now - lastPulse < 100) return;
    lastPulse = now;
    const pattern = { selection: [{ duration: 4, intensity: 1 }], light: [{ duration: 6, intensity: 1 }], error: [{ duration: 10, intensity: 1 }] }[kind];
    try {
      if (engine) void engine.trigger(pattern).catch(() => {});
      else void loadHaptics();
    } catch {}
  }

  function installHaptics() {
    const controls = 'a[href], button, summary, [role="button"], [role="tab"], [role="switch"], [role="radio"], .ui.button, .ui.dropdown, .item';
    const quiet = '[disabled], [aria-disabled="true"], [inert], .disabled, [data-haptic="manual"]';
    document.addEventListener("pointerdown", () => hapticsEnabled() && void loadHaptics(), { capture: true, passive: true });
    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        if (!(event.target instanceof Element)) return;
        const control = event.target.closest(controls);
        if (!control || control.closest(quiet)) return;
        const kind = control.matches('summary, [role="tab"], [role="switch"], [role="radio"], [aria-pressed], [aria-expanded], .ui.dropdown') ? "selection" : "light";
        const before = requests;
        setTimeout(() => requests === before && pulse(kind), 0);
      },
      true,
    );
    document.addEventListener("invalid", (event) => event.isTrusted && navigator.userActivation?.isActive && pulse("error"), true);
    const cancel = () => {
      engine?.cancel();
      lastPulse = -Infinity;
    };
    document.addEventListener("visibilitychange", () => document.hidden && cancel());
    addEventListener("pagehide", cancel);
  }

  /* ---- applying a theme ---- */

  // Swap the stylesheet only once the new one has loaded, so there is never a
  // frame with no theme at all.
  function swapStylesheet(slug) {
    const current = document.querySelector('link[rel="stylesheet"][href*="/assets/css/theme-"]');
    root.dataset.theme = slug;
    if (!current) return Promise.resolve();
    const url = new URL(current.href);
    url.pathname = url.pathname.replace(/theme-[^/]+\.css$/, `theme-${slug}.css`);
    if (url.href === current.href) return Promise.resolve();
    const next = current.cloneNode();
    next.href = url.href;
    return new Promise((resolve) => {
      const done = () => {
        current.remove();
        resolve();
      };
      next.addEventListener("load", done, { once: true });
      next.addEventListener("error", done, { once: true });
      current.after(next);
    });
  }

  /* The new palette grows out of the pressed control as a circle, the same
     reveal as taf.sh. Without view transitions it repaints in place. */
  function reveal(origin, update) {
    if (!document.startViewTransition || motionReduced() || root.hasAttribute("data-theme-switch")) return update();
    const box = origin.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.dataset.themeSwitch = "";
    try {
      document.startViewTransition(update).finished.finally(() => delete root.dataset.themeSwitch);
    } catch {
      delete root.dataset.themeSwitch;
      update();
    }
  }

  async function saveToAccount(slug) {
    const csrf = (window.config && window.config.csrfToken) || "";
    status("Saving to your account…");
    try {
      const headers = { "Content-Type": "application/x-www-form-urlencoded" };
      if (csrf) headers["x-csrf-token"] = csrf;
      const response = await fetch("/user/settings/appearance/theme", {
        method: "POST",
        credentials: "same-origin",
        headers,
        body: new URLSearchParams({ _csrf: csrf, theme: slug }),
      });
      if (!response.ok) throw new Error(String(response.status));
      status("Saved to your account.");
    } catch (error) {
      status(`Could not save (${error.message}). Showing it here only.`);
    }
  }

  function apply(origin) {
    const slug = slugFor();
    // `slugs` is for header.tmpl, which restores the theme before this file loads.
    if (!signedIn) store.set(KEY, JSON.stringify({ ...state, slugs: colorOf(familyOf(state.family)).slugs }));
    render();
    reveal(origin, () => swapStylesheet(slug));
    if (signedIn) void saveToAccount(slug);
    else status(`${familyOf(state.family).label}, ${shownIn(familyOf(state.family)).name}, ${state.mode === "system" ? `system (${resolvedMode()})` : resolvedMode()}. Saved in this browser.`);
  }

  /* ---- markup ---- */

  const el = (tag, props = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === "class") node.className = value;
      else if (key === "html") node.innerHTML = value;
      else if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  };

  let dock;
  let panel;
  let openBtn;
  let closeBtn;
  let statusNode;
  const status = (message) => statusNode && (statusNode.textContent = message);

  function switchButton(label, title, onToggle) {
    return el("button", {
      type: "button",
      role: "switch",
      class: "crt-dock__switch",
      "aria-checked": "false",
      "aria-label": label,
      title,
      "data-haptic": "manual",
      onclick: onToggle,
    }, [el("span", { class: "crt-dock__knob" })]);
  }

  function build() {
    const modes = el("div", { class: "crt-dock__modes", role: "radiogroup", "aria-label": "Color mode" });
    for (const [mode, label] of [["system", "System"], ["light", "Light"], ["dark", "Dark"]]) {
      modes.append(
        el("button", {
          type: "button",
          role: "radio",
          class: "crt-dock__mode",
          "aria-checked": "false",
          "data-mode": mode,
          "data-haptic": "manual",
          html: `${ICONS[mode]}<span>${label}</span>`,
          onclick: (event) => {
            pulse("selection");
            if (state.mode === mode) return;
            state.mode = mode;
            apply(event.currentTarget);
          },
        }),
      );
    }

    const grid = el("div", { class: "crt-dock__families", role: "radiogroup", "aria-label": "Theme" });
    for (const family of FAMILIES) {
      const card = el("button", {
        type: "button",
        role: "radio",
        class: "crt-dock__family",
        "aria-checked": "false",
        "data-family": family.id,
        "data-haptic": "manual",
        onclick: (event) => {
          pulse("selection");
          if (state.family === family.id) return;
          state.family = family.id;
          apply(event.currentTarget);
        },
      }, [
        el("span", { class: "crt-dock__sample", "aria-hidden": "true" }, [el("span", { text: "Aa" }), el("i")]),
        el("span", { class: "crt-dock__family-name", text: family.label }),
        el("span", { class: "crt-dock__tick", html: ICONS.check }),
      ]);
      card.style.setProperty("--sample-font", family.font);
      grid.append(card);
    }

    const flavours = el("div", { class: "crt-dock__flavours", role: "radiogroup", "aria-label": "Flavour", hidden: "" });
    const colors = el("div", { class: "crt-dock__colors", role: "radiogroup", "aria-label": "Color" });

    const hapticsSwitch = switchButton("Haptic feedback", "Vibrate on taps, on phones that support it", () => {
      const next = !hapticsEnabled();
      store.set(HAPTICS_KEY, String(next));
      if (next) {
        void loadHaptics();
        pulse("selection");
      } else engine?.cancel();
      render();
    });
    hapticsSwitch.dataset.switch = "haptics";

    const motionSwitch = switchButton("Reduce motion", "Turn off animations", () => {
      if (systemReduce()) return;
      pulse("selection");
      const next = !root.hasAttribute("data-reduce-motion");
      root.toggleAttribute("data-reduce-motion", next);
      store.set(MOTION_KEY, next ? "true" : null);
      render();
    });
    motionSwitch.dataset.switch = "motion";

    const toggleRow = (icon, label, control) =>
      el("div", { class: "crt-dock__toggle" }, [
        el("span", { class: "crt-dock__toggle-label", html: `${icon}<span>${label}</span>` }),
        control,
      ]);

    closeBtn = el("button", {
      type: "button",
      class: "crt-dock__icon-btn",
      "aria-label": "Collapse appearance settings",
      title: "Collapse",
      "data-haptic": "manual",
      html: ICONS.chevron,
      onclick: () => {
        pulse("selection");
        setExpanded(false, true);
      },
    });

    statusNode = el("p", { class: "crt-dock__status", "aria-live": "polite", text: signedIn ? "Theme follows your account." : "Saved in this browser." });

    panel = el("div", { id: "crt-dock-panel", class: "crt-dock__panel", role: "group", "aria-label": "Appearance and motion", hidden: "" }, [
      el("div", { class: "crt-dock__head" }, [el("span", { class: "crt-dock__eyebrow", html: `${MARK}<span>Appearance</span>` }), closeBtn]),
      modes,
      el("p", { class: "crt-dock__label", html: `${ICONS.palette}<span>Theme</span>` }),
      grid,
      el("p", { class: "crt-dock__label crt-dock__label--split", html: "<span>Color</span>" }, [el("b", { class: "crt-dock__color-name", "aria-live": "polite" })]),
      flavours,
      colors,
      el("div", { class: "crt-dock__toggles" }, [
        toggleRow(ICONS.haptics, "Haptics", hapticsSwitch),
        toggleRow(ICONS.motion, "Reduce motion", motionSwitch),
      ]),
      statusNode,
    ]);

    openBtn = el("button", {
      type: "button",
      class: "crt-dock__open",
      "aria-label": "Open appearance settings",
      "aria-controls": "crt-dock-panel",
      "aria-expanded": "false",
      title: "Appearance and motion",
      "data-haptic": "manual",
      html: MARK,
      onclick: () => {
        pulse("selection");
        setExpanded(true, true);
      },
    });

    dock = el("div", { class: "crt-dock", "data-settings-dock": "" }, [panel, openBtn]);
    document.body.append(dock);
    render();
    wire();
  }

  /** Picks a color of the current family. Mocha has no light half, so picking it in light mode turns the lights off. */
  function pickColor(color, origin) {
    pulse("selection");
    const flips = color.mode && color.mode !== resolvedMode();
    if (state.colors[state.family] === color.id && !flips) return;
    state.colors = { ...state.colors, [state.family]: color.id };
    if (flips) state.mode = color.mode;
    apply(origin);
  }

  function drawColors() {
    const mode = resolvedMode();
    for (const card of dock.querySelectorAll(".crt-dock__family")) {
      const [paper, ink, accent] = shownIn(familyOf(card.dataset.family))[mode];
      card.style.setProperty("--sample-paper", paper);
      card.style.setProperty("--sample-ink", ink);
      card.style.setProperty("--sample-accent", accent);
    }

    const family = familyOf(state.family);
    const shown = shownIn(family);
    const accent = shown.group ? shown.id.slice(shown.group.length + 1) : "";
    const flavours = dock.querySelector(".crt-dock__flavours");
    const row = dock.querySelector(".crt-dock__colors");
    // Redrawing replaces the pressed control, so put focus back on its twin.
    const box = [flavours, row].find((node) => node.contains(document.activeElement));
    const option = (className, color, on, props) =>
      el("button", { type: "button", role: "radio", class: className, "aria-checked": String(on), "data-haptic": "manual", title: color.name, onclick: (event) => pickColor(color, event.currentTarget), ...props });

    const groups = [...new Set(family.colors.flatMap((c) => c.group || []))].map((g) => family.colors.find((c) => c.id === `${g}-${accent}`) || family.colors.find((c) => c.group === g));
    flavours.hidden = groups.length === 0;
    flavours.replaceChildren(...groups.map((c) => option("crt-dock__flavour", c, c.group === shown.group, { text: c.groupName, title: c.groupName })));
    row.replaceChildren(
      ...family.colors
        .filter((c) => c.group === shown.group)
        .map((c) => {
          const [paper, , fill] = c[c.mode || mode];
          const button = option("crt-dock__color", c, c.id === shown.id, { "aria-label": c.name });
          button.style.setProperty("--swatch", `linear-gradient(135deg, ${paper} 0 50%, ${fill} 50% 100%)`);
          return button;
        }),
    );
    dock.querySelector(".crt-dock__color-name").textContent = shown.name;
    box?.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
  }

  function render() {
    if (!dock) return;
    const check = (selector, match) => dock.querySelectorAll(selector).forEach((node) => node.setAttribute("aria-checked", String(match(node))));
    check(".crt-dock__mode", (node) => node.dataset.mode === state.mode);
    check(".crt-dock__family", (node) => node.dataset.family === state.family);
    drawColors();

    dock.querySelector('[data-switch="haptics"]').setAttribute("aria-checked", String(hapticsEnabled()));
    const motion = dock.querySelector('[data-switch="motion"]');
    motion.setAttribute("aria-checked", String(motionReduced()));
    if (systemReduce()) {
      motion.setAttribute("aria-disabled", "true");
      motion.title = "Reduced by your system setting";
    } else {
      motion.removeAttribute("aria-disabled");
      motion.title = "Turn off animations";
    }
  }

  /* ---- open / closed ---- */

  let expanded = false;

  function setExpanded(next, moveFocus = false) {
    if (next === expanded) return;
    expanded = next;
    panel.hidden = !next;
    openBtn.hidden = next;
    openBtn.setAttribute("aria-expanded", String(next));
    if (next) render();
    if (moveFocus) (next ? panel.querySelector('[aria-checked="true"]') || closeBtn : openBtn).focus();
  }

  function wire() {
    // Folds away on an outside press or Escape, and steps aside while the
    // page is scrolling.
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (expanded && event.target instanceof Element && !event.target.closest("[data-settings-dock]")) setExpanded(false);
      },
      true,
    );
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && expanded) setExpanded(false, dock.contains(document.activeElement));
    });

    let settle = 0;
    let lastY = scrollY;
    addEventListener(
      "scroll",
      () => {
        if (Math.abs(scrollY - lastY) < 4) return;
        lastY = scrollY;
        if (dock.contains(document.activeElement) && expanded) return;
        dock.classList.add("is-away");
        setExpanded(false);
        clearTimeout(settle);
        settle = setTimeout(() => dock.classList.remove("is-away"), 220);
      },
      { passive: true },
    );

    prefersLight.addEventListener("change", () => {
      if (state.mode !== "system") return;
      if (signedIn) render();
      else void swapStylesheet(slugFor());
    });
    systemMotion.addEventListener("change", render);
    addEventListener("storage", (event) => {
      if (event.key === MOTION_KEY) root.toggleAttribute("data-reduce-motion", event.newValue === "true");
      if (event.key === KEY && !signedIn) {
        const next = readGuest();
        if (next) {
          Object.assign(state, next, { family: familyOf(next.family).id });
          void swapStylesheet(slugFor());
        }
      }
      render();
    });
  }

  installHaptics();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build, { once: true });
  else build();
})();
