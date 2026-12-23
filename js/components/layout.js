import { state } from "../core/state.js";
import { esc, rb } from "../core/utils.js";
import { brandLogo } from "./branding.js";
import { nav } from "../core/navigation.js";

const createLayout = ({
  el,
  toast,
  mountCyberBot,
  refreshUnreadCount,
  setCyberBotContext,
  routeLabels,
  roles,
  go
}) => {

  const shell = () => {

    const sup = [
      "trainer",
      "organizer",
      "admin"
    ].includes(state.me?.role);

    const tr = [
      "trainer",
      "admin"
    ].includes(state.me?.role);

    const org = [
      "organizer",
      "admin"
    ].includes(state.me?.role);


    el.innerHTML = `
      <div class="layout">

        <aside class="sidebar">

          <div class="brand">
            ${brandLogo()}

            <div>
              <strong>
                ${esc(
                  state.appState.club_name ||
                  "Cyber Club"
                )}
              </strong>

              <small>
                ${esc(
                  state.appState.club_tagline ||
                  "Plateforme de cybersécurité"
                )}
              </small>
            </div>
          </div>


          <nav>

            ${nav(
              "dashboard",
              "◈ Tableau de bord"
            )}

            ${nav(
              "courses",
              "▤ Cours"
            )}

            ${nav(
              "training",
              "⚑ Entraînement"
            )}

            ${nav(
              "teams",
              "👥 Équipes"
            )}

            ${nav(
              "ctf",
              "🚩 CTF hebdomadaire"
            )}

            ${nav(
              "archives",
              "🗂 Archives CTF"
            )}

            ${nav(
              "calendar",
              "📅 Calendrier"
            )}

            ${nav(
              "leaderboard",
              "🏆 Classements"
            )}

            ${nav(
              "writeups",
              "📝 Write-ups"
            )}

            ${nav(
              "announcements",
              "📢 Annonces"
            )}

            ${nav(
              "notifications",
              "🔔 Notifications"
            )}

            ${nav(
              "statistics",
              "📊 Statistiques"
            )}

            ${nav(
              "profile",
              "👤 Profil"
            )}

            ${
              state.appState.ai_enabled ||
              state.me?.role === "admin"
                ? nav(
                    "assistant",
                    "🤖 Assistant IA"
                  )
                : ""
            }

            ${
              sup
                ? nav(
                    "supervision",
                    "👁 Suivi des membres"
                  )
                : ""
            }

            ${
              sup
                ? nav(
                    "live",
                    "📡 CTF en direct"
                  )
                : ""
            }

            ${
              tr
                ? nav(
                    "trainer",
                    "🧑‍🏫 Formateur"
                  )
                : ""
            }

            ${
              org
                ? nav(
                    "organizer",
                    "🏁 Organisation CTF"
                  )
                : ""
            }

            ${
              state.me?.role === "admin"
                ? nav(
                    "admin",
                    "⚙ Administration"
                  )
                : ""
            }

          </nav>


          <div class="sidebar-bottom">

            <div class="userbox">

              <strong>
                @${esc(
                  state.me?.username || ""
                )}
              </strong>

              <small>
                ${esc(
                  state.me?.email || ""
                )}
              </small>

              <span
                class="badge ${rb(
                  state.me?.role
                )}"
              >
                ${
                  roles[state.me?.role] ||
                  state.me?.role ||
                  ""
                }
              </span>

            </div>


            <button
              class="btn ghost wide"
              id="logout"
            >
              Déconnexion
            </button>

          </div>

        </aside>


        <main class="main">

          <header class="topbar">

            <div class="topbar-left">

              <button
                id="menu"
                class="menu-btn"
              >
                ☰
              </button>

              <strong id="pt">
                ${esc(
                  routeLabels[state.page] ||
                  state.appState.club_name ||
                  "Cyber Club"
                )}
              </strong>

            </div>


            <span class="badge cyan">
              ⭐ ${esc(
                state.me?.xp ?? 0
              )} XP • Niveau ${esc(
                state.me?.level ?? 1
              )}
            </span>

          </header>


          <div
            id="content"
            class="content"
          ></div>

        </main>

      </div>
    `;


    document
      .querySelectorAll("[data-r]")
      .forEach(button => {

        button.onclick = () =>
          go(button.dataset.r);

      });


    const logout =
      document.getElementById(
        "logout"
      );

    if (logout) {

      logout.onclick = async () => {

        const sb = state.sb;

        if (!sb) {
          return;
        }

        await sb.auth.signOut();

      };

    }


    const menu =
      document.getElementById(
        "menu"
      );

    if (menu) {

      menu.onclick = () => {

        document
          .querySelector(".sidebar")
          ?.classList.toggle("open");

      };

    }


    mountCyberBot();

    refreshUnreadCount();


    if (
      state.notificationPoll
    ) {

      clearInterval(
        state.notificationPoll
      );

    }


    state.notificationPoll =
      setInterval(
        refreshUnreadCount,
        45000
      );

  };


  const render = () => {
    shell();
  };

  return {
    shell,
    render
  };

};


export {
  createLayout
};