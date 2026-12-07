// Canonical bouquet catalog. Use scripts/sync-palette.mjs to update the order site.
export const BOUQUET_CATALOG = {
  "schemaVersion": 1,
  "catalogVersion": "0.1.0-draft",
  "status": "draft",
  "neutralAnchors": { "light": "white", "warmLight": "ivory", "dark": "charcoal" },
  "swatches": {
    "dusty-rose": { "name": "Dusty Rose", "hex": "#B76E79", "source": "site-preset" },
    "blush-pink": { "name": "Blush Pink", "hex": "#E9B5BD", "source": "site-preset" },
    "burgundy": { "name": "Burgundy", "hex": "#792B46", "source": "site-preset" },
    "ivory": { "name": "Ivory", "hex": "#F5ECDD", "source": "site-preset" },
    "peach": { "name": "Peach", "hex": "#F0AC91", "source": "site-preset" },
    "buttercream": { "name": "Buttercream", "hex": "#F5DF9D", "source": "site-preset" },
    "plum": { "name": "Plum", "hex": "#70476E", "source": "site-preset" },
    "lavender": { "name": "Lavender", "hex": "#B0A0CE", "source": "site-preset" },
    "lilac": { "name": "Lilac", "hex": "#CCAFE0", "source": "site-preset" },
    "bluebell-blue": { "name": "Bluebell Blue", "hex": "#819ECF", "source": "site-preset" },
    "white": { "name": "White", "hex": "#FFFFFF", "source": "site-preset" },
    "bright-red": { "name": "Bright Red", "hex": "#FF0000", "source": "review-example" },
    "sage-green": { "name": "Sage Green", "hex": "#9CAD92", "source": "draft-screen-target" },
    "golden-yellow": { "name": "Golden Yellow", "hex": "#E9BC46", "source": "draft-screen-target" },
    "coral": { "name": "Coral", "hex": "#E68470", "source": "draft-screen-target" },
    "teal": { "name": "Teal", "hex": "#4D8F88", "source": "draft-screen-target" },
    "charcoal": { "name": "Charcoal", "hex": "#171717", "source": "review-example" },
    "mauve": { "name": "Mauve", "hex": "#AC819B", "source": "draft-screen-target" },
    "champagne": { "name": "Champagne", "hex": "#E6D0A8", "source": "draft-screen-target" },
    "petal-pink": { "name": "Petal Pink", "hex": "#F7D6DC", "source": "draft-screen-target" },
    "deep-rose": { "name": "Deep Rose", "hex": "#9D465C", "source": "draft-screen-target" },
    "apricot": { "name": "Apricot", "hex": "#F2C17B", "source": "draft-screen-target" },
    "terracotta": { "name": "Terracotta", "hex": "#B76A54", "source": "draft-screen-target" },
    "slate-blue": { "name": "Slate Blue", "hex": "#4C618A", "source": "draft-screen-target" },
    "mist-blue": { "name": "Mist Blue", "hex": "#BCCDE2", "source": "draft-screen-target" },
    "mist-teal": { "name": "Mist Teal", "hex": "#A2C8C3", "source": "draft-screen-target" },
    "warm-taupe": { "name": "Warm Taupe", "hex": "#A99080", "source": "draft-screen-target" },
    "espresso": { "name": "Espresso", "hex": "#563E34", "source": "draft-screen-target" },
    "aubergine": { "name": "Aubergine", "hex": "#49334F", "source": "draft-screen-target" },
    "shell-pink": { "name": "Shell Pink", "hex": "#F4D8CA", "source": "draft-screen-target" },
    "olive-green": { "name": "Olive Green", "hex": "#687452", "source": "draft-screen-target" },
    "pale-lavender": { "name": "Pale Lavender", "hex": "#DAD0E7", "source": "draft-screen-target" }
  },
  "themes": {
    "soft-tonal": {
      "label": "Soft & tonal",
      "description": "Related shades with a gentle change in depth."
    },
    "warm-golden": {
      "label": "Warm & golden",
      "description": "A blend of peach, honey, or earth tones."
    },
    "fresh-contrast": {
      "label": "Fresh contrast",
      "description": "A pop of a different hue balanced by a softer shade."
    },
    "rich-moody": {
      "label": "Rich & moody",
      "description": "Deeper accents bring out the main color."
    },
    "classic-neutral": {
      "label": "Classic & neutral",
      "description": "Ivory, champagne, or taupe let the main color lead."
    }
  },
  "palettesByMain": {
    "dusty-rose": {
      "soft-tonal": { "accentSwatchIds": ["petal-pink", "mauve", "ivory"] },
      "warm-golden": { "accentSwatchIds": ["peach", "champagne", "terracotta"] },
      "rich-moody": { "accentSwatchIds": ["burgundy", "plum", "ivory"] }
    },
    "blush-pink": {
      "soft-tonal": { "accentSwatchIds": ["petal-pink", "mauve", "deep-rose"] },
      "warm-golden": { "accentSwatchIds": ["peach", "apricot", "ivory"] },
      "fresh-contrast": { "accentSwatchIds": ["bluebell-blue", "lilac", "ivory"] }
    },
    "burgundy": {
      "soft-tonal": {
        "accentSwatchIds": ["dusty-rose", "blush-pink", "ivory"],
        "inspiredBy": "Woodland Rose Vase"
      },
      "warm-golden": { "accentSwatchIds": ["terracotta", "champagne", "peach"] },
      "rich-moody": { "accentSwatchIds": ["plum", "espresso", "champagne"] }
    },
    "ivory": {
      "classic-neutral": { "accentSwatchIds": ["champagne", "warm-taupe", "white"] },
      "warm-golden": { "accentSwatchIds": ["peach", "buttercream", "terracotta"] },
      "fresh-contrast": { "accentSwatchIds": ["bluebell-blue", "lavender", "champagne"] }
    },
    "peach": {
      "soft-tonal": { "accentSwatchIds": ["shell-pink", "apricot", "terracotta"] },
      "fresh-contrast": { "accentSwatchIds": ["bluebell-blue", "lavender", "ivory"] },
      "rich-moody": {
        "accentSwatchIds": ["burgundy", "terracotta", "ivory"],
        "inspiredBy": "Meadow Daisy Fluted Vase"
      }
    },
    "buttercream": {
      "warm-golden": { "accentSwatchIds": ["apricot", "golden-yellow", "ivory"] },
      "classic-neutral": { "accentSwatchIds": ["white", "ivory", "warm-taupe"] },
      "fresh-contrast": { "accentSwatchIds": ["plum", "lavender", "ivory"] }
    },
    "plum": {
      "soft-tonal": { "accentSwatchIds": ["lilac", "mauve", "pale-lavender"] },
      "fresh-contrast": { "accentSwatchIds": ["buttercream", "apricot", "ivory"] },
      "rich-moody": { "accentSwatchIds": ["aubergine", "burgundy", "champagne"] }
    },
    "lavender": {
      "soft-tonal": { "accentSwatchIds": ["pale-lavender", "mauve", "plum"] },
      "fresh-contrast": { "accentSwatchIds": ["buttercream", "apricot", "ivory"] },
      "rich-moody": { "accentSwatchIds": ["slate-blue", "plum", "ivory"] }
    },
    "lilac": {
      "soft-tonal": { "accentSwatchIds": ["pale-lavender", "mauve", "petal-pink"] },
      "fresh-contrast": { "accentSwatchIds": ["buttercream", "bluebell-blue", "ivory"] },
      "rich-moody": { "accentSwatchIds": ["aubergine", "burgundy", "blush-pink"] }
    },
    "bluebell-blue": {
      "soft-tonal": { "accentSwatchIds": ["mist-blue", "lavender", "slate-blue"] },
      "fresh-contrast": {
        "accentSwatchIds": ["buttercream", "peach", "ivory"],
        "inspiredBy": "Bluebell Cream Fluted Vase"
      },
      "rich-moody": { "accentSwatchIds": ["slate-blue", "plum", "champagne"] }
    },
    "white": {
      "classic-neutral": { "accentSwatchIds": ["ivory", "warm-taupe", "champagne"] },
      "soft-tonal": { "accentSwatchIds": ["petal-pink", "blush-pink", "dusty-rose"] },
      "fresh-contrast": { "accentSwatchIds": ["bluebell-blue", "buttercream", "lilac"] }
    },
    "bright-red": {
      "soft-tonal": { "accentSwatchIds": ["blush-pink", "deep-rose", "petal-pink"] },
      "warm-golden": { "accentSwatchIds": ["peach", "champagne", "apricot"] },
      "rich-moody": { "accentSwatchIds": ["burgundy", "plum", "ivory"] }
    },
    "sage-green": {
      "soft-tonal": { "accentSwatchIds": ["olive-green", "champagne", "ivory"] },
      "fresh-contrast": { "accentSwatchIds": ["blush-pink", "pale-lavender", "ivory"] },
      "rich-moody": { "accentSwatchIds": ["plum", "burgundy", "champagne"] }
    },
    "golden-yellow": {
      "warm-golden": { "accentSwatchIds": ["apricot", "terracotta", "ivory"] },
      "fresh-contrast": {
        "accentSwatchIds": ["plum", "lavender", "ivory"],
        "inspiredBy": "Golden Rose Fluted Vase"
      },
      "classic-neutral": { "accentSwatchIds": ["white", "champagne", "warm-taupe"] }
    },
    "coral": {
      "soft-tonal": { "accentSwatchIds": ["shell-pink", "peach", "terracotta"] },
      "warm-golden": { "accentSwatchIds": ["apricot", "champagne", "ivory"] },
      "rich-moody": { "accentSwatchIds": ["burgundy", "espresso", "ivory"] }
    },
    "teal": {
      "soft-tonal": { "accentSwatchIds": ["mist-teal", "slate-blue", "ivory"] },
      "fresh-contrast": { "accentSwatchIds": ["peach", "blush-pink", "champagne"] },
      "rich-moody": { "accentSwatchIds": ["slate-blue", "plum", "champagne"] }
    },
    "charcoal": {
      "rich-moody": { "accentSwatchIds": ["burgundy", "slate-blue", "champagne"] },
      "classic-neutral": { "accentSwatchIds": ["ivory", "warm-taupe", "champagne"] },
      "fresh-contrast": { "accentSwatchIds": ["buttercream", "bluebell-blue", "white"] }
    }
  }
};
