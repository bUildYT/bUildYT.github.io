/* ============================================================
   bUild site — EVERYTHING you may want to change lives here.
   Edit, save, reload. No build step.

   status : "live"  -> price + "Get it on Gumroad" button
            "soon"  -> "Coming soon" + button to your Gumroad page
   price  : number (shown as €24.99). was: optional crossed-out price.
   url    : Gumroad link for the button.
   images : one path per slot. Leave "" to show the built-in
            animated demo (hero) or hide the slot (others).
   ============================================================ */
window.BUILD = {
  currency: "€",
  discord: "https://discord.gg/c6aPjYPDd",
  gumroad: "https://buildyt.gumroad.com",
  linktree: "https://linktr.ee/bUild.yt",        // the bUild logo top left opens this

  products: {
    clone: {
      status: "live",
      price: 24.99,
      was: null,
      url: "https://buildyt.gumroad.com/l/clonebuild",
      images: {
        hero: "",                                   // "" = live demo (press C M W Q)
        views: [                                    // small switches in the field: Live | these pictures
          "assets/img/clone-1.webp",
          "assets/img/clone-2.webp",
          "assets/img/clone-3.webp",
          "assets/img/how-3.webp",
        ],
        showcase: "assets/img/clone-1.webp",        // big picture under the hero
        gallery: [                                  // up to 6, "" entries are skipped
          "assets/img/clone-3.webp",
          "assets/img/clone-2.webp",
          "assets/img/clone-creature.webp",
        ],
        how: [                                      // the 3 steps: one piece / Shift D / creature
          "assets/img/how-1.webp",
          "assets/img/how-2.webp",
          "assets/img/how-3.webp",
        ],
      },
    },

    blend: {
      status: "live",
      price: 19.99,
      was: null,
      url: "https://buildyt.gumroad.com/l/blendbuild",
      images: { hero: "" },                         // "" = live demo
    },

    bake: {
      status: "live",
      price: 19.99,
      was: null,
      url: "https://buildyt.gumroad.com/l/bakebuild",
      images: {
        // before / after slider: high sculpt left, baked low right
        high: "assets/img/bake-dragon-high.webp",
        low:  "assets/img/bake-dragon-low.webp",
        pairs: [                                    // extra pairs (thumb buttons)
          ["assets/img/bake-abyss-high.webp", "assets/img/bake-abyss-low.webp"],
          ["assets/img/bake-titan-high.webp", "assets/img/bake-titan-low.webp"],
        ],
      },
    },

    time: {
      status: "live",
      price: 19.99,
      was: null,
      url: "https://buildyt.gumroad.com/l/timebuild",
      images: { hero: "" },                         // "" = live demo
    },

    chain: {
      status: "live",
      price: 14.99,
      was: null,
      url: "https://buildyt.gumroad.com/l/chainbuild",
      images: {
        hero: "",                                   // "" = live demo
        views: ["assets/img/chain-serpent.webp"],   // switches in the field
      },
    },
  },
};
