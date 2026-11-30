// ---------------------------------------------------------------
// Edit this file to manage your site. No other file needs to change.
//
// To add a video:
//   1. Open it on YouTube. The ID is the part after "v=" in the URL
//      (https://www.youtube.com/watch?v=THIS_PART) or after youtu.be/
//   2. Add a line to a category's "videos" list:
//        { id: "THIS_PART", title: "Name shown in the menu", description: "Optional text." },
//
// To add a category (a menu group), copy a whole { name: ..., videos: [...] } block.
//
// Entries whose id starts with "REPLACE" are placeholders; they show a
// reminder instead of a player until you swap in a real ID.
// ---------------------------------------------------------------

window.SITE = {
  title: "Boyzhaus+ Streaming",
  intro: "The premiere streaming location for all Boyzhaus content!",

  categories: [
    {
      name: "",
      videos: [
        { id: "Alc4XQN2NNA", title: "American West: The Hidden Story of Fatherhood", description: "A true story of fatherhood..." },
        { id: "YHhEAelr2kc", title: " RAGNARÖK LIVE: The Final Feast", description: "Andhrímnir discovering the final ingredient for the final feast" }
      ]
    },
    {
      name: "Peter Reviews",
      videos: [
        { id: "BGDjFBTj4I0", title: "Soda Tier List", description: "Not much else here." }
      ]
    }
  ]
};
