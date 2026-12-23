import { state } from "../core/state.js";
import {
  esc,
  fmt,
  empty,
  errFr
} from "../core/utils.js";

const createNotificationsPage = ({
  go,
  toast,
  routeLabels
}) => {

  const ensureNotificationStyles = () => {

    if (
      document.getElementById(
        "notificationStyles"
      )
    ) {
      return;
    }

    const st =
      document.createElement(
        "style"
      );

    st.id =
      "notificationStyles";

    st.textContent = `
      .notif-counter {
        margin-left: auto;
        min-width: 22px;
        height: 22px;
        padding: 0 6px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 800;
        background: #e5484d;
        color: #fff;
      }

      .notif-toolbar {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 14px;
      }

      .notif-filters {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }

      .notif-item {
        border: 1px solid rgba(255,255,255,.08);
        border-radius: 14px;
        padding: 14px;
        margin: 10px 0;
        background: rgba(255,255,255,.025);
      }

      .notif-item.unread {
        border-color: rgba(92,200,255,.42);
        background: rgba(92,200,255,.06);
      }

      .notif-head {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        align-items: flex-start;
      }

      .notif-title {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .notif-actions {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
        margin-top: 10px;
      }

      .notif-category {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: .04em;
      }

      @media(max-width:700px) {
        .notif-toolbar,
        .notif-head {
          align-items: stretch;
          flex-direction: column;
        }
      }
    `;

    document.head.appendChild(st);
  };

  const refreshUnreadCount =
    async () => {

      const sb = state.sb;
      const me = state.me;

      if (!sb || !me?.id) {
        return;
      }

      const {
        data,
        error
      } = await sb.rpc(
        "get_notification_summary"
      );

      if (error) {
        return;
      }

      const btn =
        document.querySelector(
          '[data-r="notifications"]'
        );

      if (!btn) {
        return;
      }

      btn
        .querySelector(
          ".notif-counter"
        )
        ?.remove();

      const n =
        Number(
          data?.unread || 0
        );

      if (n > 0) {

        const sp =
          document.createElement(
            "span"
          );

        sp.className =
          "notif-counter";

        sp.textContent =
          n > 99
            ? "99+"
            : String(n);

        btn.appendChild(sp);
      }
    };

  const notifCategoryLabel =
    value =>
      ({
        CTF: "CTF",
        BADGE: "Badge",
        CALENDAR: "Calendrier",
        ACCOUNT: "Compte",
        ANNOUNCEMENT: "Annonce",
        SYSTEM: "Système"
      }[value] || "Système");

  const notifications =
    async container => {

      ensureNotificationStyles();

      const sb = state.sb;
      const me = state.me;

      if (!sb || !me?.id) {
        throw new Error(
          "Session utilisateur non initialisée."
        );
      }

      let mode = "all";

      const render =
        async () => {

          let q =
            sb
              .from("notifications")
              .select(
                "id,title,body,is_read,created_at,category,action_route,meta"
              )
              .eq(
                "user_id",
                me.id
              )
              .order(
                "created_at",
                {
                  ascending: false
                }
              )
              .limit(250);

          if (
            mode === "unread"
          ) {
            q =
              q.eq(
                "is_read",
                false
              );
          }

          const {
            data,
            error
          } = await q;

          if (error) {

            container.innerHTML = `
              <div class="card">
                <h2>
                  Notifications indisponibles
                </h2>

                <p>
                  ${esc(
                    errFr(error)
                  )}
                </p>
              </div>
            `;

            return;
          }

          const rows =
            data || [];

          container.innerHTML = `

            <section class="hero">

              <h1>
                Notifications
              </h1>

              <p>
                Retrouve les alertes du club,
                des CTF, des badges et du calendrier.
              </p>

            </section>

            <div class="card">

              <div class="notif-toolbar">

                <div class="notif-filters">

                  <button
                    class="btn ${
                      mode === "all"
                        ? "primary"
                        : "ghost"
                    }"
                    id="nfAll"
                  >
                    Toutes
                  </button>

                  <button
                    class="btn ${
                      mode === "unread"
                        ? "primary"
                        : "ghost"
                    }"
                    id="nfUnread"
                  >
                    Non lues
                  </button>

                </div>

                <div class="actions">

                  <button
                    class="btn secondary"
                    id="nfReadAll"
                  >
                    Tout marquer comme lu
                  </button>

                  <button
                    class="btn ghost"
                    id="nfClear"
                  >
                    Supprimer les lues
                  </button>

                </div>

              </div>

              <div id="notifList">

                ${
                  rows.length
                    ? rows
                        .map(
                          item => `

                            <div
                              class="notif-item ${
                                item.is_read
                                  ? ""
                                  : "unread"
                              }"
                              data-nid="${esc(
                                item.id
                              )}"
                            >

                              <div class="notif-head">

                                <div>

                                  <div class="notif-title">

                                    <strong>
                                      ${esc(
                                        item.title
                                      )}
                                    </strong>

                                    <span
                                      class="badge notif-category"
                                    >
                                      ${esc(
                                        notifCategoryLabel(
                                          item.category
                                        )
                                      )}
                                    </span>

                                    ${
                                      item.is_read
                                        ? ""
                                        : `
                                          <span class="badge cyan">
                                            Nouveau
                                          </span>
                                        `
                                    }

                                  </div>

                                  <p>
                                    ${esc(
                                      item.body || ""
                                    )}
                                  </p>

                                  <small class="muted">
                                    ${fmt(
                                      item.created_at
                                    )}
                                  </small>

                                </div>

                              </div>

                              <div class="notif-actions">

                                ${
                                  !item.is_read
                                    ? `
                                      <button
                                        class="btn ghost n-read"
                                        data-id="${esc(
                                          item.id
                                        )}"
                                      >
                                        Marquer comme lue
                                      </button>
                                    `
                                    : ""
                                }

                                ${
                                  item.action_route &&
                                  routeLabels?.[
                                    item.action_route
                                  ]
                                    ? `
                                      <button
                                        class="btn secondary n-open"
                                        data-route="${esc(
                                          item.action_route
                                        )}"
                                        data-id="${esc(
                                          item.id
                                        )}"
                                      >
                                        Ouvrir
                                      </button>
                                    `
                                    : ""
                                }

                                <button
                                  class="btn ghost n-del"
                                  data-id="${esc(
                                    item.id
                                  )}"
                                >
                                  Supprimer
                                </button>

                              </div>

                            </div>

                          `
                        )
                        .join("")
                    : empty(
                        mode === "unread"
                          ? "Aucune notification non lue."
                          : "Aucune notification."
                      )
                }

              </div>

            </div>
          `;

          const nfAll =
            document.getElementById(
              "nfAll"
            );

          const nfUnread =
            document.getElementById(
              "nfUnread"
            );

          const nfReadAll =
            document.getElementById(
              "nfReadAll"
            );

          const nfClear =
            document.getElementById(
              "nfClear"
            );

          nfAll.onclick =
            async () => {
              mode = "all";
              await render();
            };

          nfUnread.onclick =
            async () => {
              mode = "unread";
              await render();
            };

          nfReadAll.onclick =
            async () => {

              const {
                error
              } = await sb.rpc(
                "mark_all_notifications_read"
              );

              if (error) {
                toast(
                  errFr(error)
                );
                return;
              }

              toast(
                "Toutes les notifications sont lues."
              );

              await refreshUnreadCount();
              await render();
            };

          nfClear.onclick =
            async () => {

              if (
                !confirm(
                  "Supprimer toutes les notifications déjà lues ?"
                )
              ) {
                return;
              }

              const {
                error
              } = await sb.rpc(
                "clear_read_notifications"
              );

              if (error) {
                toast(
                  errFr(error)
                );
                return;
              }

              toast(
                "Notifications lues supprimées."
              );

              await refreshUnreadCount();
              await render();
            };

          container
            .querySelectorAll(
              ".n-read"
            )
            .forEach(button => {

              button.onclick =
                async () => {

                  const {
                    error
                  } = await sb.rpc(
                    "mark_notification_read",
                    {
                      p_id:
                        button.dataset.id
                    }
                  );

                  if (error) {
                    toast(
                      errFr(error)
                    );
                    return;
                  }

                  await refreshUnreadCount();
                  await render();
                };
            });

          container
            .querySelectorAll(
              ".n-del"
            )
            .forEach(button => {

              button.onclick =
                async () => {

                  const {
                    error
                  } = await sb.rpc(
                    "delete_notification",
                    {
                      p_id:
                        button.dataset.id
                    }
                  );

                  if (error) {
                    toast(
                      errFr(error)
                    );
                    return;
                  }

                  await refreshUnreadCount();
                  await render();
                };
            });

          container
            .querySelectorAll(
              ".n-open"
            )
            .forEach(button => {

              button.onclick =
                async () => {

                  await sb.rpc(
                    "mark_notification_read",
                    {
                      p_id:
                        button.dataset.id
                    }
                  );

                  await refreshUnreadCount();

                  if (
                    button.dataset.route
                  ) {
                    await go(
                      button.dataset.route
                    );
                  }
                };
            });
        };

      await render();
    };

  return {
    notifications,
    refreshUnreadCount
  };
};

export {
  createNotificationsPage
};