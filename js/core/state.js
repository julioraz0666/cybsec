import { cfg } from "./config.js";

const state = {
  sb: null,
  sess: null,
  me: null,

  page: "dashboard",

  cache: {
    events: [],
    courses: [],
    challenges: [],
    seasons: []
  },

  cyberBotContext: {
    page: "assistant"
  },

  cyberBotDrag: false,
  notificationPoll: null,

  appState: {
    maintenance: false,
    registrations_open: true,
    club_name: cfg.clubName || "Cyber Club University",
    club_tagline: "Plateforme de cybersécurité",
    club_description: "Apprenez. Pratiquez. Capturez le drapeau.",
    logo_path: null,
    invitation_base_url: "",
    flag_format: "CYBERCLUB{...}",
    ai_enabled: false,
    ai_ctf_mode: "general_only"
  }
};

export { state };