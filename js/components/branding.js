import { state } from "../core/state.js";
import { safeHttpUrl, esc } from "../core/utils.js";
import { getSupabase } from "../core/supabase.js";

const brandLogo = () => {
  const sb = getSupabase();

  if (
    state.appState.logo_path &&
    sb
  ) {
    const result =
      sb.storage
        .from("branding")
        .getPublicUrl(
          state.appState.logo_path
        );

    const url =
      safeHttpUrl(
        result?.data?.publicUrl
      );

    if (url) {
      return `
        <img
          class="brand-logo"
          src="${esc(url)}"
          alt="Logo du club"
        >
      `;
    }
  }

  return `
    <div class="logo">
      CC
    </div>
  `;
};

const avatarSignedUrl = async path => {
  if (!path) return "";

  const sb = getSupabase();

  if (!sb) return "";

  const {
    data,
    error
  } = await sb.storage
    .from("avatars")
    .createSignedUrl(
      path,
      3600
    );

  if (error) {
    return "";
  }

  return safeHttpUrl(
    data?.signedUrl
  );
};

export {
  brandLogo,
  avatarSignedUrl
};