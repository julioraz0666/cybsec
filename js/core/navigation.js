import { state } from "./state.js";

const routeLabels = {
  dashboard: "Tableau de bord",
  courses: "Cours",
  training: "Entraînement",
  teams: "Équipes",
  ctf: "CTF hebdomadaire",
  archives: "Archives CTF",
  calendar: "Calendrier",
  leaderboard: "Classements",
  writeups: "Write-ups",
  announcements: "Annonces",
  notifications: "Notifications",
  statistics: "Statistiques personnelles",
  profile: "Profil",
  assistant: "Assistant IA",
  supervision: "Suivi des membres",
  live: "CTF en direct",
  trainer: "Formateur",
  organizer: "Organisation CTF",
  admin: "Administration"
};

const nav = (route, label) =>
  `<button class="nav-btn ${state.page === route ? "active" : ""}"
      data-r="${route}">
      ${label}
   </button>`;

const setPage = route => {
  state.page = route;

  document
    .querySelectorAll(".nav-btn")
    .forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.r === route
      );
    });
};

export {
  routeLabels,
  nav,
  setPage
};