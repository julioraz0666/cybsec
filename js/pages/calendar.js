import { state } from "../core/state.js";
import {
  esc,
  errFr,
  fmt,
  empty,
  countdownValue
} from "../core/utils.js";

const calendarTypeLabels = {
  TRAINING: "Formation",
  MEETING: "Réunion",
  WORKSHOP: "Atelier",
  OTHER: "Autre",
  CTF: "CTF"
};

const calendarTypeLabel = value =>
  calendarTypeLabels[value] ||
  value ||
  "Événement";

const bindCountdowns = root => {

  root
    .querySelectorAll("[data-countdown]")
    .forEach(node => {

      let timer;

      const update = () => {

        if (!document.body.contains(node)) {
          clearInterval(timer);
          return;
        }

        node.textContent =
          countdownValue(
            node.dataset.start,
            node.dataset.end || null
          );
      };

      update();

      timer = setInterval(
        update,
        1000
      );
    });
};

const createCalendarPage = ({
  toast,
  openEvent
}) => {

  const calendar = async container => {

    const sb = state.sb;
    const me = state.me;

    if (!sb || !me) {
      throw new Error(
        "Session utilisateur non disponible."
      );
    }

    const now = new Date();

    const from =
      new Date(
        now.getTime() -
        30 * 24 * 60 * 60 * 1000
      );

    const to =
      new Date(
        now.getTime() +
        180 * 24 * 60 * 60 * 1000
      );

    let {
      data: events,
      error
    } = await sb.rpc(
      "get_calendar_events",
      {
        p_from:
          from.toISOString(),

        p_to:
          to.toISOString()
      }
    );

    if (error) {
      throw error;
    }

    events =
      (events || [])
        .sort(
          (a, b) =>
            new Date(
              a.starts_at
            ) -
            new Date(
              b.starts_at
            )
        );

    const upcoming =
      events.filter(
        event =>
          new Date(
            event.ends_at ||
            event.starts_at
          ).getTime() >
          Date.now()
      );

    const recent =
      events
        .filter(
          event =>
            new Date(
              event.ends_at ||
              event.starts_at
            ).getTime() <=
            Date.now()
        )
        .reverse()
        .slice(0, 15);

    const canManage =
      ["trainer", "admin"]
        .includes(me.role);

    const renderItem = event => {

      const isFuture =
        new Date(
          event.ends_at ||
          event.starts_at
        ).getTime() >
        Date.now();

      return `
        <div class="calendar-item">

          <div class="calendar-date">

            <strong>
              ${new Date(
                event.starts_at
              ).toLocaleDateString(
                "fr-FR",
                {
                  day: "2-digit",
                  month: "short"
                }
              )}
            </strong>

            <small>
              ${new Date(
                event.starts_at
              ).toLocaleTimeString(
                "fr-FR",
                {
                  hour: "2-digit",
                  minute: "2-digit"
                }
              )}
            </small>

          </div>

          <div class="calendar-body">

            <div class="actions">

              <span
                class="badge ${
                  event.event_type === "CTF"
                    ? "red"
                    : "cyan"
                }"
              >
                ${esc(
                  calendarTypeLabel(
                    event.event_type
                  )
                )}
              </span>

              ${
                event.is_open
                  ? `
                    <span class="badge green">
                      EN COURS
                    </span>
                  `
                  : ""
              }

            </div>

            <h3>
              ${esc(
                event.title
              )}
            </h3>

            <p>
              ${esc(
                event.description ||
                ""
              )}
            </p>

            <small class="muted">

              ${fmt(
                event.starts_at
              )}

              →

              ${fmt(
                event.ends_at
              )}

              ${
                event.location
                  ? `
                    •
                    ${esc(
                      event.location
                    )}
                  `
                  : ""
              }

            </small>

            ${
              isFuture
                ? `
                  <div
                    class="countdown-inline"
                    data-countdown
                    data-start="${esc(
                      event.starts_at
                    )}"
                    data-end="${esc(
                      event.ends_at ||
                      ""
                    )}"
                  ></div>
                `
                : ""
            }

          </div>

          <div class="calendar-actions">

            ${
              event.source === "CTF"
                ? `
                  <button
                    class="btn secondary"
                    data-calendar-ctf="${esc(
                      event.event_id
                    )}"
                  >
                    Voir le CTF
                  </button>
                `
                : (
                  canManage &&
                  event.can_manage
                )
                  ? `
                    <button
                      class="btn ghost"
                      data-calendar-edit="${esc(
                        event.event_id
                      )}"
                    >
                      Modifier
                    </button>

                    <button
                      class="btn danger"
                      data-calendar-delete="${esc(
                        event.event_id
                      )}"
                    >
                      Supprimer
                    </button>
                  `
                  : ""
            }

          </div>

        </div>
      `;
    };

    const manage =
      canManage
        ? `
          <form
            id="calendarForm"
            class="card form mt"
          >

            <div class="between">

              <div>

                <h2>
                  Ajouter un événement du club
                </h2>

                <p class="muted">
                  Les CTF créés par
                  l’Organisateur apparaissent
                  automatiquement dans le
                  calendrier.
                </p>

              </div>

              <button
                type="button"
                class="btn ghost"
                id="calendarReset"
                hidden
              >
                Annuler la modification
              </button>

            </div>

            <input
              type="hidden"
              name="id"
            >

            <div class="two">

              <select name="event_type">

                <option value="TRAINING">
                  Formation
                </option>

                <option value="WORKSHOP">
                  Atelier
                </option>

                <option value="MEETING">
                  Réunion
                </option>

                <option value="OTHER">
                  Autre
                </option>

              </select>

              <input
                name="title"
                maxlength="150"
                required
                placeholder="Titre de l'événement"
              >

            </div>

            <textarea
              name="description"
              maxlength="3000"
              placeholder="Description"
            ></textarea>

            <div class="two">

              <div>

                <label>
                  Début
                </label>

                <input
                  name="start"
                  type="datetime-local"
                  required
                >

              </div>

              <div>

                <label>
                  Fin
                </label>

                <input
                  name="end"
                  type="datetime-local"
                  required
                >

              </div>

            </div>

            <input
              name="location"
              maxlength="200"
              placeholder="Lieu ou lien (facultatif)"
            >

            <button class="btn primary">
              Enregistrer l'événement
            </button>

          </form>
        `
        : "";

    container.innerHTML = `

      <section class="hero">

        <h1>
          Calendrier du Cyber Club
        </h1>

        <p>
          CTF hebdomadaires, formations,
          ateliers et réunions du club.
        </p>

      </section>

      ${
        upcoming[0]
          ? `
            <div class="card countdown-card">

              <span class="badge purple">
                PROCHAIN ÉVÉNEMENT
              </span>

              <h2>
                ${esc(
                  upcoming[0].title
                )}
              </h2>

              <div
                class="countdown-big"
                data-countdown
                data-start="${esc(
                  upcoming[0].starts_at
                )}"
                data-end="${esc(
                  upcoming[0].ends_at ||
                  ""
                )}"
              ></div>

              <small class="muted">

                ${fmt(
                  upcoming[0].starts_at
                )}

                ${
                  upcoming[0].location
                    ? `
                      •
                      ${esc(
                        upcoming[0].location
                      )}
                    `
                    : ""
                }

              </small>

            </div>
          `
          : ""
      }

      <div class="card mt">

        <h2>
          À venir
        </h2>

        <div class="calendar-list">

          ${
            upcoming
              .map(renderItem)
              .join("") ||
            empty(
              "Aucun événement à venir."
            )
          }

        </div>

      </div>

      ${manage}

      <div class="card mt">

        <h2>
          Événements récents
        </h2>

        <div class="calendar-list">

          ${
            recent
              .map(renderItem)
              .join("") ||
            empty(
              "Aucun événement récent."
            )
          }

        </div>

      </div>

    `;

    bindCountdowns(
      container
    );

    container
      .querySelectorAll(
        "[data-calendar-ctf]"
      )
      .forEach(button => {

        button.onclick = () =>
          openEvent(
            button.dataset
              .calendarCtf
          );
      });

    if (!canManage) {
      return;
    }

    const form =
      container.querySelector(
        "#calendarForm"
      );

    const reset =
      container.querySelector(
        "#calendarReset"
      );

    if (!form || !reset) {
      return;
    }

    const submitButton =
      form.querySelector(
        'button[type="submit"]'
      );

    const clearForm = () => {

      form.reset();

      form.elements.id.value =
        "";

      reset.hidden =
        true;

      if (submitButton) {
        submitButton.textContent =
          "Enregistrer l'événement";
      }
    };

    reset.onclick =
      clearForm;

    form.onsubmit =
      async event => {

        event.preventDefault();

        const formData =
          new FormData(form);

        const start =
          new Date(
            formData.get(
              "start"
            )
          );

        const end =
          new Date(
            formData.get(
              "end"
            )
          );

        if (
          !Number.isFinite(
            start.getTime()
          ) ||
          !Number.isFinite(
            end.getTime()
          ) ||
          end <= start
        ) {

          toast(
            "La date de fin doit être après le début."
          );

          return;
        }

        const {
          error
        } = await sb.rpc(
          "save_calendar_event",
          {
            p_id:
              formData.get("id") ||
              null,

            p_title:
              formData.get("title"),

            p_description:
              formData.get(
                "description"
              ),

            p_event_type:
              formData.get(
                "event_type"
              ),

            p_start:
              start.toISOString(),

            p_end:
              end.toISOString(),

            p_location:
              formData.get(
                "location"
              )
          }
        );

        toast(
          error
            ? errFr(error)
            : "Événement enregistré"
        );

        if (!error) {
          await calendar(
            container
          );
        }
      };

    container
      .querySelectorAll(
        "[data-calendar-edit]"
      )
      .forEach(button => {

        button.onclick = () => {

          const event =
            events.find(
              item =>
                item.event_id ===
                  button.dataset
                    .calendarEdit &&
                item.source ===
                  "CLUB"
            );

          if (!event) {
            return;
          }

          form.elements.id.value =
            event.event_id;

          form.elements.event_type.value =
            event.event_type;

          form.elements.title.value =
            event.title ||
            "";

          form.elements.description.value =
            event.description ||
            "";

          form.elements.location.value =
            event.location ||
            "";

          const localDateTime =
            value => {

              const date =
                new Date(value);

              const offset =
                date.getTimezoneOffset();

              return new Date(
                date.getTime() -
                offset * 60000
              )
                .toISOString()
                .slice(
                  0,
                  16
                );
            };

          form.elements.start.value =
            localDateTime(
              event.starts_at
            );

          form.elements.end.value =
            localDateTime(
              event.ends_at
            );

          reset.hidden =
            false;

          const submitButton =
            form.querySelector(
              'button[type="submit"]'
            );

          if (submitButton) {
            submitButton.textContent =
              "Enregistrer les modifications";
          }

          form.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });
        };
      });

    container
      .querySelectorAll(
        "[data-calendar-delete]"
      )
      .forEach(button => {

        button.onclick =
          async () => {

            if (
              !confirm(
                "Supprimer cet événement du calendrier ?"
              )
            ) {
              return;
            }

            const {
              error
            } = await sb.rpc(
              "delete_calendar_event",
              {
                p_id:
                  button.dataset
                    .calendarDelete
              }
            );

            toast(
              error
                ? errFr(error)
                : "Événement supprimé"
            );

            if (!error) {
              await calendar(
                container
              );
            }
          };
      });
  };

  return {
    calendar
  };
};

export {
  createCalendarPage
};