import { state } from "../core/state.js";
import {
  esc,
  errFr,
  table,
  raw
} from "../core/utils.js";

const createLeaderboardPage = ({
  toast
}) => {

  const leaderboard = async container => {

    const sb = state.sb;

    if (!sb) {
      throw new Error(
        "Client Supabase non initialisé."
      );
    }

    const [
      trainingResult,
      seasonsResult,
      eventsResult
    ] = await Promise.all([
      sb.rpc(
        "get_leaderboard",
        {
          p_mode: "training",
          p_event: null,
          p_season: null
        }
      ),

      sb
        .from("seasons")
        .select("*")
        .eq("is_active", true)
        .limit(1),

      sb
        .from("ctf_events")
        .select(
          "id,title,is_open,starts_at,ends_at,leaderboard_visible"
        )
        .eq(
          "leaderboard_visible",
          true
        )
        .order(
          "starts_at",
          {
            ascending: false
          }
        )
        .limit(30)
    ]);

    if (trainingResult.error) {
      throw trainingResult.error;
    }

    const trainingRows =
      trainingResult.data || [];

    const seasons =
      seasonsResult.data || [];

    const events =
      eventsResult.data || [];

    let seasonRows = [];

    if (seasons[0]) {

      const {
        data,
        error
      } = await sb.rpc(
        "get_leaderboard",
        {
          p_mode: "season",
          p_event: null,
          p_season:
            seasons[0].id
        }
      );

      if (error) {
        throw error;
      }

      seasonRows =
        data || [];
    }

    const rankDisplay = (rank, index) => {
      const r = rank ?? index + 1;
      if (r === 1) return raw('<span class="podium-1">🥇 1</span>');
      if (r === 2) return raw('<span class="podium-2">🥈 2</span>');
      if (r === 3) return raw('<span class="podium-3">🥉 3</span>');
      return r;
    };

    const userDisplay = username => {
      const isMe =
        state.me?.username &&
        state.me.username === username;

      if (isMe) {
        return raw(
          `<strong style="color:var(--primary)">@${esc(
            username
          )}</strong> <span class="badge primary" style="font-size:.68rem;padding:2px 7px;">Moi</span>`
        );
      }

      return `@${esc(username)}`;
    };

    const renderTable = (
      title,
      rows
    ) => {
      if (!rows || !rows.length) {
        return `
          <div class="card mt">
            <h2>${esc(title)}</h2>
            <p class="muted">
              Aucun solve enregistré pour le moment.
            </p>
          </div>
        `;
      }

      return table(
        title,
        [
          "#",
          "Pseudo",
          "Résolus",
          "Score",
          "XP"
        ],
        rows.map(
          (item, index) => [
            rankDisplay(item.rank, index),
            userDisplay(item.username),
            item.solves ?? 0,
            raw(
              `<strong style="color:#f87171">+${item.score ?? 0}</strong>`
            ),
            raw(
              `<span class="badge" style="background:#11151e">${item.xp ?? 0} XP</span>`
            )
          ]
        )
      );
    };

    container.innerHTML = `

      <section class="hero">

        <h1>
          Classements
        </h1>

        <p>
          Les classements publics
          affichent uniquement les
          pseudonymes des membres.
        </p>

      </section>

      ${renderTable(
        "Entraînement",
        trainingRows
      )}

      ${
        seasons[0]
          ? renderTable(
              seasons[0].title,
              seasonRows
            )
          : ""
      }

      <div class="card mt">

        <h2>
          CTF hebdomadaires
        </h2>

        <select id="lbEvent">

          <option value="">
            Choisir un CTF
          </option>

          ${events
            .map(
              event => `
                <option
                  value="${esc(
                    event.id
                  )}"
                >
                  ${esc(
                    event.title
                  )}
                  ${
                    event.is_open
                      ? " — EN COURS"
                      : ""
                  }
                </option>
              `
            )
            .join("")}

        </select>

      </div>

      <div
        id="lbEventBox"
        class="mt"
      ></div>

    `;

    const eventSelect =
      container.querySelector(
        "#lbEvent"
      );

    const eventBox =
      container.querySelector(
        "#lbEventBox"
      );

    const loadEvent =
      async () => {

        const eventId =
          eventSelect.value;

        if (!eventId) {

          eventBox.innerHTML =
            "";

          return;
        }

        const selectedEvent =
          events.find(
            event =>
              event.id ===
              eventId
          );

        const {
          data,
          error
        } = await sb.rpc(
          "get_leaderboard",
          {
            p_mode: "event",

            p_event:
              eventId,

            p_season:
              null
          }
        );

        if (error) {

          toast(
            errFr(error)
          );

          return;
        }

        eventBox.innerHTML =
          renderTable(
            selectedEvent?.title
              ? `CTF — ${selectedEvent.title}`
              : "CTF",
            data || []
          );
      };

    eventSelect.onchange =
      loadEvent;

    if (events.length) {

      eventSelect.value =
        events[0].id;

      await loadEvent();
    }
  };

  return {
    leaderboard
  };
};

export {
  createLeaderboardPage
};